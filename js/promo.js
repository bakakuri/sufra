/* what the admin controls for everyone: a banner, sections switched off, sponsored posts in the feed and sponsored stories */

/* sections the admin can switch off: the pages that belong to each one */
const FEATS=[['discover','„გაიცანი“ ბარათი, განმარტებები და „ახალი“ ნიშანი',[]],['rooms','სასწავლო ოთახი, დისკუსია, ლაივი',['rooms','room']],['places','ადგილები',['places','place','placenew']],['sport','მატჩები და პროგნოზები',['sport','fixture']],['help','დახმარება',['help','helpnew','helpreq']],['rides','ერთად წავიდეთ',['rides','ridenew','ride']],['jobs','ვაკანსიები და CV',['jobs','jobnew','job','myjobs','cv']],['market','ბაზრობა',['market','mknew']],['shop','მაღაზია (მონეტებზე)',['shop','shopitem','shopedit','shopapply']],['events','შეხვედრები',['events','event','evnew']],['albums','ალბომები',['albums','album']],['groups','ჯგუფები',['groups','group']],['pages','არხები და გვერდები',['pages','pagev']],['tree','ოჯახის ხე',['tree','surname']],['namedays','სახელის დღეები',['namedays']],['map','ლაივ რუკა და ლოკაციის გაზიარება',['map']],['calendar','კალენდარი და შეხსენებები (დაბადების და ანგელოზის დღეები)',['calendar']],['study','სწავლა: ცხრილი, გამოცდები, კონსპექტები, კლასელები, რჩევები',['schedule','exams','notes','classmates','tips','edu']],['stories','ისტორიები',['storyarch']],['memories','მოგონებები',['memories']],['polls','გამოკითხვები',[]],['gchat','ჯგუფური ჩატები',[]],['gifts','საჩუქრები',[]],['clips','კლიპები',[]],['date','გაცნობა',[]],['games','თამაშები',['tour','jktable']],['films','ფილმები',['films','film']],['langs','უცხო ენები',['langs','lesson']],['challenge','დღის გამოწვევები',['daily']]];
const FEAT_OF={};FEATS.forEach(([k,,pgs])=>pgs.forEach(p=>{FEAT_OF[p]=k}));
const CREATE_FEAT={croom:'rooms',cbirja:'rooms',clive:'rooms',cevent:'events',clisting:'market',cgroup:'groups',cpage:'pages',cplace:'places',chelp:'help',cride:'rides',cjob:'jobs',cclip:'clips',cnote:'study',clesson:'study',cexam:'study',cstory:'stories',cpoll:'polls',cgchat:'gchat'};
let APPSET={banner:null,features:{off:[]}};
const featOff=k=>!!k&&(APPSET.features.off||[]).includes(k);
const isAdm=()=>!!ME&&ME.role==='admin';
/* switched off means gone for everyone, the admin too; only "show what is switched off" in the admin panel brings it back
   for the admin alone, to check it before switching it on */
const featPrev=()=>isAdm()&&!!store.get('admprev',false);
const hid=k=>featOff(k)&&!featPrev();
/* each service on its own: 'p:<page>' ('p:rooms:<kind>' for the study rooms, the discussions, the live) */
const roomKindOk=k=>!hid('p:rooms:'+(k||'supra'));
/* the admin still sees everything, so a switched-off section can be checked before it comes back */
/* what the app does not have is not on the site either, for everyone (the casino, the other games, the coin shop, cups) */
const SITE_OFF=new Set(['shop','shopapply','shopedit','shopitem','cups','cup','corrs','dmtable','lotable','aviator','bj','mines','plinko','roulette','slot','fleece','batumi','career','replay','gkind']);
const GAMES_ON=new Set(['nardi','joker']);
const pageOk=p=>!SITE_OFF.has(p)&&!hid(FEAT_OF[p])&&!hid('p:'+p)&&(p!=='rooms'&&p!=='room'||RKINDS_ALL.some(roomKindOk));
const RKINDS_ALL=['supra','birja','live'];
/* a menu item: its page, and for the rooms its kind */
const itemOk=i=>pageOk(i[0])&&(i[0]!=='rooms'||roomKindOk(i[4]));
const tabOk=t=>!hid(t);
/* what "create" makes, and the page it opens */
const CREATE_PAGE={croom:'rooms',cbirja:'rooms',clive:'rooms',cevent:'evnew',clisting:'mknew',cgroup:'groups',cpage:'pages',cplace:'placenew',chelp:'helpnew',cride:'ridenew',cjob:'jobnew',cnote:'notes',clesson:'schedule',cexam:'exams'};
const CREATE_KIND={croom:'supra',cbirja:'birja',clive:'live'};
const createOk=a=>!hid(CREATE_FEAT[a])&&(!CREATE_PAGE[a]||pageOk(CREATE_PAGE[a]))&&(!CREATE_KIND[a]||roomKindOk(CREATE_KIND[a]));
async function loadAppSettings(){try{const rows=await q(sb.from('app_settings').select('key,value'));const m=Object.fromEntries(rows.map(r=>[r.key,r.value]));APPSET={banner:m.banner||null,features:Object.assign({off:[]},m.features||{}),games_lock:m.games_lock||null,games:m.games||null}}catch(e){}applyAppSettings()}
function applyAppSettings(){featCss();try{renderTabs();renderSide();moveInd(S.tab);markSide()}catch(e){}if(!S.page&&S.tab&&!tabOk(S.tab))go('home');else if(S.page&&!pageOk(S.page.id))go('home');drawBanner();if(typeof gCtlApply==='function')gCtlApply()}
/* every way into a switched-off section or page disappears everywhere: its links, buttons, rows and cards (one style sheet
   built from the switches), and the posts that belong to it leave the feeds (postHidden) */
const FEAT_ACTS={album:['album','evalbum'],event:['ev'],evnew:['cevent','gevent'],group:['group','snjoin'],helpnew:['chelp'],jobnew:['cjob'],listing:['mitem'],mknew:['clisting'],pagev:['pagev'],placenew:['cplace','ppnew'],ridenew:['cride'],room:['joincall','gcall'],surname:['surname'],tree:['tree'],verify:['cngo'],jktable:['jkopen','jkquick'],jklobby:['jklobby'],jktop:['jktop'],tour:['tourreg','tourplay']};
const SEC_ACTS={stories:['addstory','cstory','story','storycam'],gifts:['gift','pgift','pgifts'],polls:['cpoll'],clips:['cclip'],gchat:['newgroupchat','cgchat','gchat'],calendar:['remopen'],date:[],games:[],memories:[]};
const SEC_CSS={stories:'#stories,.stories,.stadd',gifts:'.pgbox',memories:'#memo',clips:'.cliprow,.clipsrow,[data-tab="clips"],[data-tab2="clips"]',date:'[data-tab="date"],[data-tab2="date"]',games:'[data-tab="games"],[data-tab2="games"]'};
function featCss(){const sel=[],pages=new Set([...Object.keys(FEAT_OF),...(APPSET.features.off||[]).filter(k=>/^p:[a-z]+$/.test(k)).map(k=>k.slice(2))]);
 for(const p of pages)if(!pageOk(p)){sel.push(`[data-a="page"][data-p="${p}"]`,`[data-p2="${p}"]`,`[data-tab2="${p}"]`,`[data-svc="${p}"]`);(FEAT_ACTS[p]||[]).forEach(a=>sel.push(`[data-a="${a}"]`))}
 for(const k in SEC_ACTS)if(hid(k)){SEC_ACTS[k].forEach(a=>sel.push(`[data-a="${a}"]`));if(SEC_CSS[k])sel.push(SEC_CSS[k])}
 for(const[a,k]of Object.entries(CREATE_FEAT))if(!createOk(a))sel.push(`[data-a="${a}"]`);
 for(const k of RKINDS_ALL)if(!roomKindOk(k))sel.push(`[data-a="rkind"][data-k="${k}"]`);
 if(!pageOk('pagev'))sel.push('[data-a="stab"][data-k="pages"]');if(!pageOk('group'))sel.push('[data-a="stab"][data-k="groups"]');
 let st=document.getElementById('featcss');if(!st){st=document.createElement('style');st.id='featcss';document.head.appendChild(st)}
 st.textContent=sel.length?sel.join(',')+'{display:none!important}':''}
/* a post that belongs to a switched-off section (its group, its channel, a clip, a poll, a note or a tip) is not shown */
const postHidden=p=>!!p&&(p.grp&&!pageOk('group')||p.page&&!pageOk('pagev')||(p.is_clip&&hid('clips'))||(p.poll&&hid('polls'))||((p.tags||[]).includes('კონსპექტი')&&!pageOk('notes'))||((p.tags||[]).includes('რჩევა')&&!pageOk('tips')));
const offView=label=>empty('დროებით გამორთულია',`„${esc(label)}“ ადმინისტრაციამ დროებით გამორთო. მალე დაბრუნდება.`,'<button class="btn" data-a="home">მთავარზე</button>');
/* each page and tab of a section says it is off; run again once the files after this one have made their pages (js/app.js) */
function featWrap(){for(const[k,label,pgs]of FEATS){
 for(const id of pgs){const pg=PG[id];if(!pg||pg._fw)continue;const r=pg.r;pg._fw=1;pg.r=function(arg){if(!pageOk(id)){view.innerHTML='';setTimeout(()=>go('home'));return}return r.call(this,arg)}}
 if(['clips','date','games','study'].includes(k)&&R[k]&&!R[k]._fw){const r=R[k];R[k]=function(...a){if(!tabOk(k)){view.className='';view.innerHTML='';setTimeout(()=>go('home'));return}return r.apply(this,a)};R[k]._fw=1}}
 /* a page switched off on its own ('p:<page>'), whatever section it is in */
 for(const id of Object.keys(PG)){const pg=PG[id];if(!pg||pg._fp)continue;const r=pg.r;pg._fp=1;pg.r=function(arg){if(!pageOk(id)){view.innerHTML='';setTimeout(()=>go('home'));return}return r.call(this,arg)}}}
featWrap();

/* sections that are not pages of their own: what opens them says it is off, and their place on the home page stays empty */
{const offA=(k,l)=>{const label=(FEATS.find(f=>f[0]===k)||[])[1]||l;toast(`„${label}“ დროებით გამორთულია`)};
 for(const[a,k]of[['addstory','stories'],['cstory','stories'],['story','stories'],['gift','gifts'],['pgift','gifts'],['newgroupchat','gchat'],['remopen','calendar']]){const f=A[a];if(f)A[a]=function(...x){if(hid(k))return;return f.apply(this,x)}}
 if(typeof loadStories==='function'){const ls=loadStories;loadStories=async function(...x){if(hid('stories')){const el=$('#stories');if(el)el.innerHTML='';if(typeof remStory==='function')remStory();return}return ls.apply(this,x)}}
 if(typeof loadMemories==='function'){const lm=loadMemories;loadMemories=function(...x){if(hid('memories'))return;return lm.apply(this,x)}}}
/* a banner on top of the home page; closing it hides that text only */
const hashStr=s=>{let h=0;for(const c of String(s))h=(h*31+c.charCodeAt(0))|0;return String(h>>>0)};
function drawBanner(){const el=$('#annc');if(!el)return;const b=APPSET.banner;const key=b&&b.on&&b.text?'bn'+hashStr(b.text+(b.link||'')):'';let hid=false;try{hid=!!key&&localStorage.getItem('annc')===key}catch(e){}
 if(!key||hid){el.innerHTML='';return}const tone=['warn','fest'].includes(b.tone)?b.tone:'info';
 el.innerHTML=`<div class="annc t-${tone}" role="status"><span class="anic">${ic(tone==='warn'?'flag':tone==='fest'?'gift':'mega')}</span><span class="grow">${esc(b.text)}</span>${b.link?`<button class="btn sm" data-a="annclink">${esc(b.cta||'ნახვა')}</button>`:''}<button class="ibtn sm" data-a="anncx" aria-label="დახურვა">${ic('x')}</button></div>`}
A.annclink=()=>{const b=APPSET.banner;if(b&&b.link)openLink(b.link)};
A.anncx=()=>{const b=APPSET.banner;if(!b)return;try{localStorage.setItem('annc','bn'+hashStr(b.text+(b.link||'')))}catch(e){}drawBanner()};
/* links from the admin: a place inside the site (#study, #event-5) or an outside https address */
function openLink(l){l=String(l||'');if(/^#[a-z]/.test(l)){if(!route(l))toast('ბმული ვერ გაიხსნა');return}if(/^https:\/\//.test(l))window.open(l,'_blank','noopener')}

/* sponsored posts and stories */
let PROMOS={at:0,post:[],story:[]};const PROMO_HIT=new Set();
const PSEL='id,kind,brand,brand_url,title,body,media_url,media_type,w,h,link,cta,every,starts_at,ends_at,active,reach,clicks,created_at';
const promoLive=p=>p.active&&new Date(p.starts_at)<=new Date()&&(!p.ends_at||new Date(p.ends_at)>new Date());
const promoHidden=id=>{try{return(JSON.parse(localStorage.getItem('promoHide')||'[]')).includes(id)}catch(e){return false}};
const promoSeenSet=()=>{try{return new Set(JSON.parse(localStorage.getItem('promoSeen')||'[]'))}catch(e){return new Set()}};
function markPromoSeen(id){try{const s=promoSeenSet();s.add(id);localStorage.setItem('promoSeen',JSON.stringify([...s].slice(-200)))}catch(e){}}
async function loadPromos(force){if(!force&&Date.now()-PROMOS.at<120000)return PROMOS;
 try{const rows=(await q(sb.from('promos').select(PSEL).order('created_at',{ascending:false}).limit(30))).filter(p=>promoLive(p)&&!promoHidden(p.id));PROMOS={at:Date.now(),post:rows.filter(p=>p.kind==='post'),story:rows.filter(p=>p.kind==='story')}}catch(e){}return PROMOS}
const promoById=id=>[...PROMOS.post,...PROMOS.story,...(typeof ADM!=='undefined'&&ADM.promos||[])].find(p=>p.id===id);
function promoSeen(id){if(PROMO_HIT.has(id))return;PROMO_HIT.add(id);sb.rpc('promo_hit',{p_promo:id,p_click:false}).then(()=>{},()=>{})}
const promoAv=(p,s)=>!p.brand_url&&/^\s*(peera|კურსელები)?\s*$/i.test(p.brand||'')?kAv(s):avAny({n:p.brand,u:p.brand_url,h:330},s);
function promoHTML(p){const ar=p.w>0&&p.h>0?boxRatio({w:p.w,h:p.h}):1;
 return `<article class="post pc promo" data-promo="${p.id}"><div class="pchead"><span class="pwho">${promoAv(p,38)}</span><span class="pwt"><span class="pwn"><b>${esc(p.brand)}</b><span class="ptag ad">რეკლამა</span></span><span class="pwtime">სპონსორი</span></span><button class="ibtn sm" data-a="promomore" data-id="${p.id}" aria-label="მეტი">${ic('more')}</button></div>
  ${p.title?`<h3 class="prt">${esc(p.title)}</h3>`:''}${p.body?`<div class="pdesc"><div class="txt">${tx(p.body)}</div></div>`:''}
  ${p.media_url?`<button class="prm" data-a="promogo" data-id="${p.id}" style="--ar:${ar}" aria-label="${esc(p.title||p.brand)}">${p.media_type==='video'?`<video src="${esc(p.media_url)}" muted playsinline loop autoplay preload="metadata"></video>`:`<img src="${esc(p.media_url)}" alt="" loading="lazy">`}</button>`:''}
  ${p.link?`<button class="prcta" data-a="promogo" data-id="${p.id}"><span>${esc(p.cta||'გაიგე მეტი')}</span>${ic('back')}</button>`:'<span class="prpad"></span>'}</article>`}
A.promogo=t=>{const id=+t.dataset.id,p=promoById(id);if(!p)return;const prev=t.dataset.prev||t.closest('.prev');if(prev)closeSheet(true);if(promoLive(p)&&!prev)sb.rpc('promo_hit',{p_promo:id,p_click:true}).then(()=>{},()=>{});
 if(!$('#story').hidden)closeStory();if(p.link)openLink(p.link);else if(p.media_url&&p.media_type!=='video')openImage(p.media_url,{})};
A.promomore=t=>{const id=+t.dataset.id;sheet(head('რეკლამა')+`<p class="hint" style="padding:12px 16px 0">ამ რეკლამას Peera-ს გუნდი აჩვენებს. თუ არ გაინტერესებს, დამალე და აღარ გამოჩნდება.</p><div class="reasons"><button data-a="promohide" data-id="${id}">${ic('eye')}რეკლამის დამალვა</button>${isAdm()?`<button data-a="page" data-p="admin" data-arg="promo">${ic('shield')}რეკლამის მართვა</button>`:''}</div>`,'short')};
A.promohide=t=>{const id=+t.dataset.id;try{const a=JSON.parse(localStorage.getItem('promoHide')||'[]');a.push(id);localStorage.setItem('promoHide',JSON.stringify(a.slice(-200)))}catch(e){}
 PROMOS.post=PROMOS.post.filter(p=>p.id!==id);PROMOS.story=PROMOS.story.filter(p=>p.id!==id);closeSheet();$$(`.promo[data-promo="${id}"]`).forEach(e=>e.remove());toast('რეკლამა დაიმალა')};
/* sponsored stories go into the ring right after your own */
async function promoStories(){try{const ps=(await loadPromos()).story;if(!ps.length)return [];const seen=promoSeenSet();
 return ps.map(p=>({a:'promo:'+p.id,promo:p,seen:seen.has(p.id),list:[{id:'p'+p.id,media_url:p.media_url,media_type:p.media_type,created_at:p.starts_at,promo:p}]}))}catch(e){return []}}
const promoRing=(s,i)=>`<button class="story" data-a="story" data-i="${i}" role="listitem" aria-label="რეკლამა: ${esc(s.promo.brand)}"><span class="ring ad${s.seen?' seen':''}">${promoAv(s.promo,58)}<i class="adtag">რეკლამა</i></span><span>${esc(s.promo.brand)}</span></button>`;
