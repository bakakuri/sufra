/* people: profiles, friends, notifications, stories, clips, gifts, block, report */
let FRIENDS=new Set(),PENDING_IN=new Set(),PENDING_OUT=new Set(),BLOCKED=new Set();
async function loadFriends(){try{const rows=await q(sb.from('friendships').select('requester,addressee,status').or(`requester.eq.${ME.id},addressee.eq.${ME.id}`));
 FRIENDS=new Set();PENDING_IN=new Set();PENDING_OUT=new Set();rows.forEach(r=>{const o=r.requester===ME.id?r.addressee:r.requester;if(r.status==='accepted')FRIENDS.add(o);else if(r.addressee===ME.id)PENDING_IN.add(o);else PENDING_OUT.add(o)});
 const b=await q(sb.from('blocks').select('blocked').eq('blocker',ME.id));BLOCKED=new Set(b.map(x=>x.blocked));await loadProfiles([...FRIENDS,...PENDING_IN]);renderBadges()}catch(e){}}
function friendBtn(id){if(id===ME.id)return '';if(FRIENDS.has(id))return `<button class="btn ghost" data-a="friendmenu" data-u="${id}">${ic('check')}მეგობრები</button>`;
 if(PENDING_IN.has(id))return `<button class="btn" data-a="acceptfriend" data-u="${id}">დადასტურება</button>`;if(PENDING_OUT.has(id))return `<button class="btn ghost" data-a="cancelfriend" data-u="${id}">მოთხოვნა გაგზავნილია</button>`;
 return `<button class="btn" data-a="addfriend" data-u="${id}">${ic('plus')}მეგობრად დამატება</button>`}
A.addfriend=async t=>{const id=t.dataset.u;t.disabled=true;try{if(PENDING_IN.has(id)){await A.acceptfriend(t);return}await q(sb.from('friendships').insert({requester:ME.id,addressee:id}));PENDING_OUT.add(id);const k=t.closest('.fbk');if(k){k.innerHTML=`<button class="btn sm ghost" data-a="cancelfriend" data-u="${id}">${ic('check')}გაგზავნილია</button>`;burst(k.firstChild)}else{t.outerHTML=friendBtn(id).replace('class="btn ghost"','class="btn ghost sm"');burst(t)}toast('მოთხოვნა გაიგზავნა')}catch(e){toast(errMsg(e));t.disabled=false}};
A.acceptfriend=async t=>{const id=t.dataset.u;try{await q(sb.from('friendships').update({status:'accepted'}).eq('requester',id).eq('addressee',ME.id));PENDING_IN.delete(id);FRIENDS.add(id);renderBadges();toast('ახლა მეგობრები ხართ');confetti();const c=t.closest('.fbc');if(c)fbGone(c,()=>{if(S.page)rp()});else if(S.page)rp()}catch(e){toast(errMsg(e))}};
A.declinefriend=async t=>{const id=t.dataset.u;try{await q(sb.from('friendships').delete().eq('requester',id).eq('addressee',ME.id));PENDING_IN.delete(id);renderBadges();const c=t.closest('.fbc');if(c)fbGone(c,rp);else rp()}catch(e){toast(errMsg(e))}};
A.cancelfriend=async t=>{const id=t.dataset.u;try{await q(sb.from('friendships').delete().eq('requester',ME.id).eq('addressee',id));PENDING_OUT.delete(id);const k=t.closest('.fbk');if(k)k.innerHTML=`<button class="btn sm" data-a="addfriend" data-u="${id}">${ic('plus')}დამატება</button><button class="btn sm ghost" data-a="sughide" data-u="${id}">მოშორება</button>`;else rp()}catch(e){toast(errMsg(e))}};
A.friendmenu=t=>{const id=t.dataset.u;sheet(head(esc(pname(id)))+`<div class="reasons"><button data-a="chatwith" data-u="${id}">შეტყობინება</button><button data-a="gift" data-u="${id}">საჩუქრის გაგზავნა</button><button class="warnbtn" data-a="unfriend" data-u="${id}">მეგობრობის გაუქმება</button></div>`,'short')};
A.unfriend=t=>{const id=t.dataset.u;confirmSheet('მეგობრობის გაუქმება',`${esc(pname(id))} აღარ იქნება შენს მეგობრებში.`,'გაუქმება',async()=>{await q(sb.from('friendships').delete().or(`and(requester.eq.${ME.id},addressee.eq.${id}),and(requester.eq.${id},addressee.eq.${ME.id})`));FRIENDS.delete(id);rp()},true)};

/* profile page */
R.me=()=>{view.innerHTML=pgHead('პროფილი')+`<div id="ub">${skel(2)}</div>`;$('.pghead [data-a="back"]',view)?.remove();$('.pghead',view)?.classList.add('tabhead');loadUser(ME.id)};
PG.user={r(id){const mine=id===ME.id;view.innerHTML=(mine&&!S.page?'':pgHead(''))+`<div id="ub">${skel(2)}</div>`;loadUser(id)}};
/* the shared albums are not on a profile: they are among the services */
const PTABS_ME=[['posts','edit','პოსტები'],['photos','image','ფოტოები'],['cv','school','CV'],['saved','bookmark','შენახული']];
const PTABS_OTHER=[['posts','edit','პოსტები'],['photos','image','ფოტოები'],['friends','users','მეგობრები'],['cv','school','CV']];
/* "my space": one row of shortcuts under the numbers, scrolled sideways; the verification shortcut leads while there is no tick */
const myTiles=p=>[...(p.verified?[]:[['page','verify','shield','ვერიფიკაცია','var(--super)']]),['page','friends','users','მეგობრები','var(--wine)',PENDING_IN.size],['ptsheet','guests','eye','სტუმრები','var(--super)'],['badges','','trophy','ნიშნები','var(--gold)'],['ptsheet','gifts','gift','საჩუქრები','var(--nope)'],['page','storyarch','story','ისტორიები','var(--wine)'],['tree','','tree','ოჯახის ხე','var(--vine)'],['page','close','star','ახლო მეგობრები','var(--gold)'],['page','drafts','clock','დრაფტები','var(--muted)'],['page','namedays','cal','ანგელოზის დღე','var(--vine)']];
const spaceHTML=p=>myTiles(p).map(([a,pg,i,l,c,badge])=>`<button class="psp" data-a="${a}" ${a==='page'?`data-p="${pg}"`:a==='ptsheet'?`data-k="${pg}"`:a==='badges'?`data-u="${p.id}"`:''}><span class="pspi" style="--c:${c}">${ic(i)}</span><span>${l}</span>${a==='badges'?'<em id="psbn"></em>':''}${badge?`<i class="badge">${badge}</i>`:''}</button>`).join('');
async function loadUser(id){const mine=id===ME.id;let p;try{if(mine){ME=await rpc('my_profile');p=ME}else{const d=await q(sb.from('profiles').select(PCOLS).eq('id',id).maybeSingle());if(!d){$('#ub').innerHTML=empty('პროფილი ვერ მოიძებნა');return}PC.set(id,d);p=d}}catch(e){const u=$('#ub');if(u)u.innerHTML=empty('ვერ ჩაიტვირთა',errMsg(e));return}
 if(!mine&&!ME.privacy?.guest)sb.from('profile_visits').upsert({visitor:ME.id,visited:id,visited_at:new Date().toISOString()},{onConflict:'visitor,visited'}).then(()=>{});
 /* four numbers, as in the app: posts, friends, the reactions the posts got, and my coins (someone else's: the friends we share) */
 let nf=0,np=0,mut=0,nl=null;try{const[f,c,m,l]=await Promise.all([sb.from('friendships').select('requester',{count:'exact',head:true}).eq('status','accepted').or(`requester.eq.${id},addressee.eq.${id}`),sb.from('posts').select('id',{count:'exact',head:true}).eq('author',id).eq('draft',false),mine?Promise.resolve(0):rpc('mutual_friends',{other:id}),sb.from('reactions').select('post_id,posts!inner(author)',{count:'exact',head:true}).eq('posts.author',id).then(r=>r.error?null:r.count,()=>null)]);nf=f.count||0;np=c.count||0;mut=m||0;nl=l}catch(e){}
 const tabs=mine?PTABS_ME:PTABS_OTHER;if(!tabs.find(t=>t[0]===S.ptab))S.ptab='posts';
 const ub=$('#ub');if(!ub)return;const blocked=BLOCKED.has(id);
 const role=p.role==='admin'?'ადმინისტრატორი':p.role==='moderator'?'მოდერატორი':'';
 const thought=String(p.bio||'').trim(),cloud=!!thought||mine,ti=Math.max(0,tabs.findIndex(t=>t[0]===S.ptab));
 const st=[['posts',np,'პოსტი','edit','#6366F1'],['friends',nf,'მეგობარი','users','#0EA5E9'],['likes',nl,'მოწონება','heart','#E11D48'],mine?['coins',ME.coins??0,'მონეტა','coin','#E0A100']:['mutual',mut,'საერთო','uadd','#10B981']];
 ub.innerHTML=`<div class="pfh${cloud?'':' nocl'}">
  <div class="pcov${mine?' own':''}"${mine?' data-a="epcover" role="button" tabindex="0" aria-label="ფონის შეცვლა"':''}>${p.cover_url?`<img src="${esc(p.cover_url)}" alt="">`:`<img src="${art('mtn',(p.hue||7)+11,560,200)}" alt="">`}<i class="pcovsh" aria-hidden="true"></i>${mine?`<span class="pcam">${ic('camera')}ფონის შეცვლა</span>`:''}</div>
  ${cloud?`<i class="pfb b1" aria-hidden="true"></i><i class="pfb b2" aria-hidden="true"></i><div class="pfcl">${mine?`<button class="pthought${thought?'':' pth0'}" data-a="editprofile" aria-label="${thought?'ჩემი ფიქრის შეცვლა':'ჩემი ფიქრის დაწერა'}">`:'<div class="pthought">'}<span>${esc(thought||'რას ფიქრობ? დაწერე აქ…')}</span>${mine?'</button>':'</div>'}</div>`:''}
  <button class="pav2" data-a="${mine?'epavatar':'avview'}" data-u="${id}" aria-label="${mine?'პროფილის ფოტოს შეცვლა':'ფოტოს ნახვა'}">${av(p,104)}${mine?`<span class="pcam2">${ic('camera')}</span>`:isOnline(id)?'<i class="ond big" aria-label="ონლაინ"></i>':''}</button></div>
 <section class="pro2 pf">
  <h1 class="pro2n">${esc(p.name)}${vb(p)}</h1>
  <p class="pro2m">${p.username?'':`<span class="ptopb" id="ptopb" data-u="${id}"></span>`}${[p.username?`<span class="pmu">@${esc(p.username)}<span class="ptopb" id="ptopb" data-u="${id}"></span></span>`:'',p.city?ic('pin')+esc(p.city):'',!mine&&isOnline(id)?'<i class="ond"></i>ონლაინ':'',role,p.banned?'<span class="pban">შეზღუდულია</span>':''].filter(Boolean).join('<span class="dotsep">·</span>')}</p>
  <div class="pfinfo" data-u="${id}"><button class="pfinfo-h" data-a="pfinfo" data-u="${id}" aria-expanded="false"><span class="pfii">${ic('info')}</span><span class="pfinfo-t"><b>ინფორმაცია</b><span class="dotsep">·</span><em>${esc(p.name)}</em></span><span class="pfchev">${ic('chev')}</span></button><div class="pfinfo-b" hidden></div></div>
  <div class="pro2row${mine?'':' oth'}">${mine?`<button class="btn" data-a="editprofile">${ic('edit')}<span>რედაქტირება</span></button><button class="btn ghost" data-a="page" data-p="settings">${ic('gear')}<span>პარამეტრები</span></button><button class="ibtn sq" data-a="sharepro" data-u="${id}" aria-label="პროფილის გაზიარება">${ic('share')}</button>`
   :blocked?`<button class="btn ghost" data-a="unblock" data-u="${id}">განბლოკვა</button><button class="ibtn sq" data-a="umore" data-u="${id}" aria-label="მეტი">${ic('more')}</button>`:`${friendBtn(id)}<button class="btn ghost" data-a="chatwith" data-u="${id}">${ic('msg')}<span>მიწერა</span></button><button class="ibtn sq" data-a="umore" data-u="${id}" aria-label="მეტი">${ic('more')}</button>`}</div>
  <div class="pfst">${st.map(([k,n,l,i,c],j)=>`<button class="pfs${k==='coins'?' coins':''}" data-a="pstat" data-k="${k}" data-u="${id}" style="--c:${c};--d:${j*70}ms">${k==='coins'&&bonusWaits()?`<i class="pfplus" title="დღის ბონუსი გელოდება">${ic('plus')}</i>`:''}${ic(i)}<b${k==='coins'?' class="coinv"':''} data-n="${n??''}">${n==null?'·':grp(n)}</b><span>${l}</span></button>`).join('')}</div>
  ${mine?`<nav class="pspace" aria-label="ჩემი სივრცე">${spaceHTML(p)}</nav>`:''}<div id="hlrow"></div></section>
 <div class="pftabs" role="tablist" style="--n:${tabs.length};--i:${ti}"><i class="pftind" aria-hidden="true"></i>${tabs.map(([k,i,l])=>`<button role="tab" data-a="ptab" data-p="${k}" data-u="${id}" aria-selected="${S.ptab===k}">${ic(i)}<span>${l}</span></button>`).join('')}</div><div id="ptabb">${skel(2)}</div>`;
 const h=$('.pghead:not(.tabhead) h2');if(h)h.textContent=p.name;pfCloud();pfCount();loadPTab(id);loadHighlights(id);loadBadges(id)}
/* "12 450": thousands apart, as in the app */
const grp=n=>String(Math.round(+n||0)).replace(/\B(?=(\d{3})+(?!\d))/g,' ');
/* the numbers count up from zero */
function pfCount(){if(RM())return;$$('.pfs b[data-n]').forEach(b=>{const n=+b.dataset.n;if(!(n>0))return;const t0=performance.now();(function f(t){const k=Math.min(1,(t-t0)/700),e=1-Math.pow(1-k,3);if(!b.isConnected)return;b.textContent=grp(n*e);if(k<1)requestAnimationFrame(f)})(t0)})}
/* the thought (the bio) in a cloud coming out of the picture: a rounded body with bumps all round its edge, drawn round
   the words however many there are (the lines first, then the fill over them, so only the outer half of the edge stays) */
function cloudSVG(w,h){const r=9,at=[],bump=(a,b)=>{const d=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.min(60,Math.max(1,Math.round(d/(r*1.55))));for(let i=0;i<n;i++)at.push([a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n])};
 const tl=[r,r],tr=[w-r,r],br=[w-r,h-r],bl=[r,h-r];bump(tl,tr);bump(tr,br);bump(br,bl);bump(bl,tl);
 const body=`<rect x="${r*.55}" y="${r*.55}" width="${(w-r*1.1).toFixed(1)}" height="${(h-r*1.1).toFixed(1)}" rx="${r*1.6}"/>`,cs=at.map(([x,y])=>`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}"/>`).join('');
 return `<svg class="pthsvg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><g class="e">${body}${cs}</g><g class="f">${body}${cs}</g></svg>`}
function pfCloud(){const el=$('.pthought');if(!el)return;const draw=()=>{if(!el.isConnected)return;const w=el.offsetWidth,h=el.offsetHeight;if(w<30||h<24)return;const k=w+'x'+h;if(el._k===k)return;el._k=k;const s=$('.pthsvg',el);if(s)s.remove();el.insertAdjacentHTML('afterbegin',cloudSVG(w,h))};draw();if(window.ResizeObserver)new ResizeObserver(draw).observe(el)}
/* "ინფორმაცია · name": everything about them, by kind (study, places, family, dates, games, on Peera), folded under one
   button; on my own page the empty ones are there too, as "+" to fill in */
const pfRow=(icon,label,value,act,add)=>`<${act?'button':'div'} class="pfir${add?' add':''}"${act||''}><span class="pfiri">${ic(add?'plus':icon)}</span><span class="pfirt"><small>${label}</small><b>${value}</b></span>${act?`<span class="pfirc">${ic('chev')}</span>`:''}</${act?'button':'div'}>`;
const eduTxt=e=>`${esc(e.k==='uni'?uniShort(e):e.n)}${e.k==='uni'&&e.f?' · '+esc(e.f):''}${e.y1||e.y0?' · '+(e.k==='uni'?(e.y0||'')+(e.y1?'–'+e.y1:''):e.y1):''}${e.cls?' „'+esc(e.cls)+'“':''}`;
async function pfInfoBody(id){const mine=id===ME.id,base=mine?ME:(prof(id)||{});
 const[x,E,jr,js,bd]=await Promise.all([q(sb.from('profiles').select('home_place,home_region,abroad,surname,created_at,nameday,nameday_label,city,verified,role,name').eq('id',id).maybeSingle()).catch(()=>null),typeof kuEduOf==='function'?kuEduOf(id).catch(()=>[]):[],q(sb.from('jk_ratings').select('rating,games,wins').eq('user_id',id).maybeSingle()).catch(()=>null),q(sb.from('jk_stats').select('g,w').eq('user_id',id).maybeSingle()).catch(()=>null),q(sb.from('achievements').select('code').eq('user_id',id)).catch(()=>[])]);
 const p=Object.assign({},base,x||{}),nd=nameDaysOf(p).map(([md])=>Object.assign({md},nextDate(md))).sort((a,b)=>a.n-b.n)[0];
 const jg=(js&&js.g)||(jr&&jr.games)||0,jw=(js&&js.w)||(jr&&jr.wins)||0,got=(bd||[]).filter(r=>BADGES[r.code]).length,all=Object.keys(BADGES).length,since=p.created_at?new Date(p.created_at):null;
 const ed=' data-a="editprofile"',G=[
  ['სწავლა',[...(E||[]).map(e=>pfRow(e.k==='uni'?'school':'book',e.k==='uni'?'უნივერსიტეტი':'სკოლა',eduTxt(e),mine?' data-a="page" data-p="edu"':'')),...(mine&&!(E||[]).length?[pfRow('school','დაამატე','სკოლა ან უნივერსიტეტი',' data-a="page" data-p="edu"',1)]:[])]],
  ['ადგილები',[p.city?pfRow('pin','ცხოვრობს',esc(p.city)):mine?pfRow('pin','დაამატე','ქალაქი, სადაც ცხოვრობ',ed,1):'',
   p.home_place?pfRow('home','წარმოშობით',esc([p.home_place,p.home_region&&p.home_region!==p.home_place?p.home_region:''].filter(Boolean).join(', '))):mine?pfRow('home','დაამატე','საიდან ხარ წარმოშობით',ed,1):'',
   p.abroad?pfRow('send','ემიგრაციაში',esc(p.abroad)):'']],
  ['ოჯახი',[p.surname?pfRow('users','გვარი',esc(p.surname),` data-a="surname" data-s="${esc(p.surname)}"`):mine?pfRow('users','დაამატე','გვარი',ed,1):'',pfRow('tree','ოჯახის ხე',mine?'ჩემი ოჯახის ხე':'ნახვა',` data-a="tree" data-u="${id}"`)]],
  ['თარიღები',[nd?pfRow('cal','ანგელოზის დღე',mdTxt(nd.md),mine?' data-a="page" data-p="namedays"':''):'']],
  ['თამაშები',[jg?pfRow('cards','ჯოკერი',`${jr&&jr.rating?jr.rating+' რეიტინგი · ':''}${jg} თამაში · ${jw} მოგება`,` data-a="pstat" data-k="games" data-u="${id}"`):pfRow('cards','სათამაშო ბარათი','რეიტინგები და ჯოკერი',` data-a="pstat" data-k="games" data-u="${id}"`)]],
  ['Peera-ზე',[since&&!isNaN(since)?pfRow('clock','წევრია',`${MONTHS[since.getMonth()]} ${since.getFullYear()}-დან`):'',p.role==='admin'||p.role==='moderator'?pfRow('shield','როლი',p.role==='admin'?'ადმინისტრატორი':'მოდერატორი'):'',
   p.verified?pfRow('check','ვერიფიკაცია','დადასტურებულია'):mine?pfRow('shield','დაამატე','ვერიფიკაცია',' data-a="page" data-p="verify"',1):'',pfRow('trophy','ნიშნები',`${got} / ${all}`,` data-a="badges" data-u="${id}"`)]]];
 return G.map(([t,rows])=>{rows=rows.filter(Boolean);return rows.length?`<h4 class="pfig">${t}</h4>${rows.join('')}`:''}).join('')}
A.pfinfo=async t=>{const box=t.closest('.pfinfo'),b=$('.pfinfo-b',box),open=t.getAttribute('aria-expanded')!=='true';t.setAttribute('aria-expanded',String(open));box.classList.toggle('open',open);
 if(!open){b.hidden=true;return}b.hidden=false;if(b.dataset.ok)return;b.innerHTML=`<div class="pfiwait">${skel(1)}</div>`;try{b.innerHTML=await pfInfoBody(t.dataset.u);b.dataset.ok=1;staggerIn($$('.pfir',b).slice(0,12),25,30)}catch(e){b.innerHTML=`<p class="hint">${errMsg(e)}</p>`}};
A.ptab=t=>{S.ptab=t.dataset.p;$$('[data-a="ptab"]').forEach(b=>b.setAttribute('aria-selected',String(b===t)));const bar=t.closest('.pftabs');if(bar)bar.style.setProperty('--i',$$('[role="tab"]',bar).indexOf(t));loadPTab(t.dataset.u)};
A.pstat=t=>{const k=t.dataset.k,u=t.dataset.u;if(k==='games')return typeof gCardOpen==='function'?gCardOpen(u||ME.id):go('games');if(k==='coins')return openPage('coins');if(k==='friends'&&u===ME.id)return openPage('friends');
 const tab=k==='mutual'?'friends':k==='likes'?'posts':k;const b=$(`[data-a="ptab"][data-p="${tab}"]`);if(b){A.ptab(b);b.scrollIntoView({block:'start',behavior:RM()?'auto':'smooth'})}};
A.ptsheet=t=>{const k=t.dataset.k;if(k==='guests')guestsSeen();sheet(head(k==='guests'?'სტუმრები':'საჩუქრები')+`<div class="ph-body" id="ptsb" style="padding:0">${skel(3)}</div>`);loadPTab(ME.id,k,$('#ptsb'))};
A.avview=t=>{const p=prof(t.dataset.u);if(p.avatar_url)openImage(p.avatar_url)};
/* the posts of a profile are shown as a grid, as on other networks; a tap opens the viewer */
function gridHTML(rows){return `<div class="pgrid2">${rows.map(p=>{const ms=pmedia(p),m=ms.find(x=>x.type==='image')||ms[0],h=((p.ap||prof(p.author)).hue??200)%360;
 const inner=m&&!ECO()?(m.type==='video'?(mPoster(m)?`<img src="${esc(mPoster(m))}" alt="" loading="lazy" decoding="async">`:`<video src="${esc(m.url)}" muted playsinline preload="metadata"></video>`):`<img src="${esc(mSm(m))}" alt="" loading="lazy" decoding="async">`):`<span class="pgtext" style="--h:${h}">${m?ic(m.type==='video'?'clips':'image'):esc(String(p.body||'').slice(0,140))}</span>`;
 const badge=ms.length>1?`<span class="pgb">${ic('image')}${ms.length}</span>`:m&&m.type==='video'?`<span class="pgb">${ic('clips')}</span>`:p.poll?`<span class="pgb">${ic('poll')}</span>`:'';
 return `<button class="pgt${p.hidden?' is-hidden':''}" data-a="pvopen" data-pid="${p.id}" aria-label="პოსტის გახსნა">${inner}${badge}${gridGrade(p,STAT.get(p.id))}</button>`}).join('')}</div>`}
/* a photo tile carries its grade: the average when it has one, otherwise an invitation to grade someone else's photo */
function gridGrade(p,s){if(!pmedia(p).some(x=>x.type==='image'))return '';s=s||blankStat(p.id);
 if(s.my_grade)return `<span class="pgg on">${ic('star','currentColor')}${s.my_grade}${s.grade_n>1?`<small>${s.grade_avg}</small>`:''}</span>`;
 if(s.grade_n)return `<span class="pgg">${ic('star','currentColor')}${s.grade_avg}<small>${s.grade_n}</small></span>`;
 return p.author===ME.id?'':`<span class="pgg new">${ic('star')}შეაფასე</span>`}
async function loadPTab(id,k=S.ptab,el=$('#ptabb')){if(!el)return;el.innerHTML=skel(2);
 try{if(k==='posts'){const[rows0,pinRow]=await Promise.all([fetchPosts(b=>b.eq('author',id).is('group_id',null).is('repost_of',null).order('created_at',{ascending:false}).limit(60)),q(sb.from('profiles').select('pinned_post').eq('id',id).maybeSingle()).catch(()=>null)]);
   /* one post pinned on top, as on Facebook */
   const pinId=pinRow?.pinned_post||null;if(id===ME.id)ME.pinned_post=pinId;let pin=pinId?rows0.find(p=>p.id===pinId):null;if(pinId&&!pin)try{pin=(await fetchPosts(b=>b.eq('id',pinId)))[0]||null}catch(e){}
   const rows=pin?rows0.filter(p=>p.id!==pin.id):rows0;if(!el.isConnected)return;
   /* as in the app: for me a "რას ფიქრობ?" line, then the pinned post, then the posts themselves, whole */
   el.innerHTML=rows.length||pin?(id===ME.id?pfWriteHTML():'')+(pin?`<section class="ppin"><h3 class="ppinh">${ic('pin')}მიმაგრებული პოსტი</h3>${postHTML(pin)}</section>`:'')+`<div class="pfposts">${rows.map(postHTML).join('')}</div>`:empty(id===ME.id?'ჯერ არაფერი დაგიწერია':'პოსტები ჯერ არ არის',id===ME.id?'გაუზიარე მეგობრებს პირველი ფიქრი ან ფოტო.':'',id===ME.id?'<button class="btn" data-a="compose">პოსტის დაწერა</button>':'');staggerIn($$('.pfposts>.post',el).slice(0,4),40,60)}
  else if(k==='photos')await photosTab(id,el);
  else if(k==='saved'){el.innerHTML='<div class="savwrap"></div>';await savedView($('.savwrap',el),true)}
  else if(k==='albums')await profileAlbums(id,el);
  else if(k==='friends'){const rows=await q(sb.from('friendships').select('requester,addressee').eq('status','accepted').or(`requester.eq.${id},addressee.eq.${id}`).limit(200));const ids=rows.map(r=>r.requester===id?r.addressee:r.requester);await loadProfiles(ids);el.innerHTML=ids.length?`<div class="list" style="padding-top:8px">${ids.map(x=>personRow(prof(x))).join('')}</div>`:empty('მეგობრები ჯერ არ არის')}
  else if(k==='guests'){const rows=await q(sb.from('profile_visits').select('visitor,visited_at').eq('visited',ME.id).order('visited_at',{ascending:false}).limit(50));await loadProfiles(rows.map(r=>r.visitor));
   el.innerHTML=`<p class="hint" style="padding:12px 16px">ვინ ნახა შენი გვერდი${ME.privacy?.guest?'. უხილავი რეჟიმი ჩართულია: შენ სხვების სტუმრებში არ ჩანხარ':''}</p>`+(rows.length?`<div class="list">${rows.map(r=>`<button class="row" data-a="user" data-u="${r.visitor}">${av(r.visitor,44)}<span class="grow"><b>${esc(pname(r.visitor))}${vb(r.visitor)}</b><span class="sub">${ago(r.visited_at)}</span></span>${ic('eye')}</button>`).join('')}</div>`:empty('სტუმრები ჯერ არ ყოფილან'))}
  else if(k==='gifts'){const rows=await q(sb.from('gifts').select('emoji,sender,created_at').eq('recipient',ME.id).order('created_at',{ascending:false}).limit(60));await loadProfiles(rows.map(r=>r.sender));el.innerHTML=rows.length?`<div class="gifts">${rows.map(r=>`<div class="gift">${r.emoji}<small>${esc(String(pname(r.sender)).split(' ')[0])}</small></div>`).join('')}</div>`:empty('საჩუქრები ჯერ არ მიგიღია')}
  else if(k==='cv'){const cv=await q(sb.from('cvs').select('*').eq('user_id',id).maybeSingle());el.innerHTML=cv&&(cv.visible||id===ME.id)?`<div class="cvwrap">${id===ME.id?`<div class="cvbar"><span class="cvvis${cv.visible?' on':''}">${ic(cv.visible?'eye':'lock')}${cv.visible?'ყველა ხედავს':'მხოლოდ დამსაქმებლები ხედავენ'}</span><button class="btn sm ghost" data-a="page" data-p="cv">${ic('edit')}რედაქტირება</button></div>`:''}${cvHTML(cv,id)}</div>`:empty(id===ME.id?'CV ჯერ არ გაქვს':'CV არ არის გამოქვეყნებული',id===ME.id?'შექმენი და ვაკანსიებზე ერთი შეხებით გამოეხმაურე.':'',id===ME.id?'<button class="btn" data-a="page" data-p="cv">CV-ის შექმნა</button>':'')}}
 catch(e){el.innerHTML=empty('ვერ ჩაიტვირთა',errMsg(e))}}
A.openpost=t=>openPost(pidOf(t));
const pfWriteHTML=()=>`<div class="pfwrite">${av(ME,40)}<button class="pfwq" data-a="compose">რას ფიქრობ?</button><button class="ibtn pfwph" data-a="composeph" aria-label="ფოტო">${ic('image')}</button></div>`;
A.composeph=async()=>{const f=await pickFile('image/*,video/*',{multiple:true});if(f&&f.length)compose({files:f.slice(0,10)})};
/* the profile's own photos ("ფოტოები"), apart from the posts and from the shared albums: uploaded straight or into
   albums of one's own. Who sees them is the owner's choice (everyone, friends or nobody, in the privacy settings); a
   visitor who may not see them is told so, and the photos do not open. */
const PHAUD={all:'ყველა',none:'მხოლოდ შენ',friends:'მეგობრები'},PHS=new Map();
const phGrid=(ph,uid,alb)=>`<div class="phgrid">${ph.map((x,i)=>`<button class="pht" data-a="phview" data-i="${i}" data-u="${uid}" data-alb="${alb||''}" data-id="${x.id}" aria-label="ფოტო ${i+1}"><img src="${esc(safeU(x.sm)||x.url)}" alt="" loading="lazy" decoding="async"></button>`).join('')}</div>`;
async function photosTab(id,el){const mine=id===ME.id;let acc='ok';
 if(!mine)try{acc=String(await rpc('photo_access',{p_user:id})||'none')}catch(e){acc='none'}
 if(!el.isConnected)return;
 if(acc!=='ok'){const fo=acc==='friends';el.innerHTML=`<div class="phlock"><span class="phlki">${ic('lock')}</span><b>${fo?'ფოტოებს მხოლოდ მეგობრები ხედავენ':'ფოტოები დახურულია'}</b><p>${fo?'დაემეგობრე და მის ფოტოებს ნახავ.':'მან თავისი ფოტოები არავის აჩვენა.'}</p></div>`;return}
 const[al,ph]=await Promise.all([rpc('photo_albums_of',{p_user:id}).then(r=>r||[]),q(sb.from('photos').select('*').eq('owner',id).order('created_at',{ascending:false}).order('id',{ascending:false}).range(0,119))]);
 if(!el.isConnected)return;PHS.set(id+'|',{al,ph});
 el.innerHTML=`${mine?`<div class="phtop"><button class="phup" data-a="phup">${ic('camera')}<span>ფოტოს ატვირთვა</span></button><button class="phnew" data-a="phnewalb">${ic('folder')}<span>ახალი ალბომი</span></button></div><button class="phwho" data-a="page" data-p="setprivacy">${ic('eye')}<span>ფოტოებს ხედავენ: <b>${PHAUD[ME.privacy?.photos||'friends']||'მეგობრები'}</b></span>${ic('chev')}</button>`:''}
 ${al.length?`<h3 class="phh">ალბომები <span>${al.length}</span></h3><div class="phals">${al.map(a=>`<button class="phal" data-a="page" data-p="phalb" data-arg="${id}|${a.id}">${a.cover?`<img src="${esc(a.cover)}" alt="" loading="lazy">`:`<span class="phal0">${ic('image')}</span>`}<span class="phalt"><b>${esc(a.title)}</b><small>${a.n||0} ფოტო</small></span></button>`).join('')}</div>`:''}
 <h3 class="phh">ყველა ფოტო <span>${ph.length}</span></h3>${ph.length?phGrid(ph,id,''):`<div class="phnone">${empty(mine?'ჯერ ფოტო არ აგიტვირთავს':'ფოტოები ჯერ არ არის',mine?'ატვირთე ფოტოები პირდაპირ ან ალბომებად.':'')}</div>`}`;
 staggerIn($$('.pht',el).slice(0,12),20,30)}
/* photos chosen on the device go up one by one, into an album (or among all of them) */
async function phUpload(album){const fs=(await pickFile('image/*',{multiple:true})||[]).filter(f=>/^image\//.test(f.type)).slice(0,20);if(!fs.length)return 0;let n=0;
 try{for(let i=0;i<fs.length;i++){let b=fs[i];if(fs.length===1&&b.type!=='image/gif'){b=await editImage(b,{max:1600,title:'ფოტო'});if(!b)return 0}
   toast(fs.length===1?'იტვირთება…':`იტვირთება ${i+1}/${fs.length}…`);const m=await uploadMedia(b,'image');
   await q(sb.from('photos').insert({url:m.url,sm:m.sm||m.md||null,w:m.w||null,h:m.h||null,album_id:album||null,caption:''}));n++}
  toast(n===1?'ფოტო დაემატა':`${n} ფოტო დაემატა`)}catch(e){toast(/too_many/.test(String(e&&e.message||e))?'დღეში მაქსიმუმ 100 ფოტო შეიძლება':errMsg(e))}return n}
function phRefresh(){if(S.page&&S.page.id==='phalb')return rp();const el=$('#ptabb');if(el&&S.ptab==='photos')photosTab(ME.id,el)}
A.phup=async()=>{if(await phUpload(null))phRefresh()};
function askLine(title,initial='',ok='შენახვა'){return new Promise(res=>{let done=false;const fin=v=>{if(!done){done=true;res(v)}};
 sheet(head(title)+`<form class="ph-body" id="alf"><input class="field" id="alv" maxlength="60" value="${esc(initial)}" autocomplete="off" aria-label="${esc(title)}"></form><div class="ph-foot"><button class="btn ghost" data-a="close">გაუქმება</button><span class="sp"></span><button class="btn" id="alok">${ok}</button></div>`,'short',()=>fin(null));
 const go=()=>{const v=$('#alv').value.trim();if(!v)return $('#alv').focus();fin(v);closeSheet()};$('#alok').onclick=go;$('#alf').onsubmit=e=>{e.preventDefault();go()}})}
A.phnewalb=async()=>{const t=await askLine('ახალი ალბომი','','შექმნა');if(!t)return;try{const a=await q(sb.from('photo_albums').insert({title:t}).select().single());openPage('phalb',`${ME.id}|${a.id}`)}catch(e){toast(/too_many/.test(String(e&&e.message||e))?'მაქსიმუმ 50 ალბომი შეიძლება':errMsg(e))}};
/* a tap opens the photos over the screen; holding one of mine (a right click on a computer) moves it or deletes it */
let PHLP=null;
A.phview=t=>{if(PHLP&&PHLP.fired&&Date.now()-PHLP.fired<900)return;const d=PHS.get(t.dataset.u+'|'+(t.dataset.alb||''));if(!d)return;openPhotoSet(d.ph.map(x=>x.url),+t.dataset.i||0)};
function phMenu(t){const uid=t.dataset.u;if(uid!==ME.id)return;const d=PHS.get(uid+'|'+(t.dataset.alb||'')),x=d&&d.ph.find(y=>String(y.id)===t.dataset.id);if(!x)return;
 const als=(PHS.get(uid+'|')||{}).al||d.al||[];
 sheet(head('ფოტო')+`<div class="reasons">${als.some(a=>a.id!==x.album_id)?`<button data-a="phmove" data-id="${x.id}">${ic('folder')}ალბომში გადატანა</button>`:''}${x.album_id?`<button data-a="phout" data-id="${x.id}">${ic('image')}ალბომიდან ამოღება</button>`:''}<button class="warnbtn" data-a="phdel" data-id="${x.id}">${ic('trash')}წაშლა</button></div>`,'short')}
A.phdel=t=>{const id=+t.dataset.id;confirmSheet('ფოტოს წაშლა','ფოტო სამუდამოდ წაიშლება.','წაშლა',async()=>{await q(sb.from('photos').delete().eq('id',id));setTimeout(phRefresh,60)},true)};
A.phout=async t=>{closeSheet();try{await q(sb.from('photos').update({album_id:null}).eq('id',+t.dataset.id));phRefresh()}catch(e){toast(errMsg(e))}};
A.phmove=async t=>{const id=+t.dataset.id;let al=[];try{al=await rpc('photo_albums_of',{p_user:ME.id})||[]}catch(e){}
 sheet(head('რომელ ალბომში?')+`<div class="reasons">${al.map(a=>`<button data-a="phto" data-id="${id}" data-to="${a.id}">${ic('folder')}<span class="grow">${esc(a.title)}</span><small>${a.n||0} ფოტო</small></button>`).join('')}</div>`,'short')};
A.phto=async t=>{closeSheet();try{await q(sb.from('photos').update({album_id:+t.dataset.to}).eq('id',+t.dataset.id));toast('გადატანილია');phRefresh()}catch(e){toast(errMsg(e))}};
document.addEventListener('contextmenu',e=>{const b=e.target.closest('.pht');if(!b||b.dataset.u!==ME?.id)return;e.preventDefault();phMenu(b)});
document.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')return;const b=e.target.closest('.pht');if(!b||b.dataset.u!==ME?.id)return;clearTimeout(PHLP?.t);
 PHLP={x:e.clientX,y:e.clientY,b,t:setTimeout(()=>{if(!PHLP||PHLP.b!==b)return;PHLP.fired=Date.now();try{navigator.vibrate&&navigator.vibrate(12)}catch(x){}phMenu(b)},480)}},{passive:true});
['pointerup','pointercancel','pointermove'].forEach(k=>document.addEventListener(k,e=>{if(!PHLP||PHLP.fired)return;if(k==='pointermove'&&Math.hypot(e.clientX-PHLP.x,e.clientY-PHLP.y)<10)return;clearTimeout(PHLP.t);PHLP=null},{passive:true}));
/* one album: its photos three to a row; for me adding photos, renaming it, deleting it (its photos stay among all of them) */
PG.phalb={async r(arg){const[uid,aid]=String(arg||'').split('|'),mine=uid===ME.id,id=+aid;
 view.innerHTML=pgHead('ალბომი',mine?`<button class="ibtn" data-a="phadd" data-alb="${id}" aria-label="ფოტოს დამატება">${ic('plus')}</button><button class="ibtn" data-a="phalbmore" data-alb="${id}" aria-label="მეტი">${ic('more')}</button>`:'')+`<div id="phab">${skel(2)}</div>`;
 try{const[ph,a,al]=await Promise.all([q(sb.from('photos').select('*').eq('owner',uid).eq('album_id',id).order('created_at',{ascending:false}).order('id',{ascending:false}).range(0,199)),q(sb.from('photo_albums').select('id,title').eq('id',id).maybeSingle()),mine?rpc('photo_albums_of',{p_user:uid}).then(r=>r||[]):[]]);
  const el=$('#phab');if(!el)return;const h=$('.pghead h2');if(h&&a)h.textContent=a.title;PHS.set(uid+'|'+id,{ph,al,title:a&&a.title});
  el.innerHTML=ph.length?phGrid(ph,uid,id):empty('ალბომი ცარიელია',mine?'დაამატე პირველი ფოტოები.':'',mine?`<button class="btn" data-a="phadd" data-alb="${id}">ფოტოს დამატება</button>`:'');staggerIn($$('.pht',el).slice(0,12),20,30)}
 catch(e){const el=$('#phab');if(el)el.innerHTML=empty('ვერ ჩაიტვირთა',errMsg(e))}}};
A.phadd=async t=>{if(await phUpload(+t.dataset.alb))phRefresh()};
A.phalbmore=t=>{const id=+t.dataset.alb;sheet(head('ალბომი')+`<div class="reasons"><button data-a="phalbren" data-alb="${id}">${ic('edit')}სახელის შეცვლა</button><button class="warnbtn" data-a="phalbdel" data-alb="${id}">${ic('trash')}ალბომის წაშლა</button></div>`,'short')};
A.phalbren=async t=>{const id=+t.dataset.alb,cur=(PHS.get(ME.id+'|'+id)||{}).title||'';closeSheet(true);const v=await askLine('ალბომის სახელი',cur);if(!v)return;try{await q(sb.from('photo_albums').update({title:v}).eq('id',id));const h=$('.pghead h2');if(h)h.textContent=v;const d=PHS.get(ME.id+'|'+id);if(d)d.title=v}catch(e){toast(errMsg(e))}};
A.phalbdel=t=>{const id=+t.dataset.alb;confirmSheet('ალბომის წაშლა','ალბომი წაიშლება, მისი ფოტოები კი „ყველა ფოტოში“ დარჩება.','წაშლა',async()=>{await q(sb.from('photo_albums').delete().eq('id',id));setTimeout(()=>{if(S.page&&S.page.id==='phalb')history.back()},80)},true)};
/* photo and cover change straight from the profile */
async function setMyPic(kind){const cover=kind==='cover';const b=await pickImage(cover?{ratios:['169'],ratio:'169',max:1400,title:'ფონის ფოტო'}:{ratios:['1'],ratio:'1',max:640,title:'პროფილის ფოტო'});if(!b)return;
 try{toast('იტვირთება…');const url=await uploadBlob(b,'jpg');const upd=cover?{cover_url:url}:{avatar_url:url};await q(sb.from('profiles').update(upd).eq('id',ME.id));Object.assign(ME,upd);toast(cover?'ფონი შეიცვალა':'ფოტო შეიცვალა');renderTop();renderSide();if(S.tab==='me'&&!S.page||S.page?.id==='user')loadUser(ME.id)}catch(e){toast(errMsg(e))}}
A.epcover=()=>setMyPic('cover');
A.epavatar=()=>setMyPic('avatar');
/* editing my profile, as in the app: a page of its own (back arrow, "რედაქტირება", "შენახვა" at the top), the cover
   from edge to edge with the picture over its corner, then the fields with their names on their frames */
A.editprofile=()=>openPage('editprofile');
const epF=(label,inner,extra='')=>`<label class="efl${extra}"><span>${label}</span>${inner}</label>`;
PG.editprofile={r(){const p=ME;
 view.innerHTML=pgHead('რედაქტირება',`<button class="pgsave" id="ep_save">შენახვა</button>`)+`<form class="epf" id="epf">
 <div class="epcov" data-a="epcover2" role="button" tabindex="0" aria-label="ფონის შეცვლა">${p.cover_url?`<img src="${esc(p.cover_url)}" alt="">`:`<img src="${art('mtn',(p.hue||7)+11,560,200)}" alt="">`}<span class="pcam">${ic('camera')}ფონი</span><button type="button" class="epav" id="ep_av" aria-label="ფოტოს შეცვლა">${av(p,96)}<span>${ic('camera')}</span></button></div>
 <h3 class="epsec">ძირითადი</h3>
 ${epF('სახელი და გვარი',`<input id="ep_n" maxlength="60" required value="${esc(p.name)}">`)}
 ${epF('მომხმარებლის სახელი',`<i class="efat">@</i><input id="ep_u" maxlength="24" pattern="[a-z0-9_.]{3,24}" value="${esc(p.username||'')}" autocapitalize="none" placeholder="მაგ. giorgi">`,' at')}
 ${epF('გვარი',`<input id="ep_sn" maxlength="40" value="${esc(p.surname||lastWord(p.name))}" placeholder="გვარის ჯგუფისთვის">`)}
 ${epF('ჩემ შესახებ',`<textarea id="ep_b" maxlength="300" rows="3" placeholder="ორიოდე სიტყვა შენზე">${esc(p.bio||'')}</textarea>`)}<small class="epcnt" id="ep_bn">${String(p.bio||'').length}/300</small>
 <h3 class="epsec">სად ვარ</h3>
 ${epF('ქალაქი',`<input id="ep_c" list="cities2" maxlength="60" value="${esc(p.city||'')}">`)}<datalist id="cities2">${CITIES.map(c=>`<option value="${c}">`).join('')}</datalist>
 ${epF('მშობლიური კუთხე',`<select id="ep_r"><option value="">—</option>${REGIONS.map(r=>`<option${p.home_region===r?' selected':''}>${r}</option>`).join('')}</select>`)}
 ${epF('სოფელი ან ქალაქი',`<input id="ep_pl" maxlength="60" value="${esc(p.home_place||'')}" placeholder="მაგ. სიღნაღი">`)}
 ${epF('ემიგრაციაში ვარ',`<select id="ep_ab"><option value="">არა</option>${ABROAD.map(c=>`<option${p.abroad===c?' selected':''}>${c}</option>`).join('')}</select>`)}
 <h3 class="epsec">სხვა</h3>
 <button type="button" class="eprow" data-a="setnd"><span class="cn-tile" style="--c:var(--wine);--s:40px">${ic('cal')}</span><span class="grow"><b>ანგელოზის დღე</b><small>${p.nameday?mdTxt(p.nameday):'მითითება'}</small></span>${ic('chev')}</button>
 <label class="eprow"><span class="cn-tile" style="--c:#F59E0B;--s:40px">${ic('store')}</span><span class="grow"><b>ბიზნეს ანგარიში</b><small>გვერდები და რეკლამა</small></span><input type="checkbox" class="tgl" id="ep_biz"${p.is_business?' checked':''}></label>
 <p class="note">პირადი ინფორმაციის, შეტყობინებების და უსაფრთხოების პარამეტრები „პარამეტრებშია“.</p></form>`;
 const upd={};
 const pickAv=async()=>{const b=await pickImage({ratios:['1'],ratio:'1',max:640,title:'პროფილის ფოტო'});if(!b)return;try{toast('იტვირთება…');upd.avatar_url=await uploadBlob(b,'jpg');$('#ep_av').innerHTML=`<img class="av" style="--s:96px" src="${upd.avatar_url}" alt=""><span>${ic('camera')}</span>`}catch(e){toast(errMsg(e))}};
 $('#ep_av').onclick=e=>{e.stopPropagation();pickAv()};
 A.epcover2=async()=>{const b=await pickImage({ratios:['169'],ratio:'169',max:1400,title:'ფონის ფოტო'});if(!b)return;try{toast('იტვირთება…');upd.cover_url=await uploadBlob(b,'jpg');const im=$('.epcov img');if(im)im.src=upd.cover_url}catch(e){toast(errMsg(e))}};
 $('#ep_u').oninput=e=>{e.target.value=e.target.value.toLowerCase().replace(/[^a-z0-9_.]/g,'')};
 $('#ep_b').oninput=e=>{const n=$('#ep_bn');if(n)n.textContent=e.target.value.length+'/300'};
 $('#epf').onsubmit=e=>{e.preventDefault();$('#ep_save').click()};
 $('#ep_save').onclick=async()=>{const b=$('#ep_save');b.disabled=true;Object.assign(upd,{name:$('#ep_n').value.trim()||p.name,username:$('#ep_u').value.trim()||null,bio:$('#ep_b').value.trim(),city:$('#ep_c').value.trim(),is_business:$('#ep_biz').checked,surname:$('#ep_sn').value.trim().replace(/\s+/g,' '),home_region:$('#ep_r').value,home_place:$('#ep_pl').value.trim(),abroad:$('#ep_ab').value});
  try{await q(sb.from('profiles').update(upd).eq('id',ME.id));Object.assign(ME,upd);toast('შენახულია');renderTop();renderSide();if(S.page?.id==='editprofile')history.back()}catch(e){toast(/unique|duplicate/i.test(e.message)?'ეს მომხმარებლის სახელი დაკავებულია':errMsg(e));b.disabled=false}}}};

/* people cards in a sideways row, as on Facebook: a big photo, the name, what we share, two buttons. Raised on a soft
   shadow; they lift on hover, give under a finger, and slide away when answered or put aside. */
const SUGHIDE='sughide';
const sugHidden=()=>new Set(store.get(SUGHIDE,[]));
function fbCard(p,kind,i){const id=p.id,h=(p.hue??200)%360,ini=esc((String(p.name||'?').trim()[0])||'?');
 const ph=p.avatar_url?`<img src="${esc(p.avatar_url)}" alt="" loading="lazy">`:`<span class="fbi" style="--h:${h}" aria-hidden="true">${ini}</span>`;
 const on=kind==='fr'&&isOnline(id),sub=kind==='req'?'მეგობრობას გთხოვს':kind==='fr'?(on?'<i class="frdot2"></i>ონლაინ':ic('pin')+esc(p.city||p.home_place||'მეგობარი')):p.mutual?`${ic('users')}${p.mutual} საერთო მეგობარი`:esc(p.city||'Peera-ზეა');
 const btns=kind==='fr'?`<button class="btn sm" data-a="chatwith" data-u="${id}">${ic('msg')}მიწერა</button><button class="btn sm ghost" data-a="user" data-u="${id}">პროფილი</button>`:kind==='req'?`<button class="btn sm" data-a="acceptfriend" data-u="${id}">დადასტურება</button><button class="btn sm ghost" data-a="declinefriend" data-u="${id}">წაშლა</button>`
  :PENDING_OUT.has(id)?`<button class="btn sm ghost" data-a="cancelfriend" data-u="${id}">${ic('check')}გაგზავნილია</button>`
  :`<button class="btn sm" data-a="addfriend" data-u="${id}">${ic('plus')}დამატება</button><button class="btn sm ghost" data-a="sughide" data-u="${id}">მოშორება</button>`;
 return `<article class="fbc" style="--i:${Math.min(i||0,8)}" data-u="${id}"><button class="fbph" data-a="user" data-u="${id}" tabindex="-1" aria-hidden="true">${ph}</button>${on?'<span class="fbon"><i></i>ონლაინ</span>':''}<div class="fbb"><button class="fbn" data-a="user" data-u="${id}"><b>${esc(p.name)}${vb(p)}</b><span${on?' class="on"':''}>${sub}</span></button><div class="fbk">${btns}</div></div></article>`}
function fbRow(list,kind){return `<div class="fbwrap"><button class="fbar prev" data-a="fbscroll" data-d="-1" aria-label="უკან">${ic('back')}</button><div class="fbrow" role="list">${list.map((p,i)=>fbCard(p,kind,i)).join('')}</div><button class="fbar next" data-a="fbscroll" data-d="1" aria-label="წინ">${ic('back')}</button></div>`}
/* the arrows (on a computer) show only where there is more to see */
function fbEdges(root){(root||document).querySelectorAll('.fbrow').forEach(r=>{const w=r.parentElement,f=()=>{w.classList.toggle('at-start',r.scrollLeft<8);w.classList.toggle('at-end',r.scrollLeft+r.clientWidth>=r.scrollWidth-8)};if(!r._fb){r._fb=1;r.addEventListener('scroll',f,{passive:true})}f()})}
A.fbscroll=t=>{const r=t.parentElement.querySelector('.fbrow');if(r)r.scrollBy({left:(+t.dataset.d||1)*Math.max(180,r.clientWidth*.8),behavior:'smooth'})};
/* a card goes: it slides down and the others close the gap */
function fbGone(c,then){if(!c){then&&then();return}const w=c.offsetWidth;c.style.setProperty('--w',w+'px');c.classList.add('out');setTimeout(()=>{const row=c.closest('.fbrow');c.remove();if(row&&!row.children.length){const sec=row.closest('.fbsec,.suggest');if(sec)sec.remove()}else fbEdges();then&&then()},matchMedia('(prefers-reduced-motion:reduce)').matches?0:330)}
A.sughide=t=>{const id=t.dataset.u,h=[...sugHidden()].filter(x=>x!==id);h.push(id);store.set(SUGHIDE,h.slice(-300));fbGone(t.closest('.fbc'))};

/* friends, as in the app: a switch whose marker slides between all friends, requests and people you may know. Friends:
   my relatives first (the people on Peera in my family tree, each with the tree's word for them), then the friends online
   now in a row, then all of them as raised photo cards. Requests: each a card with its two answers; one accepted stays,
   saying you are friends now. People you may know: two to a row, the picture large. */
const FRS={seg:null,find:'',allOn:false,kin:null,sug:null,acc:new Set()};
A.sugall=()=>{FRS.want=2;go('friends')};
PG.friends={r(){FRS.seg=FRS.want??null;FRS.want=null;FRS.find='';FRS.allOn=false;FRS.acc=new Set();view.innerHTML=pgHead('მეგობრები',`<button class="ibtn" data-a="page" data-p="map" aria-label="ლაივ რუკა">${ic('locate')}</button><button class="ibtn" data-a="frsearch" aria-label="ხალხის ძებნა">${ic('search')}</button>`)+`<div class="frtop" id="frtop"></div><div id="frb">${skel(3)}</div>`;loadFriendsPage()}};
A.frsearch=()=>{S.stab='people';openPage('search')};
async function loadFriendsPage(){await loadFriends();if(!$('#frb'))return;
 const sug=rpc('friend_suggestions',{p_limit:30}).then(r=>{r=r||[];r.forEach(p=>PC.set(p.id,Object.assign(PC.get(p.id)||{},p)));FRS.sug=r}).catch(()=>{FRS.sug=FRS.sug||[]});
 const kin=myRelatives().then(r=>{FRS.kin=r}).catch(()=>{FRS.kin=FRS.kin||[]});
 await loadProfiles([...PENDING_OUT,...PENDING_IN]);if(FRS.seg==null)FRS.seg=PENDING_IN.size?1:0;frRender();
 await Promise.all([sug,kin]);if($('#frb'))frRender()}
/* the people on Peera in my family tree (their request answered), each with the tree's word for them */
async function myRelatives(){const rows=await q(sb.from('kin').select('id,anchor,relative,relation,sex,status').eq('owner',ME.id).order('id').limit(200));await loadProfiles(rows.map(r=>r.relative).filter(Boolean));
 const sx=g=>g==='f'?'f':g==='m'?'m':null,N=new Map([['r',{chain:[]}]]),out=[];
 rows.forEach(r=>{const par=N.get(r.anchor?'k'+r.anchor:'r');if(!par)return;const sex=r.sex||(r.relative?sx(prof(r.relative).gender):null),n={chain:[...par.chain,{rel:r.relation,sex}],r};N.set('k'+r.id,n);
  if(r.relative&&r.status!=='pending')out.push([r.relative,kinLabel(n.chain,sx(ME.gender))])});return out}
function frSegs(){const segs=[['ყველა მეგობარი',FRIENDS.size],['მოთხოვნები',PENDING_IN.size],['იქნებ იცნობ',0]];
 return `<div class="frsegs" role="tablist" aria-label="მეგობრები"><i class="frsegi" aria-hidden="true"></i>${segs.map(([l,n],i)=>`<button role="tab" data-a="frseg" data-i="${i}" aria-selected="${FRS.seg===i}" style="flex:1 1 auto"><span>${l}</span>${n>0?`<em class="${i===1?'alert':''}">${grp(n)}</em>`:''}</button>`).join('')}</div>`}
function frSegMove(){const w=$('.frsegs');if(!w)return;const b=$('[aria-selected="true"]',w),ind=$('.frsegi',w);if(b&&ind){ind.style.width=b.offsetWidth+'px';ind.style.transform=`translateX(${b.offsetLeft}px)`}}
A.frseg=t=>{FRS.seg=+t.dataset.i;FRS.acc=new Set();$$('[data-a="frseg"]').forEach(b=>b.setAttribute('aria-selected',String(b===t)));frSegMove();frBody()};
const frHead=(t,n,cls='')=>`<h3 class="frh${cls}"><span>${t}</span>${n==null?'':`<em>${grp(n)}</em>`}</h3>`;
const frAv=(p,s)=>`<span class="frav">${avR(p,s)}${isOnline(p.id)?'<i class="frdot"></i>':''}</span>`;
function frCard(p,kin){const on=isOnline(p.id),sub=on?'ონლაინ':[p.username?'@'+esc(p.username):'',p.city?esc(p.city):''].filter(Boolean).join(' · ');
 return `<div class="frc" data-a="user" data-u="${p.id}" role="button" tabindex="0">${frAv(p,50)}<span class="frct"><b class="frn">${esc(p.name)}${vb(p)}</b>${sub||kin?`<span class="frs">${kin?`<em class="frkin">${esc(kin)}</em>`:''}<span class="${on?'on':''}">${sub}</span></span>`:''}</span><button class="frmsg" data-a="chatwith" data-u="${p.id}" aria-label="მიწერა">${ic('msg')}</button><span class="frch">${ic('chev')}</span></div>`}
function frRender(){const top=$('#frtop');if(top){top.innerHTML=frSegs();requestAnimationFrame(frSegMove)}frBody()}
function frBody(){const el=$('#frb');if(!el)return;const P=id=>prof(id)||{id,name:pname(id)};
 if(FRS.seg===0){const fr=[...FRIENDS].map(P).sort((a,b)=>String(a.name||'').localeCompare(String(b.name||''),'ka')),on=fr.filter(p=>isOnline(p.id)),row=FRS.allOn||on.length<=5?on:on.slice(0,4);
  el.innerHTML=(FRS.kin?frHead('ნათესავები',FRS.kin.length,' first')+(FRS.kin.length?FRS.kin.map(([id,w])=>frCard(P(id),w)).join(''):`<div class="frc" data-a="tree" role="button" tabindex="0"><span class="frkini">${ic('tree')}</span><span class="frct"><b class="frn">ოჯახის ხე</b><span class="frs"><span>დაამატე ნათესავები ოჯახის ხეში და აქ გამოჩნდებიან</span></span></span><span class="frch">${ic('chev')}</span></div>`):'')
   +(!fr.length?empty('ჯერ მეგობრები არ გყავს','მოძებნე ნაცნობები ან ნახე, ვის შეიძლება იცნობდე.','<button class="btn" data-a="frseg" data-i="2">შეიძლება იცნობდე</button>')
   :(on.length?frHead('ონლაინ მეგობრები',on.length)+`<div class="fronl">${row.map(p=>`<button class="fron" data-a="chatwith" data-u="${p.id}">${frAv(p,58)}<span>${esc(String(p.name||'').split(' ')[0])}</span></button>`).join('')}${row.length<on.length?`<button class="fron" data-a="fronmore"><span class="fronm">+${on.length-row.length}</span></button>`:''}</div>`:'')
    +(fr.length>4?`<label class="frfind">${ic('search')}<input id="frq" type="search" placeholder="მოძებნე მეგობრებში" value="${esc(FRS.find)}" autocomplete="off" aria-label="მოძებნე მეგობრებში"></label>`:'')+'<div id="frall"></div>');
  frAll();const qi=$('#frq');if(qi)qi.oninput=()=>{FRS.find=qi.value;frAll()};staggerIn($$('.frc,.fron',el).slice(0,10),30,40);return}
 if(FRS.seg===1){const asks=[...[...FRS.acc].filter(id=>FRIENDS.has(id)),...PENDING_IN].map(P),out=[...PENDING_OUT].map(P);
  el.innerHTML=!asks.length&&!out.length?empty('მოთხოვნები არ არის','ვინც მეგობრობას გთხოვს, აქ გამოჩნდება.',`<button class="btn ghost" data-a="frseg" data-i="2">${ic('search')}ნახე, ვის შეიძლება იცნობდე</button>`)
   :(asks.length?frHead('მეგობრობას გთხოვენ',PENDING_IN.size,' first')+asks.map(p=>{const done=FRS.acc.has(p.id)&&FRIENDS.has(p.id);return `<div class="frq${done?' done':''}" data-a="user" data-u="${p.id}" role="button" tabindex="0"><span class="frqav">${avR(p,64)}<i class="frqb">${ic(done?'check':'uadd')}</i></span><span class="frqt"><b class="frn">${esc(p.name)}${vb(p)}</b><span class="frs${done?' ok':''}">${done?'ახლა მეგობრები ხართ 🎉':['მეგობრობას გთხოვს',p.city?esc(p.city):''].filter(Boolean).join(' · ')}</span><span class="frqk">${done?`<button class="btn sm ghost" data-a="chatwith" data-u="${p.id}">${ic('msg')}მიწერა</button>`:`<button class="btn sm" data-a="fracc" data-u="${p.id}">დადასტურება</button><button class="btn sm ghost" data-a="frdec" data-u="${p.id}">უარყოფა</button>`}</span></span></div>`}).join(''):'')
   +(out.length?frHead('შენ გაგზავნე',out.length)+out.map(p=>`<div class="frc" data-a="user" data-u="${p.id}" role="button" tabindex="0">${avR(p,46)}<span class="frct"><b class="frn">${esc(p.name)}${vb(p)}</b><span class="frs"><span>${ic('clock')}ელოდება პასუხს</span></span></span><button class="btn sm ghost frcx" data-a="frcan" data-u="${p.id}">გაუქმება</button></div>`).join(''):'');
  staggerIn($$('.frq,.frc',el).slice(0,10),30,40);return}
 if(FRS.sug==null){el.innerHTML=skel(3);return}const hid=sugHidden(),l=FRS.sug.filter(p=>!hid.has(p.id)&&p.id!==ME.id);
 el.innerHTML=l.length?frHead('შეიძლება იცნობდე',l.length,' first')+`<div class="frgrid">${l.map((p,i)=>frSug(p,i)).join('')}</div>`:empty('ჯერ არავის გთავაზობ','როცა მეგობრები გეყოლება, მათ ნაცნობებს აქ ნახავ.');staggerIn($$('.frsg',el).slice(0,8),30,40)}
function frAll(){const el=$('#frall');if(!el)return;const qv=FRS.find.trim().toLowerCase(),fr=[...FRIENDS].map(id=>prof(id)||{id,name:pname(id)}).sort((a,b)=>String(a.name||'').localeCompare(String(b.name||''),'ka')),shown=qv?fr.filter(p=>String(p.name||'').toLowerCase().includes(qv)||String(p.username||'').toLowerCase().includes(qv)):fr;
 el.innerHTML=frHead(qv?'ნაპოვნი':'ყველა მეგობარი',shown.length)+(!shown.length?'<p class="frnone">ასეთი მეგობარი ვერ ვიპოვე</p>':qv?shown.map(p=>frCard(p)).join(''):fbRow(shown,'fr'));fbEdges(el)}
function frSug(p,i){const id=p.id,h=(p.hue??200)%360,ini=esc((String(p.name||'?').trim()[0])||'?'),st=FRIENDS.has(id)?'f':PENDING_OUT.has(id)?'o':PENDING_IN.has(id)?'i':'';
 const ph=p.avatar_url?`<img src="${esc(p.avatar_url)}" alt="" loading="lazy">`:`<span class="fbi" style="--h:${h}" aria-hidden="true">${ini}</span>`;
 const btn=st==='f'||st==='o'?`<span class="frsgok">${ic('check')}${st==='f'?'მეგობარია':'გაგზავნილია'}</span>`:`<button class="btn sm" data-a="fradd" data-u="${id}">${st==='i'?'დადასტურება':ic('uadd')+'დამატება'}</button>`;
 return `<article class="fbc frsg" style="--i:${Math.min(i||0,8)}" data-u="${id}"><button class="fbph" data-a="user" data-u="${id}" tabindex="-1" aria-hidden="true">${ph}</button>${isOnline(id)?'<span class="fbon"><i></i>ონლაინ</span>':''}<button class="frx" data-a="sughide" data-u="${id}" aria-label="დამალვა">${ic('x')}</button><div class="fbb"><button class="fbn" data-a="user" data-u="${id}"><b>${esc(p.name)}${vb(p)}</b><span>${ic(p.mutual?'users':'pin')}${p.mutual?p.mutual+' საერთო მეგობარი':esc(p.city||'Peera-ზეა')}</span></button><div class="fbk">${btn}</div></div></article>`}
A.fronmore=()=>{FRS.allOn=true;frBody()};
A.fracc=async t=>{const id=t.dataset.u;t.disabled=true;try{await q(sb.from('friendships').update({status:'accepted'}).eq('requester',id).eq('addressee',ME.id));PENDING_IN.delete(id);FRIENDS.add(id);FRS.acc.add(id);renderBadges();confetti();frRender()}catch(e){toast(errMsg(e));t.disabled=false}};
A.frdec=async t=>{const id=t.dataset.u;t.disabled=true;try{await q(sb.from('friendships').delete().eq('requester',id).eq('addressee',ME.id));PENDING_IN.delete(id);renderBadges();frRender()}catch(e){toast(errMsg(e));t.disabled=false}};
A.frcan=async t=>{const id=t.dataset.u;t.disabled=true;try{await q(sb.from('friendships').delete().eq('requester',ME.id).eq('addressee',id));PENDING_OUT.delete(id);frRender()}catch(e){toast(errMsg(e));t.disabled=false}};
A.fradd=async t=>{const id=t.dataset.u;if(PENDING_IN.has(id))return A.fracc(t);t.disabled=true;try{await q(sb.from('friendships').insert({requester:ME.id,addressee:id}));PENDING_OUT.add(id);const k=t.closest('.fbk');if(k){k.innerHTML=`<span class="frsgok">${ic('check')}გაგზავნილია</span>`;burst(k.firstChild)}toast('მოთხოვნა გაიგზავნა')}catch(e){toast(errMsg(e));t.disabled=false}};
addEventListener('resize',()=>{if($('.frsegs'))frSegMove()});

/* notifications */
const dkN=k=>typeof dkOf==='function'?dkOf(k)[2]+' '+dkOf(k)[1]:'';
const weekParts=r=>[[r.likes,'მოწონება'],[r.comments,'კომენტარი'],[r.friends,'ახალი მეგობარი'],[r.visits,'პროფილის ნახვა'],[r.views,'კლიპის ნახვა']].filter(x=>+x[0]>0).map(x=>`${fmt(+x[0])} ${x[1]}`);
const NOTE_TXT={weekly:r=>`შენი კვირა: ${weekParts(r).join(' · ')||'ახალი კვირა დაიწყო'}`,lesson_soon:r=>`მალე იწყება: ${r.title||''}${r.starts?' · '+r.starts:''}${r.place?' · '+r.place:''}`,deadline_soon:r=>`${r.when==='today'?'დღეს':'ხვალ'}: ${dkN(r.kind)} · ${r.title||''}`,study_deadline:r=>`დაამატა ${dkN(r.kind)} ჯგუფში „${r.gname||''}“: ${r.title||''}`,promo:r=>r.text||'',admin_msg:r=>'Peera-ს გუნდი: '+(r.text||''),warn:r=>'⚠️ გაფრთხილება Peera-ს გუნდისგან: '+(r.text||''),daily:r=>`🔥 შენი ${r.streak||''} დღიანი სერია ამაღამ წყდება! შეასრულე დღის ერთი გამოწვევა`,admin_coins:r=>`${+r.coins>0?'+':''}${r.coins||0} მონეტა · ${r.note||''}`,story_mention:()=>'მოგნიშნა თავის ისტორიაზე',jk_invite:()=>'გეპატიჟება ჯოკერზე 🃏',grade_plus:r=>`შენს ფოტოს „5+“ დაუწერა${r.coins?` · +${r.coins} მონეტა`:''}`,mention:r=>`მოგიხსენია${r.comment?' კომენტარში':' პოსტში'}: ${r.text||''}`,msg_react:r=>`${r.emoji||'❤️'} შენს მესიჯზე: ${r.text||''}`,story_react:r=>`${r.emoji||'❤️'} შენს ისტორიაზე`,
 event_invite:r=>`გეპატიჟება: ${r.title||''}${r.at?' · '+fdate(r.at):''}`,event_soon:r=>`მალე იწყება: ${r.title||''}${r.at?' · '+fdate(r.at):''}`,album_invite:r=>`დაგამატა ალბომში „${r.title||''}“`,album_photo:r=>`ფოტოები დაამატა ალბომში „${r.title||''}“`,
 group_request:r=>`ითხოვს გაწევრიანებას: ${r.name||''}`,group_ok:r=>`მიგიღეს ჯგუფში: ${r.name||''}`,group_pending:r=>`პოსტი ელოდება დამტკიცებას: ${r.name||''}`,group_post_ok:r=>`შენი პოსტი დამტკიცდა: ${r.name||''}`,group_post_no:r=>`შენი პოსტი არ დამტკიცდა: ${r.name||''}`,group_admin:r=>`ადმინი გაგხადა: ${r.name||''}`,page_post:r=>`ახალი პოსტი გვერდზე „${r.name||''}“`,page_pin:r=>`მთავარი სიახლე გვერდზე „${r.name||''}“ 📌`,
 react:r=>`${r.emoji||'👍'} შენს პოსტზე`,repost:r=>r.quote?'გააზიარა შენი პოსტი თავისი სიტყვით':'გააზიარა შენი პოსტი',comment_reply:r=>`გიპასუხა კომენტარზე: ${r.text||''}`,comment_like:r=>`მოიწონა შენი კომენტარი: ${r.text||''}`,comment:r=>`დაწერა კომენტარი: ${r.text||''}`,friend_req:()=>'გიგზავნის მეგობრობის მოთხოვნას',friend_ok:()=>'დაადასტურა მეგობრობა',shop_order:r=>`იყიდა „${r.title||''}“ · ${r.coins||0} მონეტა. გაგზავნე ნივთი`,shop_shipped:r=>`გამოგიგზავნა „${r.title||''}“${r.note?' · '+r.note:''}`,shop_done:r=>`„${r.title||''}“: გაყიდვა დასრულდა, +${r.coins||0} მონეტა`,shop_cancelled:r=>`შეკვეთა გაუქმდა: „${r.title||''}“`,shop_dispute:r=>`მყიდველმა პრობლემა მიუთითა: „${r.title||''}“`,shop_refunded:r=>`„${r.title||''}“: მონეტები მყიდველს დაუბრუნდა${r.note?' · '+r.note:''}`,shop_resolved:r=>`„${r.title||''}“: დავა დასრულდა${r.note?' · '+r.note:''}`,shop_seller_approved:()=>'Peera-ს მაღაზიაში ახლა გამყიდველი ხარ',shop_seller_rejected:r=>`გამყიდველობის განაცხადი არ დადასტურდა${r.note?': '+r.note:''}`,shop_seller_blocked:r=>`მაღაზიაში გაყიდვა შეგიჩერდა${r.note?': '+r.note:''}`,shop_item_ok:r=>`„${r.title||''}“ მაღაზიაში გამოჩნდა`,shop_item_rejected:r=>`„${r.title||''}“ არ დადასტურდა${r.note?': '+r.note:''}`,payout_paid:r=>`ლარად გატანა გადაირიცხა: ${Number(r.gel||0).toFixed(2)} ₾${r.note?' · '+r.note:''}`,payout_rejected:r=>`გატანაზე უარი: ${Number(r.gel||0).toFixed(2)} ₾${r.note?' · '+r.note:''}. მონეტები დაგიბრუნდა`,gift:r=>`${r.post?'შენს ფოტოს აჩუქა':'გიგზავნის საჩუქარს'} ${r.emoji||'🎁'}${r.coins?` · +${r.coins} მონეტა`:''}`,match:()=>'წყვილი ხართ! მიწერე პირველმა',super:()=>'სუპერ მოწონება გამოგიგზავნა ⭐',verified:()=>'შენი პროფილი ვერიფიცირდა ✓',verify_rejected:()=>'ვერიფიკაცია ვერ დადასტურდა. სცადე ახალი სელფით',ad_ok:()=>'შენი რეკლამა დამტკიცდა',ad_rejected:()=>'რეკლამა არ დამტკიცდა, მონეტები დაგიბრუნდა',room_invite:r=>`გეპატიჟება ${r.kind==='birja'?'დისკუსიაზე':r.kind==='live'?'ლაივზე':'სასწავლო ოთახში'}: ${r.title||''}`,bet_won:r=>`მოიგე ${r.coins||''} მონეტა · ${r.match||''} ${r.score||''}`,bet_lost:r=>`${r.match||''} ${r.score||''} · პროგნოზი არ გამართლდა`,bet_refund:r=>`${r.match||''} · მონეტები დაგიბრუნდა`,ride_req:r=>`ითხოვს ${r.seats||1} ადგილს · ${r.route||''}`,ride_ok:r=>`დაგიდასტურა ადგილი · ${r.route||''}`,ride_no:r=>`ადგილი ვერ დაგიდასტურა · ${r.route||''}`,ride_cancel:r=>`გააუქმა ჯავშანი · ${r.route||''}`,job_apply:r=>`გამოეხმაურა ვაკანსიას: ${r.title||''}`,job_invited:r=>`გასაუბრებაზე მიგიწვია: ${r.title||''}`,job_rejected:r=>`${r.title||''} · სხვა კანდიდატი შეირჩა`,nameday:r=>`· ${r.label||'ანგელოზის დღე'}${r.n>1?` · და კიდევ ${r.n-1} მეგობარი`:''}. მიულოცე!`,birthday:r=>`· დაბადების დღე${r.n>1?` · და კიდევ ${r.n-1} მეგობარი`:''}. მიულოცე! 🎉`,nameday_me:r=>`გილოცავ ანგელოზის დღეს! ${r.label||''}`,birthday_me:()=>'Peera გილოცავს დაბადების დღეს! 🎉',kin_req:()=>'გთავაზობს ოჯახის ხეში დაკავშირებას',kin_ok:()=>'დაადასტურა ნათესაობა',help_new:r=>`${r.kind==='blood'?'🩸 საჭიროა დონორი'+(r.blood?' '+r.blood:''):r.kind==='volunteer'?'🤝 საჭიროა მოხალისე':'🐾 '+(r.kind==='found_pet'?'ნაპოვნია ცხოველი':'დაიკარგა ცხოველი')}: ${r.title||''} · ${r.region||''}`,help_offer:r=>`გთავაზობს დახმარებას: ${r.title||''}`,help_done:r=>`${r.title||''} · მოგვარდა. მადლობა, რომ გამოეხმაურე`,live_start:r=>`ცოცხალ ეთერშია: ${r.title||''}`};
/* notifications, as Facebook shows them: all or unread; new (since the last look), today, earlier; many people on one
   thing as one line ("ა, ბ და კიდევ 3"), one person on many things too; each face with its kind's sign; the unread
   tinted with a dot until opened; "…" on each marks it read or unread, removes it or turns that kind off; a friend
   request answered in place; older ones on request. Opening the page only clears the bell's number. */
const NTF={rows:[],f:'all',prev:null,more:true,busy:false,at:0};
const ntSeenKey=()=>'nseen_'+ME.id;
function ntTarget(n){const r=n.ref||{},v=x=>r[x]==null?'':String(r[x]);
 switch(n.kind){case 'react':case 'comment':case 'grade_plus':case 'repost':return v('post')?'p'+v('post'):null;case 'comment_like':return 'c'+(v('comment')||v('post'));case 'story_react':return 's'+v('story');case 'album_photo':return v('album')?'a'+v('album'):null;case 'msg_react':return v('conv')?'v'+v('conv'):null;case 'friend_ok':return 'f'}return null}
const NT_MANY=new Set(['react','comment_like','grade_plus','story_react']),NT_EMO=new Set(['react','story_react','msg_react']);
const ntActors=g=>[...new Set(g.items.map(n=>n.actor).filter(Boolean))];
const ntAt=n=>Date.parse(n.created_at);
function ntGroups(list){const d0=new Date();d0.setHours(0,0,0,0);const prev=NTF.prev?Date.parse(NTF.prev):0,secs=[[],[],[]];
 for(const n of list)secs[ntAt(n)>prev?0:ntAt(n)>=d0.getTime()?1:2].push(n);
 return secs.map((l,s)=>{if(!l.length)return null;const keyed=new Map();
  for(const n of l){const t=ntTarget(n),key=t==null?'#'+n.id:n.kind+'|'+t,g=keyed.get(key);if(g)g.items.push(n);else keyed.set(key,{kind:n.kind,items:[n],many:false})}
  const out=[],byA=new Map();
  for(const g of keyed.values()){const a=ntActors(g);if(NT_MANY.has(g.kind)&&a.length===1){const k=g.kind+'|'+a[0],into=byA.get(k);if(into){into.items.push(...g.items);into.items.sort((x,y)=>ntAt(y)-ntAt(x));into.many=true;continue}byA.set(k,g)}out.push(g)}
  out.sort((a,b)=>ntAt(b.items[0])-ntAt(a.items[0]));return[['ახალი','დღეს','ადრე'][s],out]}).filter(Boolean)}
function ntEmojis(g){const c={};for(const n of g.items){const e=(n.ref||{}).emoji||(g.kind==='react'?'👍':'❤️');c[e]=(c[e]||0)+1}return Object.entries(c).sort((a,b)=>b[1]-a[1]).slice(0,3).map(x=>x[0]).join('')}
function ntNames(a){const b=id=>`<b>${esc(pname(id))}</b>`;return !a.length?'':a.length===1?b(a[0]):a.length===2?`${b(a[0])} და ${b(a[1])}`:`${b(a[0])}, ${b(a[1])} და კიდევ ${a.length-2}`}
function ntText(g){const n=g.items[0],r=n.ref||{},many=ntActors(g).length>1,one=()=>(NOTE_TXT[n.kind]||(()=>'ახალი შეტყობინება'))(r);
 if(g.many){const k=new Set(g.items.map(ntTarget)).size;return{react:`${ntEmojis(g)} შენს ${k} პოსტზე`,comment_like:`მოიწონა შენი ${k} კომენტარი`,grade_plus:`შენს ${k} ფოტოს „5+“ დაუწერა`,story_react:`${ntEmojis(g)} შენს ${k} ისტორიაზე`}[g.kind]||one()}
 if(!many)return one();
 return{react:`${ntEmojis(g)} შენს პოსტზე`,comment:`დაწერეს კომენტარები შენს პოსტზე: ${r.text||''}`,comment_like:`მოიწონეს შენი კომენტარი: ${r.text||''}`,grade_plus:'შენს ფოტოს „5+“ დაუწერეს',repost:'გააზიარეს შენი პოსტი',friend_ok:'დაადასტურეს მეგობრობა',story_react:`${ntEmojis(g)} შენს ისტორიაზე`,album_photo:`ფოტოები დაამატეს ალბომში „${r.title||''}“`,msg_react:`${ntEmojis(g)} შენს მესიჯებზე`}[g.kind]||one()}
/* the small sign on the face: the reaction itself, or the kind's icon on its colour */
function ntSign(k){const s=(i,c1,c2)=>[i,c1,c2];
 if(['react','story_react','msg_react','comment_like','match','super'].includes(k))return s('heart','#f43f5e','#ec4899');
 if(['comment','comment_reply','mention','story_mention'].includes(k))return s('comment','#10b981','#0ea5e9');
 if(['friend_req','friend_ok','kin_req','kin_ok'].includes(k))return s('user','#3b82f6','#6366f1');
 if(['grade_plus','admin_coins','gift','bet_won','shop_done'].includes(k))return s('star','#f59e0b','#f97316');
 if(k==='jk_invite')return s('cards','#8b5cf6','#6d28d9');if(k==='repost')return s('repost','#14b8a6','#0d9488');
 if(['birthday','nameday','birthday_me','nameday_me'].includes(k))return s('gift','#ec4899','#f97316');
 if(k==='weekly')return s('chart','#0ea5e9','#6366f1');
 if(k.startsWith('group_'))return s('users','#6366f1','#4f46e5');if(k.startsWith('page_'))return s(k==='page_pin'?'pin':'mega','#0ea5e9','#6366f1');
 if(k.startsWith('event_')||['lesson_soon','deadline_soon','study_deadline'].includes(k))return s('cal','#f59e0b','#eab308');
 if(k.startsWith('album_'))return s('image','#a855f7','#ec4899');if(k==='verified'||k==='verify_rejected')return s('shield','#4f46e5','#3b82f6');
 if(k.startsWith('ride_'))return s('route','#3b82f6','#0ea5e9');if(k.startsWith('job_'))return s('work','#334155','#64748b');if(k.startsWith('help_'))return s('help','#f43f5e','#fb7185');
 if(k==='live_start'||k==='room_invite')return s('live','#e11d48','#f43f5e');if(k.startsWith('shop_'))return s('store','#eab308','#f97316');return s('bell','#6366f1','#8b5cf6')}
/* the same kinds the server turns off together (notif_category) */
function ntCat(k){if(['react','comment_like','repost','msg_react','story_react','grade_plus','recipe_cook'].includes(k))return 'reactions';if(['comment','comment_reply','mention','story_mention'].includes(k))return 'comments';
 if(['friend_req','friend_ok','kin_req','kin_ok'].includes(k))return 'friends';if(['nameday','birthday','nameday_me','birthday_me'].includes(k))return 'celebrations';if(k==='live_start')return 'live';if(k==='room_invite'||k==='jk_invite')return 'rooms';
 if(k==='help_new')return 'help';if(k==='match'||k==='super')return 'dating';if(k==='gift')return 'gifts';if(k==='promo')return 'promo';if(['lesson_soon','deadline_soon','study_deadline'].includes(k))return 'study';if(k==='weekly')return 'weekly';
 if(k.startsWith('bet_'))return 'sport';if(k.startsWith('ride_')||k.startsWith('job_'))return 'deals';if(k.startsWith('group_'))return 'groups';if(k.startsWith('page_'))return 'pages';if(k.startsWith('event_')||k.startsWith('album_'))return 'events';return 'system'}
function ntFaces(g){const a=ntActors(g),n=g.items[0],[i,c1,c2]=ntSign(g.kind),emo=NT_EMO.has(g.kind)?ntEmojis(g).slice(0,2):'';
 const f=!n.actor?kAv(56):a.length<2?av(a[0],56):`<span class="ntpair">${av(a[1],40)}${av(a[0],40)}</span>`;
 return `<span class="ntav">${f}<span class="ntsg${emo?' emo':''}" style="--c1:${c1};--c2:${c2}">${emo||ic(i,'currentColor')}</span></span>`}
function ntLine(g,i){const n=g.items[0],un=g.items.some(x=>!x.read),ids=g.items.map(x=>x.id).join(','),req=n.kind==='friend_req'&&n.actor&&PENDING_IN.has(n.actor);
 return `<div class="nt${un?' un':''}" style="--i:${Math.min(i,10)}" data-g="${ids}"><button class="ntmain" data-a="note" data-id="${n.id}" data-g="${ids}" data-k="${esc(n.kind)}" data-r='${esc(JSON.stringify(n.ref||{}))}' data-u="${n.actor||''}">${ntFaces(g)}<span class="nttx"><span class="ntl">${ntNames(ntActors(g))}${n.actor?' ':''}${esc(ntText(g))}</span><span class="ntt">${ago(n.created_at)}</span></span></button>
  <button class="ntmore" data-a="ntmenu" data-g="${ids}" aria-label="მეტი">${ic('more')}</button>${un?'<i class="ntdot" aria-label="წაუკითხავი"></i>':''}
  ${req?`<div class="ntreq"><button class="btn sm" data-a="acceptfriend" data-u="${n.actor}">დადასტურება</button><button class="btn sm ghost" data-a="declinefriend" data-u="${n.actor}">წაშლა</button></div>`:n.kind==='friend_req'&&n.actor&&FRIENDS.has(n.actor)?'<div class="ntreq ok">ახლა მეგობრები ხართ</div>':''}</div>`}
function ntDraw(){const el=$('#nb');if(!el)return;$$('.ntpills button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.f===NTF.f)));
 const list=NTF.f==='un'?NTF.rows.filter(n=>!n.read):NTF.rows;let i=0;
 el.innerHTML=(list.length?ntGroups(list).map(([t,gs])=>`<section class="ntsec"><h3>${t}</h3>${gs.map(g=>ntLine(g,i++)).join('')}</section>`).join('')
  :NTF.f==='un'?empty('წაუკითხავი არაფერია','ყველაფერი ნანახი გაქვს.'):empty('შეტყობინებები ჯერ არ არის','მოწონებები, კომენტარები და მოთხოვნები აქ გამოჩნდება.'))
  +(NTF.more&&NTF.rows.length?`<button class="ntolder" data-a="ntolder">ძველი შეტყობინებების ნახვა</button>`:'')}
async function ntLoad(older){if(NTF.busy)return;NTF.busy=true;
 try{let b=sb.from('notifications').select('id,actor,kind,ref,read,created_at').neq('kind','message').order('created_at',{ascending:false}).limit(40);
  if(older&&NTF.rows.length)b=b.lt('created_at',NTF.rows[NTF.rows.length-1].created_at);
  const rows=await q(b);await loadProfiles(rows.map(r=>r.actor));NTF.rows=older?[...NTF.rows,...rows.filter(r=>!NTF.rows.some(x=>x.id===r.id))]:rows;NTF.more=rows.length===40;ntDraw()}
 catch(e){const el=$('#nb');if(el&&!NTF.rows.length)el.innerHTML=empty('ვერ ჩაიტვირთა',errMsg(e),'<button class="btn" data-a="ntretry">ხელახლა</button>');else toast(errMsg(e))}
 finally{NTF.busy=false}}
PG.notifs={r(){view.innerHTML=pgHead('შეტყობინებები',`<button class="ibtn" data-a="ntopts" aria-label="მეტი">${ic('more')}</button>`)
  +`<div class="ntpills" role="group" aria-label="რომელი"><button data-a="ntf" data-f="all" aria-pressed="${NTF.f==='all'}">ყველა</button><button data-a="ntf" data-f="un" aria-pressed="${NTF.f==='un'}">წაუკითხავი</button></div><div id="nb" class="ntlist">${skel(5)}</div>`;
  /* what is new is what came since the last look; the bell's number goes */
  /* back from what one of them opened: the same list, the same "new" */
  if(NTF.rows.length&&Date.now()-NTF.at<6e5){ntDraw();return}
  NTF.prev=store.get(ntSeenKey(),null)||new Date(Date.now()-864e5).toISOString();store.set(ntSeenKey(),new Date().toISOString());S.unreadNotes=0;renderBadges();
  NTF.rows=[];NTF.more=true;NTF.at=Date.now();ntLoad(false)}};
function openNotes(){openPage('notifs')}
/* the week in numbers: what others gave, who came, who watched */
function weekSheet(r){const box=(i,n,l,c)=>`<div class="wkb" style="--c:${c}"><span class="wki">${ic(i)}</span><b>${fmt(+n||0)}</b><small>${l}</small></div>`;
 sheet(head('შენი კვირა')+`<div class="ph-body"><p class="hint">ბოლო 7 დღე</p><div class="wkgrid">${box('heart',r.likes,'მოწონება','#f43f5e')}${box('comment',r.comments,'კომენტარი','#10b981')}${box('users',r.friends,'ახალი მეგობარი','#3b82f6')}${box('eye',r.visits,'პროფილის ნახვა','#8b5cf6')}${box('play',r.views,'კლიპის ნახვა','#f97316')}${box('edit',r.posts,'შენი პოსტი','#0ea5e9')}</div>
  <div class="row2" style="margin-top:14px"><button class="btn" data-a="user" data-u="${ME.id}">ჩემი პროფილი</button><button class="btn ghost" data-a="close">დახურვა</button></div></div>`,'short')}
A.ntf=t=>{NTF.f=t.dataset.f;ntDraw()};
A.ntretry=()=>ntLoad(false);
A.ntolder=t=>{t.disabled=true;t.textContent='იტვირთება…';ntLoad(true)};
const ntIds=t=>String(t.dataset.g||'').split(',').filter(Boolean).map(Number);
async function ntMark(ids,read){if(!ids.length)return;NTF.rows.forEach(n=>{if(ids.includes(n.id))n.read=read});ntDraw();
 try{await q(sb.from('notifications').update({read}).in('id',ids))}catch(e){toast(errMsg(e))}}
A.ntmenu=t=>{const ids=ntIds(t),rows=NTF.rows.filter(n=>ids.includes(n.id));if(!rows.length)return;const un=rows.some(n=>!n.read),k=rows[0].kind,cat=ntCat(k),c=(typeof NCATS!=='undefined'?NCATS:[]).find(x=>x[0]===cat);
 sheet(`<div class="ph-body ntsheet">${rows[0].actor?`<div class="ntsh">${av(rows[0].actor,40)}<span>${ntNames(ntActors({items:rows}))} ${esc(ntText({kind:k,items:rows,many:false}))}</span></div>`:''}
  <button class="ntopt" data-a="ntread" data-g="${ids}" data-v="${un?1:0}">${ic(un?'check':'eye')}<span><b>${un?'წაკითხულად მონიშვნა':'წაუკითხავად მონიშვნა'}</b></span></button>
  <button class="ntopt" data-a="ntdel" data-g="${ids}">${ic('x')}<span><b>ამ შეტყობინების წაშლა</b></span></button>
  ${c?`<button class="ntopt" data-a="ntoff" data-k="${cat}">${ic('mute')}<span><b>ასეთი შეტყობინებების გამორთვა</b><small>${esc(c[2])}</small></span></button>`:''}
  <button class="ntopt" data-a="nset">${ic('gear')}<span><b>შეტყობინებების პარამეტრები</b></span></button></div>`,'short')};
A.ntread=t=>{closeSheet();ntMark(ntIds(t),t.dataset.v==='1')};
A.ntdel=async t=>{const ids=ntIds(t);closeSheet();NTF.rows=NTF.rows.filter(n=>!ids.includes(n.id));ntDraw();
 try{await q(sb.from('notifications').delete().in('id',ids));toast('შეტყობინება წაიშალა')}catch(e){toast(errMsg(e));ntLoad(false)}};
A.ntoff=async t=>{const k=t.dataset.k,c=notifCfg();c.off[k]=true;closeSheet();try{await saveNotif(c);const x=NCATS.find(y=>y[0]===k);toast(`გამოირთო: ${x?x[2]:''} · ჩართვა პარამეტრებიდან შეიძლება`)}catch(e){toast(errMsg(e))}};
A.ntopts=()=>sheet(`<div class="ph-body ntsheet"><button class="ntopt" data-a="readall">${ic('check')}<span><b>ყველას წაკითხულად მონიშვნა</b></span></button><button class="ntopt" data-a="nset">${ic('gear')}<span><b>შეტყობინებების პარამეტრები</b></span></button></div>`,'short');
A.notifs=()=>openNotes();
A.nset=()=>{closeSheet(true);openPage('notifset')};
A.readall=async()=>{closeSheet();NTF.rows.forEach(n=>n.read=true);ntDraw();await sb.from('notifications').update({read:true}).eq('user_id',ME.id).eq('read',false);S.unreadNotes=0;renderBadges()};
A.note=t=>{const k=t.dataset.k,r=JSON.parse(t.dataset.r||'{}'),u=t.dataset.u;closeSheet(true);{const ids=ntIds(t).filter(id=>NTF.rows.some(n=>n.id===id&&!n.read));if(ids.length)ntMark(ids,true)}
 if(k==='weekly')return weekSheet(r);
 if((k==='room_invite'||k==='live_start')&&r.room)return openPage('room',r.room,['rooms']);if(k==='nameday'||k==='birthday')return openPage('calendar');if(k==='nameday_me'||k==='birthday_me')return openPage('namedays');if(k==='kin_req')return openPage('tree');if(k==='kin_ok')return openPage('tree',r.owner&&r.owner!==ME.id?r.owner:undefined);if(k.startsWith('help_')&&r.help)return openPage('helpreq',r.help,['help']);if(k.startsWith('bet_')&&r.fixture)return openPage('fixture',r.fixture,['sport']);if(k.startsWith('ride_')&&r.ride)return openPage('ride',r.ride,['rides']);if(k.startsWith('job_')&&r.job)return openPage('job',r.job,['jobs']);
 if(k==='lesson_soon')return openPage('schedule');if(k==='deadline_soon'||k==='study_deadline')return openPage('exams');
 if(k==='repost'&&r.post)return openPage('post',r.quote&&r.by?r.by:r.post);
 if(k==='mention'&&r.post){S.openComments=!!r.comment;return openPage('post',r.post)}
 if(k==='msg_react'&&r.conv)return openChat(+r.conv);
 if(k==='story_react')return go('home');
 if((k==='event_invite'||k==='event_soon')&&r.event)return openPage('event',r.event,['events']);
 if(k.startsWith('album_')&&r.album)return openPage('album',r.album,['albums']);
 if(k==='group_pending'&&r.group){S.gmanage='pending';return openPage('group',r.group,['groups'])}
 if(k==='group_request'&&r.group){S.gmanage='requests';return openPage('group',r.group,['groups'])}
 if(k==='group_post_ok'&&r.post)return openPage('post',r.post);
 if((k==='page_post'||k==='page_pin')&&r.post)return openPage('post',r.post);
 if(k.startsWith('group_')&&r.group)return openPage('group',r.group,['groups']);
 if(k==='promo'){if(r.link)openLink(r.link);return}
 if(k==='admin_coins')return openPage('coins');
 if(k.startsWith('payout_'))return openPage('payout');
 if(k.startsWith('shop_item_')&&r.item)return openPage('shopedit',r.item);
 if(k.startsWith('shop_seller_'))return openPage('shopapply');
 if(k.startsWith('shop_')&&r.order)return shopOpenOrder(r.order);
 if(k==='admin_msg'||k==='warn')return;
 if(k==='daily')return openPage('daily');
 if(k==='grade_plus'&&r.post)return openPage('post',r.post);
 if(k==='gift'&&r.post)return openPage('post',r.post);
 if(k==='story_mention'&&r.story)return openStoryById(+r.story,u);
 if(k==='jk_invite'&&r.table)return openPage('jktable',r.table);
 if((k==='react'||k==='comment'||k==='comment_reply'||k==='comment_like')&&r.post){S.openComments=k!=='react';openPage('post',r.post)}else if(k==='friend_req')openPage('friends');else if(k==='match'&&u)openChatWith(u);else if(k.startsWith('ad_'))openPage('pages');else if(u)openPage('user',u)};
/* a story someone marked you on: from the ring when it is there, otherwise on its own */
async function openStoryById(id,u){const i=STORIES.findIndex(g=>g.list.some(x=>x.id===id));if(i>=0){SVSRC=null;openStory(i,STORIES[i].list.findIndex(x=>x.id===id));return}
 try{const st=await q(sb.from('stories').select('id,author,media_url,media_type,created_at,audience,post_id,poll,stickers').eq('id',id).gt('expires_at',new Date().toISOString()).maybeSingle());
  if(st){await loadProfiles([st.author,...(st.stickers||[]).filter(x=>x.t==='mention').map(x=>x.u)]);openStory(0,0,[{a:st.author,list:[st]}]);return}}catch(e){}
 toast('ეს ისტორია უკვე გაქრა');if(u)openPage('user',u)}
/* new profile visitors since you last opened the list, for the header badge */
const gseenKey=()=>'gseen_'+ME.id;let GUESTS_AT=0;
async function countGuests(force){if(!ME||(!force&&Date.now()-GUESTS_AT<60000))return;GUESTS_AT=Date.now();
 const since=store.get(gseenKey(),null)||new Date(Date.now()-7*864e5).toISOString();
 try{const{count}=await sb.from('profile_visits').select('visitor',{count:'exact',head:true}).eq('visited',ME.id).gt('visited_at',since);S.newGuests=count||0;renderBadges()}catch(e){}}
function guestsSeen(){store.set(gseenKey(),new Date().toISOString());S.newGuests=0;renderBadges()}
A.guests=()=>A.ptsheet({dataset:{k:'guests'}});
async function countUnread(){countGuests();try{let b=sb.from('notifications').select('id',{count:'exact',head:true}).eq('read',false).neq('kind','message');const seen=store.get(ntSeenKey(),null);if(seen)b=b.gt('created_at',seen);const{count}=await b;S.unreadNotes=S.page?.id==='notifs'?0:count||0;const c=await myChats();S.unreadMsgs=c.filter(x=>!mutedNow(x)).reduce((a,x)=>a+(x.unread||0),0);renderBadges()}catch(e){}}

/* gifts, block, report */
/* the same prices as the server's gift_cost; whoever receives a gift gets half */
const GIFTS=[['🌷','ტიტა',50,'fl'],['🌹','ვარდი',100,'fl'],['🌻','მზესუმზირა',150,'fl'],['🌸','საკურა',200,'fl'],['💐','თაიგული',500,'fl'],
 ['☕','ყავა',50,'sw'],['🍫','შოკოლადი',80,'sw'],['🍦','ნაყინი',100,'sw'],['🍇','ყურძენი',120,'sw'],['🍰','ნამცხვარი',300,'sw'],['🎂','ტორტი',1000,'sw'],
 ['❤️','გული',50,'lv'],['💌','წერილი',150,'lv'],['🧸','დათუნია',800,'lv'],['💍','ბეჭედი',7000,'lv'],
 ['🎈','ბუშტი',60,'fe'],['📚','წიგნი',100,'fe'],['🎉','ზეიმი',200,'fe'],['⭐','ვარსკვლავი',250,'fe'],['🎓','დიპლომი',300,'fe'],['🎁','საჩუქარი',400,'fe'],
 ['🏆','თასი',5000,'lx'],['🚗','მანქანა',8000,'lx'],['💎','ბრილიანტი',10000,'lx'],['🚀','რაკეტა',12000,'lx'],['🏰','ციხესიმაგრე',15000,'lx'],['🦄','ერთრქა',20000,'lx'],['👑','გვირგვინი',25000,'lx']];
const GCATS=[['fl','ყვავილები'],['sw','ტკბილი'],['lv','გრძნობები'],['fe','ზეიმი და სწავლა'],['lx','ძვირფასი']];
A.gift=t=>{const id=t.dataset.u;sheet(head('საჩუქარი · '+esc(pname(id)))+`<p class="hint" style="padding:12px 16px 0">ბალანსი: ${nf(ME.coins)} მონეტა. საჩუქრის ნახევარი მას ერიცხება.</p><div class="gifts">${GIFTS.map(g=>`<button class="gift${g[2]>(ME.coins||0)?' poor':''}" data-a="sendgift" data-u="${id}" data-g="${g[0]}" aria-label="${g[1]}, ${g[2]} მონეტა">${g[0]}<small>${g[1]}</small><b>${nf(g[2])}</b></button>`).join('')}</div>`,'short')};
A.sendgift=async t=>{try{const bal=await rpc('send_gift',{p_to:t.dataset.u,p_emoji:t.dataset.g});setCoins(bal);closeSheet();toast(`${t.dataset.g} გაიგზავნა`);confetti()}catch(e){toast(errMsg(e));if(/not_enough/.test(e.message))openPage('coins')}};
A.umore=t=>{const id=t.dataset.u;sheet(head(esc(pname(id)))+`<div class="reasons"><button data-a="gift" data-u="${id}">საჩუქრის გაგზავნა</button><button data-a="sharepro" data-u="${id}">პროფილის გაზიარება</button><button data-a="tree" data-u="${id}">ოჯახის ხე</button>${FRIENDS.has(id)?`<button data-a="kinadd" data-u="${id}">ნათესავად მონიშვნა</button>`:''}<button data-a="report" data-type="user" data-id="${id}" data-u="${id}">საჩივარი</button><button class="warnbtn" data-a="block" data-u="${id}">დაბლოკვა</button>${isStaff()?`<button class="warnbtn" data-a="ban" data-u="${id}">მოდერაცია: შეზღუდვა</button>`:''}</div>`,'short')};
const REASONS=['სპამი ან რეკლამა','შეურაცხყოფა ან სიძულვილის ენა','შევიწროება ან მუქარა','ყალბი პროფილი','თაღლითობა','შიშველი ან სექსუალური შინაარსი','არასრულწლოვანს ეხება','ძალადობა','სხვა'];
A.report=t=>{const{type,id}=t.dataset;if(!$('#story').hidden)closeStory(true);sheet(head('საჩივარი')+`<p class="hint" style="padding:12px 16px 0">რა არის პრობლემა? ავტორი ვერ გაიგებს, ვინ გაგზავნა საჩივარი.</p><div class="reasons">${REASONS.map(r=>`<button data-a="sendrep" data-type="${type}" data-id="${esc(id)}" data-r="${r}">${r}</button>`).join('')}</div>`,'short')};
A.sendrep=async t=>{try{await q(sb.from('reports').insert({reporter:ME.id,target_type:t.dataset.type,target_id:String(t.dataset.id),reason:t.dataset.r}));closeSheet();toast('საჩივარი მიღებულია. მოდერატორი განიხილავს')}catch(e){toast(errMsg(e))}};
A.block=t=>{const id=t.dataset.u;confirmSheet('დაბლოკვა',`${esc(pname(id))} ვეღარ დაინახავს შენს პოსტებს, ვეღარ მოგწერს და ვეღარ გამოგიწვევს თამაშში. შენც აღარ დაინახავ მის შინაარსს.`,'დაბლოკვა',async()=>{await q(sb.from('blocks').insert({blocker:ME.id,blocked:id}));BLOCKED.add(id);FRIENDS.delete(id);await sb.from('friendships').delete().or(`and(requester.eq.${ME.id},addressee.eq.${id}),and(requester.eq.${id},addressee.eq.${ME.id})`);toast('დაიბლოკა');if(S.page)rp();else go(S.tab)},true)};
A.unblock=async t=>{try{await q(sb.from('blocks').delete().eq('blocker',ME.id).eq('blocked',t.dataset.u));BLOCKED.delete(t.dataset.u);toast('განიბლოკა');rp()}catch(e){toast(errMsg(e))}};

/* stories */
let STORIES=[];
async function loadStories(){const el=$('#stories');if(!el)return;try{const rows=await q(sb.from('stories').select('id,author,media_url,media_type,created_at,audience,post_id,poll,stickers').gt('expires_at',new Date().toISOString()).order('created_at').limit(200));
 const seen=new Set((await q(sb.from('story_views').select('story_id').eq('user_id',ME.id).in('story_id',rows.map(r=>r.id).slice(0,300)))).map(x=>x.story_id));
 const by=new Map();rows.forEach(r=>{if(!by.has(r.author))by.set(r.author,[]);by.get(r.author).push(r)});await loadProfiles([...by.keys(),...rows.flatMap(r=>(Array.isArray(r.stickers)?r.stickers:[]).filter(x=>x.t==='mention').map(x=>x.u))]);
 STORIES=[...by.entries()].map(([a,list])=>({a,list,seen:list.every(s=>seen.has(s.id)),close:list.some(s=>s.audience==='close')})).sort((x,y)=>(x.a===ME.id?-1:y.a===ME.id?1:0)||(x.seen-y.seen)||((FRIENDS.has(y.a)?1:0)-(FRIENDS.has(x.a)?1:0)));
 {const pg=await promoStories();if(pg.length)STORIES.splice(STORIES[0]&&STORIES[0].a===ME.id?1:0,0,...pg)}
 const mine=STORIES.find(s=>s.a===ME.id);
 let lives=[];try{lives=(await q(sb.from('rooms').select('id,host,title').eq('kind','live').eq('live',true).gt('created_at',new Date(Date.now()-12*36e5).toISOString()).order('created_at',{ascending:false}).limit(12))).filter(r=>r.host!==ME.id&&!BLOCKED.has(r.host));await loadProfiles(lives.map(r=>r.host))}catch(e){}
 el.innerHTML=`<button class="story" data-a="addstory" role="listitem"><span class="ring seen">${av('me',58)}<i>+</i></span><span>დამატება</span></button>`+lives.map(r=>`<button class="story" data-a="page" data-p="room" data-arg="${r.id}" role="listitem" aria-label="ლაივი: ${esc(r.title)}"><span class="ring live">${av(r.host,58)}<i class="lvtag">LIVE</i></span><span>${esc(String(pname(r.host)).split(' ')[0])}</span></button>`).join('')+STORIES.map((s,i)=>s.a===ME.id?'':s.promo?promoRing(s,i):`<button class="story" data-a="story" data-i="${i}" role="listitem"><span class="ring${s.seen?' seen':''}${s.close&&!s.seen?' close':''}">${av(s.a,58)}</span><span>${esc(String(pname(s.a)).split(' ')[0])}</span></button>`).join('');
 if(mine){const f=el.firstElementChild;f.dataset.a='story';f.dataset.i=STORIES.indexOf(mine);$('.ring',f).classList.toggle('seen',mine.seen)}}catch(e){el.innerHTML=`<button class="story" data-a="addstory" role="listitem"><span class="ring seen">${av('me',58)}<i>+</i></span><span>დამატება</span></button>`}
 if(typeof remStory==='function')remStory()}
A.addstory=async()=>{S.storyAud=S.storyAud||'all';sheet(`<div class="stadd"><h2>ახალი ისტორია</h2><div class="staud" role="group" aria-label="ვინ ნახავს"><button data-a="staud" data-v="all" aria-pressed="${S.storyAud==='all'}">ყველა</button><button data-a="staud" data-v="close" aria-pressed="${S.storyAud==='close'}">${ic('star')}ახლო მეგობრები</button></div><div class="stadl"><button data-a="storyimg">${ic('image')}ფოტო გალერეიდან</button><button data-a="storycam">${ic('camera')}გადაღება</button><button data-a="storyvid">${ic('clips')}ვიდეო (მაქს. 50 მბ)</button><button data-a="storytext">${ic('poll')}ტექსტი ან გამოკითხვა</button></div><p>ისტორია 24 საათის შემდეგ ავტომატურად ქრება.</p></div>`,'short')};
async function postStory(blob,type,extra){try{toast('იტვირთება…');const url=await uploadBlob(blob,type==='video'?extOf(blob):'jpg');await q(sb.from('stories').insert(Object.assign({author:ME.id,media_url:url,media_type:type,audience:S.storyAud==='close'?'close':'all'},extra||{})));closeSheet();toast('ისტორია გამოქვეყნდა');loadStories();return true}catch(e){toast(errMsg(e));return false}}
A.staud=t=>{S.storyAud=t.dataset.v;$$('[data-a="staud"]').forEach(b=>b.setAttribute('aria-pressed',String(b===t)))};
A.storyimg=async()=>{const b=await pickImage({ratios:['916','orig'],ratio:'916',max:1440,title:'ისტორიის ფოტო'});if(b)storyCompose(b,'image')};
A.storycam=async()=>{const b=await pickImage({capture:'environment',ratios:['916','orig'],ratio:'916',max:1440,title:'ისტორიის ფოტო'});if(b)storyCompose(b,'image')};
A.storyvid=async()=>{const v=await pickVideo({title:'ისტორიის ვიდეო'});if(v)storyCompose(v,'video')};
let SV=null;
A.story=t=>openStory(+t.dataset.i,0);
/* the viewer plays the story ring, or a highlight when one is given */
let SVSRC=null;const SVL=()=>SVSRC||STORIES;
function openStory(i,f,src){if(src)SVSRC=src;const s=SVL()[i];if(!s){closeStory();return}const st=s.list[f];if(!st){closeStory();return}if(SV)clearTimeout(SV.t);SV={i,f};const pr=s.promo||null,u=pr?{name:pr.brand,avatar_url:pr.brand_url,hue:330}:prof(s.a),el=$('#story'),mine=s.a===ME.id,hl=!!s.hl;
 if(pr&&!s.preview){promoSeen(pr.id);markPromoSeen(pr.id);s.seen=true}
 if(!hl&&!pr)sb.from('story_views').upsert({story_id:st.id,user_id:ME.id},{onConflict:'story_id,user_id'}).then(()=>{});
 el.innerHTML=`<div class="sv-in">${st.media_type==='video'?`<video id="svv" src="${esc(st.media_url)}" playsinline autoplay></video>`:`<img src="${esc(st.media_url)}" alt="">`}<div class="sv-shade"></div>
 <div class="sv-bars">${s.list.map((_,k)=>`<span><i class="${k<f?'done':k===f?'run':''}"${k===f&&st.media_type==='video'?' style="animation:none"':''}></i></span>`).join('')}</div>
 <div class="sv-head">${pr&&typeof promoAv==='function'?promoAv(pr,36):hl?av(u,36):avR(u,36)}<b>${esc(hl?s.title:u.name)}</b>${pr||hl?'':vb(s.a)}<span>${pr?'რეკლამა':hl?fdate(st.created_at):ago(st.created_at)}</span><span class="sp"></span>${pr?'':hl?(mine?`<button class="ibtn" data-a="hlrmitem" data-id="${st.hid}" aria-label="რჩეულიდან ამოღება">${ic('trash')}</button>`:''):mine?`<button class="ibtn" data-a="storyviews" data-id="${st.id}" aria-label="ვინ ნახა">${ic('eye')}</button><button class="ibtn" data-a="sthl" data-id="${st.id}" aria-label="რჩეულებში დამატება">${ic('star')}</button><button class="ibtn" data-a="delstory" data-id="${st.id}" aria-label="წაშლა">${ic('trash')}</button>`:`<button class="ibtn" data-a="report" data-type="story" data-id="${st.id}" aria-label="საჩივარი">${ic('flag')}</button>`}<button class="ibtn" data-a="svclose" aria-label="დახურვა">${ic('x')}</button></div>
 <button class="sv-prev" data-a="svprev" aria-label="წინა"></button><button class="sv-next" data-a="svnext" aria-label="შემდეგი"></button>
 ${pr&&(pr.title||pr.body)?`<div class="sv-cap">${pr.title?`<b>${esc(pr.title)}</b>`:''}${pr.body?`<span>${esc(pr.body)}</span>`:''}</div>`:''}${pr&&pr.link?`<button class="sv-post sv-cta" data-a="promogo" data-id="${pr.id}"${s.preview?' data-prev="1"':''}>${esc(pr.cta||'გაიგე მეტი')}${ic('back')}</button>`:''}
 ${st.post_id?`<button class="sv-post" data-a="svpost" data-pid="${st.post_id}">${ic('image')}პოსტის ნახვა</button>`:''}
 ${!hl&&st.poll&&Array.isArray(st.poll.opts)?`<div class="svpoll" id="svpoll" data-id="${st.id}">${pollStoryHTML(st,null,mine)}</div>`:''}${stickersHTML(st,mine,hl)}
 ${mine||hl||pr?'':`<div class="sv-rx" role="group" aria-label="რეაქცია ისტორიაზე">${SV_RX.map(e=>`<button data-a="svreact" data-id="${st.id}" data-e="${e}" aria-label="${e}">${rg(e)}</button>`).join('')}</div><form class="sv-foot"><input class="field" id="svin" placeholder="უპასუხე ${esc(u.name||'')}-ს…" aria-label="პასუხი ისტორიაზე" autocomplete="off"><button class="ibtn" aria-label="გაგზავნა">${ic('send')}</button></form>`}</div>`;
 if(el.hidden){el.hidden=false;navOpen('story')}const v=$('#svv');SV.left=st.poll?9000:5000;SV.why=new Set();SV.paused=false;el.classList.remove('paused','holding');
 if(v){v.onended=()=>stepStory(1);v.onloadedmetadata=()=>{const bar=$('.sv-bars i.run',el);if(bar){bar.style.animation=`fill ${v.duration||8}s linear forwards`;if(SV&&SV.paused)bar.style.animationPlayState='paused'}}}else{SV.at=Date.now();SV.t=setTimeout(()=>stepStory(1),SV.left)}
 if(st.poll&&!hl){const bar=$('.sv-bars i.run',el);if(bar&&!v)bar.style.animationDuration='9s';rpc('story_poll',{p_story:st.id}).then(r=>{const b=$('#svpoll');if(b&&+b.dataset.id===st.id&&r)b.innerHTML=pollStoryHTML(st,r,mine)}).catch(()=>{})}
 if(document.hidden)svPause('hidden');
 $$('.svask input',el).forEach(x=>{x.onfocus=()=>svPause('type');x.onblur=()=>setTimeout(()=>svResume('type'),150);x.closest('form').onsubmit=async e=>{e.preventDefault();const t=x.value.trim();if(!t)return;x.value='';x.blur();try{await storyToChat(s.a,st.id,t,'reply');toast('პასუხი გაიგზავნა, ნახავ ჩატში')}catch(y){toast(errMsg(y))}}});
 const inp=$('#svin');if(inp){inp.onfocus=()=>svPause('type');inp.onblur=()=>setTimeout(()=>svResume('type'),150);
  $('form',el).onsubmit=async e=>{e.preventDefault();const t=inp.value.trim();if(!t)return;inp.value='';inp.blur();
   try{await storyToChat(s.a,st.id,t,'reply');toast('პასუხი გაიგზავნა, ნახავ ჩატში')}catch(x){toast(errMsg(x))}}}}
/* a story can stop: hold a finger on it, type an answer, tap pause, or leave the app; it goes on from the same moment */
function svBar(){return $('#story .sv-bars i.run')}
function svPause(why){if(!SV)return;SV.why=SV.why||new Set();SV.why.add(why);if(SV.paused)return;SV.paused=true;clearTimeout(SV.t);if(SV.at)SV.left=Math.max(400,SV.left-(Date.now()-SV.at));SV.at=0;
 const v=$('#svv');if(v)try{v.pause()}catch(e){}const b=svBar();if(b)b.style.animationPlayState='paused';svPauseUI()}
function svResume(why){if(!SV||!SV.why)return;SV.why.delete(why);if(!SV.paused||SV.why.size)return;SV.paused=false;
 const v=$('#svv');if(v)v.play().catch(()=>{});else{SV.at=Date.now();clearTimeout(SV.t);SV.t=setTimeout(()=>stepStory(1),SV.left)}const b=svBar();if(b)b.style.animationPlayState='running';svPauseUI()}
function svPauseUI(){const b=$('#svpz'),el=$('#story');if(!SV||!el)return;if(b){const user=SV.why.has('user');b.innerHTML=ic(user?'play':'pause');b.setAttribute('aria-label',user?'გაგრძელება':'გაჩერება')}el.classList.toggle('paused',!!SV.paused)}
A.svpause=()=>{if(!SV)return;if(SV.why&&SV.why.has('user'))svResume('user');else svPause('user')};
document.addEventListener('visibilitychange',()=>{if(!SV)return;if(document.hidden)svPause('hidden');else svResume('hidden')});
/* press and hold anywhere on the picture: the story waits and the buttons step aside */
document.addEventListener('pointerdown',e=>{if(!SV||!e.target.closest('#story .sv-prev,#story .sv-next'))return;clearTimeout(SV.ht);SV.held=false;
 SV.ht=setTimeout(()=>{if(!SV)return;SV.held=true;svPause('hold');$('#story').classList.add('holding')},220)});
['pointerup','pointercancel'].forEach(k=>document.addEventListener(k,()=>{if(!SV)return;clearTimeout(SV.ht);if(SV.held){svResume('hold');$('#story').classList.remove('holding');SV.skipTap=true;setTimeout(()=>{if(SV)SV.skipTap=false},400)}}));
/* stickers on a story: a person, a place, a countdown, a question box */
function countTxt(at){const d=new Date(at).getTime()-Date.now();if(!(d>0))return 'დადგა! 🎉';const m=Math.floor(d/6e4),dd=Math.floor(m/1440),h=Math.floor(m%1440/60),mm=m%60;
 return dd?`${dd} დღე${h?' '+h+' სთ':''}`:h?`${h} სთ${mm?' '+mm+' წთ':''}`:`${Math.max(1,mm)} წთ`}
function stickerInner(x,edit,mine){if(x.t==='mention')return `${ic('user')}<span>@${esc(String(pname(x.u)).split(' ')[0])}</span>`;
 if(x.t==='place')return `${ic('pin')}<span>${esc(x.name)}</span>`;
 if(x.t==='count')return `<b>${esc(x.title)}</b><span class="stkc" data-at="${esc(x.at)}">${countTxt(x.at)}</span>`;
 if(x.t==='ask')return `<b>${esc(x.q)}</b>${edit?'<span class="stkf">პასუხს აქ დაწერენ</span>':mine?'<small>პასუხები ჩატში მოგივა</small>':`<form class="svask"><input maxlength="300" placeholder="დაწერე პასუხი…" aria-label="პასუხი"><button aria-label="გაგზავნა">${ic('send')}</button></form>`}`;return ''}
const stkPos=x=>`left:${(+x.x||.5)*100}%;top:${(+x.y||.5)*100}%`;
function stickersHTML(st,mine,hl){const L=Array.isArray(st.stickers)?st.stickers:[];if(!L.length)return '';
 return `<div class="svst">${L.map(x=>x.t==='mention'?`<button class="sst sst-mention" data-a="svuser" data-u="${esc(x.u)}" style="${stkPos(x)}">${stickerInner(x)}</button>`:`<div class="sst sst-${esc(x.t)}" style="${stkPos(x)}">${stickerInner(x,false,mine||hl)}</div>`).join('')}</div>`}
A.svuser=t=>{const u=t.dataset.u;closeStory();openPage('user',u)};
setInterval(()=>{$$('#story .stkc').forEach(e=>{e.textContent=countTxt(e.dataset.at)})},30000);
/* the last step before a story goes out: stickers are placed on it with a finger */
const lpgHead=(t,btn)=>`<div class="ph-head lpg"><button class="ibtn" data-a="back" aria-label="უკან">${ic('back')}</button><h2>${t}</h2><span class="sp"></span>${btn||''}</div>`;
const stPollPrev=p=>`<b>${esc(p.q||'გამოკითხვა')}</b>${(p.opts||[]).map(o=>`<span>${esc(o||'…')}</span>`).join('')}`;
function storyCompose(blob,type,extra,back){const C={st:[]},url=URL.createObjectURL(blob);
 layer(lpgHead('ისტორია',`<button class="btn lpgok" id="sc_ok">${ic('send')}გამოქვეყნება</button>`)+`<div class="ph-body scmp"><div class="scbox" id="scbox">${type==='video'?`<video src="${url}" muted autoplay loop playsinline></video>`:`<img src="${url}" alt="">`}${extra&&extra.poll?`<div class="scpoll">${stPollPrev(extra.poll)}</div>`:''}<div class="sclay" id="sclay"></div></div>
  <div class="sctools" role="group" aria-label="სტიკერები"><button type="button" data-st="mention">${ic('user')}მონიშვნა</button><button type="button" data-st="place">${ic('pin')}ადგილი</button><button type="button" data-st="count">${ic('timer')}უკუთვლა</button><button type="button" data-st="ask">${ic('help')}კითხვა</button></div>
  <div id="scp"></div><p class="note">სტიკერი თითით გადაიტანე. მოსაშორებლად დააჭირე ×-ს.</p></div>`,()=>{setTimeout(()=>URL.revokeObjectURL(url),4000);if(!C.done&&back)setTimeout(back,0)});
 /* back from here goes one step: to the text page it came from, if it came from one */
 const fit=()=>{const b=$('#scbox');if(b)b.style.setProperty('--k',b.clientWidth/390)};fit();setTimeout(fit,60);
 const lay=$('#sclay'),box=$('#scbox'),pan=$('#scp');
 const draw=()=>{lay.innerHTML=C.st.map((x,i)=>`<div class="sst sst-${x.t}" data-i="${i}" style="${stkPos(x)}">${stickerInner(x,true)}<button type="button" class="stkx" data-rm="${i}" aria-label="მოშორება">${ic('x')}</button></div>`).join('')};
 const add=x=>{if(C.st.length>=6){toast('მაქსიმუმ 6 სტიკერი');return}x.x=.5;x.y=Math.min(.82,.28+C.st.length*.12);C.st.push(x);pan.innerHTML='';draw()};
 lay.addEventListener('click',e=>{const r=e.target.closest('[data-rm]');if(r){C.st.splice(+r.dataset.rm,1);draw()}});
 lay.addEventListener('pointerdown',e=>{const k=e.target.closest('.sst');if(!k||e.target.closest('[data-rm]'))return;e.preventDefault();const i=+k.dataset.i,R=box.getBoundingClientRect();k.setPointerCapture(e.pointerId);k.classList.add('drag');
  const mv=ev=>{C.st[i].x=Math.min(.95,Math.max(.05,(ev.clientX-R.left)/R.width));C.st[i].y=Math.min(.9,Math.max(.08,(ev.clientY-R.top)/R.height));k.style.left=C.st[i].x*100+'%';k.style.top=C.st[i].y*100+'%'};
  const up=()=>{k.classList.remove('drag');k.removeEventListener('pointermove',mv);k.removeEventListener('pointerup',up);k.removeEventListener('pointercancel',up)};
  k.addEventListener('pointermove',mv);k.addEventListener('pointerup',up);k.addEventListener('pointercancel',up)});
 $$('.sctools button').forEach(b=>b.onclick=()=>{const t=b.dataset.st;
  if(t==='mention'){pan.innerHTML=`<div class="scpan"><input class="field" id="scq" placeholder="მეგობრის სახელი…" autocomplete="off"><div class="scres" id="scr"></div></div>`;const qi=$('#scq'),res=$('#scr');
   const show=()=>{const v=qi.value.trim().toLowerCase(),L=[...FRIENDS].map(prof).filter(p=>p&&p.name&&(!v||String(p.name).toLowerCase().includes(v))).slice(0,8);
    res.innerHTML=L.map(p=>`<button type="button" data-u="${p.id}">${av(p,28)}<span>${esc(p.name)}</span></button>`).join('')||'<span class="note">მეგობრებში ვერ მოიძებნა</span>';$$('button',res).forEach(x=>x.onclick=()=>add({t:'mention',u:x.dataset.u}))};qi.oninput=show;show();qi.focus()}
  else if(t==='place'){pan.innerHTML=`<form class="scpan row2"><input class="field" id="scv" maxlength="40" placeholder="მაგ. საჩხერე, ბათუმის ბულვარი" value="${esc(ME.home_place||ME.city||'')}"><button class="btn sm">დამატება</button></form>`;$('form',pan).onsubmit=e=>{e.preventDefault();const v=$('#scv').value.trim();if(v)add({t:'place',name:v})};$('#scv').focus()}
  else if(t==='count'){const d=new Date(Date.now()+7*864e5);d.setMinutes(0,0,0);const loc=new Date(d.getTime()-d.getTimezoneOffset()*6e4).toISOString().slice(0,16);
   pan.innerHTML=`<form class="scpan"><input class="field" id="sct" maxlength="40" placeholder="მაგ. ჩვენი ქორწილი"><div class="row2"><input class="field" id="scd" type="datetime-local" value="${loc}"><button class="btn sm">დამატება</button></div></form>`;
   $('form',pan).onsubmit=e=>{e.preventDefault();const ti=$('#sct').value.trim(),dv=$('#scd').value;if(!ti){toast('დაწერე, რას ითვლი');return}const at=new Date(dv);if(!(at>new Date())){toast('აირჩიე მომავალი დრო');return}add({t:'count',title:ti,at:at.toISOString()})};$('#sct').focus()}
  else if(t==='ask'){pan.innerHTML=`<form class="scpan row2"><input class="field" id="sca" maxlength="60" value="მკითხე რამე"><button class="btn sm">დამატება</button></form>`;$('form',pan).onsubmit=e=>{e.preventDefault();add({t:'ask',q:$('#sca').value.trim()||'მკითხე რამე'})};$('#sca').select()}});
 $('#sc_ok').onclick=async()=>{const b=$('#sc_ok');b.disabled=true;const ex=Object.assign({},extra||{});if(C.st.length)ex.stickers=C.st;C.done=true;const ok=await postStory(blob,type,ex);if(ok===false){C.done=false;b.disabled=false;return}closeLayer()}}
/* an answer or an emoji goes to the author's chat together with the story's picture */
async function storyToChat(author,storyId,body,act){const c=await rpc('start_dm',{other:author});await q(sb.from('messages').insert({conv_id:c,sender:ME.id,body,kind:'text',media:{story:storyId,act}}));return c}
function stepStory(d){if(!SV)return;const L=SVL();let i=SV.i,f=SV.f+d;if(f>=L[i].list.length){i++;f=0}else if(f<0){i--;if(i<0){i=0;f=0}else f=L[i].list.length-1}openStory(i,f)}
function closeStory(nav){if(!nav)navKill('story');SVSRC=null;if(SV){clearTimeout(SV.t);clearTimeout(SV.ht)}SV=null;const el=$('#story');el.hidden=true;el.innerHTML='';el.classList.remove('paused','holding');if($('#stories'))loadStories()}
/* polls and quick reactions on stories */
const SV_RX=['❤️','😂','😮','😢','🔥','👏','🍷'];
function pollStoryHTML(st,r,mine){const p=st.poll,voted=r&&r.mine!=null,show=mine||voted,tot=r?.total||0;
 return `<b>${esc(p.q||'გამოკითხვა')}</b>${p.opts.map((o,i)=>{const n=r?.counts?.[i]||0,pc=tot?Math.round(n/tot*100):0;return show?`<div class="svpo${r?.mine===i?' mine':''}" style="--pc:${pc}%"><span>${esc(o)}</span><em>${pc}%</em></div>`:`<button class="svpo" data-a="svvote" data-id="${st.id}" data-i="${i}">${esc(o)}</button>`}).join('')}${show?`<small>${tot} ხმა</small>`:''}`}
A.svvote=async t=>{const id=+t.dataset.id,i=+t.dataset.i,b=$('#svpoll');if(SV)clearTimeout(SV.t);$$('#svpoll button').forEach(x=>x.disabled=true);
 try{await q(sb.from('story_votes').insert({story_id:id,user_id:ME.id,opt:i}));const r=await rpc('story_poll',{p_story:id});const s0=SVL()[SV?.i]?.list[SV?.f];if(b&&s0)b.innerHTML=pollStoryHTML(s0,r,false)}catch(e){toast(/duplicate/i.test(e.message||'')?'უკვე მიეცი ხმა':errMsg(e))}
 if(SV)SV.t=setTimeout(()=>stepStory(1),2500)};
const SV_SENT=new Set();
/* any emoji on a story: the story waits while it is picked */
A.svreactx=t=>{if(typeof svPause==='function')svPause('emo');emoPick(e=>{t.dataset.e=e;A.svreact(t);delete t.dataset.e},{onClose:()=>{if(typeof svResume==='function')svResume('emo')}})};
A.svreact=async t=>{const id=+t.dataset.id,e=t.dataset.e,a=SV&&SVL()[SV.i]?.a;pop(t);burst(t);if(SV_SENT.has(id+e)){toast(`${e} უკვე გაგზავნილია`);return}SV_SENT.add(id+e);
 try{await q(sb.from('story_reactions').upsert({story_id:id,user_id:ME.id,emoji:e},{onConflict:'story_id,user_id'}));if(a)await storyToChat(a,id,e,'react');toast(`${e} გაეგზავნა, ნახავ ჩატში`)}catch(x){SV_SENT.delete(id+e);toast(errMsg(x))}};
A.svpost=t=>{const id=+t.dataset.pid;closeStory();openPage('post',id)};
A.svclose=()=>closeStory();A.svnext=()=>{if(SV&&SV.skipTap)return;stepStory(1)};A.svprev=()=>{if(SV&&SV.skipTap)return;stepStory(-1)};
A.delstory=async t=>{try{await q(sb.from('stories').delete().eq('id',+t.dataset.id));toast('ისტორია წაიშალა');closeStory()}catch(e){toast(errMsg(e))}};
A.storyviews=async t=>{clearTimeout(SV?.t);const sid=+t.dataset.id,st=SVL()[SV?.i]?.list.find(x=>x.id===sid);
 try{const[rows,rx,votes,poll]=await Promise.all([q(sb.from('story_views').select('user_id,seen_at').eq('story_id',sid)),q(sb.from('story_reactions').select('user_id,emoji').eq('story_id',sid)),q(sb.from('story_votes').select('user_id,opt').eq('story_id',sid)),st?.poll?rpc('story_poll',{p_story:sid}):null]);
  const R=new Map(rx.map(r=>[r.user_id,r.emoji])),V=new Map(votes.map(v=>[v.user_id,v.opt])),ids=[...new Set([...rows.map(r=>r.user_id),...R.keys(),...V.keys()])].filter(u=>u!==ME.id);await loadProfiles(ids);closeStory();
  sheet(head(`ნახვები · ${ids.length}`)+`<div class="ph-body">${st?.poll&&poll?`<div class="svpoll inline">${pollStoryHTML(st,poll,true)}</div>`:''}${R.size?`<p class="note">${R.size} რეაქცია</p>`:''}<div class="list">${ids.sort((a,b)=>(R.has(b)?1:0)-(R.has(a)?1:0)).map(u=>`<button class="row" data-a="user" data-u="${u}">${av(u,42)}<span class="grow"><b>${esc(pname(u))}${vb(u)}</b>${V.has(u)&&st?.poll?`<span class="sub">ხმა: ${esc(st.poll.opts[V.get(u)]||'')}</span>`:''}</span>${R.has(u)?`<span class="rxe">${rg(R.get(u))}</span>`:''}</button>`).join('')||'<p class="muted">ჯერ არავის უნახავს</p>'}</div></div>`)}catch(e){toast(errMsg(e))}};

/* clips: a vertical feed, one clip to a screen; the one on screen plays by itself, a tap pauses it, two taps like it */
const CLIP={io:null,cur:null,raf:0,start:0,vt:0,tab:'for'};
/* how many people watched each clip (one view a person, counted after two seconds of playing) */
const CLIPV=new Map(),CLIPV_ME=new Set();
function clipViewed(id){if(!id||CLIPV_ME.has(id))return;CLIPV_ME.add(id);rpc('clip_view',{p_post:id}).catch(()=>{})}
async function clipViews(ids){ids=[...new Set(ids)].filter(Boolean);if(!ids.length)return;try{const r=await rpc('clip_counts',{p_ids:ids});for(const id of ids)CLIPV.set(id,+(r||{})[id]||0);
 $$('[data-views]').forEach(e=>{const n=CLIPV.get(+e.dataset.views);if(n!=null)e.innerHTML=`${ic('play','currentColor')}${fmt(n)}${e.dataset.long?' ნახვა':''}`})}catch(e){}}
/* the clips watched on this device, for the feed's row: a mark, and the unwatched first */
const clipSeenKey=()=>'clipseen_'+(ME?.id||'');
function clipSeenSet(){try{return new Set(store.get(clipSeenKey(),[]))}catch(e){return new Set()}}
function clipSeen(id){if(!id||!ME)return;const l=store.get(clipSeenKey(),[]).filter(x=>x!==id);l.push(id);store.set(clipSeenKey(),l.slice(-400))}
R.clips=()=>{const top=CLIP.tab==='top';view.innerHTML=`<div class="clip-top"><button class="cliptab${top?'':' on'}" data-a="cliptab" data-t="for" aria-pressed="${!top}">შენთვის</button><button class="cliptab${top?' on':''}" data-a="cliptab" data-t="top" aria-pressed="${top}">ტრენდული</button><button class="cliptop-add" data-a="newclip" aria-label="კლიპის ატვირთვა">${ic('plus')}</button></div><div id="clipb"><section class="clip clipload"><span class="spin"></span></section></div>`;
 /* trending: the most watched of the last seven days, most first */
 (top?rpc('trending_clips',{p_limit:30}).then(async ids=>{ids=(ids||[]).map(Number);if(!ids.length)return[];const r=await fetchPosts(b=>b.in('id',ids));return r.sort((a,b)=>ids.indexOf(a.id)-ids.indexOf(b.id))})
  :fetchPosts(b=>b.eq('is_clip',true).eq('hidden',false).order('created_at',{ascending:false}).limit(30))).then(rows=>{const el=$('#clipb');if(!el)return;rows=rows.filter(p=>(p.media||[]).some(m=>m.type==='video'));
  if(top&&!rows.length){el.innerHTML=`<section class="clip clipempty"><div><h3>ამ კვირაში ჯერ არაფერია ნანახი</h3><p>როცა კლიპებს ნახავენ, ყველაზე ნანახები აქ გამოჩნდება.</p><button class="btn" data-a="cliptab" data-t="for">შენთვის</button></div></section>`;return}
  /* opened from the feed's row: that clip first */
  if(CLIP.start){const i=rows.findIndex(p=>p.id===CLIP.start);if(i>0)rows.unshift(rows.splice(i,1)[0]);CLIP.start=0}
  if(!rows.length){el.innerHTML=`<section class="clip clipempty"><div><h3>კლიპები ჯერ არ არის</h3><p>ატვირთე პირველი მოკლე ვიდეო და აქ გამოჩნდება.</p><button class="btn" data-a="newclip">${ic('plus')}კლიპის ატვირთვა</button></div></section>`;return}
  el.innerHTML=rows.map(clipHTML).join('');clipWire(el);clipViews(rows.map(p=>p.id))}).catch(e=>{const el=$('#clipb');if(el)el.innerHTML=`<section class="clip clipempty"><div><h3>ვერ ჩაიტვირთა</h3><p>${errMsg(e)}</p></div></section>`})};
function clipHTML(p){const v=p.media.find(m=>m.type==='video'),s=STAT.get(p.id)||blankStat(p.id),u=p.ap||prof(p.author),on=s.my_reaction==='❤️',snd=!!S.clipSound,eco=ECO();
 return `<section class="clip${eco?' paused':''}" data-pid="${p.id}"><video class="cv" src="${esc(v.url)}"${mPoster(v)?` poster="${esc(mPoster(v))}"`:''} playsinline loop muted preload="none" disablepictureinpicture disableremoteplayback></video>
  <button class="ctap" data-a="ctap" aria-label="${eco?'ჩართვა':'პაუზა'}"></button><div class="shade"></div>
  <span class="cbig" aria-hidden="true">${ic('play','currentColor')}${eco?'<small>შეხებით ჩართვა</small>':''}</span><span class="cbuf" aria-hidden="true"><span class="spin"></span></span><span class="burst">${ic('heart','currentColor')}</span>
  <div class="cerr" hidden>${ic('clips')}<b>ეს ვიდეო ვერ ჩაირთო</b><small>შესაძლოა მის ფორმატს ეს ბრაუზერი ვერ კითხულობს</small></div>
  <div class="side"><button data-a="user" data-u="${u.id}" class="cav" aria-label="${esc(u.name)}">${av(u,46)}</button>
  <button class="${on?'on':''}" data-a="clike" data-pid="${p.id}" aria-label="მოწონება">${ic('heart',on?'currentColor':'')}<span>${fmt(rTotal(s))}</span></button>
  <button data-a="comments" data-pid="${p.id}" aria-label="კომენტარები">${ic('comment')}<span>${fmt(s.comments)}</span></button>
  <button data-a="share" data-pid="${p.id}" aria-label="გაზიარება">${ic('send')}<span>გაზიარება</span></button><button data-a="pmore" data-pid="${p.id}" aria-label="მეტი">${ic('more')}</button></div>
  <div class="cap"><b>${esc(u.name)}${vb(u)}</b>${tx(p.body,'media')}<span class="cviews" data-views="${p.id}" data-long="1">${CLIPV.has(p.id)?`${ic('play','currentColor')}${fmt(CLIPV.get(p.id))} ნახვა`:''}</span></div><button class="mute" data-a="unmute" aria-pressed="${snd}" aria-label="${snd?'ხმის გამორთვა':'ხმის ჩართვა'}">${ic(snd?'vol':'voloff')}</button><div class="cprog" aria-hidden="true"><i></i></div></section>`}
function clipWire(el){if(CLIP.io)CLIP.io.disconnect();CLIP.cur=null;
 CLIP.io=new IntersectionObserver(es=>es.forEach(e=>{const c=e.target;if(e.isIntersecting&&e.intersectionRatio>.6)clipOn(c);else if(CLIP.cur===c)clipOff(c)}),{root:view,threshold:[0,.6,1]});
 $$('.clip[data-pid]',el).forEach(c=>{const v=$('video',c),ok=()=>{clearTimeout(c._bt);c.classList.remove('buf')};
  v.addEventListener('loadedmetadata',()=>c.classList.toggle('land',v.videoWidth>v.videoHeight*1.05));
  v.addEventListener('waiting',()=>{clearTimeout(c._bt);c._bt=setTimeout(()=>{if(!v.paused)c.classList.add('buf')},350)});
  v.addEventListener('playing',()=>{ok();c.classList.add('started');clipProg();clipFrames(c,v)});v.addEventListener('canplay',ok);v.addEventListener('pause',ok);
  v.addEventListener('error',()=>{ok();c.classList.add('bad');c.classList.remove('paused');const m=$('.cerr',c);if(m)m.hidden=false});
  CLIP.io.observe(c)})}
/* a clip that plays its sound but never shows a picture (an upload that lost its frames) says so instead of staying black */
function clipFrames(c,v){if(c._fchk||!v.requestVideoFrameCallback)return;c._fchk=1;let seen=false;v.requestVideoFrameCallback(()=>{seen=true});const t0=v.currentTime;
 setTimeout(()=>{if(seen||!c.isConnected||v.paused||v.currentTime-t0<1.2)return;c.classList.add('bad');try{v.pause()}catch(e){}const m=$('.cerr',c);if(m){m.hidden=false;$('b',m).textContent='ამ კლიპს გამოსახულება არ აქვს';$('small',m).textContent='ვიდეო სურათის გარეშე აიტვირთა. ავტორმა თავიდან უნდა ატვირთოს'}},2600)}
function clipOn(c){if(CLIP.cur&&CLIP.cur!==c)clipOff(CLIP.cur);CLIP.cur=c;clipSeen(+c.dataset.pid);clearTimeout(CLIP.vt);CLIP.vt=setTimeout(()=>{const v=$('video',c);if(CLIP.cur===c&&v&&!v.paused)clipViewed(+c.dataset.pid)},2000);const v=$('video',c);if(!v)return;
 /* this one and the next start loading, so a swipe lands on a clip that is ready */
 if(!ECO()){if(v.preload==='none')v.preload='auto';const n=c.nextElementSibling&&$('video',c.nextElementSibling);if(n&&n.preload==='none')n.preload='auto'}
 if(ECO()&&!c._go)return;if(c._held)return;clipPlay(c)}
function clipOff(c){const v=$('video',c);if(v){v.pause();try{if(v.currentTime>0)v.currentTime=0}catch(e){}}if(CLIP.cur===c)CLIP.cur=null;c._held=0;if(!ECO())c.classList.remove('paused');const b=$('.cprog i',c);if(b)b.style.transform=''}
function clipPlay(c){const v=$('video',c);if(!v||c.classList.contains('bad'))return;v.muted=!S.clipSound;clipSnd(c);c.classList.remove('paused');$('.ctap',c)?.setAttribute('aria-label','პაუზა');
 const r=v.play();if(r&&r.catch)r.catch(e=>{if(!c.isConnected||CLIP.cur!==c||!e||e.name!=='NotAllowedError')return;
  /* the browser would not start it with sound: it starts muted, the sound button stays one tap away */
  if(!v.muted){v.muted=true;S.clipSound=false;$$('.clip',view).forEach(clipSnd);v.play().catch(()=>c.classList.add('paused'))}else c.classList.add('paused')});clipProg()}
function clipProg(){if(CLIP.raf)return;const f=()=>{const c=CLIP.cur,v=c&&$('video',c);if(!v||!c.isConnected||v.paused){CLIP.raf=0;return}const b=$('.cprog i',c);if(b&&v.duration)b.style.transform=`scaleX(${Math.min(1,v.currentTime/v.duration)})`;CLIP.raf=requestAnimationFrame(f)};CLIP.raf=requestAnimationFrame(f)}
function clipSnd(c){const b=$('.mute',c);if(!b)return;const on=!!S.clipSound;b.innerHTML=ic(on?'vol':'voloff');b.setAttribute('aria-pressed',String(on));b.setAttribute('aria-label',on?'ხმის გამორთვა':'ხმის ჩართვა')}
A.ctap=t=>{const c=t.closest('.clip'),v=c&&$('video',c);if(!v)return;const now=Date.now(),T=A.ctap;
 if(T.c===c&&now-(T.l||0)<300){clearTimeout(T.t);T.l=0;const b=$('.burst',c);if(b){b.classList.remove('go');void b.offsetWidth;b.classList.add('go')}const s=STAT.get(+c.dataset.pid);if(!s||s.my_reaction!=='❤️'){const h=$('[data-a="clike"]',c);if(h)A.clike(h)}return}
 T.c=c;T.l=now;clearTimeout(T.t);T.t=setTimeout(()=>{T.l=0;if(!c.isConnected)return;if(v.paused){c._held=0;c._go=1;if(CLIP.cur&&CLIP.cur!==c)clipOff(CLIP.cur);CLIP.cur=c;clipPlay(c)}else{v.pause();c._held=1;c.classList.add('paused');t.setAttribute('aria-label','ჩართვა')}},260)};
document.addEventListener('visibilitychange',()=>{const c=CLIP.cur;if(!c||!c.isConnected)return;const v=$('video',c);if(!v)return;if(document.hidden)v.pause();else if(!c._held&&!(ECO()&&!c._go))clipPlay(c)});
A.clike=async t=>{const id=pidOf(t),s=STAT.get(id)||blankStat(id),on=s.my_reaction==='❤️';await setReaction(id,on?null:'❤️');const now=STAT.get(id);t.classList.toggle('on',!on);t.innerHTML=`${ic('heart',!on?'currentColor':'')}<span>${fmt(rTotal(now))}</span>`;if(!on){pop($('svg',t));burst(t,'#FF5A6E')}};
A.unmute=t=>{const c=t.closest('.clip'),v=c&&$('video',c);if(!v)return;S.clipSound=!S.clipSound;v.muted=!S.clipSound;$$('.clip',view).forEach(clipSnd);if(!v.muted&&v.paused&&CLIP.cur===c&&!c._held&&!(ECO()&&!c._go))clipPlay(c)};
/* a new clip: pick the video (the preparing screen shows what it is and makes it lighter), then one short screen:
   the clip as it will look, a description, and one button; the upload shows how far it got */
async function newClip(){const f=await pickVideo({title:'კლიპის ვიდეო'});if(f)clipCompose(f)}
A.newclip=()=>newClip();
function clipInfo(f){return [mbOf(f.size)+' მბ',f._dur?tOf(f._dur):'',f._how&&f._how!=='orig'?'შეკუმშული · '+VQ[f._how].p:'ორიგინალი'+(f._w?' · '+vSharp(f._w,f._h):'')].filter(Boolean).join(' · ')}
function clipCompose(f){let file=f,url=URL.createObjectURL(f),busy=false;
 sheet(`<div class="ph-head"><button class="ibtn" data-a="close" aria-label="დახურვა">${ic('x')}</button><h2>ახალი კლიპი</h2><span class="sp"></span></div>
  <div class="ph-body clipc"><div class="ccv"><video id="cc_v" src="${url}" muted playsinline autoplay loop></video><button type="button" class="ccsnd" id="cc_snd" aria-label="ხმის ჩართვა">${ic('voloff')}</button></div>
   <div class="ccside"><p class="ccinf" id="cc_inf">${clipInfo(f)}</p><button type="button" class="btn sm ghost" id="cc_swap">${ic('repost')}სხვა ვიდეო</button>
   <label class="fld">აღწერა<textarea id="cc_t" rows="3" maxlength="2000" placeholder="რაზეა კლიპი? #ჰეშთეგები, @მეგობარი"></textarea></label>
   <div class="vpprog" id="cc_p" hidden><div class="vcbar"><i id="cc_b"></i></div><p id="cc_pt"></p></div></div></div>
  <div class="ph-foot"><span class="note" id="cc_n">0/2000</span><span class="sp"></span><button class="btn" id="cc_go">${ic('send')}გამოქვეყნება</button></div>`,'',()=>{const v=$('#cc_v');if(v){try{v.pause()}catch(e){}}setTimeout(()=>URL.revokeObjectURL(url),1500)});
 const v=$('#cc_v'),ta=$('#cc_t');if(typeof mentionable==='function')mentionable(ta);ta.oninput=()=>{$('#cc_n').textContent=`${ta.value.length}/2000`};
 $('#cc_snd').onclick=()=>{v.muted=!v.muted;$('#cc_snd').innerHTML=ic(v.muted?'voloff':'vol');$('#cc_snd').setAttribute('aria-label',v.muted?'ხმის ჩართვა':'ხმის გამორთვა');if(v.paused)v.play().catch(()=>{})};
 $('#cc_swap').onclick=async()=>{if(busy)return;const g=await pickVideo({title:'კლიპის ვიდეო'});if(!g||!v.isConnected)return;URL.revokeObjectURL(url);file=g;url=URL.createObjectURL(g);v.src=url;v.play().catch(()=>{});$('#cc_inf').textContent=clipInfo(g)};
 $('#cc_go').onclick=async()=>{if(busy)return;busy=true;const b=$('#cc_go'),pb=$('#cc_p');b.disabled=true;$('#cc_swap').disabled=true;pb.hidden=false;
  const say=(x,t)=>{const i=$('#cc_b'),p=$('#cc_pt');if(i)i.style.width=Math.round(x*100)+'%';if(p)p.textContent=t};say(0,'იტვირთება… 0%');
  try{const m=await uploadMedia(file,'video',x=>say(x*.96,`იტვირთება… ${Math.round(x*100)}% · ${mbOf(file.size*x)} / ${mbOf(file.size)} მბ`));say(.98,'ქვეყნდება…');
   await q(sb.from('posts').insert({author:ME.id,body:ta.value.trim(),media:[m],is_clip:true}));say(1,'გამოქვეყნდა');
   closeSheet();toast('კლიპი გამოქვეყნდა');if(S.tab==='clips'&&!S.page)R.clips();else go('clips')}
  catch(e){toast(errMsg(e));busy=false;b.disabled=false;$('#cc_swap').disabled=false;pb.hidden=true}}}

/* close friends for stories */
PG.close={r(){view.innerHTML=pgHead('ახლო მეგობრები')+`<p class="hint" style="padding:12px 16px 0">„ახლო მეგობრებისთვის“ გამოქვეყნებულ ისტორიას მხოლოდ ესენი ნახავენ. მათ არ ეცნობებათ, რომ სიაში არიან.</p><div id="clb">${skel(3)}</div>`;loadClose()}};
async function loadClose(){const el=$('#clb');if(!el)return;try{await loadFriends();const rows=await q(sb.from('close_friends').select('friend').eq('owner',ME.id));const on=new Set(rows.map(r=>r.friend));if(!el.isConnected)return;
 el.innerHTML=FRIENDS.size?`<div class="list">${[...FRIENDS].map(id=>`<label class="row pick">${av(id,44)}<span class="grow"><b>${esc(pname(id))}</b></span><input type="checkbox" data-cf="${id}"${on.has(id)?' checked':''} aria-label="ახლო მეგობარი"></label>`).join('')}</div>`:empty('მეგობრები ჯერ არ გყავს','',`<button class="btn" data-a="page" data-p="friends">მეგობრების პოვნა</button>`);
 $$('[data-cf]',el).forEach(i=>i.onchange=async()=>{const f=i.dataset.cf;try{if(i.checked)await q(sb.from('close_friends').insert({owner:ME.id,friend:f}));else await q(sb.from('close_friends').delete().eq('owner',ME.id).eq('friend',f));toast(i.checked?'დაემატა ახლო მეგობრებში':'ამოიშალა')}catch(e){toast(errMsg(e));i.checked=!i.checked}})}
 catch(e){el.innerHTML=empty('ვერ ჩაიტვირთა',errMsg(e))}}


/* a story made of text on a colour, optionally with a poll (2 to 4 answers) */
const STG=[['#A8164A','#5B0B2A'],['#2C7A55','#0F3D2A'],['#C98A12','#7A4A05'],['#3E5BD8','#1B2A70'],['#7A3FC2','#341565'],['#1D1724','#4A3A56']];
/* a text story, as the app's page: the words on a colour (a poll under them if wanted) as it will look, the six
   colours, the text, the poll switch; "შემდეგი" goes to the stickers and back from there comes here again */
A.storytext=()=>storyText();
function storyText(T){T=T||{g:0,poll:false,q:'',text:'',opts:['კი','არა']};
 layer(lpgHead('ტექსტი ან გამოკითხვა','<button class="btn lpgok" id="st_ok">შემდეგი</button>')+`<div class="ph-body stc"><div class="stprev" id="stp"><span id="stpt"></span><div class="stppoll" id="stpp" hidden></div></div>
  <div class="stgs" role="group" aria-label="ფერი">${STG.map((g,i)=>`<button type="button" data-g="${i}" style="--a:${g[0]};--b:${g[1]}" aria-label="ფერი ${i+1}" aria-pressed="${i===T.g}"></button>`).join('')}</div>
  <textarea class="field" id="st_t" rows="2" maxlength="300" placeholder="რას დაწერ?" aria-label="ტექსტი">${esc(T.text)}</textarea>
  <label class="stsw"><b>გამოკითხვის დამატება</b><input type="checkbox" class="tgl" id="st_p"${T.poll?' checked':''}></label><div id="st_pf" hidden></div></div>`);
 const ta=$('#st_t'),pv=$('#stp'),pt=$('#stpt'),pp=$('#stpp');
 const paint=()=>{const g=STG[T.g];T.text=ta.value;pv.style.background=`linear-gradient(135deg,${g[0]},${g[1]})`;pt.textContent=ta.value.trim()||(T.poll?'':'დაწერე რამე…');pt.hidden=!pt.textContent;pp.hidden=!T.poll;if(T.poll)pp.innerHTML=stPollPrev({q:T.q.trim(),opts:T.opts.map(x=>x.trim())})};
 const pollUI=()=>{const f=$('#st_pf');f.hidden=!T.poll;if(!T.poll){f.innerHTML='';paint();return}
  f.innerHTML=`<input class="field" id="st_q" maxlength="80" placeholder="კითხვა (არასავალდებულო)" value="${esc(T.q)}">${T.opts.map((o,i)=>`<div class="prow"><input class="field" data-o="${i}" maxlength="30" value="${esc(o)}" placeholder="პასუხი ${i+1}">${i>1?`<button type="button" class="ibtn sm" data-or="${i}" aria-label="წაშლა">${ic('x')}</button>`:''}</div>`).join('')}${T.opts.length<4?`<button type="button" class="stadd1" id="st_add">${ic('plus')}პასუხის დამატება</button>`:''}`;
  $('#st_q').oninput=e=>{T.q=e.target.value;paint()};$$('[data-o]',f).forEach(i=>i.oninput=()=>{T.opts[+i.dataset.o]=i.value;paint()});$$('[data-or]',f).forEach(b=>b.onclick=()=>{T.opts.splice(+b.dataset.or,1);pollUI()});const ad=$('#st_add');if(ad)ad.onclick=()=>{T.opts.push('');pollUI()};paint()};
 ta.oninput=paint;$$('.stgs button').forEach(b=>b.onclick=()=>{T.g=+b.dataset.g;$$('.stgs button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));paint()});
 $('#st_p').onchange=e=>{T.poll=e.target.checked;pollUI()};pollUI();
 $('#st_ok').onclick=async()=>{const text=ta.value.trim();let poll=null;
  if(T.poll){const opts=T.opts.map(x=>x.trim()).filter(Boolean);if(opts.length<2){toast('გამოკითხვას მინიმუმ 2 პასუხი სჭირდება');return}poll={q:T.q.trim(),opts}}
  if(!text&&!poll){toast('დაწერე ტექსტი ან დაამატე გამოკითხვა');return}
  const b=$('#st_ok');b.disabled=true;try{const blob=await textStoryImage(text,STG[T.g],!!poll);closeLayer();storyCompose(blob,'image',poll?{poll}:null,()=>storyText(T))}catch(e){toast(errMsg(e));b.disabled=false}}}
async function textStoryImage(text,g,withPoll){const W=1080,H=1920,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
 const font=getComputedStyle(document.body).fontFamily||'sans-serif';try{await document.fonts?.ready}catch(e){}
 const gr=x.createLinearGradient(0,0,W*.4,H);gr.addColorStop(0,g[0]);gr.addColorStop(1,g[1]);x.fillStyle=gr;x.fillRect(0,0,W,H);
 x.globalAlpha=.08;x.fillStyle='#fff';for(let i=0;i<6;i++){x.beginPath();x.arc(W*(i%2?.85:.12),H*(.15+i*.15),120+i*30,0,Math.PI*2);x.fill()}x.globalAlpha=1;
 if(text){let size=text.length>120?58:text.length>60?70:88;x.font=`700 ${size}px ${font}`;const words=text.replace(/\s+/g,' ').split(' '),lines=[];let line='';
  for(const w of words){const t=line?line+' '+w:w;if(x.measureText(t).width>W-160&&line){lines.push(line);line=w}else line=t}if(line)lines.push(line);
  const lh=size*1.3,top=(withPoll?H*.3:H/2)-lines.length*lh/2;x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';x.shadowColor='rgba(0,0,0,.25)';x.shadowBlur=18;
  lines.slice(0,12).forEach((l,i)=>x.fillText(l,W/2,top+i*lh+lh/2))}
 return new Promise((res,rej)=>c.toBlob(b=>b?res(b):rej(new Error('სურათი ვერ შეიქმნა')),'image/jpeg',.9))}
