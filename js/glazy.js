/* games, casino and the admin panel come only when first needed (they are about 40% of all the code): the games tab, a game page,
   a game started from a chat, a challenge or a notification, the admin panel, or an action of theirs touched before they came.
   What everyone needs stays in the first load: the game list and lobby presence (online friends, challenges), game messages
   in chats, cups. The files come in their old order, one after another, from the same version as the page */
const GLZ={files:['games-engines','domino','cards2','games-modes','loto','egg','joker-online','joker-more','domino-online','gvoice','games-side','corr','gstudy','glive','gquest','ghub','casino','cs-slot','cs-table','cs-fast','gaccess','glock','jk-app','nd-app'],p:null,ready:false,adm:null};
const GLZ_PG=['admin','aviator','bj','career','corrs','dmtable','gkind','jktable','jklobby','jktop','lotable','mines','plinko','replay','roulette','slot','fleece','batumi'];
function glScripts(files){const v=(($('script[src*="/js/core.js"]')||{}).src||'').split('v=')[1]||'';
 return new Promise((res,rej)=>{let left=files.length,bad=false;
  for(const f of files){const s=document.createElement('script');s.src=`/js/${f}.js${v?'?v='+v:''}`;s.async=false;
   s.onload=()=>{if(!bad&&!--left)res()};s.onerror=()=>{if(bad)return;bad=true;rej(new Error('load '+f))};document.head.appendChild(s)}})}
function glLoad(){if(GLZ.ready)return Promise.resolve();if(GLZ.p)return GLZ.p;
 GLZ.p=glScripts(GLZ.files).then(()=>{GLZ.ready=true;try{if(typeof gCtlApply==='function')gCtlApply()}catch(e){}},e=>{GLZ.p=null;throw e});return GLZ.p}
/* the admin panel: for the admin only, after the games (its games tab uses them) */
function glAdmin(){if(PG.admin)return Promise.resolve();if(GLZ.adm)return GLZ.adm;GLZ.adm=glLoad().then(()=>glScripts(['admin'])).catch(e=>{GLZ.adm=null;throw e});return GLZ.adm}
/* on a good connection the games come a few seconds after the start anyway, in the background, so the tab opens at once */
function glPrefetch(){try{const c=navigator.connection;if(c&&(c.saveData||/(^|-)2g$/.test(c.effectiveType||'')))return}catch(e){}
 const go2=()=>{if(!GLZ.ready&&!GLZ.p)glLoad().catch(()=>{})};if(window.requestIdleCallback)window.requestIdleCallback(go2,{timeout:8000});else setTimeout(go2,2500)}
/* while they come: a spinner where the screen will be; if they cannot come, a way to try again */
function glWait(then,where){const el=where||view;GLZ.retry=()=>glWait(then,where);if(el&&!GLZ.ready)el.innerHTML='<div class="view-pad glz" aria-busy="true"><span class="spin" aria-label="იტვირთება"></span></div>';
 return glLoad().then(then).catch(()=>{if(el)el.innerHTML=`<div class="view-pad">${empty('ვერ ჩაიტვირთა','შეამოწმე ინტერნეტი და სცადე ისევ.','<button class="btn" data-a="glzretry">თავიდან ცდა</button>')}</div>`})}
A.glzretry=()=>{const f=GLZ.retry;GLZ.retry=null;if(f)f();else go(S.tab||'home')};
/* the games tab, as the app's (games_tab.dart): one big card for backgammon and Joker, a card for each, a table with
   friends. Only these two, as in the app; a game being played still shows itself here */
function ghBoard(){const W=210,H=96,m=H*.08,bar=W*.06,fw=(W-2*m-bar)/2,fh=H-2*m,tw=fw/6,th=fh*.42,r=tw*.42;let p='';
 for(let sd=0;sd<2;sd++){const L=m+sd*(fw+bar);p+=`<rect x="${L}" y="${m}" width="${fw}" height="${fh}" rx="${H*.03}" fill="#F2E3C2"/>`;
  for(let i=0;i<6;i++){const x=L+i*tw;p+=`<path d="M${x} ${m}h${tw}l${-tw/2} ${th}z" fill="${i%2?'#203A2C':'#B3261E'}"/><path d="M${x} ${m+fh}h${tw}l${-tw/2} ${-th}z" fill="${i%2?'#B3261E':'#203A2C'}"/>`}}
 const st=(sd,pt,top,n,wh)=>{const cx=m+sd*(fw+bar)+pt*tw+tw/2;for(let k=0;k<n;k++){const cy=top?m+r+k*r*1.9:m+fh-r-k*r*1.9;p+=`<circle cx="${cx}" cy="${cy+r*.18}" r="${r}" fill="#0004"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="${wh?'#FDFBF6':'#2A2A2E'}"/><circle cx="${cx}" cy="${cy}" r="${r*.62}" fill="none" stroke="${wh?'#D9CFBF':'#55555C'}" stroke-width="${r*.14}"/>`}};
 st(0,0,1,3,1);st(0,4,0,2,0);st(1,1,1,2,0);st(1,5,0,3,1);st(1,3,0,1,0);
 return `<svg class="gh-board" viewBox="0 0 ${W} ${H}" aria-hidden="true"><defs><linearGradient id="ghw"><stop offset="0" stop-color="#A0582A"/><stop offset=".5" stop-color="#6B3413"/><stop offset="1" stop-color="#8C4A20"/></linearGradient></defs><rect y="${H*.05}" width="${W}" height="${H}" rx="${H*.08}" fill="#0005"/><rect width="${W}" height="${H}" rx="${H*.08}" fill="url(#ghw)"/>${p}</svg>`}
const GH_PIP={1:[[.5,.5]],2:[[.27,.27],[.73,.73]],3:[[.27,.27],[.5,.5],[.73,.73]],5:[[.27,.27],[.73,.27],[.5,.5],[.27,.73],[.73,.73]],6:[[.27,.25],[.73,.25],[.27,.5],[.73,.5],[.27,.75],[.73,.75]]};
const ghDie=(n,rot)=>`<svg class="gh-die" style="transform:rotate(${rot}rad)" viewBox="0 0 1 1" aria-hidden="true"><rect width="1" height="1" rx=".22" fill="#FFFDF8"/>${(GH_PIP[n]||[]).map(([x,y])=>`<circle cx="${x}" cy="${y}" r=".09" fill="${n===1?'#B3261E':'#1F1612'}"/>`).join('')}</svg>`;
const ghDice=(a,b)=>`<span class="gh-dice">${ghDie(a,-.25)}${ghDie(b,.2)}</span>`;
const ghCard=(t,c,i)=>`<span class="gh-pc" style="--r:${(i-1.5)*17}deg"><b style="color:${c}">${t}</b></span>`;
function gamesHome(){view.innerHTML=`<div class="view-pad gh">
 <h2 class="gh-t">${barIc('games',true)}თამაშები</h2>
 <div class="gh-hero"><div class="gh-art"><img src="/icons/g/table.webp" alt="" decoding="async"><span class="gh-tilt">${ghBoard()}</span>${ghDice(6,3)}</div>
  <div class="gh-tx"><b>ონლაინ ნარდი და ჯოკერი</b><small>ითამაშე&nbsp; • &nbsp;გაერთე&nbsp; • &nbsp;დაუკავშირდი</small><button class="gh-pill big" data-a="page" data-p="gnardi">თამაშის დაწყება${ic('arrow')}</button></div></div>
 <div class="gh-two"><button class="gh-card" data-a="page" data-p="gnardi"><span class="gh-cart"><span class="gh-tilt sm">${ghBoard()}</span>${ghDice(5,2)}</span><b>ითამაშე<br>ნარდი</b><span class="gh-pill">დაწყება</span></button>
  <button class="gh-card" data-a="ghjoker"><span class="gh-cart cards">${[['A♠','#1F1612'],['K♥','#C0262D'],['Q♦','#C0262D'],['★','#6D4AE8']].map((x,i)=>ghCard(x[0],x[1],i)).join('')}</span><b>გამოსცადე<br>ჯოკერი</b><span class="gh-pill">დაწყება</span></button></div>
 <button class="gh-friends" data-a="ghfriends"><span class="gh-fi">${barIc('friends',true)}</span><span class="grow"><b>დაუკავშირდი მეგობრებს</b><small>ერთად უფრო სახალისოა!</small></span>${ic('chev')}</button></div>`;gHomeOff()}
/* the joker's page, as the app's: the table in a picture, the game in progress to go back to, a new game against the
   computer (quick, full, nines), with people online, the bots' level, the hint and the four-colour deck, the rules */
A.ghjoker=()=>openPage('gjoker');
/* "დაუკავშირდი მეგობრებს", as in the app: the Joker page opens and a table for friends is made at once (back from it
   comes to the Joker page, then to the games) */
A.ghfriends=()=>{S.gjFr=1;openPage('gjoker')};
{const d=gjDraw;gjDraw=function(...a){const r=d.apply(this,a);if(S.gjFr&&$('#gjp')){S.gjFr=0;setTimeout(()=>A.jkonew&&A.jkonew(),0)}return r}}
PG.gjoker={r(){view.innerHTML=pgHead('ჯოკერი')+`<div class="view-pad gjp" id="gjp">${skel(3)}</div>`;glWait(gjDraw,$('#gjp'))}};
const GJMODES=[['quick','სწრაფი','8 ხელი · 1-დან 8 კარტამდე'],['full','სრული','24 ხელი · ოთხი სექცია, პრემიით'],['nines','ცხრიანები','16 ხელი · ყოველთვის 9 კარტი, ხიშტი −500']];
const GJLEN={quick:'სწრაფი',full:'სრული',nines:'ცხრიანები'};
const GJRULES='ფერი უნდა აჰყვე. თუ ფერი არ გაქვს, კოზირი უნდა დადო. ჯოკერი ნებისმიერ დროს შეგიძლია დადო: „მაღალი“ წაიღებს ხელს, „დაბალი“ არ წაიღებს. მოგვიანებით დადებული მაღალი ჯოკერი უფრო ძლიერია. ჯოკერით დაწყებისას ითხოვ ფერს: „მაღალი“ ნიშნავს, რომ ყველამ ამ ფრის უმაღლესი კარტი უნდა დადოს და ხელი შენია, თუმცა თუ ფერი კოზირი არ არის და ვინმემ კოზირი დადო, უმაღლესი კოზირი წაიღებს. „წაიღოს“ ნიშნავს, რომ ამ ფრის უმაღლესი კარტი წაიღებს.\n\nქულები: ზუსტად ნათქვამი 50 თითო ხელზე და 50 ბონუსი, ყველა ხელის წაღება 100 თითოზე, პასი და ნული 50. მეტის ან ნაკლების წაღებისას 10 თითოზე. თუ თქვი და ვერცერთი ვერ წაიღე, ხიშტი: −200, ცხრიან სექციებში −500. ვინც სექციის ყველა ხელში ზუსტად ნათქვამს წაიღებს, პრემიას იღებს: მისი საუკეთესო ხელი ორმაგდება, დანარჩენებს კი საუკეთესო ხელი ეშლებათ.\n\nდამრიგებელი ბოლოს ამბობს და ისეთ რიცხვს ვერ იტყვის, რომ ნათქვამების ჯამი კარტების რაოდენობას გაუტოლდეს. ცხრაკარტიან ხელში კოზირს პირველი მთქმელი ირჩევს, პირველი სამი კარტის ნახვით.';
function gjDraw(){const el=$('#gjp');if(!el)return;const sv=gSaved('joker'),s=sv&&sv.s,lv=bLvl('joker'),hint=jHintOn(),c4=c4On(),cast=(sv&&sv.cast)||TCAST.slice(1);
 const cur=s?(()=>{const seq=JSEQ[s.len]||JSEQ.quick,over=s.phase==='over';return `<section class="gjcur"><div class="gjcr">${cast.map(id=>`<span class="gjf">${avAny({cast:id},30)}</span>`).join('')}<span class="grow"><b>${over?'თამაში დასრულდა':'დაწყებული თამაში'}</b><small>${GJLEN[s.len]||'სწრაფი'} · ხელი ${Math.min((s.h||0)+1,seq.length)}/${seq.length} · ${(s.score||[0])[0]} ქულა</small></span>${!over&&s.trump?`<span class="jka-tt">${suitSvg(s.trump)}</span>`:''}</div><div class="gjcb"><button class="btn ghost" data-a="gjquit">დასრულება</button><button class="btn" data-a="gjgo">გაგრძელება</button></div></section>`})():'';
 el.innerHTML=`<section class="gjhero"><img src="icons/g/table.webp" alt=""><i></i><div><b>ჯოკერი ოთხ კაცზე</b><span>36 კარტი, ორი ჯოკერი. ყოველ ხელში თქვი, რამდენ ხელს წაიღებ: ზუსტად იმდენი თუ წაიღე, ქულებს მიიღებ.</span></div></section>
 ${cur}<h3 class="gjh">${s?'ახალი თამაში':'ითამაშე ბოტებთან'}</h3>
 ${GJMODES.map(([k,l,d],i)=>`<button class="gjmode${i?'':' first'}" data-a="gjnew" data-m="${k}"><span class="gjmi">${ic('cards')}</span><span class="grow"><b>${l}</b><small>${d}</small></span>${ic('chev')}</button>`).join('')}
 <section class="gjcard gjon"><div class="gjoh">${ic('users')}<b>ონლაინ თამაში</b></div><p>სწრაფი თამაში ღია მაგიდაზე გსვამს. ცარიელ ადგილებზე ბოტები ჩასხდებიან.</p>
  <div class="gjq">${GJMODES.map(([k,l])=>`<button class="btn ghost" data-a="jkquick" data-m="${k}">${l}</button>`).join('')}</div>
  <button class="btn gjfr" data-a="jkonew">${ic('uadd')}მაგიდა მეგობრებთან</button><div id="gjtabs"></div></section>
 <section class="gjcard"><b class="gjlt">ბოტების დონე</b><div class="gjlv">${[1,2,3,4,5].map(i=>`<button data-a="gjlvl" data-v="${i}" aria-pressed="${lv===i}">${BLV[i].n}</button>`).join('')}</div><p class="gjld">${BLV[lv].d}</p></section>
 <section class="gjcard gjsw"><label><span class="grow"><b>რჩევა</b><small>რამდენის თქმა და რომელი კოზირი ჯობია, მონიშნული იქნება</small></span><input type="checkbox" class="tgl" data-a="gjhint"${hint?' checked':''}></label><hr><label><span class="grow"><b>ოთხფეროვანი დასტა</b><small>ჯვარი მწვანეა, აგური ლურჯი: ფერები ერთმანეთში არ აგერევა</small></span><input type="checkbox" class="tgl" data-a="gjc4"${c4?' checked':''}></label></section>
 <details class="gjcard gjrules"><summary>${ic('cards')}<b>წესები</b>${ic('chev')}</summary><p>${esc(GJRULES).replace(/\n/g,'<br>')}</p></details>`;
 gjTables()}
/* the tables with people: mine first, then the open ones */
async function gjTables(){let rows=[],mine=[];try{if(typeof jksOn==='function'&&await jksOn())rows=await rpc('jks_lobby')||[]}catch(e){}
 try{mine=await q(sb.from('jk_tables').select('id,host,len,seats,status,updated_at').contains('seats',[ME.id]).neq('status','closed').order('updated_at',{ascending:false}).limit(8))||[]}catch(e){}
 const seen=new Set(mine.map(t=>t.id)),all=[...mine,...rows.filter(t=>!seen.has(t.id))].slice(0,8);try{await loadProfiles(all.flatMap(t=>(t.seats||[]).filter(Boolean)))}catch(e){}
 const box=$('#gjtabs');if(!box||!all.length)return;
 box.innerHTML=`<small class="gjts">მაგიდები</small>${all.map(t=>{const me=(t.seats||[]).includes(ME.id),free=(t.seats||[]).filter(x=>!x).length,st=t.status==='play'?'მიმდინარეობს':free?free+' ადგილი თავისუფალია':'სავსეა';return `<button class="gjt${me?' me':''}" data-a="jkopen" data-id="${t.id}"><span class="gjta">${[0,1,2,3].map(i=>{const u=(t.seats||[])[i];return `<span style="left:${i*14}px">${u?av(u,31):'<i></i>'}</span>`}).join('')}</span><span class="grow"><b>${GJLEN[t.len]||'სწრაფი'} · #${t.id}</b><small>${me?'შენ ზიხარ · '+st:st}</small></span>${ic('chev')}</button>`}).join('')}`}
A.gjlvl=t=>{const m=Object.assign({},store.get('blv',{})||{});m.joker=+t.dataset.v;store.set('blv',m);gjDraw()};
A.gjhint=t=>{store.set('jkhint',!!t.checked)};
A.gjc4=t=>{store.set('c4',!!t.checked);document.documentElement.classList.toggle('c4',!!t.checked)};
/* a new game against the computer: the table opens over the page, and back comes here again */
A.gjnew=t=>{const m=JSEQ[t.dataset.m]?t.dataset.m:'quick',sv=gSaved('joker'),go2=()=>{gUnsave('joker');gFromPage('gjoker',()=>{startGame('joker');JK.begin(m)})};
 if(sv&&sv.s&&sv.s.phase!=='over')confirmSheet('ახალი თამაში დავიწყოთ?','დაწყებული თამაში დასრულდება და აღარ გაგრძელდება.','დაწყება',async()=>go2());else go2()};
A.gjgo=()=>{const sv=gSaved('joker');if(!sv)return gjDraw();gFromPage('gjoker',()=>startGame('joker',null,sv))};
A.gjquit=()=>confirmSheet('თამაში დავასრულოთ?','ეს თამაში აღარ გაგრძელდება.','დასრულება',async()=>{gUnsave('joker');setTimeout(gjDraw,60)},true);
{const r0=R.games;R.games=function(...a){if(!S.game){/* the tab's cards follow what the admin switched off, which js/glock.js knows: so not before it has loaded */if(GLZ.ready){gamesHome();return}glWait(()=>{if(S.tab==='games'&&!S.page)R.games(...a)});return}if(!GLZ.ready){glWait(()=>{if(S.tab==='games'&&!S.page)R.games(...a)});return}return r0.apply(this,a)}}
/* backgammon's own page, as the app's: who is here to play now, or one of four people at the computer */
PG.gnardi={r(){view.innerHTML=pgHead('ნარდი')+`<div class="view-pad gnp" id="gnp">${skel(3)}</div>`;glWait(()=>gnDraw(),$('#gnp'))}};
function gnDraw(){const el=$('#gnp');if(!el)return;const lv=bLvl('nardi'),peers=(NET.peers||[]).filter(p=>!BLOCKED.has(p.id));
 el.innerHTML=`<section><h3 class="gnh">ონლაინ</h3><p class="hint">ითამაშე მათთან, ვინც ახლა აქაა (საიტზეც და აპშიც).</p>
  ${peers.length?`<div class="gnon">${peers.map(p=>`<button class="gnper" data-a="netsend" data-u="${p.id}" data-g="nardi">${av(p.id,44)}<b>${esc(pname(p.id))}</b><span class="btn sm">გამოწვევა</span></button>`).join('')}</div>`:`<div class="gnempty">ახლა სხვა ონლაინ არავინაა. როცა მეგობარი შემოვა, აქ გამოჩნდება.</div>`}</section>
 <section><h3 class="gnh">კომპიუტერთან</h3><p class="hint">ოთხი მოთამაშე, სუსტიდან ძლიერამდე. აირჩიე და დაიწყე.</p>
  <div class="gnbots">${BOTC.slice(1).map((c,i)=>`<button class="gnbot${lv===i+1?' on':''}" data-a="gnbot" data-v="${i+1}" aria-pressed="${lv===i+1}">${avAny(botAv(c),56)}<span class="grow"><b>${esc(c.n)} <i class="gnst">${'★'.repeat(i+1)}<s>${'★'.repeat(3-i)}</s></i></b><small>${esc(c.d)}</small></span>${lv===i+1?ic('check'):''}</button>`).join('')}</div>
  <button class="btn wide gnplay" data-a="gnplay">${ic('play')}თამაშის დაწყება</button></section>`}
A.gnbot=t=>{const m=Object.assign({},store.get('blv',{})||{});m.nardi=+t.dataset.v;store.set('blv',m);gnDraw()};
A.gnplay=()=>{const sv=typeof gSaved==='function'&&gSaved('nardi');gFromPage('gnardi',()=>startGame('nardi',null,sv))};
/* a game started from its own page (joker, nardi) opens over that page: back closes the table and shows the page again,
   one step, as the app's table screen over its tab */
function gFromPage(pg,f){S.gFrom=pg;S.page=null;S.tab='games';markTabs('games');moveInd('games');view.className='';$('#app').classList.remove('media','barhidden');f()}
/* the games button in the tab bar and the side menu (the hub of game kinds) */
function gOpenHub(){if(GLZ.ready&&typeof gHub==='function'){gHub();return}glLoad().then(()=>{if(typeof gHub==='function')gHub()}).catch(()=>toast('თამაშები ვერ ჩაიტვირთა. შეამოწმე ინტერნეტი'))}
/* a game started from anywhere: a chat card, a challenge, a notification */
{const sg=startGame;startGame=function(...a){if(typeof GAMES_ON!=='undefined'&&!GAMES_ON.has(a[0])){toast('ეს თამაში აღარ არის. ითამაშე ნარდი ან ჯოკერი');go('games');return}if(!GLZ.ready){glWait(()=>startGame(...a));return}return sg.apply(this,a)}}
/* a page of theirs: a game table, the casino, the admin panel */
{const op=openPage;openPage=function(id,...a){if(typeof SITE_OFF!=='undefined'&&SITE_OFF.has(id)){go(/^(shop|cups?)/.test(id)?'home':'games');return}if(!PG[id]&&GLZ_PG.includes(id)){if(id==='admin'){glAdmin().then(()=>openPage(id,...a)).catch(()=>toast('ვერ ჩაიტვირთა. შეამოწმე ინტერნეტი'));return}if(!GLZ.ready){glWait(()=>openPage(id,...a));return}}return op.call(this,id,...a)}}

/* a game switched off by the admin leaves the games tab: nardi takes the big card and its tile with it, Joker its tile and
   the friends' banner */
function gHomeOff(){if(typeof gOff!=='function')return;const rm=sel=>$$(sel,view).forEach(x=>x.remove());
 if(gOff('nardi'))rm('.gh-hero,.gh-card[data-p="gnardi"]');if(gOff('joker'))rm('.gh-card[data-a="ghjoker"],.gh-friends');
 if(gOff('nardi')&&gOff('joker')){const v=$('.gh',view);if(v)v.insertAdjacentHTML('beforeend',empty('თამაშები დროებით გამორთულია','მალე დაბრუნდება.'))}}
