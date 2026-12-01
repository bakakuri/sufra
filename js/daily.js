/* daily challenges: three small tasks a day picked for each person, XP and a 🔥 streak (no coins).
   A task is counted by the server as soon as it is done (daily_tasks); the third one adds a bonus.
   On the home page a small card, and a full page (#daily) with the week and friends' streaks. */
const DAILY={d:null,at:0,busy:false,board:null};
const DGO={post:['edit','დაწერე'],comment:['msg','ფიდში'],react:['heart','ფიდში'],lesson:['globe','გაკვეთილი'],story:['camera','ისტორია'],friend:['users','მოძებნე'],message:['send','ჩატი'],film:['play','ფილმები']};
async function dailyLoad(force){if(!ME||ME.offline||hid('challenge'))return null;if(DAILY.busy)return DAILY.d;
 if(!force&&DAILY.d&&Date.now()-DAILY.at<20000)return DAILY.d;
 DAILY.busy=true;try{DAILY.d=await rpc('daily_tasks');DAILY.at=Date.now();dailyCheer(DAILY.d)}catch(e){}finally{DAILY.busy=false}return DAILY.d}
/* a finished task: a word and a little confetti, once */
function dailyCheer(d){const f=(d&&d.fresh)||[];if(!f.length)return;
 const t=f.filter(k=>k!=='all').map(k=>(d.tasks.find(x=>x.k===k)||{}));
 const xp=t.reduce((s,x)=>s+(x.xp||0),0)+(f.includes('all')?d.bonus||0:0);
 toast(f.includes('all')?`🎉 დღის სამივე გამოწვევა შესრულდა! +${xp} XP`:`✅ ${t.map(x=>x.title).join(', ')} · +${xp} XP · 🔥 ${d.streak}`);
 if(f.includes('all')&&typeof confetti==='function')confetti()}
const dailyRing=(have,goal,done)=>{const p=Math.min(1,have/Math.max(1,goal)),r=15,c=2*Math.PI*r;return `<svg class="dring" viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="${r}" class="bg"/><circle cx="18" cy="18" r="${r}" class="fg${done?' ok':''}" stroke-dasharray="${c}" stroke-dashoffset="${c*(1-p)}"/></svg>`};
function dailyTask(x,big){const g=DGO[x.k]||['star',''];
 return `<button class="dtask${x.done?' ok':''}" data-a="dgo" data-k="${x.k}"${x.done?' aria-disabled="true"':''}><span class="dtic">${dailyRing(x.have,x.goal,x.done)}<i>${ic(x.done?'check':g[0])}</i></span><span class="grow"><b>${esc(x.title)}</b><span class="sub">${x.done?'შესრულებულია':x.goal>1?`${x.have} / ${x.goal}`:'ჯერ არა'} · +${x.xp} XP</span></span>${x.done?'':big?`<span class="btn sm">${g[1]}</span>`:`<span class="fsgo">${ic('back')}</span>`}</button>`}
/* the card on the home page */
/* the card on the home feed: a thin glass card fixed over the bottom of the screen (not in the flow), the streak,
   the next task and a cross that turns it off on this device (the page has a switch to bring it back) */
async function loadDaily(){const el=$('#daily');if(el)el.innerHTML='';return dailyOv()}
async function dailyOv(){
 const on=()=>!!ME&&!ME.offline&&!hid('challenge')&&!store.get('daily.off',0)&&S.tab==='home'&&!S.page;
 const gone=()=>{const o=$('#dov');if(o)o.remove()};
 if(!on())return gone();
 const d=await dailyLoad();if(!d||!on())return gone();
 const n=d.tasks.filter(x=>x.done).length,nx=d.tasks.find(x=>!x.done);
 let o=$('#dov');if(!o){o=document.createElement('aside');o.id='dov';o.className='dov';o.setAttribute('aria-label','დღის გამოწვევები');const app=$('#app');if(!app)return;app.appendChild(o)}
 o.innerHTML=`<button class="dov-go" data-a="page" data-p="daily"><span class="dflame${d.today?' lit':''}">🔥<b>${d.streak}</b></span><span class="grow"><b>${d.all?'დღეს ყველაფერი შესრულდა, ყოჩაღ!':esc(nx?nx.title:'დღის გამოწვევები')}</b><span class="sub">დღის გამოწვევები · ${n}/3</span></span></button><button class="dov-x" data-a="dovx" aria-label="დახურვა">${ic('x')}</button>`}
A.dovx=()=>{store.set('daily.off',1);const o=$('#dov');if(o)o.remove()};
A.dovsw=t=>{const on=!!store.get('daily.off',0);store.set('daily.off',on?0:1);t.setAttribute('aria-checked',String(on));if(on)dailyOv();else{const o=$('#dov');if(o)o.remove()}};
A.dgo=t=>{if(t.getAttribute('aria-disabled')==='true')return;const k=t.dataset.k;
 if(k==='post')return compose();
 if(k==='lesson')return openPage('langs');
 if(k==='film')return openPage('films');
 if(k==='story')return A.addstory(t);
 if(k==='friend')return go('friends');
 if(k==='message')return go('chats');
 go('home');setTimeout(()=>{const f=$('#feed');if(f)f.scrollIntoView({behavior:'smooth',block:'start'})},350)};
/* the page: the streak, the week, today's tasks and friends */
PG.daily={r(){view.innerHTML=pgHead('დღის გამოწვევები')+`<div id="dpg">${skel(3)}</div>`;drawDaily(true)}};
async function drawDaily(force){const d=await dailyLoad(force);const el=$('#dpg');if(!el)return;
 if(!d){el.innerHTML=empty('ვერ ჩაიტვირთა','სცადე ცოტა ხანში.');return}
 const days=['ორ','სა','ოთ','ხუ','პა','შა','კვ'],today=new Date(d.day+'T12:00:00'),wk=(d.week||[]).map((ok,i)=>{const x=new Date(today);x.setDate(x.getDate()-6+i);return [ok,days[(x.getDay()+6)%7],i===6]});
 el.innerHTML=`<section class="dhero"><div class="dbig${d.today?' lit':''}"><span>🔥</span><b>${d.streak}</b><small>დღიანი სერია</small></div>
  <div class="dweek">${wk.map(([ok,l,now])=>`<span class="${ok?'ok':''}${now?' now':''}"><i>${ok?ic('check'):''}</i><small>${l}</small></span>`).join('')}</div>
  <div class="dnums"><span><b>${fmt(d.xp)}</b><small>XP სულ</small></span><span><b>${d.best}</b><small>საუკეთესო სერია</small></span><span><b>${d.days}</b><small>აქტიური დღე</small></span></div></section>
 <h3 class="sec2">დღევანდელი</h3><div class="dlist big">${d.tasks.map(x=>dailyTask(x,1)).join('')}</div>
 <p class="dnote">${d.all?'🎉 სამივე შესრულდა. ხვალ ახალი გამოწვევები გელოდება!':`სამივეს შესრულებაზე ბონუსი: +${d.bonus} XP. სერია რომ არ გაწყდეს, დღეში ერთი მაინც შეასრულე. საღამოს შეგახსენებთ.`}</p>
 <div class="setrow dsw"><div class="grow"><span>ბარათი მთავარზე</span><small class="sub">პატარა გამჭირვალე ბარათი ფიდის ქვემოთ, X-ით იხურება</small></div><button type="button" class="switch" role="switch" data-a="dovsw" aria-checked="${!store.get('daily.off',0)}" aria-label="ბარათი მთავარზე"></button></div>
 <h3 class="sec2">მეგობრების სერიები</h3><div class="list" id="dboard">${skel(2)}</div>`;
 staggerIn($$('.dtask',el));
 try{const b=await rpc('daily_board');await loadProfiles(b.map(x=>x.user_id));const bx=$('#dboard');if(!bx)return;
  bx.innerHTML=b.length>1?b.map((x,i)=>`<button class="row${x.user_id===ME.id?' me':''}" data-a="user" data-u="${x.user_id}"><span class="dpos">${i+1}</span>${av(x.user_id,40)}<span class="grow"><b>${esc(x.user_id===ME.id?'შენ':pname(x.user_id))}</b><span class="sub">${fmt(x.xp)} XP</span></span><span class="dfl">🔥 ${x.streak}</span></button>`).join(''):`<p class="note">მეგობრებს ჯერ სერია არ აქვთ. დაამატე მეგობრები და შეეჯიბრეთ!</p>`}catch(e){const bx=$('#dboard');if(bx)bx.innerHTML=''}}
/* back on the tab after doing something elsewhere: the tasks are counted again */
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&ME&&(S.tab==='home'&&!S.page))setTimeout(()=>{DAILY.at=0;loadDaily()},600)});
/* traffic for the admin's numbers: each page and tab once a minute at most (hit counts the visit and the day) */
const HITS={};
function peeraHit(p){if(!ME||ME.offline)return;const k=String(p||'').toLowerCase().replace(/[^a-z0-9:_-]/g,'').slice(0,40);if(!/^[a-z]/.test(k))return;
 if(Date.now()-(HITS[k]||0)<60000)return;HITS[k]=Date.now();try{Promise.resolve(rpc('hit',{p_page:k})).catch(()=>{})}catch(e){}}
/* app.js (go) comes after this file: the wrappers go on once every script has run */
function hitWrap(){if(hitWrap.done||typeof go!=='function'||typeof openPage!=='function')return;hitWrap.done=1;
 const op=openPage;openPage=function(id,...a){const r=op.call(this,id,...a);if(PG[id])peeraHit(id);dailyOv();return r};
 const og=go;go=function(tab,...a){const r=og.call(this,tab,...a);peeraHit(R[tab]?tab:'home');dailyOv();return r}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',hitWrap);else setTimeout(hitWrap,0);
