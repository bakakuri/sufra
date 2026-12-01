/* helping people find what the site has (site only, no database):
   - a "გაიცანი" card on the home page: one service a day that this person has not opened yet
   - a short "what is this and where to start" card the first time a service is opened
   - an "ახალი" mark on newly added services (menu, side panel) for two weeks or until opened
   What a person has opened is kept on this device (store 'seen.p'). Switched off by the admin with the "discover" switch.
   To take all of it out: git revert the commit "Discover: ..." (or reset to the tag before-discover). */
const DS_NEW={daily:'2026-12-01',langs:'2026-12-01',films:'2026-12-01'}; /* page → the day it was added */
const DS_DAYS=14;
/* pages that never get promoted or explained (own things, settings, money) */
const DS_SKIP=['friends','settings','admin','saved','drafts','storyarch','verify','coins'];
/* where to start, one line per page */
const DS_START={
 study:'დაიწყე ლექციების ცხრილის შევსებით, დანარჩენი თავისით დაგიკავშირდება.',
 langs:'აირჩიე ენა და გაიარე პირველი გაკვეთილი. ყველა გაკვეთილი ღიაა.',
 schedule:'დაამატე პირველი ლექცია და ცხრილი მთავარზეც გამოჩნდება.',
 exams:'ჩაწერე უახლოესი გამოცდა ან დავალება და ვადა აღარ დაგავიწყდება.',
 notes:'შექმენი პირველი კონსპექტი და, თუ გინდა, გაუზიარე კლასელებს.',
 classmates:'იპოვე შენი სკოლა ან უნივერსიტეტი და შეუერთდი კლასს.',
 tips:'გადახედე რჩევებს და ისწავლე უფრო მარტივად.',
 rooms:'შედი ოთახში ან გახსენი საკუთარი და დაპატიჟე ხალხი.',
 groups:'შეუერთდი არსებულ ჯგუფს ან შექმენი ახალი.',
 pages:'გამოიწერე საინტერესო არხი ან გახსენი საკუთარი.',
 events:'იპოვე შეხვედრა ახლოს ან შექმენი შენი.',
 map:'გახსენი რუკა და ნახე ვინ არის ახლოს, ვინც მდებარეობას გაგიზიარებს.',
 albums:'შექმენი ალბომი და ჩააყარე ფოტოები.',
 market:'დაათვალიერე განცხადებები ან დადე შენი.',
 jobs:'შეავსე CV ან ნახე ღია ვაკანსიები.',
 places:'მოძებნე ადგილი ახლოს ან დაამატე საყვარელი.',
 rides:'გამოაცხადე მგზავრობა ან შეუერთდი სხვის.',
 help:'ითხოვე დახმარება ან შესთავაზე სხვას.',
 films:'აირჩიე ფილმი და ჩართე. შემდეგ გვერდი გაგრძელებას გაგახსენებს.',
 sport:'შედი მატჩის ოთახში მატჩის დროს და ესაუბრე ხალხს.',
 tour:'ნახე ტურნირები და დარეგისტრირდი.',
 calendar:'დაამატე ახლობლის დაბადების დღე და დროულად შეგახსენებ.',
 namedays:'მოძებნე სახელი და ნახე, როდის აქვს სახელის დღე.',
 tree:'დაამატე ოჯახის წევრები და ააგე შენი გვარის ხე.',
 daily:'შეასრულე დღის სამი დავალება და შეინარჩუნე 🔥 სერია.'};
const dsSeen=()=>store.get('seen.p',{})||{};
const dsMark=k=>{const s=dsSeen();if(s[k])return;s[k]=1;store.set('seen.p',s)};
/* the key of a menu item: 'rooms' repeats with its own argument */
const dsKey=it=>it[0]+(it[4]?':'+it[4]:'');
const dsAll=()=>{const o=[];SVGROUPS.forEach(g=>g[6].forEach(it=>{if(!DS_SKIP.includes(it[0]))o.push([it,g])}));return o};
const dsIsNew=it=>{const d=DS_NEW[it[0]];if(!d||dsSeen()[dsKey(it)])return false;const t=Date.parse(d+'T00:00:00');return Date.now()-t<DS_DAYS*864e5};
/* the little mark next to a service's name (menu rows, side panel) */
const dsNew=it=>dsIsNew(it)&&!hid('discover')?'<i class="nw">ახალი</i>':'';
const dsNewIn=g=>hid('discover')?0:g[6].filter(dsIsNew).length;

/* ---- the card on the home page ---- */
const dsDay=()=>Math.floor((Date.now()+4*36e5)/864e5); /* Tbilisi's day */
const dsHash=s=>{let h=0;for(const c of String(s))h=(h*31+c.charCodeAt(0))|0;return Math.abs(h)};
function dsPick(){
 const seen=dsSeen(),ok=dsAll().filter(([it])=>it[0]!=='daily'&&itemOk(it)&&!seen[dsKey(it)]); /* the challenges have their own card right above */
 if(!ok.length)return null;
 const day=dsDay(),keep=store.get('disc.pick',null);
 if(keep&&keep.d===day){const f=ok.find(([it])=>dsKey(it)===keep.k);if(f)return f}
 const fresh=ok.filter(([it])=>dsIsNew(it)),pool=fresh.length?fresh:ok;
 const f=pool[(day+dsHash(ME&&ME.id))%pool.length];store.set('disc.pick',{d:day,k:dsKey(f[0])});return f}
function loadDisc(){const el=$('#disc');if(!el)return;el.innerHTML='';
 if(!ME||ME.offline||hid('discover')||store.get('disc.x',0)===dsDay())return;
 /* a brand-new person has the first steps there already: not two cards at once */
 const fs=$('#fsteps');if(fs&&fs.children.length)return;
 const p=dsPick();if(!p)return;const [it,g]=p,s=typeof SVART!=='undefined'&&SVART[it[0]],a=s?s[0]:g[4][0],b=s?s[1]:g[4][1],art=typeof svArt==='function'?svArt(it[0]):'';
 el.innerHTML=`<section class="dsc" style="--a:${a};--b:${b}" aria-label="გაიცანი"><button class="dsx" data-a="discx" data-k="${dsKey(it)}" aria-label="ეს უკვე ვიცი">${ic('x')}</button>
  <span class="dsart" aria-hidden="true">${art||ic(it[1])}</span>
  <div class="dsb"><em>გაიცანი${dsIsNew(it)?' · ახალი':''}</em><b>${esc(it[2])}</b><p>${esc(it[3])}</p>
  <button class="dsgo" data-a="mnugo" data-p="${it[0]}"${it[4]?` data-arg="${it[4]}"`:''}>სცადე${ic('chev')}</button></div></section>`}
/* the cross: this one is known already, the next one comes tomorrow */
A.discx=t=>{dsMark(t.dataset.k);store.set('disc.x',dsDay());const el=$('#disc');if(el)el.innerHTML=''};

/* ---- the first time a service is opened ---- */
function dsIntro(key,arg){
 const o=$('#intro');if(o)o.remove();
 const k=key==='rooms'&&arg?'rooms:'+arg:key,hit=dsAll().find(([it])=>dsKey(it)===k)||dsAll().find(([it])=>it[0]===key);
 if(!hit)return;
 const was=dsSeen()[dsKey(hit[0])];dsMark(dsKey(hit[0]));
 if(was||!DS_START[key]||!ME||ME.offline||hid('discover'))return;
 const [it,g]=hit,box=document.createElement('aside');box.id='intro';box.className='intro';box.setAttribute('role','note');
 box.style.setProperty('--a',g[4][0]);
 box.innerHTML=`<span class="intic">${ic(it[1])}</span><div class="grow"><b>${esc(it[2])}</b><p>${esc(it[3])}</p><p class="ints">${esc(DS_START[key])}</p></div><button class="intok" data-a="introx">გასაგებია</button>`;
 const app=$('#app');if(app)app.appendChild(box);
 requestAnimationFrame(()=>box.classList.add('on'))}
A.introx=()=>{const o=$('#intro');if(!o)return;o.classList.remove('on');setTimeout(()=>o.remove(),220)};

/* a page or a tab opened: the card of the one before goes, the new one may show its own; this is counted as seen */
function dsWrap(){if(dsWrap.done||typeof go!=='function'||typeof openPage!=='function')return;dsWrap.done=1;
 const op=openPage,og=go;
 openPage=function(id,...a){const o=$('#intro');if(o)o.remove();const r=op.call(this,id,...a);
  if(PG[id]&&!a[2]&&dsAll().some(([it])=>it[0]===id))setTimeout(()=>{if(S.page&&S.page.id===id)dsIntro(id,a[0])},500);return r};
 go=function(tab,...a){const o=$('#intro');if(o)o.remove();const r=og.call(this,tab,...a);
  if(!PG[tab]&&dsAll().some(([it])=>it[0]===tab))setTimeout(()=>{if(!S.page&&S.tab===tab)dsIntro(tab)},500);return r}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',dsWrap);else setTimeout(dsWrap,0);
