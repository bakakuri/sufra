-- Messenger upgrade: pinned chats, a photo for group chats, files, videos and polls in chat, @mentions that reach
-- a muted chat too, a search over all my messages.

-- ============ pinned chats (mine only) and a photo for a group chat ============
alter table public.conversation_members add column if not exists pinned_at timestamptz;
grant update (pinned_at) on public.conversation_members to authenticated;

alter table public.conversations add column if not exists photo_url text;
alter table public.conversations drop constraint if exists conversations_photo_https;
alter table public.conversations add constraint conversations_photo_https check (photo_url is null or (photo_url ~ '^https://[^\s"''<>()]+$' and char_length(photo_url) <= 600));
grant update (photo_url) on public.conversations to authenticated;

-- my_chats with the pin and the photo
drop function if exists public.my_chats();
create function public.my_chats()
 returns table(conv_id bigint, is_group boolean, title text, last_message_at timestamptz, last_body text, last_kind text, last_sender uuid, unread integer, members uuid[], muted_until timestamptz, archived boolean, pinned_at timestamptz, photo_url text)
 language sql stable set search_path = '' as $$
  select c.id, c.is_group, c.title, c.last_message_at, lm.body, lm.kind, lm.sender,
    (select count(*)::int from public.messages m where m.conv_id = c.id and m.created_at > public.my_last_read(c.id) and m.sender is distinct from auth.uid()),
    (select array_agg(x.user_id) from public.conversation_members x where x.conv_id = c.id and x.user_id <> auth.uid()),
    cm.muted_until, cm.archived, cm.pinned_at, c.photo_url
  from public.conversation_members cm
  join public.conversations c on c.id = cm.conv_id
  left join lateral (select m.body, m.kind, m.sender from public.messages m where m.conv_id = c.id order by m.created_at desc limit 1) lm on true
  where cm.user_id = auth.uid()
  order by c.last_message_at desc
  limit 200;
$$;
revoke execute on function public.my_chats() from public, anon;
grant execute on function public.my_chats() to authenticated;

-- ============ files, videos and polls ============
alter table public.messages drop constraint if exists messages_kind_check;
alter table public.messages add constraint messages_kind_check check (kind in ('text','voice','image','system','game','file','video','poll'));

-- a poll's answers: one per person, changeable
create table if not exists public.chat_poll_votes (
  message_id bigint not null references public.messages(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade default auth.uid(),
  conv_id bigint not null,
  opt smallint not null check (opt between 0 and 9),
  created_at timestamptz not null default now(),
  primary key (message_id, user_id)
);
create index if not exists chat_poll_votes_conv on public.chat_poll_votes(conv_id);
alter table public.chat_poll_votes enable row level security;
create or replace function public.chat_poll_vote_before() returns trigger language plpgsql security definer set search_path = '' as $f$
declare m record;
begin
  select conv_id, kind, media into m from public.messages where id = new.message_id and not deleted;
  if m is null or m.kind <> 'poll' then raise exception 'not_a_poll'; end if;
  if new.opt >= coalesce(jsonb_array_length(m.media -> 'poll' -> 'opts'), 0) then raise exception 'bad_option'; end if;
  new.conv_id := m.conv_id;
  return new;
end $f$;
drop trigger if exists chat_poll_vote_before on public.chat_poll_votes;
create trigger chat_poll_vote_before before insert or update on public.chat_poll_votes for each row execute function public.chat_poll_vote_before();
drop policy if exists "poll votes in my chats" on public.chat_poll_votes;
create policy "poll votes in my chats" on public.chat_poll_votes for select to authenticated using (public.is_member(conv_id));
drop policy if exists "vote in poll" on public.chat_poll_votes;
create policy "vote in poll" on public.chat_poll_votes for insert to authenticated with check (user_id = (select auth.uid()) and public.is_member(conv_id));
drop policy if exists "change my vote" on public.chat_poll_votes;
create policy "change my vote" on public.chat_poll_votes for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()) and public.is_member(conv_id));
drop policy if exists "take back my vote" on public.chat_poll_votes;
create policy "take back my vote" on public.chat_poll_votes for delete to authenticated using (user_id = (select auth.uid()));
grant select, insert, delete on public.chat_poll_votes to authenticated;
grant update (opt) on public.chat_poll_votes to authenticated;
do $$ begin
  alter publication supabase_realtime add table public.chat_poll_votes;
exception when duplicate_object then null; end $$;

-- ============ checks on the way in: mentions only of members, a poll's shape, a file's name ============
create or replace function public.messages_before()
 returns trigger language plpgsql security definer set search_path = '' as $function$
declare t int; sid bigint; surl text; styp text; mm jsonb; opts jsonb;
begin
  if new.reply_to is not null and not exists(select 1 from public.messages m where m.id = new.reply_to and m.conv_id = new.conv_id) then new.reply_to := null; end if;
  if new.kind <> 'system' then
    select ttl into t from public.conversations where id = new.conv_id;
    if t is not null then new.expires_at := now() + make_interval(secs => t); else new.expires_at := null; end if;
  end if;
  if new.media is not null and jsonb_typeof(new.media) = 'object' and new.media ? 'story' then
    if new.kind = 'text' and coalesce(new.media ->> 'story', '') ~ '^[0-9]{1,18}$' then
      select s.id, s.media_url, s.media_type into sid, surl, styp
        from public.stories s
        where s.id = (new.media ->> 'story')::bigint
          and s.author <> new.sender
          and s.expires_at > now()
          and not public.is_blocked(s.author, new.sender)
          and (s.audience = 'all' or public.in_close(s.author))
          and exists (select 1 from public.conversation_members cm where cm.conv_id = new.conv_id and cm.user_id = s.author);
    end if;
    if sid is null then
      new.media := new.media - 'story' - 'url' - 'type' - 'act';
      if new.media = '{}'::jsonb then new.media := null; end if;
    else
      new.media := jsonb_build_object('story', sid, 'url', surl, 'type', styp,
        'act', case when new.media ->> 'act' = 'react' then 'react' else 'reply' end);
    end if;
  end if;
  -- @mentions: only people in this chat, at most 20
  if new.media is not null and jsonb_typeof(new.media) = 'object' and new.media ? 'mentions' then
    select coalesce(jsonb_agg(to_jsonb(cm.user_id::text)), '[]'::jsonb) into mm
      from (select distinct x as u from jsonb_array_elements_text(case when jsonb_typeof(new.media -> 'mentions') = 'array' then new.media -> 'mentions' else '[]'::jsonb end) x limit 20) s
      join public.conversation_members cm on cm.conv_id = new.conv_id and cm.user_id::text = s.u and cm.user_id <> new.sender;
    if jsonb_array_length(mm) = 0 then new.media := new.media - 'mentions'; else new.media := jsonb_set(new.media, '{mentions}', mm); end if;
    if new.media = '{}'::jsonb then new.media := null; end if;
  end if;
  -- a poll: a question and 2 to 10 answers
  if new.kind = 'poll' then
    opts := new.media -> 'poll' -> 'opts';
    if opts is null or jsonb_typeof(opts) <> 'array' or jsonb_array_length(opts) < 2 or jsonb_array_length(opts) > 10
       or coalesce(trim(new.media -> 'poll' ->> 'q'), '') = '' then raise exception 'bad_poll'; end if;
    new.media := jsonb_build_object('poll', jsonb_build_object('q', left(trim(new.media -> 'poll' ->> 'q'), 200),
      'opts', (select jsonb_agg(to_jsonb(left(trim(o), 80))) from jsonb_array_elements_text(opts) o)))
      || coalesce(new.media - 'poll' - 'url', '{}'::jsonb);
    new.body := left(trim(new.media -> 'poll' ->> 'q'), 200);
  end if;
  if new.kind in ('file', 'video') and (new.media is null or coalesce(new.media ->> 'url', '') !~ '^https://') then raise exception 'bad_media'; end if;
  if new.kind = 'file' then new.body := left(coalesce(nullif(trim(new.media ->> 'name'), ''), 'ფაილი'), 200); end if;
  new.deleted := false; new.edited_at := null;
  return new;
end $function$;

-- ============ notifications: new kinds read well, and a mention gets through a mute ============
create or replace function public.trg_message()
 returns trigger language plpgsql security definer set search_path = '' as $function$
declare m record; txt text; ment jsonb;
begin
  update public.conversations set last_message_at = new.created_at where id = new.conv_id;
  if new.kind = 'system' then return new; end if;
  txt := case
    when new.kind = 'voice' then '🎤'
    when new.kind = 'image' then '📷'
    when new.kind = 'video' then '🎬 ვიდეო'
    when new.kind = 'file' then '📎 ' || coalesce(new.body, 'ფაილი')
    when new.kind = 'poll' then '📊 ' || coalesce(new.body, 'გამოკითხვა')
    when new.media ? 'story' and new.media ->> 'act' = 'react' then new.body || ' შენს ისტორიაზე'
    when new.media ? 'story' then 'ისტორიაზე: ' || new.body
    else new.body end;
  ment := case when new.media ? 'mentions' and jsonb_typeof(new.media -> 'mentions') = 'array' then new.media -> 'mentions' else '[]'::jsonb end;
  for m in select user_id, muted_until from public.conversation_members where conv_id = new.conv_id and user_id <> new.sender loop
    if ment ? m.user_id::text then
      perform public.notify(m.user_id, new.sender, 'message', jsonb_build_object('conv', new.conv_id, 'text', left('@ ' || txt, 80), 'mention', true));
    elsif m.muted_until is null or m.muted_until < now() then
      perform public.notify(m.user_id, new.sender, 'message', jsonb_build_object('conv', new.conv_id, 'text', left(txt, 80)));
    end if;
  end loop;
  update public.conversation_members set archived = false
    where conv_id = new.conv_id and archived and (user_id = new.sender or muted_until is null or muted_until < now());
  return new;
end $function$;

-- ============ search over all my messages ============
create or replace function public.search_messages(p_q text, p_limit int default 40)
 returns table(id bigint, conv_id bigint, sender uuid, body text, kind text, created_at timestamptz)
 language sql stable set search_path = '' as $$
  select m.id, m.conv_id, m.sender, m.body, m.kind, m.created_at
  from public.messages m
  where m.conv_id in (select cm.conv_id from public.conversation_members cm where cm.user_id = auth.uid())
    and char_length(trim(coalesce(p_q, ''))) >= 2
    and not m.deleted and m.kind in ('text', 'file', 'poll')
    and (m.expires_at is null or m.expires_at > now())
    and m.body ilike '%' || replace(replace(replace(trim(p_q), '\', '\\'), '%', '\%'), '_', '\_') || '%'
  order by m.created_at desc
  limit least(greatest(coalesce(p_limit, 40), 1), 80);
$$;
revoke execute on function public.search_messages(text, int) from public, anon;
grant execute on function public.search_messages(text, int) to authenticated;
