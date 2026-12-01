/* languages: seven courses inside Peera (English, German, Russian, French, Spanish, Italian, Turkish). The built-in
   lessons come with the site (/data/langs/<code>.json, built from data/langs/*.txt), the admin adds more (lang_lessons).
   Each lesson: its words and phrases with a Georgian reading and translation, read aloud; a note on grammar; then ten
   exercises (choose the meaning, choose the word, listen and choose, write it, match the pairs). Every lesson is open.
   A finished lesson gives XP and moves the day's streak (lang_done); the week's learners among friends (lang_board).
   The app keeps the same (lib/langs/langs.dart). */
const LGLANGS=[['en','ინგლისური','🇬🇧','#2563EB'],['de','გერმანული','🇩🇪','#D97706'],['ru','რუსული','🇷🇺','#DC2626'],['fr','ფრანგული','🇫🇷','#4F46E5'],['es','ესპანური','🇪🇸','#E11D48'],['it','იტალიური','🇮🇹','#059669'],['tr','თურქული','🇹🇷','#B91C1C']];
const LG={c:{},prog:{},stats:null,cur:store.get('lang.cur','')};
const lgInfo=code=>LGLANGS.find(l=>l[0]===code)||LGLANGS[0];
async function lgCourse(code){if(LG.c[code])return LG.c[code];const r=await fetch(`/data/langs/${code}.json?v=1`);if(!r.ok)throw new Error('ვერ ჩაიტვირთა');const c=await r.json();
 let extra=[];try{extra=await q(sb.from('lang_lessons').select('id,level,ord,title,grammar,items,hidden').eq('lang',code).order('level').order('ord'))}catch(e){}
 c.lessons=[...c.lessons,...(extra||[]).filter(x=>!x.hidden||isStaff()).map(x=>({key:'db-'+x.id,id:x.id,level:x.level,title:x.title,grammar:x.grammar||'',items:Array.isArray(x.items)?x.items:[],hidden:x.hidden,ord:x.ord}))];return LG.c[code]=c}
async function lgMine(){const[p,s]=await Promise.all([q(sb.from('lang_progress').select('lesson,lang,best,times').eq('user_id',ME.id)).catch(()=>[]),q(sb.from('lang_stats').select('xp,week_xp,week_start,streak,best_streak,last_day,langs').eq('user_id',ME.id).maybeSingle()).catch(()=>null)]);
 LG.prog=Object.fromEntries((p||[]).map(x=>[x.lesson,x]));LG.stats=s}
/* the streak counts only if the last day was today or yesterday */
function lgStreak(){const s=LG.stats;if(!s||!s.last_day)return 0;const d=new Date(new Date().toLocaleString('en-US',{timeZone:'Asia/Tbilisi'}));const t=d.toISOString().slice(0,10),y=new Date(d-864e5).toISOString().slice(0,10);return s.last_day===t||s.last_day===y?s.streak:0}
const lgDoneToday=()=>{const s=LG.stats;if(!s)return false;const d=new Date(new Date().toLocaleString('en-US',{timeZone:'Asia/Tbilisi'}));return s.last_day===d.toISOString().slice(0,10)};
/* reading aloud in the language's own voice */
function lgSay(text,code){const s=window.speechSynthesis;if(!s||!window.SpeechSynthesisUtterance)return;try{s.cancel();const c=LG.c[code],u=new SpeechSynthesisUtterance(text),lang=(c&&c.voice)||code;u.lang=lang;u.rate=.9;
 const v=s.getVoices().find(v=>v.lang===lang)||s.getVoices().find(v=>v.lang&&v.lang.slice(0,2)===code);if(v)u.voice=v;s.speak(u)}catch(e){}}
try{window.speechSynthesis&&window.speechSynthesis.getVoices()}catch(e){}
PG.langs={r(code){if(code&&LGLANGS.some(l=>l[0]===code)){LG.cur=code;store.set('lang.cur',code)}
 view.innerHTML=pgHead('ენები',isStaff()?`<button class="btn sm" data-a="lgnew">${ic('plus')}გაკვეთილი</button>`:'')+`<div class="lgpage" id="lgp">${skel(3)}</div>`;
 lgMine().then(()=>lgDraw()).catch(e=>{const el=$('#lgp');if(el)el.innerHTML=empty('ვერ ჩაიტვირთა',errMsg(e))})}};
async function lgDraw(){const el=$('#lgp');if(!el)return;
 const st=LG.stats||{},streak=lgStreak(),today=lgDoneToday();
 const top=`<section class="lgstats"><div class="lgst ${today?'on':''}"><b>🔥 ${streak}</b><small>დღის სერია</small></div><div class="lgst"><b>⭐ ${nf(st.xp||0)}</b><small>XP სულ</small></div><div class="lgst"><b>📅 ${nf(st.week_start&&lgWeekNow(st.week_start)?st.week_xp||0:0)}</b><small>ამ კვირაში</small></div></section>`;
 const pick=`<div class="lgpick" role="tablist" aria-label="ენა">${LGLANGS.map(([c,n,f])=>`<button data-a="lgpick" data-c="${c}" aria-pressed="${LG.cur===c}" aria-label="${n}"><span>${f}</span><small>${n}</small></button>`).join('')}</div>`;
 if(!LG.cur){el.innerHTML=`<section class="lghero"><h2>რომელი ენა ვისწავლოთ?</h2><p>აირჩიე ენა. ყოველ სიტყვას ქართული წარმოთქმა და თარგმანი აქვს, ხმამაღლაც წაგიკითხავს. დღეში 5 წუთიც კი საკმარისია.</p></section>${top}<div class="lggrid">${LGLANGS.map(([c,n,f,col])=>`<button class="lgcard" data-a="lgpick" data-c="${c}" style="--lc:${col}"><span class="lgflag">${f}</span><b>${n}</b><small>${LG.c[c]?LG.c[c].lessons.length+' გაკვეთილი':'A1-დან'}</small></button>`).join('')}</div>`;return}
 el.innerHTML=top+pick+skel(2);let c;try{c=await lgCourse(LG.cur)}catch(e){el.innerHTML=top+pick+empty('ვერ ჩაიტვირთა',errMsg(e));return}if(!$('#lgp'))return;
 const[,name,flag,col]=lgInfo(LG.cur),done=c.lessons.filter(l=>LG.prog[l.key]).length,words=c.lessons.reduce((s,l)=>s+l.items.length,0),next=c.lessons.find(l=>!LG.prog[l.key])||c.lessons[0];
 const lv=[...new Set(c.lessons.map(l=>l.level))];
 el.innerHTML=top+pick+`<section class="lgcourse" style="--lc:${col}"><div class="lgch"><span class="lgflag">${flag}</span><div class="grow"><b>${name}</b><small>${done}/${c.lessons.length} გაკვეთილი · ${words} სიტყვა და ფრაზა</small></div></div><i class="lgbar"><u style="width:${c.lessons.length?Math.round(done*100/c.lessons.length):0}%"></u></i>
  <div class="lgacts"><button class="btn lgmain" data-a="page" data-p="lesson" data-arg="${next.key}">${ic('play')}${done?'გაგრძელება':'დაწყება'}: ${esc(next.title)}</button>${done?`<button class="btn ghost" data-a="page" data-p="lesson" data-arg="review-${LG.cur}">${ic('rotate')}გამეორება</button>`:''}<button class="btn ghost" data-a="lgdict">${ic('book')}ლექსიკონი</button></div></section>
  ${lv.map(L=>`<h3 class="lglevel">${L}</h3><div class="lgpath" style="--lc:${col}">${c.lessons.filter(l=>l.level===L).map((l,i)=>{const p=LG.prog[l.key];return `<button class="lgnode ${p?'done':''} ${l.key===next.key&&!p?'next':''}" data-a="page" data-p="lesson" data-arg="${l.key}" style="--x:${[0,1,2,1][i%4]}"><span class="lgdot">${p?(p.best>=90?'👑':'✓'):i+1}</span><b>${esc(l.title)}</b><small>${p?`საუკეთესო ${p.best}%`:`${l.items.length} სიტყვა და ფრაზა`}${l.hidden?' · დამალულია':''}</small>${isStaff()&&l.id?`<span class="lged" data-a="lgedit" data-id="${l.id}" role="button" aria-label="რედაქტირება">${ic('edit')}</span>`:''}</button>`}).join('')}</div>`).join('')}
  <section class="lgboard" id="lgboard"></section>`;
 lgBoard()}
const lgWeekNow=ws=>{const d=new Date(new Date().toLocaleString('en-US',{timeZone:'Asia/Tbilisi'}));const m=new Date(d);m.setDate(d.getDate()-((d.getDay()+6)%7));return ws===m.toISOString().slice(0,10)};
async function lgBoard(){const el=$('#lgboard');if(!el)return;let r=[];try{r=await rpc('lang_board')||[]}catch(e){}if(!el.isConnected)return;r=r.filter(x=>x.week_xp>0||x.user_id===ME.id);if(!r.length){el.innerHTML='';return}
 await loadProfiles(r.map(x=>x.user_id));el.innerHTML=`<h3 class="sec2">ამ კვირის ლიდერები მეგობრებში</h3><div class="list">${r.map((x,i)=>`<button class="row ${x.user_id===ME.id?'me':''}" data-a="user" data-u="${x.user_id}"><span class="lgrank">${i<3?['🥇','🥈','🥉'][i]:i+1}</span>${avR(x.user_id,38)}<span class="grow"><b>${esc(pname(x.user_id))}</b><span class="sub">🔥 ${x.streak||0}</span></span><b class="lgxp">${nf(x.week_xp||0)} XP</b></button>`).join('')}</div>`}
A.lgpick=t=>{LG.cur=t.dataset.c;store.set('lang.cur',LG.cur);lgDraw()};
A.lgdict=async()=>{const c=await lgCourse(LG.cur),[,name,flag]=lgInfo(LG.cur);const all=c.lessons.flatMap(l=>l.items.map(x=>({...x,l:l.title,done:!!LG.prog[l.key]})));
 sheet(lpgHead(`${flag} ლექსიკონი`)+`<div class="ph-body"><input class="field" id="lgdq" type="search" placeholder="მოძებნე სიტყვა ან თარგმანი" aria-label="ძებნა"><div class="list lgdict" id="lgdl"></div></div>`,'fpk');
 const draw=()=>{const v=$('#lgdq').value.trim().toLowerCase();const r=all.filter(x=>!v||[x.t,x.ph,x.tr].some(s=>s.toLowerCase().includes(v)));$('#lgdl').innerHTML=r.map(x=>`<button class="row" data-a="lgsay" data-t="${esc(x.t)}"><span class="grow"><b>${esc(x.t)}</b><span class="sub">[${esc(x.ph)}] · ${esc(x.l)}</span></span><span class="lgtr">${esc(x.tr)}</span>${ic('speaker')}</button>`).join('')||empty('ვერაფერი მოიძებნა')};
 $('#lgdq').oninput=draw;draw()};
A.lgsay=t=>lgSay(t.dataset.t,t.dataset.c||LG.cur);
/* ---- a lesson: learn the cards, then ten exercises, then the result ---- */
const LS={};
PG.lesson={r(key){view.innerHTML=pgHead('გაკვეთილი')+`<div class="lsn" id="lsn">${skel(2)}</div>`;(async()=>{try{
 const rev=/^review-/.test(key),code=rev?key.slice(7):key.startsWith('db-')?null:key.split('-')[0];let c,l;
 if(code){c=await lgCourse(code)}else{for(const[cc]of LGLANGS){const cs=await lgCourse(cc);if(cs.lessons.some(x=>x.key===key)){c=cs;break}}}
 if(!c)throw new Error('გაკვეთილი ვერ მოიძებნა');if(!Object.keys(LG.prog).length)await lgMine().catch(()=>{});
 if(rev){const pool=c.lessons.filter(x=>LG.prog[x.key]).flatMap(x=>x.items);l={key,title:'გამეორება',grammar:'',items:lgShuf(pool.length?pool:c.lessons[0].items).slice(0,12),review:1}}
 else l=c.lessons.find(x=>x.key===key);if(!l)throw new Error('გაკვეთილი ვერ მოიძებნა');
 Object.assign(LS,{c,l,code:c.code,step:rev?'quiz':'learn',i:0,qs:[],qi:0,right:0,res:null});$('.pghead h2').textContent=l.title;if(rev)LS.qs=lgQuiz(l.items,c);lsDraw()}catch(e){const el=$('#lsn');if(el)el.innerHTML=empty('ვერ ჩაიტვირთა',errMsg(e))}})()}};
const lgShuf=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
/* ten exercises from the lesson's words: meaning, word, listening, writing, and one round of pairs */
function lgQuiz(items,c){const all=c.lessons.flatMap(l=>l.items),wrong=(x,k)=>lgShuf(all.filter(y=>y[k]!==x[k]&&y.k===x.k)).slice(0,3).map(y=>y[k]);const qs=[],pool=lgShuf(items);
 pool.forEach((x,i)=>{const t=['mean','word','listen','write'][i%4];if(t==='write'&&x.t.length>22){qs.push({t:'mean',x,opts:lgShuf([x.tr,...wrong(x,'tr')])});return}
  qs.push(t==='mean'?{t,x,opts:lgShuf([x.tr,...wrong(x,'tr')])}:t==='word'?{t,x,opts:lgShuf([x.t,...wrong(x,'t')])}:t==='listen'?{t,x,opts:lgShuf([x.tr,...wrong(x,'tr')])}:{t,x})});
 const out=qs.slice(0,9),pairs=lgShuf(items.filter(x=>x.k==='w')).slice(0,4);if(pairs.length>=3)out.splice(Math.min(4,out.length),0,{t:'pairs',pairs});return out.slice(0,10)}
const lgNorm=s=>String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[.,!?¿¡'’"«»]/g,'').replace(/\s+/g,' ').trim().replace(/^(the|der|die|das|le|la|les|l|el|los|las|il|lo|gli|i) /,'');
function lsDraw(){const el=$('#lsn');if(!el)return;const{l,c}=LS,[,,flag,col]=lgInfo(LS.code);el.style.setProperty('--lc',col);
 const total=LS.step==='learn'?l.items.length+(l.grammar?1:0):LS.qs.length,at=LS.step==='learn'?LS.i:LS.qi,pct=LS.step==='done'?100:Math.round(at*100/Math.max(1,total))/(LS.step==='learn'?2:1)+(LS.step==='quiz'&&!l.review?50:0);
 const bar=`<i class="lgbar lsbar"><u style="width:${Math.min(100,pct)}%"></u></i>`;
 if(LS.step==='learn'){const g=l.grammar&&LS.i===0,k=LS.i-(l.grammar?1:0),x=l.items[k];
  el.innerHTML=bar+(g?`<section class="lscard lsgram"><span class="lstag">📘 გრამატიკა</span><p>${esc(l.grammar)}</p></section>`:`<section class="lscard"><span class="lstag">${x.k==='p'?'💬 ფრაზა':'🔤 სიტყვა'} · ${k+1}/${l.items.length}</span><button class="lsword" data-a="lgsay" data-t="${esc(x.t)}" data-c="${LS.code}"><b>${esc(x.t)}</b>${ic('speaker')}</button><p class="lsph">[${esc(x.ph)}]</p><p class="lstr">${esc(x.tr)}</p></section>`)
   +`<div class="lsfoot">${LS.i>0?`<button class="btn ghost" data-a="lsprev">${ic('back')}უკან</button>`:''}<span class="sp"></span><button class="btn lgmain" data-a="lsnext">${LS.i>=total-1?'სავარჯიშოები':'შემდეგი'}${ic('chev')}</button></div>`;
  if(!g&&x)setTimeout(()=>lgSay(x.t,LS.code),250);return}
 if(LS.step==='quiz'){const q=LS.qs[LS.qi];const head=t=>`<p class="lsq">${t}</p>`;let body='';
  if(q.t==='mean')body=head('რას ნიშნავს?')+`<button class="lsword sm" data-a="lgsay" data-t="${esc(q.x.t)}" data-c="${LS.code}"><b>${esc(q.x.t)}</b>${ic('speaker')}</button><p class="lsph">[${esc(q.x.ph)}]</p>`+lsOpts(q.opts);
  else if(q.t==='word')body=head(`როგორ იქნება ${lgInfo(LS.code)[1]}ად?`)+`<p class="lsbig">„${esc(q.x.tr)}“</p>`+lsOpts(q.opts);
  else if(q.t==='listen'){body=head('მოისმინე და აირჩიე')+`<button class="lslisten" data-a="lgsay" data-t="${esc(q.x.t)}" data-c="${LS.code}" aria-label="მოსმენა">${ic('speaker')}</button>`+lsOpts(q.opts);setTimeout(()=>lgSay(q.x.t,LS.code),300)}
  else if(q.t==='write')body=head('დაწერე '+lgInfo(LS.code)[1]+'ად')+`<p class="lsbig">„${esc(q.x.tr)}“</p><p class="lsph">მინიშნება: [${esc(q.x.ph)}]</p><form id="lsw" class="lswf"><input class="field" id="lswi" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="ჩაწერე აქ" aria-label="პასუხი"><button class="btn lgmain">შემოწმება</button></form>`;
  else if(q.t==='pairs'){const L=lgShuf(q.pairs),R=lgShuf(q.pairs);q.left=q.left||L;q.right=q.right||R;q.ok=q.ok||new Set();
   body=head('შეაერთე წყვილები')+`<div class="lspairs"><div>${q.left.map((x,i)=>`<button data-a="lspair" data-s="l" data-i="${q.pairs.indexOf(x)}" class="${q.ok.has(q.pairs.indexOf(x))?'ok':''}">${esc(x.t)}</button>`).join('')}</div><div>${q.right.map(x=>`<button data-a="lspair" data-s="r" data-i="${q.pairs.indexOf(x)}" class="${q.ok.has(q.pairs.indexOf(x))?'ok':''}">${esc(x.tr)}</button>`).join('')}</div></div>`}
  el.innerHTML=bar+`<section class="lscard quiz">${body}</section><div class="lsfb" id="lsfb"></div>`;
  const f=$('#lsw');if(f){$('#lswi').focus();f.onsubmit=e=>{e.preventDefault();const v=$('#lswi').value;if(!v.trim())return;lsAnswer(lgNorm(v)===lgNorm(q.x.t),q.x)}}return}
 if(LS.step==='done'){const r=LS.res||{},sc=Math.round(LS.right*100/Math.max(1,LS.qs.length)),next=c.lessons[c.lessons.findIndex(x=>x.key===l.key)+1];
  el.innerHTML=bar+`<section class="lsdone"><div class="lsconf">${sc>=90?'🏆':sc>=60?'🎉':'💪'}</div><h2>${sc>=90?'შესანიშნავია!':sc>=60?'კარგია!':'კიდევ ერთხელ სცადე!'}</h2><p>${LS.right}/${LS.qs.length} სწორი · ${sc}%</p>
   <div class="lgstats"><div class="lgst on"><b>+${r.gain||0} XP</b><small>მიღებული</small></div><div class="lgst on"><b>🔥 ${r.streak||lgStreak()}</b><small>დღის სერია</small></div><div class="lgst"><b>⭐ ${nf(r.xp||0)}</b><small>სულ</small></div></div>
   <div class="lsfoot col">${next&&!l.review?`<button class="btn lgmain" data-a="lsgo" data-k="${next.key}">შემდეგი: ${esc(next.title)}${ic('chev')}</button>`:''}<button class="btn ghost" data-a="lsagain">${ic('rotate')}თავიდან</button><button class="btn ghost" data-a="lsback">ყველა გაკვეთილი</button></div></section>`}}
const lsOpts=o=>`<div class="lsopts">${o.map(v=>`<button data-a="lsopt" data-v="${esc(v)}">${esc(v)}</button>`).join('')}</div>`;
A.lsnext=()=>{const total=LS.l.items.length+(LS.l.grammar?1:0);if(LS.i<total-1){LS.i++;lsDraw();return}LS.step='quiz';LS.qs=lgQuiz(LS.l.items,LS.c);LS.qi=0;LS.right=0;lsDraw()};
A.lsprev=()=>{if(LS.i>0){LS.i--;lsDraw()}};
A.lsopt=t=>{const q=LS.qs[LS.qi],ans=q.t==='word'?q.x.t:q.x.tr,ok=t.dataset.v===ans;$$('.lsopts button').forEach(b=>{b.disabled=true;if(b.dataset.v===ans)b.classList.add('ok')});if(!ok)t.classList.add('bad');lsAnswer(ok,q.x)};
let LSP=null;
A.lspair=t=>{const q=LS.qs[LS.qi],i=+t.dataset.i,s=t.dataset.s;if(q.ok.has(i))return;
 if(!LSP||LSP.s===s){$$('.lspairs button.sel').forEach(b=>b.classList.remove('sel'));t.classList.add('sel');LSP={s,i,t};if(s==='l')lgSay(q.pairs[i].t,LS.code);return}
 if(LSP.i===i){q.ok.add(i);t.classList.add('ok');LSP.t.classList.remove('sel');LSP.t.classList.add('ok');LSP=null;if(q.ok.size===q.pairs.length)lsAnswer(!q.miss,null)}
 else{q.miss=1;t.classList.add('bad');const a=LSP.t;setTimeout(()=>{t.classList.remove('bad');a.classList.remove('sel')},500);LSP=null}};
function lsAnswer(ok,x){if(ok)LS.right++;const fb=$('#lsfb');if(fb){fb.className='lsfb show '+(ok?'ok':'bad');
 fb.innerHTML=`<div class="grow"><b>${ok?['სწორია! 🎉','ყოჩაღ! ✨','ზუსტად! 👏'][LS.qi%3]:'არასწორია'}</b>${!ok&&x?`<span>სწორი: <b>${esc(x.t)}</b> — ${esc(x.tr)}</span>`:''}</div><button class="btn ${ok?'vine':'warnbtn'}" data-a="lsnextq" id="lsnq">გაგრძელება</button>`;$('#lsnq').focus()}
 if(ok&&typeof burst==='function'&&fb)try{burst(fb)}catch(e){}
 const f=$('#lsw');if(f)$$('input,button',f).forEach(e=>e.disabled=true)}
A.lsnextq=async()=>{if(LS.qi<LS.qs.length-1){LS.qi++;lsDraw();return}LS.step='done';const sc=Math.round(LS.right*100/Math.max(1,LS.qs.length));
 if(!LS.l.review){try{LS.res=await rpc('lang_done',{p_lesson:LS.l.key,p_lang:LS.code,p_score:sc});LG.prog[LS.l.key]={lesson:LS.l.key,best:Math.max(sc,(LG.prog[LS.l.key]||{}).best||0)};await lgMine().catch(()=>{})}catch(e){toast(errMsg(e))}}
 else LS.res={gain:0,xp:(LG.stats||{}).xp||0,streak:lgStreak()};lsDraw()};
A.lsagain=()=>{Object.assign(LS,{step:LS.l.review?'quiz':'learn',i:0,qi:0,right:0,res:null,qs:LS.l.review?lgQuiz(LS.l.items,LS.c):[]});lsDraw()};
A.lsgo=t=>openPage('lesson',t.dataset.k,null,false);
A.lsback=()=>{if(S.page&&S.page.id==='lesson')history.back();else openPage('langs')};
/* ---- the admin's lesson form: words and phrases as lines "word | reading | translation" (a phrase starts with "+") ---- */
A.lgnew=()=>lgForm(null);
A.lgedit=async(t,e)=>{e&&e.stopPropagation&&e.stopPropagation();const r=await q(sb.from('lang_lessons').select('*').eq('id',+t.dataset.id).maybeSingle());if(r)lgForm(r)};
function lgForm(r){const e=r||{lang:LG.cur||'en',level:'A1',ord:100,items:[]};const lines=(e.items||[]).map(x=>`${x.k==='p'?'+ ':''}${x.t} | ${x.ph} | ${x.tr}`).join('\n');
 sheet(lpgHead(r?'გაკვეთილის რედაქტირება':'ახალი გაკვეთილი',`<button class="btn lpgok" id="lf_ok">${r?'შენახვა':'დამატება'}</button>`)+`<form class="ph-body ffm" id="lff">
  <div class="fld"><b>ენა</b><div class="chips" id="lf_l">${LGLANGS.map(([c,n,f])=>`<button type="button" class="chip" data-v="${c}" aria-pressed="${e.lang===c}">${f} ${n}</button>`).join('')}</div></div>
  <div class="fld"><b>დონე</b><div class="chips" id="lf_v">${['A1','A2','B1','B2','C1','C2'].map(v=>`<button type="button" class="chip" data-v="${v}" aria-pressed="${e.level===v}">${v}</button>`).join('')}</div></div>
  <label class="fld">სათაური<input id="lf_t" maxlength="120" value="${esc(e.title||'')}" placeholder="მაგ. მოგზაურობა"></label>
  <label class="fld">რიგი (პატარა წინ)<input id="lf_o" type="number" value="${e.ord||100}"></label>
  <label class="fld">გრამატიკა<textarea id="lf_g" rows="3" maxlength="4000">${esc(e.grammar||'')}</textarea></label>
  <label class="fld">სიტყვები და ფრაზები<textarea id="lf_i" rows="10" placeholder="Airport | ერპორტ | აეროპორტი&#10;+ Where is the airport? | უეარ იზ ზი ერპორტ? | სად არის აეროპორტი?">${esc(lines)}</textarea><small class="muted">თითო ხაზზე: სიტყვა | წარმოთქმა | თარგმანი. ფრაზა „+“-ით იწყება.</small></label>
  <div class="setrow"><div class="grow"><span>დამალული (ჩანს მხოლოდ გუნდს)</span></div><button type="button" class="switch" role="switch" id="lf_h" aria-checked="${!!e.hidden}" aria-label="დამალული"></button></div>
  ${r?`<button type="button" class="btn ghost warnbtn" id="lf_del">${ic('trash')}გაკვეთილის წაშლა</button>`:''}</form>`,'fpk');
 ['lf_l','lf_v'].forEach(id=>$$(`#${id} .chip`).forEach(b=>b.onclick=()=>{$$(`#${id} .chip`).forEach(x=>x.setAttribute('aria-pressed',String(x===b)))}));
 $('#lf_h').onclick=x=>x.currentTarget.setAttribute('aria-checked',String(x.currentTarget.getAttribute('aria-checked')!=='true'));
 if(r)$('#lf_del').onclick=()=>confirmSheet('გაკვეთილის წაშლა',`„${esc(r.title)}“ წაიშლება.`,'წაშლა',async()=>{await q(sb.from('lang_lessons').delete().eq('id',r.id));delete LG.c[r.lang];closeSheet();toast('წაიშალა');lgDraw()},true);
 $('#lf_ok').onclick=async()=>{const items=$('#lf_i').value.split('\n').map(s=>s.trim()).filter(Boolean).map(s=>{const p=s.startsWith('+');const a=s.replace(/^\+\s*/,'').split('|').map(x=>x.trim());return a.length===3&&a.every(Boolean)?{k:p?'p':'w',t:a[0],ph:a[1],tr:a[2]}:null});
  if(items.some(x=>!x)){toast('ყოველ ხაზზე სამი ნაწილი უნდა იყოს: სიტყვა | წარმოთქმა | თარგმანი');return}if(items.length<3){toast('მინიმუმ 3 სიტყვა');return}
  const row={lang:$('#lf_l [aria-pressed="true"]').dataset.v,level:$('#lf_v [aria-pressed="true"]').dataset.v,title:$('#lf_t').value.trim(),ord:+$('#lf_o').value||100,grammar:$('#lf_g').value.trim()||null,items,hidden:$('#lf_h').getAttribute('aria-checked')==='true',updated_at:new Date().toISOString()};
  if(!row.title){toast('ჩაწერე სათაური');return}const b=$('#lf_ok');b.disabled=true;
  try{if(r)await q(sb.from('lang_lessons').update(row).eq('id',r.id));else await q(sb.from('lang_lessons').insert(row));delete LG.c[row.lang];if(r)delete LG.c[r.lang];closeSheet();toast(r?'შენახულია':'გაკვეთილი დაემატა');LG.cur=row.lang;store.set('lang.cur',row.lang);lgDraw()}catch(x){toast(errMsg(x));b.disabled=false}}}
