/* home feed, reminders, trends, search, hashtags, saved, single post */
/* the services strip: small pictures of the pages, what each one is for, and a live number where there is one */
const SHORT=[['schedule','cal','ლექციების ცხრილი','კვირის ცხრილი',250],['exams','clock','გამოცდები','და დავალებები',20],['notes','book','კონსპექტები','ჩანაწერები, ფოტოები',160],['classmates','school','კლასელები','და კურსელები',200],['rooms','video','სასწავლო ოთახები','ვიდეო-შეხვედრა კურსელებთან',250,n=>`${n} ცოცხლად`],['places','map','ადგილები','კაფეები, ბიბლიოთეკები, სივრცეები',150,n=>`${n} ადგილი`],['sport','trophy','მატჩები','პროგნოზები მეგობრებთან',28,n=>`${n} მატჩი წინ`],['help','help','დახმარება','დონორები, ცხოველები, მოხალისეები',4,n=>`${n} აქტიური თხოვნა`],['events','cal','შეხვედრები','ლექციები, ექსკურსიები, წვეულებები',262,n=>`${n} ამ კვირაში`],['albums','image','ალბომები','საერთო ფოტოები ერთად',200,n=>`${n} ალბომი`],['groups','users','ჯგუფები','კლასი, კურსი და ინტერესები',290,n=>`${n} ჯგუფი`],['rides','pin','ერთად წავიდეთ','მგზავრობა ერთ მანქანაში',178,n=>`${n} მგზავრობა`],['jobs','work','ვაკანსიები','სამსახური და CV',222,n=>`${n} ვაკანსია`],['market','store','ბაზრობა','იყიდე, გაყიდე, გააჩუქე',18,n=>`${n} განცხადება`],['shop','coin','მაღაზია','ნივთები მონეტებით',40],['pages','mega','არხები','სიახლეები და ბიზნესი',312,n=>`${n} გვერდი`],['friends','user','მეგობრები','კლასელები, კურსელები, ნაცნობები',330,n=>`${n} ახალი მოთხოვნა`],['calendar','gift','კალენდარი','დაბადების და სახელის დღეები',52,null]];
/* each service card has its own small picture of what is inside: a timetable, an exam date, notebooks, classmates,
   a video call, a map, a scoreboard, a heart, a ticket, photos, chat bubbles, a road, a briefcase, a price tag,
   a megaphone, friends, a gift. Two colours per card, drawn in SVG so it stays sharp and light */
const SVW='#fff',svPerson=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${SVW}"/><circle cx="${x}" cy="${y-r*.22}" r="${r*.36}" fill="${c}"/><path d="M${x-r*.62} ${y+r*.62}c${r*.18}-${r*.62} ${r*1.06}-${r*.62} ${r*1.24} 0" fill="${c}"/>`;
const SVART={
 schedule:['#5B5BF0','#9B5CF6',`<rect x="14" y="12" width="122" height="72" rx="12" fill="${SVW}" fill-opacity=".16"/><g font-size="8.5" font-weight="700" fill="${SVW}"><text x="22" y="31">09:00</text><text x="22" y="52">11:00</text><text x="22" y="73">13:30</text></g><rect x="52" y="22" width="76" height="12" rx="6" fill="${SVW}"/><rect x="52" y="43" width="54" height="12" rx="6" fill="#FDE68A"/><rect x="52" y="64" width="66" height="12" rx="6" fill="#A5F3FC"/><circle cx="58" cy="28" r="2.5" fill="#6366F1"/>`],
 exams:['#F97316','#E11D48',`<g transform="rotate(-7 66 48)"><rect x="36" y="14" width="60" height="66" rx="10" fill="${SVW}"/><path d="M36 24a10 10 0 0 1 10-10h40a10 10 0 0 1 10 10v8H36z" fill="#FECDD3"/><rect x="48" y="9" width="5" height="11" rx="2.5" fill="#BE123C"/><rect x="79" y="9" width="5" height="11" rx="2.5" fill="#BE123C"/><text x="66" y="66" text-anchor="middle" font-size="27" font-weight="800" fill="#E11D48">14</text></g><circle cx="114" cy="30" r="13" fill="${SVW}" fill-opacity=".25"/><path d="M107 30l5 5 9-9" stroke="${SVW}" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="118" cy="68" r="6" fill="${SVW}" fill-opacity=".3"/>`],
 notes:['#10B981','#0E9F9A',`<rect x="28" y="18" width="54" height="64" rx="7" fill="${SVW}" fill-opacity=".5" transform="rotate(-9 55 50)"/><rect x="46" y="12" width="58" height="70" rx="7" fill="${SVW}"/><g stroke="#99F6E4" stroke-width="3" stroke-linecap="round"><path d="M56 28h38M56 38h38M56 48h26"/></g><rect x="56" y="58" width="22" height="14" rx="3" fill="#FDE68A" transform="rotate(-5 67 65)"/><g transform="rotate(38 116 46)"><rect x="111" y="14" width="11" height="48" rx="2" fill="#FBBF24"/><path d="M111 62h11l-5.5 11z" fill="#FDE6C4"/><rect x="111" y="12" width="11" height="7" rx="2" fill="#F472B6"/></g>`],
 classmates:['#2F7BF6','#06B6D4',`${svPerson(42,58,17,'#93C5FD')}${svPerson(70,54,19,'#FBCFE8')}${svPerson(100,58,17,'#BBF7D0')}<path d="M48 26l22-10 22 10-22 10z" fill="#1E293B"/><path d="M58 30v7c0 4 24 4 24 0v-7l-12 5z" fill="#1E293B"/><path d="M92 26v11" stroke="#FBBF24" stroke-width="2"/><circle cx="92" cy="38" r="2.6" fill="#FBBF24"/><circle cx="126" cy="24" r="4" fill="${SVW}" fill-opacity=".5"/>`],
 rooms:['#E8458B','#8B5CF6',`<rect x="22" y="13" width="50" height="33" rx="8" fill="${SVW}"/><rect x="78" y="13" width="50" height="33" rx="8" fill="${SVW}" fill-opacity=".6"/><rect x="22" y="51" width="50" height="33" rx="8" fill="${SVW}" fill-opacity=".6"/><rect x="78" y="51" width="50" height="33" rx="8" fill="${SVW}"/><circle cx="47" cy="26" r="6" fill="#F9A8D4"/><path d="M36 43c1-8 21-8 22 0" fill="#F9A8D4"/><circle cx="103" cy="26" r="6" fill="#DDD6FE"/><path d="M92 43c1-8 21-8 22 0" fill="#DDD6FE"/><circle cx="47" cy="64" r="6" fill="#DDD6FE"/><path d="M36 81c1-8 21-8 22 0" fill="#DDD6FE"/><circle cx="103" cy="64" r="6" fill="#C4B5FD"/><path d="M92 81c1-8 21-8 22 0" fill="#C4B5FD"/><circle cx="30" cy="20" r="3" fill="#EF4444"/>`],
 places:['#22B573','#7CC633',`<path d="M-4 66 Q40 44 82 60 T156 46" stroke="${SVW}" stroke-opacity=".75" stroke-width="8" fill="none"/><path d="M46 -4 L64 100" stroke="${SVW}" stroke-opacity=".5" stroke-width="6"/><circle cx="116" cy="76" r="16" fill="${SVW}" fill-opacity=".18"/><circle cx="22" cy="22" r="11" fill="${SVW}" fill-opacity=".18"/><g transform="translate(92 12)"><path d="M13 0C6 0 0 5.6 0 12.6 0 22 13 36 13 36s13-14 13-23.4C26 5.6 20 0 13 0z" fill="#EF4444"/><circle cx="13" cy="12.5" r="5" fill="${SVW}"/></g><g transform="translate(26 40) scale(.62)"><path d="M13 0C6 0 0 5.6 0 12.6 0 22 13 36 13 36s13-14 13-23.4C26 5.6 20 0 13 0z" fill="#FBBF24"/><circle cx="13" cy="12.5" r="5" fill="${SVW}"/></g>`],
 sport:['#15A34A','#065F46',`<rect x="10" y="10" width="130" height="76" rx="9" fill="none" stroke="${SVW}" stroke-opacity=".35" stroke-width="2"/><path d="M75 10v76" stroke="${SVW}" stroke-opacity=".35" stroke-width="2"/><circle cx="75" cy="48" r="13" fill="none" stroke="${SVW}" stroke-opacity=".35" stroke-width="2"/><rect x="43" y="31" width="64" height="28" rx="9" fill="#0B1220" fill-opacity=".88"/><text x="75" y="50.5" text-anchor="middle" font-size="16" font-weight="800" fill="${SVW}">2 : 1</text><circle cx="120" cy="70" r="9" fill="${SVW}"/><path d="M120 65.5l4 3-1.5 4.6h-5L116 68.5z" fill="#0B1220"/>`],
 help:['#F43F5E','#FB7185',`<path d="M75 82s-31-17-31-39a15.5 15.5 0 0 1 31-6 15.5 15.5 0 0 1 31 6c0 22-31 39-31 39z" fill="${SVW}"/><path d="M75 40v19M65.5 49.5h19" stroke="#F43F5E" stroke-width="5.5" stroke-linecap="round"/><path d="M118 12s-9 10-9 16a9 9 0 0 0 18 0c0-6-9-16-9-16z" fill="${SVW}" fill-opacity=".85"/><g fill="${SVW}" fill-opacity=".55"><circle cx="28" cy="30" r="5"/><circle cx="20" cy="20" r="3"/><circle cx="30" cy="18" r="3"/><circle cx="38" cy="22" r="3"/></g>`],
 events:['#F59E0B','#F97316',`<g transform="rotate(-8 75 48)"><path d="M24 26h102v15a8 8 0 0 0 0 15v15H24V56a8 8 0 0 0 0-15z" fill="${SVW}"/><path d="M100 29v40" stroke="#FCD34D" stroke-dasharray="3 3" stroke-width="2"/><text x="36" y="46" font-size="9.5" font-weight="800" fill="#EA580C">შეხვედრა</text><text x="36" y="59" font-size="8" font-weight="700" fill="#94A3B8">შაბ · 19:00</text><path d="M113 41l2.4 5 5.4.8-3.9 3.8.9 5.4-4.8-2.6-4.8 2.6.9-5.4-3.9-3.8 5.4-.8z" fill="#F59E0B"/></g><g fill="${SVW}"><circle cx="20" cy="16" r="2.5"/><circle cx="134" cy="18" r="3"/><rect x="128" y="76" width="6" height="6" rx="1.5" transform="rotate(20 131 79)"/></g>`],
 albums:['#A855F7','#EC4899',`<g transform="rotate(-13 58 52)"><rect x="32" y="20" width="50" height="58" rx="4" fill="${SVW}"/><rect x="36.5" y="24.5" width="41" height="38" rx="2" fill="#F9A8D4"/><circle cx="48" cy="36" r="5" fill="#FFF1F2"/></g><g transform="rotate(10 94 48)"><rect x="68" y="16" width="50" height="58" rx="4" fill="${SVW}"/><rect x="72.5" y="20.5" width="41" height="38" rx="2" fill="#C4B5FD"/><circle cx="84" cy="31" r="5" fill="#FDE68A"/><path d="M72.5 58.5l14-15 10 10 6-6 11 11z" fill="#8B5CF6"/></g>`],
 groups:['#0EA5E9','#6366F1',`<circle cx="24" cy="30" r="9" fill="#FDE68A"/><rect x="38" y="16" width="74" height="28" rx="14" fill="${SVW}"/><g fill="#0EA5E9"><circle cx="60" cy="30" r="3.4"/><circle cx="75" cy="30" r="3.4"/><circle cx="90" cy="30" r="3.4"/></g><circle cx="126" cy="66" r="9" fill="#BBF7D0"/><rect x="38" y="52" width="76" height="28" rx="14" fill="${SVW}" fill-opacity=".78"/><path d="M50 62h40M50 70h26" stroke="#818CF8" stroke-width="3.2" stroke-linecap="round"/>`],
 rides:['#3B82F6','#0EA5E9',`<path d="M-6 80 C40 58 72 90 156 58" stroke="#0F172A" stroke-opacity=".45" stroke-width="16" fill="none"/><path d="M-6 80 C40 58 72 90 156 58" stroke="${SVW}" stroke-dasharray="7 8" stroke-width="2" fill="none"/><g transform="translate(55 36)"><path d="M9 11l7-10h16l8 10z" fill="${SVW}" fill-opacity=".85"/><rect x="0" y="10" width="46" height="16" rx="7" fill="${SVW}"/><circle cx="11" cy="27" r="5.5" fill="#0F172A"/><circle cx="35" cy="27" r="5.5" fill="#0F172A"/><rect x="40" y="14" width="5" height="4" rx="2" fill="#FDE68A"/></g><circle cx="20" cy="22" r="6" fill="${SVW}" fill-opacity=".35"/><g transform="translate(118 10) scale(.7)"><path d="M13 0C6 0 0 5.6 0 12.6 0 22 13 36 13 36s13-14 13-23.4C26 5.6 20 0 13 0z" fill="#F43F5E"/><circle cx="13" cy="12.5" r="5" fill="${SVW}"/></g>`],
 jobs:['#334155','#475569',`<rect x="22" y="22" width="44" height="56" rx="5" fill="${SVW}" fill-opacity=".9" transform="rotate(-10 44 50)"/><g transform="rotate(-10 44 50)" stroke="#CBD5E1" stroke-width="3" stroke-linecap="round"><path d="M30 36h20M30 46h28M30 56h24"/></g><rect x="62" y="34" width="62" height="44" rx="9" fill="#FBBF24"/><path d="M82 34v-6a5 5 0 0 1 5-5h12a5 5 0 0 1 5 5v6" stroke="#FBBF24" stroke-width="4.5" fill="none"/><rect x="62" y="48" width="62" height="5" fill="#D97706"/><rect x="88.5" y="45" width="9" height="11" rx="2.5" fill="${SVW}"/>`],
 shop:['#8B5CF6','#EC4899',`<path d="M52 34c0-12 8-20 18-20s18 8 18 20" stroke="${SVW}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M38 32h64l-6 52a6 6 0 0 1-6 5H50a6 6 0 0 1-6-5z" fill="${SVW}"/><path d="M38 32h64l-1.5 12H39.5z" fill="#F5D0FE"/><circle cx="70" cy="62" r="15" fill="#FBBF24"/><circle cx="70" cy="62" r="10.5" fill="none" stroke="#B45309" stroke-width="2"/><text x="70" y="67" text-anchor="middle" font-size="13" font-weight="800" fill="#B45309">P</text><circle cx="118" cy="26" r="6" fill="${SVW}" fill-opacity=".4"/><circle cx="124" cy="70" r="9" fill="#FBBF24" fill-opacity=".85"/><circle cx="24" cy="60" r="5" fill="${SVW}" fill-opacity=".3"/>`],
 market:['#EAB308','#F97316',`<path d="M40 22 C60 4 90 4 104 26" stroke="${SVW}" stroke-opacity=".7" stroke-width="2" fill="none"/><g transform="rotate(-16 78 52)"><path d="M44 34h52l16 18-16 18H44a6 6 0 0 1-6-6V40a6 6 0 0 1 6-6z" fill="${SVW}"/><circle cx="101" cy="52" r="4.5" fill="#F59E0B"/><text x="70" y="59" text-anchor="middle" font-size="18" font-weight="800" fill="#B45309">₾25</text></g><circle cx="24" cy="70" r="7" fill="${SVW}" fill-opacity=".3"/><circle cx="130" cy="20" r="5" fill="${SVW}" fill-opacity=".35"/>`],
 pages:['#8B5CF6','#D946EF',`<path d="M42 40v18l12 2 36 16V22L54 38z" fill="${SVW}"/><rect x="34" y="40" width="12" height="18" rx="4" fill="${SVW}" fill-opacity=".8"/><path d="M52 60l5 16h8l-4-15" fill="${SVW}" fill-opacity=".75"/><path d="M100 38a14 14 0 0 1 0 22M108 30a26 26 0 0 1 0 38" stroke="${SVW}" stroke-width="4.5" fill="none" stroke-linecap="round"/><circle cx="122" cy="20" r="4" fill="#FDE68A"/>`],
 friends:['#06B6D4','#3B82F6',`${svPerson(60,50,24,'#93C5FD')}${svPerson(96,56,19,'#FBCFE8')}<circle cx="118" cy="26" r="11" fill="#22C55E"/><path d="M118 20.5v11M112.5 26h11" stroke="${SVW}" stroke-width="3.2" stroke-linecap="round"/><circle cx="26" cy="22" r="5" fill="${SVW}" fill-opacity=".4"/>`],
 calendar:['#EF4444','#F472B6',`<rect x="46" y="42" width="58" height="40" rx="7" fill="${SVW}"/><rect x="41" y="30" width="68" height="16" rx="6" fill="${SVW}"/><rect x="71" y="30" width="8" height="52" fill="#F472B6"/><path d="M75 30c-12-16-26-6-15 0zM75 30c12-16 26-6 15 0z" fill="#F472B6"/><ellipse cx="124" cy="28" rx="9" ry="11" fill="${SVW}" fill-opacity=".85"/><path d="M124 39q-3 10 2 22" stroke="${SVW}" stroke-opacity=".7" stroke-width="1.5" fill="none"/><ellipse cx="24" cy="34" rx="7" ry="9" fill="#FDE68A"/><path d="M24 43q3 9-1 18" stroke="${SVW}" stroke-opacity=".7" stroke-width="1.5" fill="none"/>`]};
const svArt=p=>{const a=SVART[p];return a?`<svg viewBox="0 0 150 96" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${a[2]}</svg>`:''};
const svcInner=([p,i,l])=>{const t=CF.cnt[p];return `<span class="svart">${svArt(p)||`<span class="svico">${ic(i)}</span>`}<em class="svlive${p==='rooms'?' red':''}" data-k="${p}"${t?'':' hidden'}>${t?esc(t):''}</em><b class="svtt">${l}</b></span>`};
let SVC_N={at:0,data:null};
async function svcCounts(){const el=$('#svtrack');if(!el)return;
 try{if(!SVC_N.data||Date.now()-SVC_N.at>180000){SVC_N={at:Date.now(),data:await rpc('service_counts')}}}catch(e){return}
 const d=Object.assign({},SVC_N.data||{},{friends:typeof PENDING_IN!=='undefined'?PENDING_IN.size:0});
 SHORT.forEach(([p,,,,,f])=>{if(!f)return;const n=+d[p]||0;CF.cnt[p]=n?f(n):'';const x=$(`.svlive[data-k="${p}"]`,el);if(!x)return;x.hidden=!n;if(n)x.textContent=f(n)})}
/* the services as a cover flow: the middle card straight, three on each side turned toward it. A swipe (or the wheel,
   the arrows, a tap on a side card) turns it and the nearest card comes to the middle; a tap on the middle card opens it.
   At most nine cards are drawn at a time (seven seen, one more fading in on each side), however many services there are;
   with seven or more it goes round and round. Until it is touched it turns by itself, slowly, while it is on screen */
const CF={p:0,items:[],slots:[],raf:0,drag:null,moved:0,el:null,W:150,first:104,S:34,h:4,loop:true,auto:0,cnt:{},snapT:0};
const cfMod=(k,n)=>((k%n)+n)%n;
function cfInit(){const el=$('#svtrack');if(!el)return;CF.el=el;CF.items=SHORT.filter(x=>pageOk(x[0])&&(x[0]!=='rooms'||roomKindOk()));const n=CF.items.length;
 CF.loop=n>=7;CF.h=CF.loop?Math.min(4,Math.floor((n-1)/2)):4;if(!CF.loop)CF.p=Math.max(0,Math.min(n-1,Math.round(CF.p)));else CF.p=Math.round(CF.p);
 cancelAnimationFrame(CF.raf);el.innerHTML='';CF.slots=[];
 for(let i=0;i<9;i++){const b=document.createElement('button');b.type='button';b.className='svcard';b.hidden=true;el.appendChild(b);CF.slots.push({el:b,k:null})}
 if(!n)return;cfMeasure();cfRender();cfWire(el);
 try{CF.ro&&CF.ro.disconnect();CF.ro=new ResizeObserver(()=>{if(el.isConnected){cfMeasure();cfRender()}});CF.ro.observe(el)}catch(e){}
 cfAuto()}
/* the places: the middle card, the first side card a little behind it, the next ones closer together toward the edge */
function cfMeasure(){const el=CF.el;if(!el)return;const cw=el.clientWidth||360,W=Math.round(Math.max(128,Math.min(176,cw*.38)));CF.W=W;el.style.setProperty('--cfw',W+'px');
 CF.first=W/2+W*.2;CF.S=Math.max(16,Math.min(70,(cw/2-CF.first-W*.2)/2))}
const cfX=a=>a<=1?a*CF.first:CF.first+(a-1)*CF.S;
function cfRender(){const el=CF.el;if(!el||!el.isConnected)return;const n=CF.items.length,p=CF.p,c=Math.round(p);
 const want=[];for(let k=Math.floor(p)-CF.h;k<=Math.ceil(p)+CF.h;k++){if(Math.abs(k-p)>CF.h+.001)continue;if(!CF.loop&&(k<0||k>=n))continue;want.push(k)}
 while(want.length>9)want.splice(Math.abs(want[0]-p)>Math.abs(want[want.length-1]-p)?0:want.length-1,1);
 const free=CF.slots.filter(s=>!want.includes(s.k));
 for(const k of want){let s=CF.slots.find(x=>x.k===k);
  if(!s){s=free.shift();const it=CF.items[cfMod(k,n)],a=SVART[it[0]]||['#6366F1','#8B5CF6',''];s.k=k;s.el.innerHTML=svcInner(it);s.el.style.setProperty('--g1',a[0]);s.el.style.setProperty('--g2',a[1])}
  const d=k-p,ad=Math.abs(d),sg=Math.sign(d),t=Math.min(ad,1),b=s.el,on=k===c,it=CF.items[cfMod(k,n)];
  b.hidden=false;b.style.transform=`translate3d(${(sg*cfX(ad)).toFixed(1)}px,0,${(-t*90-Math.max(0,ad-1)*40).toFixed(1)}px) rotateY(${(-sg*t*55).toFixed(2)}deg) scale(${(1-t*.08).toFixed(3)})`;
  b.style.opacity=ad<=3?'1':String(Math.max(0,4-ad).toFixed(3));b.style.zIndex=String(100-Math.round(ad*10));b.style.setProperty('--sh',(t*.16+Math.max(0,ad-1)*.07).toFixed(3));
  b.classList.toggle('on',on);b.tabIndex=on?0:-1;b.setAttribute('aria-hidden',String(ad>3));
  if(on){b.dataset.a='page';b.dataset.p=it[0];delete b.dataset.k;b.setAttribute('aria-label',it[2])}else{b.dataset.a='cfto';b.dataset.k=String(k);delete b.dataset.p;b.setAttribute('aria-label',`${it[2]} (გადახვევა)`)}}
 for(const s of free){s.k=null;s.el.hidden=true}}
function cfGo(k,ms){const n=CF.items.length;if(!n)return;if(!CF.loop)k=Math.max(0,Math.min(n-1,k));cancelAnimationFrame(CF.raf);
 const p0=CF.p,dist=k-p0;if(!dist){cfRender();return}const dur=RM()?0:(ms||Math.min(620,260+Math.abs(dist)*110)),t0=performance.now();
 if(!dur){CF.p=k;cfRender();return}
 const step=now=>{const u=Math.min(1,(now-t0)/dur),e=1-Math.pow(1-u,3);CF.p=p0+dist*e;cfRender();if(u<1)CF.raf=requestAnimationFrame(step);else{CF.p=k;cfRender()}};CF.raf=requestAnimationFrame(step)}
function cfStop(){clearInterval(CF.auto);CF.auto=0}
function cfWire(el){if(el._cf)return;el._cf=1;const STEP=()=>CF.first*.85;
 el.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button!==0)return;cfStop();cancelAnimationFrame(CF.raf);CF.drag={x:e.clientX,y:e.clientY,p:CF.p,id:e.pointerId,lock:null,hist:[[performance.now(),e.clientX]]}});
 el.addEventListener('pointermove',e=>{const d=CF.drag;if(!d||e.pointerId!==d.id)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;
  if(!d.lock){if(Math.abs(dx)>6&&Math.abs(dx)>Math.abs(dy)){d.lock='x';try{el.setPointerCapture(e.pointerId)}catch(x){}}else if(Math.abs(dy)>8){d.lock='y';CF.drag=null;cfGo(Math.round(CF.p));return}else return}
  CF.p=d.p-dx/STEP();if(!CF.loop)CF.p=Math.max(-.35,Math.min(CF.items.length-.65,CF.p));d.hist.push([performance.now(),e.clientX]);if(d.hist.length>6)d.hist.shift();cfRender()});
 const end=e=>{const d=CF.drag;if(!d||e.pointerId!==d.id)return;CF.drag=null;if(d.lock!=='x')return;CF.moved=Date.now();
  const h=d.hist,a=h[0],b=h[h.length-1],v=b[0]-a[0]>0?(b[1]-a[1])/(b[0]-a[0]):0;/* px per ms; a flick goes on a few cards */
  let k=Math.round(CF.p-v*220/STEP());const c=Math.round(d.p);k=Math.max(c-4,Math.min(c+4,k));cfGo(k)};
 el.addEventListener('pointerup',end);el.addEventListener('pointercancel',e=>{const d=CF.drag;if(d&&e.pointerId===d.id){CF.drag=null;cfGo(Math.round(CF.p))}});
 /* a swipe is not a tap */
 el.addEventListener('click',e=>{if(Date.now()-CF.moved<350){e.stopPropagation();e.preventDefault()}},true);
 el.addEventListener('wheel',e=>{if(Math.abs(e.deltaX)<=Math.abs(e.deltaY))return;e.preventDefault();cfStop();cancelAnimationFrame(CF.raf);CF.p+=e.deltaX/STEP();
  if(!CF.loop)CF.p=Math.max(0,Math.min(CF.items.length-1,CF.p));cfRender();clearTimeout(CF.snapT);CF.snapT=setTimeout(()=>cfGo(Math.round(CF.p)),140)},{passive:false});
 el.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();cfStop();cfGo(Math.round(CF.p)+(e.key==='ArrowRight'?1:-1));requestAnimationFrame(()=>$('.svcard.on',el)?.focus({preventScroll:true}))}})}
A.cfto=t=>{cfStop();cfGo(+t.dataset.k)};
function cfAuto(){cfStop();const el=CF.el;if(!el||RM()||ECO()||CF.items.length<2)return;let vis=true;
 try{new IntersectionObserver(es=>{vis=es[0].isIntersecting}).observe(el)}catch(e){}
 CF.auto=setInterval(()=>{if(!el.isConnected){cfStop();return}if(!vis||document.hidden||S.page||S.tab!=='home'||CF.drag)return;
  const n=CF.items.length,c=Math.round(CF.p);cfGo(CF.loop||c<n-1?c+1:0,650)},3600)}
A.svscroll=t=>{cfStop();cfGo(Math.round(CF.p)+(+t.dataset.d))};
const FEED={done:false,loading:false,cursor:null,ads:[],adsShown:new Set(),count:0,seen:new Set()};
/* a post and its plain reposts show once in the feed */
const feedKey=p=>p.repost_of&&!String(p.body||'').trim()?p.repost_of:p.id;
const score=p=>{const s=STAT.get(p.id)||blankStat(p.id),h=(Date.now()-new Date(p.created_at).getTime())/36e5,topic=TAGF.size&&(p.tags||[]).some(t=>TAGF.has(String(t).toLowerCase()))?4:0;return (1+rTotal(s)+s.comments*2+s.grade_n+topic+(FRIENDS.has(p.author)?3:0)+(p.author===ME.id?1:0))/Math.pow(h+2,1.3)};
const firstName=()=>esc(String(ME.name||'').split(' ')[0]);
R.home=()=>{
 view.innerHTML=`<div id="annc"></div><div class="fhead"><div class="stories" id="stories" role="list">${'<span class="story sk" aria-hidden="true"><span class="ring seen"><span class="av" style="--s:58px"></span></span><span></span></span>'.repeat(5)}</div>
 <section class="svstrip" aria-label="სერვისები"><div class="svhd"><h3>სერვისები</h3><span class="sp"></span><button class="ibtn sm svarr" data-a="svscroll" data-d="-1" aria-label="წინა">${ic('back')}</button><button class="ibtn sm svarr nx" data-a="svscroll" data-d="1" aria-label="შემდეგი">${ic('back')}</button><button class="svall" data-a="menu">ყველა</button></div><div class="svtrack cf" id="svtrack" tabindex="0" role="group" aria-roledescription="კარუსელი" aria-label="სერვისები: გადაფურცლე გვერდზე, შუა ბარათი იხსნება"></div></section></div>
 <div id="fsteps"></div><div id="daily"></div><div id="disc"></div><div id="memo"></div>
 <button class="compose cbtn" data-a="compose">${av('me')}<span class="cph">რა ხდება, ${firstName()}?</span><span class="cq" aria-hidden="true">${ic('image')}${ic('poll')}</span></button>
 <div class="feedbar"><div class="seg feedsw" role="group" aria-label="ფიდის რეჟიმი">${[['for','შენთვის'],['friends','მეგობრები'],['new','ახალი']].map(([k,l])=>`<button data-a="feed" data-f="${k}" aria-pressed="${S.feed===k}">${l}</button>`).join('')}</div><button class="ibtn sq" data-a="topics" aria-label="ჩემი თემები" title="ჩემი თემები">${ic('star')}</button></div>
 <div id="feed">${skel(3)}</div><div id="more" class="morebox" aria-live="polite"></div>`;
 drawBanner();loadStories();Promise.resolve(loadFirstSteps()).then(()=>{if(typeof loadDisc==='function')loadDisc()},()=>{});if(typeof loadDaily==='function')loadDaily();loadMemories();loadFeed(true);cfInit();svcCounts();
 /* the next ten come when the eighth of the last ten is on the screen; the end of the list is a fallback for a fast flick */
 FEED.io&&FEED.io.disconnect();FEED.io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting))loadFeed(false)},{root:view,rootMargin:'0px 0px 120px 0px'});FEED.io.observe($('#more'))};
const FEED_N=10,FEED_AT=8;
function feedWatch(el){if(!el)return;FEED.w8&&FEED.w8.disconnect();FEED.w8=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){FEED.w8.disconnect();FEED.w8=null;loadFeed(false)}},{root:view,threshold:0});FEED.w8.observe(el)}
A.feed=t=>{S.feed=t.dataset.f;$$('.feedsw button').forEach(b=>b.setAttribute('aria-pressed',String(b===t)));$('#feed').innerHTML=skel(3);loadFeed(true)};
async function loadAds(){try{const ads=await q(sb.from('ads').select('id,post_id').eq('status','active').limit(6));if(!ads.length)return [];const rows=await fetchPosts(b=>b.in('id',ads.map(a=>a.post_id)));return rows.map(p=>Object.assign(p,{ad:ads.find(a=>a.post_id===p.id).id}))}catch(e){return []}}
/* "for you": a random mix from everywhere (feed_mix): posts of friends, groups, pages and everyone, a shared album with
   new photos, a coming or live match; what was shown is sent back so the next part brings others */
async function feedMixPart(lim){const mix=await rpc('feed_mix',{p_seen:FEED.keys,p_limit:lim}),ids=mix.p||[];
 ids.forEach(id=>FEED.keys.push('p:'+id));(mix.a||[]).forEach(id=>FEED.keys.push('a:'+id));(mix.m||[]).forEach(id=>FEED.keys.push('m:'+id));
 let rows=ids.length?await fetchPosts(b=>b.in('id',ids)):[];const pos=new Map(ids.map((id,i)=>[id,i]));rows.sort((a,b)=>pos.get(a.id)-pos.get(b.id));
 const [al,mt]=await Promise.all([(mix.a||[]).length?mixAlbum(mix.a[0]).catch(()=>''):'',(mix.m||[]).length?q(sb.from('fixtures').select('*').eq('id',mix.m[0]).maybeSingle()).catch(()=>null):null]);
 return {rows,done:!ids.length,album:al,match:mt}}
async function mixAlbum(id){const a=await q(sb.from('albums').select('id,title,owner,photos,updated_at,cover_url').eq('id',id).maybeSingle());if(!a)return '';
 const ph=await q(sb.from('album_photos').select('sm,md,url').eq('album_id',id).order('created_at',{ascending:false}).limit(4));await loadProfiles([a.owner]);
 return `<article class="post mixcard mixalb"><div class="mixhd">${av(a.owner,38)}<span class="grow"><b>${esc(pname(a.owner))}</b><span class="sub">${ic('image')} საერთო ალბომი · ${a.photos} ფოტო · ${ago(a.updated_at)}</span></span></div><button class="mixgrid n${Math.min(ph.length,4)}" data-a="page" data-p="album" data-arg="${a.id}" aria-label="${esc(a.title)}">${ph.map(x=>`<img src="${esc(x.sm||x.md||x.url)}" alt="" loading="lazy">`).join('')}</button><div class="mixft"><b>${esc(a.title)}</b><button class="btn sm ghost" data-a="page" data-p="album" data-arg="${a.id}">ალბომის ნახვა</button></div></article>`}
function mixMatch(f){if(!f)return '';const live=typeof fxLive==='function'&&fxLive(f);
 return `<article class="post mixcard mixfx"><button class="mixfxin" data-a="page" data-p="fixture" data-arg="${f.id}"><div class="fxtop"><span class="eyebrow">${ic('trophy')} ${esc(f.league||'მატჩი')}</span><span class="sp"></span>${typeof fxBadge==='function'?fxBadge(f):''}</div><div class="fxteams big"><b>${esc(f.home)}</b><span class="fxscore${live?' on':''}">${typeof fxScore==='function'?fxScore(f):'vs'}</span><b>${esc(f.away)}</b></div><span class="mixcta">${live?'ცოცხალი ჩატი':'გააკეთე პროგნოზი · უფასოა'} ${ic('fwd')}</span></button></article>`}
async function loadFeed(reset){if(reset){FEED.done=false;FEED.cursor=null;FEED.count=0;FEED.seen=new Set();FEED.keys=[]}if(!reset&&(FEED.loading||FEED.done))return;FEED.loading=true;const mode=S.feed,lim=FEED_N,my=++FEED.tok;if(reset&&FEED.w8){FEED.w8.disconnect();FEED.w8=null}
 const more=$('#more');if(more&&!reset)more.innerHTML='<span class="spin" aria-label="იტვირთება"></span>';
 try{let rows,mixed=null;
  if(mode==='for'){mixed=await feedMixPart(lim);rows=mixed.rows;if(my!==FEED.tok)return;if(mixed.done)FEED.done=true}
  else{rows=await fetchPosts(b=>{b=b.is('group_id',null).eq('hidden',false).order('created_at',{ascending:false}).limit(lim);if(FEED.cursor)b=b.lt('created_at',FEED.cursor);if(mode==='friends')b=b.in('author',[ME.id,...FRIENDS]);return b});
   if(my!==FEED.tok)return;
   if(rows.length)FEED.cursor=rows[rows.length-1].created_at;if(rows.length<lim)FEED.done=true}
  rows=rows.filter(p=>!LOCALHIDE[p.id]&&!LOCALHIDE[feedKey(p)]&&!(p.repost_of&&!p.body&&!POSTS.has(p.repost_of))).filter(p=>{const k=feedKey(p);if(FEED.seen.has(k))return false;FEED.seen.add(k);return true});
  if(reset&&mode!=='friends')FEED.ads=await loadAds();
  if(reset){FEED.pq=mode==='friends'?[]:(await loadPromos(true)).post.slice();FEED.np=3}
  const feed=$('#feed');if(!feed)return;let html='';const before=reset?0:$$('#feed > .post').length;
  /* the match and the album ride among the posts (or at the end of a short part) */
  const ins=[];if(mixed){if(mixed.match)ins.push([2,mixMatch(mixed.match)]);if(mixed.album)ins.push([5,mixed.album])}
  rows.forEach((p,i)=>{FEED.count++;html+=postHTML(p);for(const x of ins)if(x[0]===i&&x[1]){html+=x[1];x[1]=''}if(FEED.pq&&FEED.pq.length&&FEED.count>=FEED.np){const pr=FEED.pq.shift();html+=promoHTML(pr);FEED.np=FEED.count+pr.every;promoSeen(pr.id)}if(FEED.count%6===0&&FEED.ads.length){const ad=FEED.ads.shift();html+=postHTML(ad);if(!FEED.adsShown.has(ad.ad)){FEED.adsShown.add(ad.ad);sb.rpc('ad_impression',{p_ad:ad.ad}).then(()=>{})}}if(reset&&FEED.count===2)html+='<div id="sugg"></div>';if(reset&&FEED.count===4)html+='<div id="reels"></div>'});
  for(const x of ins)if(x[1])html+=x[1];
  if(reset){feed.innerHTML=html||empty(mode==='friends'?'მეგობრების პოსტები ჯერ არ არის':'აქ ჯერ ცარიელია',mode==='friends'?'დაამატე მეგობრები და მათი პოსტები აქ გამოჩნდება.':'დაწერე პირველი პოსტი ან მოიწვიე მეგობრები.',`<div class="row2"><button class="btn" data-a="compose">პოსტის დაწერა</button><button class="btn ghost" data-a="invite">მეგობრის მოწვევა</button></div>`);staggerIn($$('.post',feed).slice(0,6));loadSuggest();loadReels()}
  else feed.insertAdjacentHTML('beforeend',html);
  if(!FEED.done){const ps=$$('#feed > .post');feedWatch(ps[Math.min(ps.length-1,before+FEED_AT-1)])}
  if(more)more.innerHTML=FEED.done&&FEED.count?'<span class="note">ყველაფერი ნახე</span>':''}
 catch(e){const f=$('#feed');if(f&&reset)f.innerHTML=empty('ფიდი ვერ ჩაიტვირთა',errMsg(e),'<button class="btn" data-a="reload">თავიდან ცდა</button>')}
 finally{if(my===FEED.tok)FEED.loading=false}}
FEED.tok=0;
A.reload=()=>go(S.tab);
/* my invite link: whoever signs up by it is counted as invited by me (the welcome gift for them, a share for me, as the coin rules say) */
const invCode=()=>ME&&(ME.username||ME.id)||'';
const invUrl=(hash='')=>'https://www.peera.my/?i='+encodeURIComponent(invCode())+hash;
async function invRules(){if(INVR.r)return INVR.r;try{const rows=await q(sb.from('coin_rules').select('action,amount,active').in('action',['welcome','invite']));const r={};rows.forEach(x=>{if(x.active&&x.amount>0)r[x.action]=x.amount});INVR.r=r}catch(e){INVR.r={}}return INVR.r}
const INVR={r:null};
A.invite=async()=>{const url=invUrl();navMark('invite',()=>A.invite());
 sheet(head('მოიწვიე მეგობრები')+`<div class="ph-body inv"><div class="invhero" aria-hidden="true">🎁</div><p class="invt" id="inv_t">გაუგზავნე ბმული მეგობრებს: კლასელებს, კურსელებს.</p>
  <div class="invlink"><input class="field" id="inv_u" readonly value="${esc(url)}" aria-label="მოწვევის ბმული"><button class="btn ghost" id="inv_c" aria-label="კოპირება">${ic('copy')}</button></div>
  <div class="row2"><button class="btn" id="inv_s">${ic('share')}ბმულის გაზიარება</button></div><p class="note" id="inv_n"></p></div>`,'short');
 const R=await invRules(),t=$('#inv_t');if(t&&(R.welcome||R.invite))t.innerHTML=`გაუგზავნე ბმული მეგობრებს.${R.welcome?` რეგისტრაციისას თითოეული <b>${R.welcome} მონეტას</b> მიიღებს საჩუქრად`:''}${R.invite?`${R.welcome?',':''} შენ კი <b>${R.invite} მონეტას</b> თითოეულზე, ვინც შენი ბმულით მოვა`:''}.`;
 const txt=R.welcome?`შემოდი Peera-ზე: ჩემი ბმულით რეგისტრაციისას ${R.welcome} მონეტა საჩუქრად`:'შემოდი Peera-ზე';
 $('#inv_s').onclick=()=>shareLink(url,txt);$('#inv_c').onclick=async()=>{try{await navigator.clipboard.writeText(url);toast('ბმული დაკოპირდა')}catch(e){$('#inv_u').select()}};
 try{const rows=await q(sb.from('referrals').select('paid').eq('inviter',ME.id));const n=$('#inv_n');if(n&&rows.length){const p=rows.filter(x=>x.paid).length;n.textContent=`შენი ბმულით დარეგისტრირდა ${rows.length}${R.invite&&p?` · +${p*R.invite} მონეტა`:''}`}}catch(e){}};
/* a link someone came by, kept from before signing up: counted once, for a new account */
async function invClaim(){const c=store.get('pendinv',null);if(!c||!ME||ME.offline)return;if(c===ME.username||c===ME.id){store.set('pendinv',null);return}
 try{const r=await rpc('claim_invite',{p_code:String(c)});if(r)store.set('pendinv',null)}catch(e){if(/claim_invite|PGRST202|function/i.test(String(e&&(e.message||e.code)||'')))store.set('pendinv',null)}}
/* the welcome gift, said once when it has come */
function welcomeGift(){try{if(!ME||ME.offline||store.get('welc',null)===ME.id)return;if(ME.created_at&&Date.now()-new Date(ME.created_at)>3*864e5)return;
 q(sb.from('coin_log').select('amount').eq('user_id',ME.id).eq('action','welcome').limit(1)).then(rows=>{if(!rows||!rows.length)return;store.set('welc',ME.id);
  sheet(head('მოგესალმებით Peera-ზე!')+`<div class="ph-body inv"><div class="invhero" aria-hidden="true">🎁</div><p class="invt"><b>${rows[0].amount} მონეტა</b> საჩუქრად, რეგისტრაციისთვის. მონეტებით თამაშობ, ჩუქნი და მაღაზიაში ყიდულობ.</p>
   <div class="row2"><button class="btn" data-a="close">მადლობა!</button><button class="btn ghost" data-a="invite">მეგობრების მოწვევა</button></div></div>`,'short');try{confetti()}catch(e){}}).catch(()=>{})}catch(e){}}
/* clips in the feed, as Facebook's reels: a sideways row of tall cards (the picture, who, likes, words); the first
   makes a new one; a tap opens the clips at that one */
async function loadReels(){const el=$('#reels');if(!el)return;
 try{let rows=await fetchPosts(b=>b.eq('is_clip',true).eq('hidden',false).order('created_at',{ascending:false}).limit(24));rows=rows.filter(p=>(p.media||[]).some(m=>m.type==='video'));
  if(!rows.length){el.remove();return}
  /* a little shuffled, fresher ones first; the ones already watched after the rest */
  const seen=clipSeenSet();
  rows=rows.map((p,i)=>[p,(seen.has(p.id)?100:0)+i+Math.random()*4]).sort((a,b)=>a[1]-b[1]).map(x=>x[0]).slice(0,12);
  const card=(p,i)=>{const v=p.media.find(m=>m.type==='video'),u=p.ap||prof(p.author),st=STAT.get(p.id)||blankStat(p.id),pic=mPoster(v),w=seen.has(p.id);
   return `<button class="reel${w?' seen':''}" style="--i:${Math.min(i,8)}" data-a="reelopen" data-pid="${p.id}" data-v="${esc(safeU(v.url))}" aria-label="${esc(u.name)}: კლიპი${w?' (ნანახი)':''}">${pic?`<img src="${esc(pic)}" alt="" loading="lazy">`:`<video src="${esc(v.url)}#t=0.4" muted playsinline preload="metadata" tabindex="-1"></video>`}<span class="rshade"></span><span class="rav">${av(u,30)}</span>${w?`<span class="rseen">${ic('eye','currentColor')}ნანახი</span>`:''}<span class="rplay">${ic('play','currentColor')}</span><span class="rcap"><b>${esc(u.name)}</b>${p.body?`<em>${esc(String(p.body).slice(0,60))}</em>`:''}</span><span class="rstat">${ic('heart','currentColor')}${fmt(rTotal(st))}<i class="rviews" data-views="${p.id}"></i></span></button>`};
  el.outerHTML=`<section class="reels" id="reelsx"><div class="shead"><h3>${ic('clips')} კლიპები</h3><button class="trb" data-a="tabgo" data-p="clips">ყველა</button></div><div class="fbwrap"><button class="fbar prev" data-a="fbscroll" data-d="-1" aria-label="უკან">${ic('back')}</button><div class="fbrow reelrow" role="list"><button class="reel rnew" data-a="newclip" aria-label="კლიპის შექმნა"><span class="rme">${av(ME.id,46)}</span><span class="rplus">${ic('plus')}</span><b>კლიპის შექმნა</b></button>${rows.map(card).join('')}</div><button class="fbar next" data-a="fbscroll" data-d="1" aria-label="წინ">${ic('back')}</button></div></section>`;
  S.reelIds=rows.map(p=>p.id);fbEdges($('#reelsx'));reelPreview($('#reelsx'));clipViews(S.reelIds)}catch(e){el.remove()}}
/* as on Facebook: the first card fully in view plays itself without sound, three seconds over and over; only while the
   row is on screen, never in the economy mode, with less motion asked, or on a saving connection */
function reelPreview(sec){if(!sec||ECO()||matchMedia('(prefers-reduced-motion: reduce)').matches||navigator.connection?.saveData)return;
 const row=$('.reelrow',sec),ratio=new Map();let on=null,vis=false;
 const stop=()=>{if(!on)return;const v=$('video.rprev',on);if(v){try{v.pause()}catch(e){}v.remove()}on.classList.remove('playing');on=null};
 const play=c=>{if(on===c)return;stop();if(!c||!vis)return;const v=document.createElement('video');v.className='rprev';v.muted=true;v.defaultMuted=true;v.playsInline=true;v.setAttribute('playsinline','');v.setAttribute('aria-hidden','true');v.preload='auto';v.src=c.dataset.v;
  v.ontimeupdate=()=>{if(v.currentTime>3.2)v.currentTime=0};v.onplaying=()=>c.classList.add('playing');c.insertBefore(v,$('.rshade',c));on=c;v.play().catch(()=>{})};
 const pick=()=>{if(!sec.isConnected){stop();return}let best=null,bx=1e9;const left=row.getBoundingClientRect().left;
  for(const[c,r]of ratio){if(r<.9)continue;const x=c.getBoundingClientRect().left-left;if(x<bx){bx=x;best=c}}play(best)};
 const io=new IntersectionObserver(es=>{es.forEach(e=>ratio.set(e.target,e.intersectionRatio));pick()},{root:row,threshold:[0,.5,.9,1]});
 $$('.reel[data-v]',row).forEach(c=>{if(c.dataset.v)io.observe(c)});
 const vio=new IntersectionObserver(([e])=>{vis=e.intersectionRatio>.55;if(vis)pick();else stop()},{threshold:[0,.55,1]});vio.observe(sec)}
A.reelopen=t=>{CLIP.start=+t.dataset.pid;CLIP.tab='for';go('clips')};
A.cliptab=t=>{CLIP.tab=t.dataset.t;R.clips()};
async function loadSuggest(){const el=$('#sugg');if(!el)return;try{const hid=sugHidden();const s=(await rpc('friend_suggestions',{p_limit:12})).filter(p=>!hid.has(p.id));if(!s.length){el.remove();return}s.forEach(p=>PC.set(p.id,Object.assign(PC.get(p.id)||{},p)));
 /* as in the app: a card with its title, "ყველას ნახვა" (straight to "იქნებ იცნობ" among the friends) and the people
    in a row, each with the picture large, how many friends we share, and one button */
 el.outerHTML=`<section class="suggest sgcard" id="suggx"><div class="sghead"><span class="sgi">${ic('uadd')}</span><h3>შეიძლება იცნობდე</h3><button class="sgall" data-a="sugall">ყველას ნახვა</button></div><div class="fbrow sgrow">${s.map((p,i)=>frSug(p,i)).join('')}</div></section>`;fbEdges($('#suggx'))}catch(e){el.remove()}}
/* trending tags are shown only in search (not on the feed) */

/* friends' birthdays and name days */
async function upcoming(days){const now=new Date();now.setHours(0,0,0,0);const out=[];let bd=[];try{bd=(await rpc('friend_birthdays'))||[]}catch(e){}
 const add=(p,m,d,kind,label)=>{let dt=new Date(now.getFullYear(),m-1,d);if(dt<now)dt=new Date(now.getFullYear()+1,m-1,d);const n=Math.round((dt-now)/864e5);if(n<=days)out.push({p,n,dt,kind,label})};
 bd.forEach(p=>{PC.set(p.id,Object.assign(PC.get(p.id)||{},{id:p.id,name:p.name,hue:p.hue,avatar_url:p.avatar_url}));add(p,p.month,p.day,'b','დაბადების დღე')});
 for(const id of FRIENDS){const p=prof(id);for(const[md,f]of nameDaysOf(p)){const[m,d]=md.split('-').map(Number);add(p,m,d,'n',f)}}
 return out.sort((a,b)=>a.n-b.n)}
const whenTxt=n=>n===0?'დღეს':n===1?'ხვალ':n+' დღეში';
const remRow=e=>`<div class="rrow">${av(e.p,40)}<div class="grow"><span class="when">${whenTxt(e.n)} · ${e.dt.getDate()} ${MONTHS[e.dt.getMonth()]}</span><b>${esc(e.p.name)} · ${e.kind==='b'?'დაბადების დღე':'ანგელოზის დღე, '+e.label}</b></div><button class="btn ghost" data-a="greet" data-u="${e.p.id}" data-k="${e.kind}">მილოცვა</button><button class="btn ghost" data-a="gift" data-u="${e.p.id}" aria-label="საჩუქრის გაგზავნა">${ic('gift')}</button></div>`;
/* friends' days are not in the feed: they stand first in the row of stories on the day itself (not before),
   and a touch opens them with a greeting and a gift at hand; the days coming up are in the calendar, a tap further */
const REMC={at:0,u:null};
async function remList(){if(!FRIENDS.size)return[];if(!REMC.u||Date.now()-REMC.at>6e5){REMC.u=await upcoming(0);REMC.at=Date.now()}return REMC.u}
async function remStory(){const el=$('#stories');if(!el||typeof hid==='function'&&hid('calendar'))return;let u=[];try{u=await remList()}catch(e){}const S0=$('#stories');if(!S0||!u.length)return;
 $$('.remst',S0).forEach(x=>x.remove());const e=u[0],today=u.filter(x=>x.n===0).length;
 const fn=String(e.p.name||'').split(' ')[0],tag=today?'დღეს':e.n===1?'ხვალ':e.n+' დღეში';
 const b=`<button class="story remst" data-a="remopen" role="listitem" aria-label="არ დაგავიწყდეს: ${u.length} მილოცვა, ${esc(e.p.name)} ${whenTxt(e.n)}"><span class="ring rem${today?' now':''}">${av(e.p,58)}<i class="lvtag remtag">${tag}</i>${u.length>1?`<i class="remb">+${u.length-1}</i>`:''}</span><span>${e.kind==='b'?'🎂':'🕯'} ${esc(fn)}</span></button>`;
 const first=S0.firstElementChild;if(first&&first.matches('[data-a="addstory"],[data-a="story"]'))first.insertAdjacentHTML('afterend',b);else S0.insertAdjacentHTML('afterbegin',b)}
A.remopen=async()=>{const u=await remList();sheet(head('არ დაგავიწყდეს')+`<div class="ph-body remsheet">${u.length?`<div class="list">${u.map(remRow).join('')}</div>`:empty('ახლო დღეებში არაფერია','მეგობრების დაბადების და ანგელოზის დღეები აქ გამოჩნდება.')}<button class="btn ghost" data-a="page" data-p="calendar" style="margin-top:12px">${ic('cal')}მთელი კალენდარი</button></div>`,'short')};
A.greet=t=>openCardPicker({uid:t.dataset.u,kind:t.dataset.k==='b'?'b':'n'});
PG.calendar={r(){view.innerHTML=pgHead('კალენდარი',`<button class="btn sm ghost" data-a="page" data-p="namedays">${ic('cal')}სახელის დღეები</button>`)+`<p class="hint" style="padding:12px 16px 0">მეგობრების დაბადების დღეები და ანგელოზის დღეები მომდევნო 4 თვეში.</p><div id="calb">${skel(3)}</div>`;
 upcoming(120).then(u=>{let html='',m=-1;for(const e of u){if(e.dt.getMonth()!==m){m=e.dt.getMonth();html+=`<h3 class="sec2">${MONTHS[m]}</h3>`}html+=`<div class="list">${remRow(e)}</div>`}
  const el=$('#calb');if(el)el.innerHTML=html||empty('ჯერ ცარიელია','დაამატე მეგობრები და მათი თარიღები აქ გამოჩნდება.','<button class="btn" data-a="page" data-p="friends">მეგობრების პოვნა</button>')})}};

/* search, hashtags, saved, single post */
const clean=s=>String(s||'').replace(/[,()%*\\"]/g,' ').trim().slice(0,60);
PG.search={r(qs){S.stab=S.stab||'all';view.innerHTML=pgHead('ძიება')+`<form class="search" id="sf" role="search"><input class="field" id="sq" type="search" placeholder="ადამიანები, ჯგუფები, ფილმები, სიტყვები, #ჰეშთეგები" value="${esc(qs||'')}" aria-label="ძიება" autocomplete="off"></form>
 <div class="chipsbar" role="group" aria-label="რას ეძებ">${SRTABS().map(([k,l])=>`<button data-a="stab" data-k="${k}" aria-pressed="${S.stab===k}">${l}</button>`).join('')}</div><div id="sres"></div>`;
 const run=()=>searchRun($('#sq').value);$('#sf').onsubmit=e=>{e.preventDefault();run()};$('#sq').oninput=()=>{clearTimeout(S.st);S.st=setTimeout(run,350)};run();setTimeout(()=>$('#sq')?.focus(),300)}};
A.stab=t=>{S.stab=t.dataset.k;$$('[data-a="stab"]').forEach(b=>b.setAttribute('aria-pressed',String(b===t)));searchRun($('#sq').value)};
async function searchRun(raw){const el=$('#sres');if(!el)return;const qv=clean(raw),k=S.stab,tok=++S.stok;
 if(!qv){el.innerHTML=skel(2);try{const[t,s]=await Promise.all([rpc('trending_tags',{p_limit:12}),rpc('friend_suggestions',{p_limit:8})]);if(tok!==S.stok)return;s.forEach(p=>PC.set(p.id,Object.assign(PC.get(p.id)||{},p)));
  const rec=store.get('srch.recent',[]);el.innerHTML=(rec.length?`<div class="srhd"><h3 class="sec2">ბოლო ძიებები</h3><button class="lnk" data-a="srclear">გასუფთავება</button></div><div class="trends" style="padding:0 16px">${rec.map(x=>`<button class="tchip" data-a="srrec" data-q="${esc(x)}">${ic('search')} ${esc(x)}</button>`).join('')}</div>`:'')+(t.length?`<h3 class="sec2">ტრენდები</h3><div class="trends" style="padding:0 16px">${t.map(x=>`<button class="tchip" data-a="tag" data-t="${esc(x.tag)}">#${esc(x.tag)} <em>${x.uses}</em></button>`).join('')}</div>`:'')+(s.length?`<h3 class="sec2">შეიძლება იცნობდე</h3><div class="list">${s.map(personRow).join('')}</div>`:'')||empty('დაიწყე წერა','მოძებნე ადამიანები, პოსტები ან #ჰეშთეგები.')}catch(e){el.innerHTML=''}return}
 if(qv.startsWith('#')){const tag=qv.slice(1).toLowerCase();el.innerHTML=`<div class="list"><button class="row" data-a="tag" data-t="${esc(tag)}"><span class="av" style="--s:44px;--h:330">#</span><span class="grow"><b>#${esc(tag)}</b><span class="sub">ნახე ყველა პოსტი ამ ჰეშთეგით</span></span></button></div>`;return}
 el.innerHTML=skel(3);const like=`%${qv}%`,out=[];
 try{if(k==='all'){const sv=srServices(qv);if(sv.length)out.push(`<h3 class="sec2">სერვისები</h3><div class="list">${sv.map(i=>`<button class="row" data-a="mnugo" data-p="${i[0]}"><span class="av sq srsv" style="--s:44px">${ic(i[1])}</span><span class="grow"><b>${esc(i[2])}</b><span class="sub">${esc(i[3]||'')}</span></span></button>`).join('')}</div>`)}
  if(k==='all'||k==='people'){let ps=await q(sb.from('profiles').select(PCOLS).or(`name.ilike.${like},username.ilike.${like}`).eq('onboarded',true).limit(k==='all'?5:30));ps=await reachOnly(ps);ps.forEach(p=>PC.set(p.id,p));if(ps.length)out.push(`<h3 class="sec2">ადამიანები</h3><div class="list">${ps.map(personRow).join('')}</div>`)}
  if(k==='all'||k==='pages'){const pg=await q(sb.from('pages').select('id,name,kind,hue,verified,category,avatar_url').ilike('name',like).limit(k==='all'?4:30));if(pg.length)out.push(`<h3 class="sec2">გვერდები და არხები</h3><div class="list">${pg.map(pageRow).join('')}</div>`)}
  if(k==='all'||k==='groups'){const gs=await q(sb.from('groups').select('id,name,hue,is_private,description,avatar_url').ilike('name',like).limit(k==='all'?4:30));if(gs.length)out.push(`<h3 class="sec2">ჯგუფები</h3><div class="list">${gs.map(groupRow).join('')}</div>`)}
  if((k==='all'||k==='films')&&!hid('films')){const fs=await q(sb.from('films').select('id,title,year,poster_url').ilike('title',like).eq('hidden',false).limit(k==='all'?4:30));if(fs.length)out.push(`<h3 class="sec2">ფილმები</h3><div class="list">${fs.map(f=>`<button class="row" data-a="page" data-p="film" data-arg="${f.id}"><span class="srpost">${f.poster_url?`<img src="${esc(f.poster_url)}" alt="" loading="lazy">`:ic('play')}</span><span class="grow"><b>${esc(f.title)}</b><span class="sub">ფილმი${f.year?' · '+f.year:''}</span></span></button>`).join('')}</div>`)}
  if((k==='all'||k==='learn')&&!hid('langs')){const ws=await srWords(qv,k==='all'?4:30);if(ws.length)out.push(`<h3 class="sec2">უცხო ენები</h3><div class="list">${ws.map(w=>`<button class="row" data-a="page" data-p="lesson" data-arg="${esc(w.key)}"><span class="av sq srfl" style="--s:44px">${w.flag}</span><span class="grow"><b>${esc(w.t)}${w.ph?` <em class="srph">[${esc(w.ph)}]</em>`:''}</b><span class="sub">${esc(w.tr)} · ${esc(w.lesson)}</span></span></button>`).join('')}</div>`)}
  let posts=[];if(k==='all'||k==='posts'){posts=await fetchPosts(b=>b.ilike('body',like).order('created_at',{ascending:false}).limit(20));if(posts.length)out.push(`<h3 class="sec2">პოსტები</h3><div>${posts.map(postHTML).join('')}</div>`)}
  if(tok!==S.stok)return;if(out.length&&qv.length>=2)srRemember(qv);el.innerHTML=out.join('')||empty('ვერაფერი მოიძებნა','სცადე სხვა სიტყვით.');staggerIn($$('.row,.post',el).slice(0,8))}
 catch(e){el.innerHTML=empty('ძიება ვერ მოხერხდა',errMsg(e))}}
S.stok=0;
/* the search's kinds: those of switched-off sections left out */
const SRTABS=()=>[['all','ყველა'],['people','ადამიანები'],['posts','პოსტები'],['groups','ჯგუფები'],['pages','გვერდები'],...(hid('films')?[]:[['films','ფილმები']]),...(hid('langs')?[]:[['learn','სიტყვები']])];
/* services by name or by what they do */
const srServices=qv=>{const l=qv.toLowerCase();return menuGroups().flatMap(g=>g[6]).filter(i=>(i[2]+' '+(i[3]||'')).toLowerCase().includes(l)).slice(0,4)};
/* words and phrases of the seven courses, either way: the foreign word or the Georgian one */
async function srWords(qv,n){const l=qv.toLowerCase(),out=[];
 for(const [code,,flag] of LGLANGS){let c;try{c=await lgCourse(code)}catch(e){continue}
  for(const ls of c.lessons||[])for(const x of ls.items||[]){if(out.length>=n)return out;if(String(x.t||'').toLowerCase().includes(l)||String(x.tr||'').toLowerCase().includes(l))out.push({key:ls.key,lesson:ls.title,flag,t:x.t,ph:x.ph,tr:x.tr})}}
 return out}
function srRemember(qv){clearTimeout(S.srr);S.srr=setTimeout(()=>{const r=store.get('srch.recent',[]).filter(x=>x!==qv);r.unshift(qv);store.set('srch.recent',r.slice(0,8))},1500)}
A.srrec=t=>{const i=$('#sq');if(i){i.value=t.dataset.q;searchRun(i.value)}};
A.srclear=()=>{store.set('srch.recent',[]);searchRun('')};
const personRow=p=>`<button class="row" data-a="user" data-u="${p.id}">${avR(p,44)}<span class="grow"><b>${esc(p.name)}${vb(p)}</b><span class="sub">${p.username?'@'+esc(p.username)+' · ':''}${p.mutual?p.mutual+' საერთო მეგობარი':esc(p.city||'')}</span></span>${isOnline(p.id)?'<i class="ond" aria-label="ონლაინ"></i>':''}</button>`;
const pageRow=g=>`<button class="row" data-a="pagev" data-id="${g.id}">${avAny({n:g.name,h:g.hue,u:g.avatar_url},44).replace('class="av"','class="av sq"')}<span class="grow"><b>${esc(g.name)}${g.verified?vb({verified:1}):''}</b><span class="sub">${g.kind==='business'?'ბიზნესი':'არხი'}${g.category?' · '+esc(g.category):''}</span></span></button>`;
const groupRow=g=>`<button class="row" data-a="group" data-id="${g.id}">${avAny({n:g.name,h:g.hue,u:g.avatar_url},44).replace('class="av"','class="av sq"')}<span class="grow"><b>${esc(g.name)}</b><span class="sub">${g.is_private?ic('lock')+' დახურული ჯგუფი':'ღია ჯგუფი'}${g.description?' · '+esc(g.description.slice(0,60)):''}</span></span></button>`;
A.search=()=>openPage('search','');
PG.tag={r(tag){view.innerHTML=pgHead('#'+esc(tag),`${tagFollowBtn(tag)}<button class="btn sm ghost" data-a="composetag" data-t="${esc(tag)}">${ic('plus')}პოსტი</button>`)+`<div id="tagb">${skel(3)}</div>`;
 fetchPosts(b=>b.contains('tags',[tag]).order('created_at',{ascending:false}).limit(40)).then(rows=>{const el=$('#tagb');if(el){el.innerHTML=`<p class="hint" style="padding:12px 16px 4px">${rows.length} პოსტი</p>`+(rows.map(postHTML).join('')||empty('ჯერ არავის დაუწერია','იყავი პირველი ამ ჰეშთეგით.'));staggerIn($$('.post',el).slice(0,6))}}).catch(e=>{const el=$('#tagb');if(el)el.innerHTML=empty('ვერ ჩაიტვირთა',errMsg(e))})}};
A.composetag=async t=>{await compose();const ta=$('#ct');if(ta){ta.value=' #'+t.dataset.t;ta.oninput&&ta.oninput();ta.focus();ta.setSelectionRange(0,0)}};
PG.saved={r(){view.innerHTML=pgHead('შენახული')+`<div id="savb">${skel(3)}</div>`;svPage($('#savb'))}};
PG.savedf={r(id){const f=(FOLDERS||[]).find(x=>String(x.id)===String(id));view.innerHTML=pgHead(esc(f?f.name:'კოლექცია'),`<button class="ibtn" data-a="savfmenu" data-f="${esc(id)}" aria-label="კოლექციის მართვა">${ic('more')}</button>`)+`<div id="savb">${skel(3)}</div>`;svPage($('#savb'),+id)}};
/* saved things as Facebook keeps them: the collections as cards with their pictures and how many are in each (the
   first one makes a new collection), then everything saved, each with its picture, what it is and whose, a button
   to put it into a collection and "…" for the rest */
async function svPage(el,folder){if(!el)return;
 try{const fs=await loadFolders(true);let b=sb.from('saves').select('post_id,folder_id,created_at').eq('user_id',ME.id).order('created_at',{ascending:false}).limit(300);
  const all=await q(b),list=folder?all.filter(x=>x.folder_id===folder):all,ids=list.slice(0,90).map(x=>x.post_id);
  const cov=[...new Set([...ids,...fs.map(f=>(all.find(x=>x.folder_id===f.id)||{}).post_id).filter(Boolean)])];
  const rows=cov.length?await fetchPosts(x=>x.in('id',cov)):[];const by=new Map(rows.map(p=>[p.id,p]));if(!el.isConnected)return;
  const pic=p=>{const ms=p?pmedia(p):[],m=ms.find(x=>x.type==='image')||ms[0];return m?(m.type==='video'?mPoster(m):mSm(m)):''};
  const fold=id=>fs.find(f=>f.id===id);
  if(folder){const f=fold(folder),h=$('.pghead h2');if(f&&h)h.textContent=f.name}
  const cols=folder?'':`<section class="svsec"><div class="shead"><h3>კოლექციები</h3></div><div class="fbwrap"><div class="fbrow svrow" role="list">
   <button class="svc svnew" data-a="svnew"><span class="svcv">${ic('plus')}</span><b>ახალი კოლექცია</b></button>
   ${fs.map((f,i)=>{const its=all.filter(x=>x.folder_id===f.id),u=pic(by.get((its[0]||{}).post_id));return `<button class="svc" style="--i:${Math.min(i+1,8)}" data-a="page" data-p="savedf" data-arg="${f.id}"><span class="svcv">${u?`<img src="${esc(u)}" alt="" loading="lazy">`:ic('bookmark')}</span><b>${esc(f.name)}</b><small>${its.length} ელემენტი</small></button>`}).join('')}</div></div></section>`;
  const item=(x,i)=>{const p=by.get(x.post_id);if(!p)return '';const u=pic(p),a=p.ap||prof(p.author),f=fold(x.folder_id),ms=pmedia(p),kind=p.is_clip?'კლიპი':ms.some(m=>m.type==='video')?'ვიდეო':ms.length?'ფოტო':'პოსტი';
   return `<div class="svi" style="--i:${Math.min(i,10)}"><button class="svmain" data-a="page" data-p="post" data-arg="${p.id}"><span class="svth">${u?`<img src="${esc(u)}" alt="" loading="lazy">`:av(a,56)}</span><span class="svtx"><b>${esc(String(p.body||'').split('\n')[0].slice(0,90)||kind)}</b><small>${kind} · ${esc(a.name||'')}</small>${f&&!folder?`<em>${ic('bookmark')}${esc(f.name)}</em>`:''}</span></button>
    <span class="svact"><button class="btn sm ghost" data-a="svmove" data-pid="${p.id}">${ic('folder')}კოლექციაში</button><button class="ibtn" data-a="svmenu" data-pid="${p.id}" aria-label="მეტი">${ic('more')}</button></span></div>`};
  const items=list.filter(x=>by.has(x.post_id));
  el.innerHTML=cols+`<section class="svsec"><div class="shead"><h3>${folder?`${items.length} ელემენტი`:'ყველა'}</h3></div>${items.length?`<div class="svlist">${items.slice(0,90).map(item).join('')}</div>`:empty(folder?'ეს კოლექცია ცარიელია':'შენახული ჯერ არაფერია',folder?'შენახულ პოსტთან „კოლექციაში“ დააჭირე და აქ გადმოვა.':'პოსტთან სანიშნეს დააჭირე და აქ გამოჩნდება.')}</section>`;
  fbEdges(el)}
 catch(e){el.innerHTML=empty('ვერ ჩაიტვირთა',errMsg(e))}}
A.svmove=t=>folderPick(+t.dataset.pid);
A.svnew=()=>{sheet(head('ახალი კოლექცია')+`<form class="ph-body" id="svnf"><label class="fld">სახელი<input id="svnn" maxlength="40" placeholder="მაგ. რეცეპტები, მოგზაურობა" required></label><button class="btn">შექმნა</button></form>`,'short');
 $('#svnf').onsubmit=async e=>{e.preventDefault();const name=$('#svnn').value.trim();if(!name)return;try{await q(sb.from('save_folders').insert({user_id:ME.id,name}));FOLDERS=null;closeSheet();toast(`კოლექცია „${name}“ შეიქმნა`);rp()}catch(x){toast(errMsg(x))}}};
A.svmenu=t=>{const id=+t.dataset.pid;sheet(`<div class="ph-body ntsheet"><button class="ntopt" data-a="page" data-p="post" data-arg="${id}">${ic('eye')}<span><b>გახსნა</b></span></button><button class="ntopt" data-a="svmove" data-pid="${id}">${ic('folder')}<span><b>კოლექციაში გადატანა</b></span></button><button class="ntopt" data-a="svunsave" data-pid="${id}">${ic('x')}<span><b>შენახულიდან ამოშლა</b></span></button></div>`,'short')};
A.svunsave=async t=>{const id=+t.dataset.pid;closeSheet();try{await q(sb.from('saves').delete().eq('user_id',ME.id).eq('post_id',id));const s=STAT.get(id);if(s)s.saved=false;toast('შენახულიდან ამოიშალა');rp()}catch(e){toast(errMsg(e))}};

/* "on this day" memories */
async function loadMemories(){const el=$('#memo');if(!el)return;try{const ids=await rpc('my_memories');if(!ids.length||!$('#memo'))return;const rows=await fetchPosts(b=>b.in('id',ids.slice(0,1)));if(!rows.length)return;const p=rows[0],yrs=new Date().getFullYear()-new Date(p.created_at).getFullYear();
 el.innerHTML=`<section class="memo"><div class="shead" style="padding:0"><h3>ამ დღეს, ${yrs} წლის წინ</h3>${ids.length>1?`<button class="trb" data-a="page" data-p="memories">ყველა · ${ids.length}</button>`:''}</div><div class="memo-in">${postHTML(p)}</div><div class="row2" style="justify-content:flex-start"><button class="btn sm ghost" data-a="sharememo" data-pid="${p.id}">${ic('repost')}მოგონების გაზიარება</button></div></section>`}catch(e){}}
A.sharememo=t=>{const p=POSTS.get(pidOf(t));if(!p)return;compose().then(()=>{const ta=$('#ct');if(ta){ta.value=`მოგონება ${new Date(p.created_at).getFullYear()} წლიდან 💭\n${location.origin}/#post-${p.id}`;ta.oninput&&ta.oninput()}})};
PG.memories={r(){view.innerHTML=pgHead('მოგონებები')+`<div id="memb">${skel(2)}</div>`;rpc('my_memories').then(async ids=>{const rows=ids.length?await fetchPosts(b=>b.in('id',ids)):[];const el=$('#memb');if(el)el.innerHTML=rows.map(p=>`<h3 class="sec2">${new Date(p.created_at).getFullYear()}</h3>`+postHTML(p)).join('')||empty('დღეს მოგონება არ არის')}).catch(e=>{const el=$('#memb');if(el)el.innerHTML=empty('ვერ ჩაიტვირთა',errMsg(e))})}};

/* drafts and scheduled posts */
PG.drafts={r(){view.innerHTML=pgHead('დრაფტები და დაგეგმილი')+`<p class="hint" style="padding:12px 16px 0">დრაფტებს მხოლოდ შენ ხედავ. დაგეგმილი პოსტი თავისით გამოქვეყნდება მითითებულ დროს.</p><div id="drb">${skel(2)}</div>`;loadDrafts()}};
async function loadDrafts(){const el=$('#drb');if(!el)return;try{const rows=await hydrate(await q(sb.from('posts').select(POSTSEL).eq('author',ME.id).or(`draft.eq.true,created_at.gt.${new Date().toISOString()}`).order('created_at',{ascending:true}).limit(60)));if(!el.isConnected)return;
 el.innerHTML=rows.map(p=>`<div class="draftw" data-id="${p.id}"><div class="draftbar"><span class="ptag${p.draft?'':' ad'}">${p.draft?'დრაფტი':'დაგეგმილია · '+fdate(p.created_at)}</span><span class="sp"></span><button class="btn sm" data-a="dpub" data-pid="${p.id}">${ic('send')}ახლავე</button><button class="btn sm ghost" data-a="dplan" data-pid="${p.id}" aria-label="დროის შეცვლა">${ic('clock')}</button><button class="btn sm ghost" data-a="ddel" data-pid="${p.id}" aria-label="წაშლა">${ic('trash')}</button></div>${postHTML(p)}</div>`).join('')||empty('დრაფტები არ გაქვს','პოსტის წერისას დააჭირე საათის ღილაკს და შეინახე დრაფტად ან დაგეგმე.','<button class="btn" data-a="compose">პოსტის დაწერა</button>')}
 catch(e){el.innerHTML=empty('ვერ ჩაიტვირთა',errMsg(e))}}
A.dpub=async t=>{const id=+t.dataset.pid;t.disabled=true;try{await q(sb.from('posts').update({draft:false,publish_at:null}).eq('id',id));toast('გამოქვეყნდა');loadDrafts()}catch(e){toast(errMsg(e));t.disabled=false}};
A.ddel=t=>{const id=+t.dataset.pid;confirmSheet('წაშლა','დრაფტი წაიშლება.','წაშლა',async()=>{await q(sb.from('posts').delete().eq('id',id));loadDrafts()},true)};
A.dplan=t=>{const id=+t.dataset.pid,pad=n=>String(n).padStart(2,'0'),d=new Date(Date.now()+36e5),v=`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
 sheet(head('გამოქვეყნების დრო')+`<div class="ph-body"><label class="fld">როდის<input type="datetime-local" id="dp_w" value="${v}"></label></div><div class="ph-foot"><span class="sp"></span><button class="btn" id="dp_ok">${ic('clock')}დაგეგმვა</button></div>`,'short');
 $('#dp_ok').onclick=async()=>{const w=new Date($('#dp_w').value);if(isNaN(w)||w<Date.now()+3e4){toast('აირჩიე მომავალი დრო');return}try{await q(sb.from('posts').update({draft:false,publish_at:w.toISOString()}).eq('id',id));closeSheet();toast('დაიგეგმა: '+fdate(w));loadDrafts()}catch(e){toast(errMsg(e))}}};
/* the search field sits in the page's title bar, beside the back arrow, as in the app */
{const r0=PG.search.r;PG.search.r=function(qs){const out=r0.call(this,qs);const h=$('.pghead h2',view),f=$('#sf',view);if(h&&f){f.classList.add('inhead');f.insertAdjacentHTML('afterbegin',`<span class="sqi" aria-hidden="true">${ic('search')}</span>`);h.replaceWith(f)}return out}}
