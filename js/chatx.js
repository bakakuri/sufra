/* messenger, more: typing seen from the list, files, videos, polls, @mentions, lessons and exams as cards, the next
   deadline over a class chat, a search over every message, a photo for a group chat, big moving emoji */

/* ---------- "writing…" in the list: each person has a little inbox channel (tp-<id>); while I write in a chat, the
   others in it (at most 12) hear that I write there. Off for people who turned read receipts off. ---------- */
const TYP=new Map(),TOUT=new Map();
function chTypers(cid){const m=TYP.get(+cid);return m?[...m.keys()]:[]}
function inboxSend(to,payload){let o=TOUT.get(to);
 if(!o){const ch=sb.channel('tp-'+to,{config:{broadcast:{self:false}}});o={ch,ready:false,q:[],t:null};TOUT.set(to,o);ch.subscribe(s=>{if(s==='SUBSCRIBED'){o.ready=true;o.q.splice(0).forEach(x=>ch.send({type:'broadcast',event:'typ',payload:x}))}})}
 if(o.ready)o.ch.send({type:'broadcast',event:'typ',payload});else o.q.push(payload);
 clearTimeout(o.t);o.t=setTimeout(()=>{sb.removeChannel(o.ch);TOUT.delete(to)},45000)}
function typInbox(conv){if(!conv||!ME||ME.privacy?.read===false)return;(conv.members||[]).slice(0,12).forEach(u=>{if(u&&u!==ME.id)inboxSend(u,{u:ME.id,c:conv.conv_id})})}
function chRowRedraw(cid){const el=$(`#chrows .chr[data-c="${cid}"]`),c=CONVS.find(x=>x.conv_id===+cid);if(el&&c)el.outerHTML=chatRow(c)}
function typStop(cid,u){const m=TYP.get(+cid);if(!m||!m.has(u))return;clearTimeout(m.get(u));m.delete(u);if(!m.size)TYP.delete(+cid);chRowRedraw(cid)}
function listenTyping(){if(!ME||ME.offline)return;
 sb.channel('tp-'+ME.id,{config:{broadcast:{self:false}}}).on('broadcast',{event:'typ'},({payload:p})=>{if(!p||!p.u||!p.c)return;const cid=+p.c,c=CONVS.find(x=>x.conv_id===cid);
  if(!c||!(c.members||[]).includes(p.u)||S.openConv===cid)return;let m=TYP.get(cid);if(!m){m=new Map();TYP.set(cid,m)}const had=m.has(p.u);clearTimeout(m.get(p.u));m.set(p.u,setTimeout(()=>typStop(cid,p.u),5000));if(!had)chRowRedraw(cid)}).subscribe()}
/* a new message: the writer stops writing, and the open list takes it at once (the row comes to the top) */
let CHPING=0;
function chatListPing(r,actor){const cid=+(r&&r.conv);if(cid&&actor)typStop(cid,actor);if(!$('#chrows')||S.page||S.tab!=='chats')return;clearTimeout(CHPING);
 CHPING=setTimeout(async()=>{try{const c=await myChats();CONVS=c||[];await Promise.all([loadProfiles(CONVS.flatMap(x=>x.members||[])),loadChatGroups(CONVS)]);drawChatRows();const el=$(`#chrows .chr[data-c="${cid}"]`);if(el&&!RM()){el.classList.add('bump')}}catch(e){}},250)}

/* ---------- writing… inside the chat: a bubble with three dots, the writers' faces beside it ---------- */
function typBubble(st){const cb=$('#cb');if(!cb||CHAT!==st)return;const who=[...st.typing.keys()];let b=$('.typbub',cb);
 if(!who.length){if(b&&!b.classList.contains('out')){b.classList.add('out');setTimeout(()=>b.remove(),220)}return}
 const near=cb.scrollHeight-cb.scrollTop-cb.clientHeight<160;
 if(!b||b.classList.contains('out')){b?.remove();cb.insertAdjacentHTML('beforeend','<div class="typbub" aria-hidden="true"><span class="tbav"></span><span class="tbb"><i></i><i></i><i></i></span></div>');b=cb.lastElementChild}
 else if(b!==cb.lastElementChild)cb.appendChild(b);
 $('.tbav',b).innerHTML=who.slice(0,3).map(u=>avR(u,26)).join('');if(near)cb.scrollTop=1e6}

/* ---------- big emoji: a message of one to three emoji only is shown large, and it moves ---------- */
const JFX=[['beat','❤️ 🧡 💛 💚 💙 💜 🖤 🤍 🤎 💖 💗 💓 💞 💕 ❤️‍🔥 😍 🥰 😘 💘 💝 🫶'],['shake','😂 🤣 😆 😹 😅'],['flame','🔥 ⚡ 💥'],['pop','👍 👏 💪 🙌 🤝 ✌️ 👌 🤙 💯 ✅ 🆗'],
 ['party','🎉 🥳 🎊 🎂 🎁 🍾 🥂 🎈 🪅'],['drip','😢 😭 😿 🥲 💔'],['boom','😮 😱 🤯 😲 😳 🙀'],['rage','😡 🤬 😠 👿'],['wave','👋 🙋 🤗'],['float','😴 💤 🥱 😪 👻 🎈'],['twinkle','⭐ 🌟 ✨ 💫 🌠 🏆 🥇'],['spin','🤪 😵‍💫 🌀 🎲 ⚽ 🏀'],['pray','🙏 🤞']];
const JFXM=new Map();JFX.forEach(([k,l])=>l.split(' ').forEach(e=>JFXM.set(e,k)));
const jFx=e=>JFXM.get(e)||JFXM.get(String(e).replace(/️/g,''))||JFXM.get(String(e).replace(/[\u{1F3FB}-\u{1F3FF}]/gu,''))||'bounce';
const graphemes=s=>{try{return [...new Intl.Segmenter('ka',{granularity:'grapheme'}).segment(s)].map(x=>x.segment)}catch(e){return [...s]}};
function jumboHTML(b){b=String(b||'').trim();if(!b||b.length>48)return '';const seg=graphemes(b).filter(x=>x.trim());
 if(!seg.length||seg.length>3||!seg.every(x=>/\p{Extended_Pictographic}|[\u{1F1E6}-\u{1F1FF}]/u.test(x)))return '';
 return `<div class="jumbo n${seg.length}" data-a="jreplay" role="img" aria-label="${esc(b)}">${seg.map((e,i)=>`<span class="je" data-fx="${jFx(e)}" style="--i:${i}">${esc(e)}</span>`).join('')}</div>`}
A.jreplay=t=>{if(RM())return;const j=t.closest('.jumbo');if(!j)return;j.classList.remove('again');void j.offsetWidth;j.classList.add('again')};

/* ---------- files: PDF, Word, PowerPoint, text, up to 50 MB ---------- */
const FKIND={pdf:['PDF','#E5484D','application/pdf'],doc:['DOC','#2F6FEB','application/msword'],docx:['DOCX','#2F6FEB','application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
 ppt:['PPT','#E8590C','application/vnd.ms-powerpoint'],pptx:['PPTX','#E8590C','application/vnd.openxmlformats-officedocument.presentationml.presentation'],txt:['TXT','#636A7F','text/plain']};
const fSize=n=>{n=+n||0;return n>=1048576?(n/1048576).toFixed(n>=10485760?0:1)+' მბ':n>=1024?Math.round(n/1024)+' კბ':n+' ბ'};
function fileMsg(m,me){const d=m.media,ext=String(d.ext||String(d.name||'').split('.').pop()||'').toLowerCase(),k=FKIND[ext]||['ფაილი','#636A7F'],u=safeU(d.url);if(!u)return '';
 return `<a class="fmsg${me?' me':''}" href="${esc(u)}" target="_blank" rel="noopener" download="${esc(d.name||'')}"><span class="fico" style="--fc:${k[1]}"><i>${esc(k[0])}</i></span><span class="grow"><b>${esc(d.name||'ფაილი')}</b><small>${[fSize(d.size),k[0]].filter(Boolean).join(' · ')}</small></span><span class="fdl" aria-label="გადმოწერა">${ic('download')}</span></a>`}
A.chfile=async()=>{closeLayer();const st=CHAT;if(!st)return;const f=await pickFile('.pdf,.doc,.docx,.ppt,.pptx,.txt');if(!f)return;
 const ext=String(f.name||'').split('.').pop().toLowerCase();if(!FKIND[ext]){toast('ეს ფაილი არ გაიგზავნება. PDF, Word, PowerPoint ან TXT');return}
 if(f.size>50*1048576){toast('ფაილი ძალიან დიდია (მაქს. 50 მბ)');return}
 const blob=f.type===FKIND[ext][2]?f:new Blob([f],{type:FKIND[ext][2]});
 const up=upBar(st,'📎 '+f.name);try{const url=await uploadBlobP(blob,ext,p=>up.set(p));up.done();await st.send({kind:'file',media:{url,name:String(f.name).slice(0,180),size:f.size,ext}})}catch(e){up.done();toast(errMsg(e))}};
/* a thin bar over the writing line while something goes up */
function upBar(st,label){const f=$('#chf');let b=null;if(f){f.insertAdjacentHTML('afterbegin',`<div class="upbar"><span class="grow">${esc(label)}</span><b>0%</b><i style="--p:0"></i></div>`);b=f.firstElementChild}
 return {set:p=>{if(!b)return;$('b',b).textContent=Math.round(p*100)+'%';$('i',b).style.setProperty('--p',p)},done:()=>{if(b){b.classList.add('out');setTimeout(()=>b.remove(),250)}}}}

/* ---------- videos ---------- */
function vidMsg(m,me){const d=m.media,u=safeU(d.url);if(!u)return '';const w=+d.w||16,h=+d.h||9,ar=Math.max(.56,Math.min(1.78,w/h));
 return `<div class="bubble img vid${me?' me':''}"><video src="${esc(u)}"${safeU(d.poster)?` poster="${esc(d.poster)}"`:''} preload="${safeU(d.poster)?'none':'metadata'}" controls playsinline style="aspect-ratio:${ar}"></video>${d.d?`<span class="vdur">${vClock(d.d)}</span>`:''}</div>`}
A.chvid=async()=>{closeLayer();const st=CHAT;if(!st)return;const v=await pickVideo({title:'ვიდეო ჩატში'});if(!v)return;
 if(v.size>50*1048576){toast('ვიდეო ძალიან დიდია (მაქს. 50 მბ). აირჩიე უფრო მოკლე');return}
 const up=upBar(st,'🎬 ვიდეო');try{const m=await uploadMedia(v,'video',p=>up.set(p));up.done();await st.send({kind:'video',body:'🎬 ვიდეო',media:{url:m.url,poster:m.poster||undefined,w:m.w,h:m.h,d:m.d}})}catch(e){up.done();toast(errMsg(e))}};

/* ---------- polls ---------- */
function pollNeed(st,id){if(!st)return;st.pollQ=st.pollQ||new Set();st.pollQ.add(id);clearTimeout(st.pollT);st.pollT=setTimeout(()=>pollLoad(st,[...st.pollQ]),60)}
async function pollLoad(st,ids){if(!ids.length)return;st.pollQ&&ids.forEach(i=>st.pollQ.delete(i));st.polls=st.polls||new Map();ids.forEach(i=>{if(!st.polls.has(i))st.polls.set(i,new Map())});
 try{const r=await q(sb.from('chat_poll_votes').select('message_id,user_id,opt').in('message_id',ids));if(CHAT!==st)return;r.forEach(v=>st.polls.get(v.message_id)?.set(v.user_id,v.opt));await loadProfiles(r.map(v=>v.user_id))}catch(e){}
 ids.forEach(i=>redrawMsg(i))}
function pollMsg(m,me){const st=CHAT,p=m.media.poll,opts=Array.isArray(p.opts)?p.opts:[];if(!st)return '';
 if(!st.polls||!st.polls.has(m.id))pollNeed(st,m.id);const v=st.polls?.get(m.id)||new Map(),tot=v.size,mine=v.get(ME.id),cnt=opts.map((_,i)=>[...v.values()].filter(x=>x===i).length),top=Math.max(0,...cnt);
 return `<div class="cpoll${me?' me':''}" data-pid="${m.id}"><span class="cpl">${ic('poll')}გამოკითხვა</span><b class="cpq">${esc(p.q)}</b><div class="cpo">${opts.map((o,i)=>{const pc=tot?Math.round(cnt[i]/tot*100):0,who=[...v.entries()].filter(([,x])=>x===i).slice(0,3).map(([u])=>u);
  return `<button class="cpb${mine===i?' mine':''}${tot&&cnt[i]===top&&top>0?' lead':''}" data-a="cpvote" data-mid="${m.id}" data-i="${i}" style="--pc:${pc}%"><span class="cpc">${mine===i?ic('check'):''}</span><span class="grow">${esc(o)}</span>${who.length?`<span class="cpw">${who.map(u=>avR(u,18)).join('')}</span>`:''}<em>${tot?pc+'%':''}</em></button>`}).join('')}</div><small class="cpn">${tot?tot+' ხმა':'ჯერ არავის უპასუხია'}${mine==null?' · აირჩიე პასუხი':' · შეცვლა შეგიძლია'}</small></div>`}
A.cpvote=async t=>{const st=CHAT,id=+t.dataset.mid,i=+t.dataset.i;if(!st)return;st.polls=st.polls||new Map();const v=st.polls.get(id)||new Map();st.polls.set(id,v);const was=v.get(ME.id);
 if(was===i)v.delete(ME.id);else v.set(ME.id,i);redrawMsg(id);try{navigator.vibrate&&navigator.vibrate(8)}catch(e){}
 try{if(was===i)await q(sb.from('chat_poll_votes').delete().eq('message_id',id).eq('user_id',ME.id));else if(was!=null)await q(sb.from('chat_poll_votes').update({opt:i}).eq('message_id',id).eq('user_id',ME.id));else await q(sb.from('chat_poll_votes').insert({message_id:id,user_id:ME.id,opt:i}))}
 catch(e){if(was==null)v.delete(ME.id);else v.set(ME.id,was);redrawMsg(id);toast(errMsg(e))}};
A.chpoll=()=>{closeLayer();if(!CHAT)return;const row=(n,v='')=>`<label class="cpfo"><input class="field" maxlength="80" placeholder="პასუხი ${n}" value="${esc(v)}"></label>`;
 layer(lhead('გამოკითხვა')+`<div class="ph-body cpform"><label class="fld">კითხვა<input class="field" id="cp_q" maxlength="200" placeholder="მაგ.: როდის ვიმეცადინოთ ერთად?"></label><div id="cp_os">${row(1)}${row(2)}</div><button class="btn ghost sm" id="cp_add" type="button">${ic('plus')}პასუხის დამატება</button><p class="hint">თითო ადამიანი ერთ პასუხს ირჩევს და მერე შეცვლაც შეუძლია. 2–10 პასუხი.</p><button class="btn wide" id="cp_ok" type="button">${ic('send')}გაგზავნა</button></div>`);
 const os=$('#cp_os');$('#cp_add').onclick=()=>{const n=$$('input',os).length;if(n>=10){toast('მაქსიმუმ 10 პასუხი');return}os.insertAdjacentHTML('beforeend',row(n+1));$$('input',os).pop().focus()};$('#cp_q').focus();
 $('#cp_ok').onclick=async()=>{const qq=$('#cp_q').value.trim(),opts=$$('input',os).map(i=>i.value.trim()).filter(Boolean);if(!qq){toast('დაწერე კითხვა');return}if(opts.length<2){toast('მინიმუმ 2 პასუხი');return}
  const st=CHAT;if(!st)return;$('#cp_ok').disabled=true;closeLayer();setTimeout(()=>st.send({kind:'poll',body:qq,media:{poll:{q:qq,opts}}}),60)}};

/* ---------- a lesson or an exam as a card; the one who gets it can put it in their own list ---------- */
const KD=['ორშაბათი','სამშაბათი','ოთხშაბათი','ხუთშაბათი','პარასკევი','შაბათი','კვირა'];
function studyMsg(s,me){if(!s||typeof s!=='object')return '';const dl=s.t==='deadline',k=dl&&typeof dkOf==='function'?dkOf(s.kind):null,when=dl&&typeof dueTxt==='function'&&s.due_at?dueTxt(s.due_at):null;
 const sub=dl?[k?k[1]:'ვადა',s.subject,s.due_at?fdate(s.due_at):''].filter(Boolean):[KD[(+s.day||1)-1],`${String(s.starts||'').slice(0,5)}–${String(s.ends||'').slice(0,5)}`,s.place,s.teacher].filter(Boolean);
 return `<div class="stcard${me?' me':''}"><span class="stk">${dl?(k?k[2]:'📝'):'📚'}</span><span class="grow"><small class="stl">${dl?'გამოცდა / დავალება':'ლექცია'}</small><b>${esc(s.title||'')}</b><span class="sts">${sub.map(esc).join(' · ')}</span>${when?`<em class="stw ${when[1]}">${esc(when[0])}</em>`:''}</span>${me?'':`<button class="btn sm ghost stadd" data-a="stadd" data-s="${esc(JSON.stringify(s))}">${ic('plus')}ჩემთან დამატება</button>`}</div>`}
A.stadd=async t=>{let s;try{s=JSON.parse(t.dataset.s)}catch(e){return}t.disabled=true;
 try{if(s.t==='deadline'){await kuList('deadlines');await kuPut('deadlines',{title:String(s.title||'').slice(0,120),kind:s.kind||'task',subject:s.subject||'',due_at:s.due_at});toast('დაემატა შენს ვადებში ✓')}
  else{await kuList('lessons');await kuPut('lessons',{title:String(s.title||'').slice(0,120),kind:s.kind||'lecture',day:+s.day||1,starts:s.starts,ends:s.ends,place:s.place||'',teacher:s.teacher||'',weeks:s.weeks||'all',hue:+s.hue||250});toast('დაემატა შენს ცხრილში ✓')}
  t.innerHTML=ic('check')+'დამატებულია'}catch(e){t.disabled=false;toast(errMsg(e))}};
A.chstudy=async()=>{closeLayer();if(!CHAT)return;let L=[],D=[],done=new Set();try{[L,D]=await Promise.all([kuList('lessons'),kuList('deadlines')]);done=await kuDone()}catch(e){}
 const now=Date.now(),up=D.filter(x=>!done.has(x.id)&&new Date(x.due_at)>now-864e5).sort((a,b)=>new Date(a.due_at)-new Date(b.due_at)).slice(0,10);
 const seen=new Set(),les=L.slice().sort((a,b)=>(+a.day-+b.day)||String(a.starts).localeCompare(String(b.starts))).filter(l=>{const k=l.title+'|'+l.day+'|'+l.starts;if(seen.has(k))return false;seen.add(k);return true}).slice(0,14);
 window.__chs={up,les};
 layer(lhead('ლექცია ან გამოცდა')+`<div class="ph-body chstudy">${up.length?`<h4>გამოცდები და დავალებები</h4>${up.map((x,i)=>{const k=typeof dkOf==='function'?dkOf(x.kind):['','','📝'],w=dueTxt(x.due_at);return `<button class="row" data-a="chstsend" data-t="d" data-i="${i}"><span class="stk sm">${k[2]}</span><span class="grow"><b>${esc(x.title)}</b><span class="sub">${esc([k[1],x.subject].filter(Boolean).join(' · '))}</span></span><em class="stw ${w[1]}">${esc(w[0])}</em></button>`}).join('')}`:''}
  ${les.length?`<h4>ლექციები</h4>${les.map((l,i)=>`<button class="row" data-a="chstsend" data-t="l" data-i="${i}"><span class="stk sm">📚</span><span class="grow"><b>${esc(l.title)}</b><span class="sub">${esc([KD[(+l.day||1)-1],String(l.starts).slice(0,5)+'–'+String(l.ends).slice(0,5),l.place].filter(Boolean).join(' · '))}</span></span></button>`).join('')}`:''}
  ${!up.length&&!les.length?empty('ჯერ არაფერია','დაამატე ლექციები და გამოცდები „სწავლაში“ და აქედან გაუზიარებ.',`<button class="btn" data-a="page" data-p="schedule">ლექციების ცხრილი</button>`):''}</div>`)};
A.chstsend=t=>{const st=CHAT,d=window.__chs;if(!st||!d)return;const i=+t.dataset.i;closeLayer();
 if(t.dataset.t==='d'){const x=d.up[i];if(!x)return;const s={t:'deadline',title:x.title,kind:x.kind,subject:x.subject||'',due_at:x.due_at};setTimeout(()=>st.send({body:`📝 ${x.title} · ${fdate(x.due_at)}`,media:{study:s}}),60)}
 else{const l=d.les[i];if(!l)return;const s={t:'lesson',title:l.title,kind:l.kind,day:l.day,starts:l.starts,ends:l.ends,place:l.place||'',teacher:l.teacher||'',weeks:l.weeks||'all',hue:l.hue};setTimeout(()=>st.send({body:`📚 ${l.title} · ${KD[(+l.day||1)-1]} ${String(l.starts).slice(0,5)}`,media:{study:s}}),60)}};

/* ---------- @mentions in a group chat: "@" lists the members, the chosen name goes in, and they hear of it even when the
   chat is muted ---------- */
function mentPick(st,v){if(!st||!st.conv.is_group)return [];return (st.conv.members||[]).filter(u=>{const n=pname(u);return n&&v.includes('@'+n)}).slice(0,20)}
function mentMark(m,html){const l=Array.isArray(m.media?.mentions)?m.media.mentions:[];if(!l.length)return html;let h=html;
 l.forEach(u=>{const n=esc('@'+(u===ME.id?ME.name:pname(u)));if(n.length>1)h=h.split(n).join(`<b class="ment${u===ME.id?' me':''}">${n}</b>`)});return h}
function mentWire(st){const inp=$('#cin'),f=$('#chf');if(!inp||!f||!st.conv.is_group)return;let pop=null;
 const close=()=>{pop?.remove();pop=null};
 const show=()=>{const pos=inp.selectionStart||inp.value.length,before=inp.value.slice(0,pos),m=before.match(/(^|\s)@([^\s@]{0,20})$/);if(!m){close();return}
  const w=m[2].toLowerCase(),list=(st.conv.members||[]).filter(u=>String(pname(u)).toLowerCase().split(' ').some(x=>x.startsWith(w))||String(pname(u)).toLowerCase().startsWith(w)).slice(0,6);if(!list.length){close();return}
  if(!pop){f.insertAdjacentHTML('afterbegin','<div class="mentpop" role="listbox" aria-label="მონიშვნა"></div>');pop=f.firstElementChild}
  pop.innerHTML=list.map(u=>`<button type="button" role="option" data-u="${u}">${avR(u,28)}<b>${esc(pname(u))}</b></button>`).join('');
  $$('button',pop).forEach(b=>b.onmousedown=b.ontouchstart=e=>{e.preventDefault();const n=pname(b.dataset.u),p2=inp.selectionStart||inp.value.length,bf=inp.value.slice(0,p2).replace(/@([^\s@]{0,20})$/,'@'+n+' ');inp.value=bf+inp.value.slice(p2);inp.setSelectionRange(bf.length,bf.length);close();inp.dispatchEvent(new Event('input'))})};
 inp.addEventListener('input',show);inp.addEventListener('blur',()=>setTimeout(close,150));inp.addEventListener('keydown',e=>{if(e.key==='Escape')close()})}

/* ---------- a class or course chat: its next exam or task over the messages ---------- */
async function dueBar(st){const g=GCH.get(st.cid);if(!g)return;try{const r=await q(sb.from('deadlines').select('id,title,kind,subject,due_at').eq('group_id',g.id).gt('due_at',new Date().toISOString()).order('due_at').limit(1));
 if(CHAT!==st||!r.length)return;const x=r[0],k=typeof dkOf==='function'?dkOf(x.kind):['','','📝'],w=dueTxt(x.due_at);
 $('#pinb')?.insertAdjacentHTML('afterend',`<button class="chdue" data-a="page" data-p="exams"><span class="stk sm">${k[2]}</span><span class="grow"><small>შემდეგი ვადა</small><b>${esc(x.title)}${x.subject?` <i>· ${esc(x.subject)}</i>`:''}</b></span><em class="stw ${w[1]}">${esc(w[0])}</em></button>`)}catch(e){}}

/* ---------- when a chat opens ---------- */
function chatxOpen(st){mentWire(st);dueBar(st);
 st.xch=sb.channel('cpv-'+st.cid).on('postgres_changes',{event:'*',schema:'public',table:'chat_poll_votes',filter:'conv_id=eq.'+st.cid},async pl=>{if(CHAT!==st)return;const n=pl.new&&pl.new.message_id?pl.new:null,o=pl.old||{},id=(n||o).message_id;if(!id)return;
  st.polls=st.polls||new Map();const v=st.polls.get(id)||new Map();st.polls.set(id,v);if(pl.eventType==='DELETE'){if(o.user_id&&o.user_id!==ME.id)v.delete(o.user_id)}else if(n.user_id!==ME.id){await loadProfiles([n.user_id]);v.set(n.user_id,n.opt)}redrawMsg(id)}).subscribe()}

/* ---------- a search over every message (two letters or more), under the matching chats ---------- */
function chSearchAll(){clearTimeout(CHQ.tm);const w=CHQ.q.trim();if(w.length<2){if(CHQ.hits){CHQ.hits=null;drawChatRows()}return}
 CHQ.tm=setTimeout(async()=>{try{const r=await rpc('search_messages',{p_q:w,p_limit:40});if(CHQ.q.trim()!==w)return;CHQ.hits=r||[];await loadProfiles(CHQ.hits.map(x=>x.sender));drawChatRows()}catch(e){}},320)}
function chHitsHTML(){const h=CHQ.hits,w=CHQ.q.trim();if(!h||w.length<2)return '';if(!h.length)return `<h4 class="chhh">შეტყობინებები</h4><p class="frnone">შეტყობინებებში ვერაფერი ვიპოვე</p>`;
 const mark=s=>{const t=String(s||''),i=t.toLowerCase().indexOf(w.toLowerCase());if(i<0)return esc(t.slice(0,90));const a=Math.max(0,i-28);return (a?'…':'')+esc(t.slice(a,i))+'<mark>'+esc(t.slice(i,i+w.length))+'</mark>'+esc(t.slice(i+w.length,i+w.length+60))};
 return `<h4 class="chhh">შეტყობინებები · ${h.length}</h4>`+h.map(x=>{const c=CONVS.find(y=>y.conv_id===x.conv_id),t=c?chTitle(c):'მიმოწერა';
  return `<button class="chr chhit" data-a="chhit" data-c="${x.conv_id}" data-mid="${x.id}">${avR(x.sender,46)}<span class="chrt"><span class="chr1"><b>${esc(t)}</b><small>${ago(x.created_at)}</small></span><span class="chr2"><span>${x.sender===ME.id?'შენ: ':c&&c.is_group?esc(String(pname(x.sender)).split(' ')[0])+': ':''}${mark(x.body)}</span></span></span></button>`}).join('')}
A.chhit=async t=>{const cid=+t.dataset.c,mid=+t.dataset.mid;await openChat(cid);setTimeout(()=>{if(CHAT&&CHAT.cid===cid)jumpTo(mid)},350)};

/* ---------- a photo for a group chat (a group's own chat wears the group's) ---------- */
A.gcphoto=async t=>{const cid=+t.dataset.c;closeSheet();const b=await pickImage({max:1080});if(!b)return;
 try{toast('იტვირთება…');const m=await uploadMedia(b,'image');await q(sb.from('conversations').update({photo_url:safeU(m.md)||m.url}).eq('id',cid));CONVS=await myChats();toast('ფოტო შეიცვალა');openChat(cid)}catch(e){toast(errMsg(e))}};
