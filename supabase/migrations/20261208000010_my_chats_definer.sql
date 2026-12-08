-- my_chats reads my own muted_until / archived / pinned_at, which authenticated may not select directly:
-- the function runs as its owner again (it was security definer before 20261201000070 recreated it), still only my rows.
alter function public.my_chats() security definer;
revoke execute on function public.my_chats() from public, anon;
grant execute on function public.my_chats() to authenticated;
