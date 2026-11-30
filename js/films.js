/* films: a cinema inside Peera. The admin adds each film by its link (YouTube, Vimeo or a video file of our own), with a
   poster, a wide picture, the year, genres and the people in it. Everyone gets a big rotating hero of the featured films,
   "continue watching" (where they stopped), their own list, the new, the most watched and the best rated, a row for each
   genre, search; a film's page with its stars (and their own), the trailer, similar films; and a player that remembers
   the minute. Tables: films, film_progress, film_watchlist, film_ratings (the app reads the same). */
const FGENRES=['დრამა','კომედია','მძაფრსიუჟეტიანი','თავგადასავალი','ფანტასტიკა','ანიმაცია','საოჯახო','რომანტიკა','კრიმინალი','საშინელება','ისტორიული','ბიოგრაფიული','დოკუმენტური','მიუზიკლი','სპორტი','ქართული'];
const FAGES=['0+','6+','12+','16+','18+'];
const FSEL='id,title,original_title,year,genres,description,poster_url,backdrop_url,video_url,trailer_url,duration_min,age,country,director,cast_names,lang,featured,hidden,views,rating,ratings,created_at';
const FM={list:null,prog:{},wl:new Set(),mine:{},q:'',g:'',hero:0,heroT:0};
const fmin=m=>!m?'':m>=60?`${Math.floor(m/60)} სთ ${m%60?m%60+' წთ':''}`.trim():`${m} წთ`;
const fclock=s=>{s=Math.max(0,Math.floor(s||0));const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return(h?h+':'+String(m).padStart(2,'0'):m)+':'+String(x).padStart(2,'0')};
/* where a link plays: YouTube, Vimeo, or a file the browser plays itself */
function fSrc(u){u=String(u||'');let m=u.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/);if(m)return{k:'yt',id:m[1]};
 m=u.match(/vimeo\.com\/(?:video\/)?(\d+)/);if(m)return{k:'vm',id:m[1]};return{k:'file',url:u}}
const fPoster=(f,cls='')=>f.poster_url?`<img class="fpimg ${cls}" src="${esc(f.poster_url)}" alt="" loading="lazy" decoding="async">`:`<span class="fpimg fpnone ${cls}" style="--h:${(f.id*47)%360}"><b>${esc(f.title)}</b></span>`;
const fBack=f=>f.backdrop_url||f.poster_url||'';
const fMeta=f=>[f.year,fmin(f.duration_min),f.age,f.country].filter(Boolean).map(x=>esc(String(x))).join(' · ');
const fStars=(r,cls='')=>`<span class="pstars ${cls}">${[1,2,3,4,5].map(i=>`<i class="${r>=i-.25?'on':r>=i-.75?'half':''}">★</i>`).join('')}</span>`;
async function fLoad(force){if(FM.list&&!force)return;
 const[l,p,w,r]=await Promise.all([q(sb.from('films').select(FSEL).order('created_at',{ascending:false}).limit(400)),q(sb.from('film_progress').select('film_id,pos_sec,dur_sec,updated_at').eq('user_id',ME.id)).catch(()=>[]),q(sb.from('film_watchlist').select('film_id,created_at').eq('user_id',ME.id)).catch(()=>[]),q(sb.from('film_ratings').select('film_id,stars').eq('user_id',ME.id)).catch(()=>[])]);
 FM.list=l||[];FM.prog=Object.fromEntries((p||[]).map(x=>[x.film_id,x]));FM.wl=new Set((w||[]).map(x=>x.film_id));FM.mine=Object.fromEntries((r||[]).map(x=>[x.film_id,x.stars]))}
const fById=id=>(FM.list||[]).find(f=>f.id===+id);
const fVisible=()=>(FM.list||[]).filter(f=>!f.hidden||isStaff());
function fCard(f,o={}){const p=FM.prog[f.id],pct=p&&p.dur_sec?Math.min(100,Math.round(p.pos_sec*100/p.dur_sec)):0;
 return `<button class="fcard${o.wide?' wide':''}" data-a="page" data-p="film" data-arg="${f.id}" aria-label="${esc(f.title)}">${o.wide&&fBack(f)?`<img class="fpimg" src="${esc(fBack(f))}" alt="" loading="lazy">`:fPoster(f)}${f.hidden?'<span class="fhid">დამალულია</span>':''}${f.age==='18+'?'<span class="fage">18+</span>':''}${o.prog&&pct?`<i class="fprog"><u style="width:${pct}%"></u></i>`:''}<span class="fct"><b>${esc(f.title)}</b><small>${[f.year,f.ratings?'★ '+(+f.rating).toFixed(1):''].filter(Boolean).join(' · ')}</small></span></button>`}
const flRow=(t,films,o={})=>films.length?`<section class="flrow"><h3 class="flrh">${t}${o.more?`<span class="sp"></span><small>${films.length}</small>`:''}</h3><div class="flrs">${films.map(f=>fCard(f,o)).join('')}</div></section>`:'';
PG.films={r(){view.innerHTML=pgHead('ფილმები',isStaff()?`<button class="btn sm" data-a="filmnew">${ic('plus')}ფილმი</button>`:'')+`<div class="fpage" id="fpg">${skel(3)}</div>`;
 fLoad(true).then(fDraw).catch(e=>{const el=$('#fpg');if(el)el.innerHTML=empty('ვერ ჩაიტვირთა',errMsg(e))})}};
function fDraw(){const el=$('#fpg');if(!el)return;clearInterval(FM.heroT);const all=fVisible();
 if(!all.length){el.innerHTML=empty('ფილმები ჯერ არ არის',isStaff()?'დაამატე პირველი ფილმი ზემოთ, „+ ფილმი“-ით.':'მალე დაემატება.');return}
 const hero=(all.filter(f=>f.featured).length?all.filter(f=>f.featured):all).slice(0,6);FM.heroes=hero;FM.hero=Math.min(FM.hero,hero.length-1);
 el.innerHTML=`<section class="fhero" id="fhero"></section>
  <form class="search fsearch" id="fsf" role="search"><input class="field" id="fsq" type="search" placeholder="მოძებნე ფილმი, რეჟისორი, მსახიობი" value="${esc(FM.q)}" aria-label="ფილმის ძებნა" autocomplete="off"></form>
  <div class="chipsbar fgch" role="group" aria-label="ჟანრი"><button data-a="fgenre" data-g="" aria-pressed="${!FM.g}">ყველა</button>${FGENRES.filter(g=>all.some(f=>(f.genres||[]).includes(g))).map(g=>`<button data-a="fgenre" data-g="${esc(g)}" aria-pressed="${FM.g===g}">${esc(g)}</button>`).join('')}</div>
  <div id="frows"></div>`;
 fHero();if(hero.length>1&&!RM())FM.heroT=setInterval(()=>{if(!$('#fhero')){clearInterval(FM.heroT);return}FM.hero=(FM.hero+1)%FM.heroes.length;fHero()},7000);
 const run=()=>{FM.q=$('#fsq').value;fRows()};$('#fsf').onsubmit=e=>{e.preventDefault();run()};$('#fsq').oninput=()=>{clearTimeout(FM.st);FM.st=setTimeout(run,250)};fRows()}
function fHero(){const el=$('#fhero'),f=FM.heroes&&FM.heroes[FM.hero];if(!el||!f)return;const p=FM.prog[f.id],inl=FM.wl.has(f.id);
 el.style.setProperty('--fb',fBack(f)?`url("${fBack(f).replace(/"/g,'%22')}")`:'none');
 el.innerHTML=`<div class="fhbg"></div><div class="fhtx"><span class="fhtag">${f.featured?'რჩეული':'ახალი'}</span><h2>${esc(f.title)}</h2><p class="fhmeta">${fMeta(f)}${f.ratings?` · ★ ${(+f.rating).toFixed(1)}`:''}</p>${f.description?`<p class="fhd">${esc(f.description)}</p>`:''}
  <div class="fhb"><button class="btn fplay" data-a="filmplay" data-id="${f.id}">${ic('play')}${p&&p.pos_sec>30?'გაგრძელება':'ყურება'}</button><button class="btn ghost fglass" data-a="filmwl" data-id="${f.id}">${ic(inl?'check':'plus')}${inl?'სიაშია':'ჩემი სია'}</button><button class="btn ghost fglass" data-a="page" data-p="film" data-arg="${f.id}">${ic('help')}დეტალები</button></div></div>
  ${FM.heroes.length>1?`<div class="fhdots">${FM.heroes.map((x,i)=>`<button data-a="fhero" data-i="${i}" aria-label="${esc(x.title)}" aria-pressed="${i===FM.hero}"></button>`).join('')}</div>`:''}`}
A.fhero=t=>{FM.hero=+t.dataset.i;fHero()};
A.fgenre=t=>{FM.g=t.dataset.g;$$('[data-a="fgenre"]').forEach(b=>b.setAttribute('aria-pressed',String(b===t)));fRows()};
function fRows(){const el=$('#frows');if(!el)return;let all=fVisible();const qv=FM.q.trim().toLowerCase();
 if(qv||FM.g){const r=all.filter(f=>(!FM.g||(f.genres||[]).includes(FM.g))&&(!qv||[f.title,f.original_title,f.director,f.cast_names,f.country,...(f.genres||[])].some(x=>String(x||'').toLowerCase().includes(qv))));
  el.innerHTML=r.length?`<div class="fgrid">${r.map(f=>fCard(f)).join('')}</div>`:empty('ვერაფერი მოიძებნა','სცადე სხვა სიტყვა ან ჟანრი.');return}
 const cont=Object.values(FM.prog).filter(p=>p.dur_sec&&p.pos_sec>30&&p.pos_sec<p.dur_sec*.95).sort((a,b)=>String(b.updated_at).localeCompare(String(a.updated_at))).map(p=>fById(p.film_id)).filter(Boolean);
 const wl=all.filter(f=>FM.wl.has(f.id)),top=[...all].sort((a,b)=>b.views-a.views).slice(0,20).filter(f=>f.views>0),best=all.filter(f=>f.ratings>0).sort((a,b)=>b.rating-a.rating||b.ratings-a.ratings).slice(0,20);
 el.innerHTML=flRow('გააგრძელე ყურება',cont,{wide:1,prog:1})+flRow('ჩემი სია',wl)+flRow('ახალი',all.slice(0,20))+flRow('ყველაზე ნანახი',top)+flRow('საუკეთესო შეფასებით',best)+FGENRES.map(g=>flRow(esc(g),all.filter(f=>(f.genres||[]).includes(g)))).join('')}
/* one film */
PG.film={r(id){view.innerHTML=pgHead('ფილმი')+`<div class="fdet" id="fdb">${skel(2)}</div>`;(async()=>{try{await fLoad(!FM.list);let f=fById(id);if(!f){f=await q(sb.from('films').select(FSEL).eq('id',+id).maybeSingle());if(f)FM.list.push(f)}fDet(f)}catch(e){const el=$('#fdb');if(el)el.innerHTML=empty('ვერ ჩაიტვირთა',errMsg(e))}})()}};
function fDet(f){const el=$('#fdb');if(!el)return;if(!f){el.innerHTML=empty('ფილმი ვერ მოიძებნა');return}$('.pghead h2').textContent=f.title;
 const p=FM.prog[f.id],inl=FM.wl.has(f.id),mine=FM.mine[f.id]||0,sim=fVisible().filter(x=>x.id!==f.id&&(x.genres||[]).some(g=>(f.genres||[]).includes(g))).slice(0,16);
 el.innerHTML=`<section class="fdhead" style="--fb:${fBack(f)?`url('${esc(fBack(f))}')`:'none'}"><div class="fhbg"></div><div class="fdtop">${fPoster(f,'fdposter')}<div class="fdtx"><h2>${esc(f.title)}</h2>${f.original_title?`<p class="fdorig">${esc(f.original_title)}</p>`:''}<p class="fhmeta">${fMeta(f)}</p>
  ${f.ratings?`<p class="fdrate">${fStars(+f.rating)}<b>${(+f.rating).toFixed(1)}</b><small>${f.ratings} შეფასება</small></p>`:''}</div></div></section>
  <div class="fdbtns"><button class="btn fplay" data-a="filmplay" data-id="${f.id}">${ic('play')}${p&&p.pos_sec>30&&p.pos_sec<p.dur_sec*.95?`გაგრძელება ${fclock(p.pos_sec)}-დან`:'ყურება'}</button>${f.trailer_url?`<button class="btn ghost" data-a="filmplay" data-id="${f.id}" data-tr="1">${ic('video')}ტრეილერი</button>`:''}<button class="btn ghost" data-a="filmwl" data-id="${f.id}">${ic(inl?'check':'plus')}${inl?'სიაშია':'ჩემი სია'}</button><button class="btn ghost" data-a="filmshare" data-id="${f.id}">${ic('send')}გაზიარება</button>${isStaff()?`<button class="btn ghost" data-a="filmedit" data-id="${f.id}">${ic('edit')}რედაქტირება</button>`:''}</div>
  ${p&&p.dur_sec&&p.pos_sec>30?`<i class="fprog big"><u style="width:${Math.min(100,Math.round(p.pos_sec*100/p.dur_sec))}%"></u></i>`:''}
  ${(f.genres||[]).length?`<div class="fdg">${f.genres.map(g=>`<button class="chip" data-a="fgo" data-g="${esc(g)}">${esc(g)}</button>`).join('')}</div>`:''}
  ${f.description?`<div class="fdd">${tx(f.description)}</div>`:''}
  <div class="fdpeople">${f.director?`<p><span>რეჟისორი</span><b>${esc(f.director)}</b></p>`:''}${f.cast_names?`<p><span>როლებში</span><b>${esc(f.cast_names)}</b></p>`:''}${f.lang?`<p><span>ენა</span><b>${esc(f.lang)}</b></p>`:''}<p><span>ნანახია</span><b>${nf(f.views||0)}-ჯერ</b></p></div>
  <section class="fdmy"><b>შენი შეფასება</b><div class="pvpick" role="radiogroup" aria-label="შენი შეფასება">${[1,2,3,4,5].map(i=>`<button type="button" data-a="filmrate" data-id="${f.id}" data-v="${i}" class="${i<=mine?'on':''}" aria-label="${i} ვარსკვლავი">★</button>`).join('')}</div>${mine?`<button class="btn sm ghost" data-a="filmrate" data-id="${f.id}" data-v="0">შეფასების მოხსნა</button>`:''}</section>
  ${flRow('მსგავსი ფილმები',sim)}`}
A.fgo=t=>{FM.g=t.dataset.g;FM.q='';openPage('films')};
A.filmshare=t=>shareLink(location.origin+'/#film-'+t.dataset.id);
A.filmwl=async t=>{const id=+t.dataset.id,on=!FM.wl.has(id);try{if(on){await q(sb.from('film_watchlist').insert({film_id:id}));FM.wl.add(id);pop(t);toast('დაემატა ჩემს სიაში')}else{await q(sb.from('film_watchlist').delete().eq('film_id',id).eq('user_id',ME.id));FM.wl.delete(id);toast('ამოიშალა სიიდან')}
 if($('#fdb'))fDet(fById(id));else if($('#fpg')){fHero();fRows()}}catch(e){toast(errMsg(e))}};
A.filmrate=async t=>{const id=+t.dataset.id,v=+t.dataset.v;try{if(v)await q(sb.from('film_ratings').upsert({film_id:id,user_id:ME.id,stars:v},{onConflict:'user_id,film_id'}));else await q(sb.from('film_ratings').delete().eq('film_id',id).eq('user_id',ME.id));
 if(v)FM.mine[id]=v;else delete FM.mine[id];const f=await q(sb.from('films').select(FSEL).eq('id',id).maybeSingle());if(f){const i=FM.list.findIndex(x=>x.id===id);if(i>=0)FM.list[i]=f}toast(v?'შეფასება შენახულია':'შეფასება მოიხსნა');fDet(fById(id))}catch(e){toast(errMsg(e))}};
/* the player: over everything, dark; a file remembers the second (every 10 s and on closing), a YouTube or Vimeo film
   starts where it was left as far as the link allows */
A.filmplay=t=>{const f=fById(t.dataset.id);if(!f)return;const tr=!!t.dataset.tr,src=fSrc(tr?f.trailer_url:f.video_url),p=FM.prog[f.id],from=!tr&&p&&p.pos_sec>30&&p.pos_sec<(p.dur_sec||1e9)*.95?p.pos_sec:0;
 if(!tr)rpc('film_view',{p_film:f.id}).then(()=>{f.views=(f.views||0)+1}).catch(()=>{});
 const body=src.k==='yt'?`<iframe src="https://www.youtube-nocookie.com/embed/${src.id}?autoplay=1&rel=0&modestbranding=1&playsinline=1${from?'&start='+Math.floor(from):''}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen title="${esc(f.title)}"></iframe>`
  :src.k==='vm'?`<iframe src="https://player.vimeo.com/video/${src.id}?autoplay=1${from?'#t='+Math.floor(from)+'s':''}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen title="${esc(f.title)}"></iframe>`
  :`<video id="fvid" src="${esc(src.url)}" controls autoplay playsinline preload="metadata"${f.backdrop_url?` poster="${esc(f.backdrop_url)}"`:''}></video>`;
 const save=async(pos,dur)=>{if(tr)return;pos=Math.floor(pos||0);dur=Math.floor(dur||0)||(f.duration_min||0)*60;const row={film_id:f.id,user_id:ME.id,pos_sec:pos,dur_sec:dur,updated_at:new Date().toISOString()};FM.prog[f.id]=row;try{await q(sb.from('film_progress').upsert(row,{onConflict:'user_id,film_id'}))}catch(e){}};
 let iv=0;layer(`<div class="fplayer"><div class="fpbar"><button class="ibtn" data-a="closelayer" aria-label="დახურვა">${ic('back')}</button><b class="grow">${esc(f.title)}${tr?' · ტრეილერი':''}</b></div><div class="fpbox">${body}</div></div>`,()=>{clearInterval(iv);const v=$('#fvid');if(v)save(v.currentTime,v.duration);if($('#fdb'))fDet(fById(f.id));else if($('#fpg'))fRows()});
 $('#layer').classList.add('fplay-l');const v=$('#fvid');
 if(v){v.addEventListener('loadedmetadata',()=>{if(from&&from<v.duration-5)v.currentTime=from},{once:true});iv=setInterval(()=>{if(!v.paused)save(v.currentTime,v.duration)},10000);v.addEventListener('ended',()=>save(v.duration,v.duration))}
 else if(!tr&&!p)save(1,(f.duration_min||0)*60)};
/* the admin's form: a new film or its changes */
A.filmnew=()=>fForm(null);
A.filmedit=t=>fForm(fById(t.dataset.id));
function fForm(f){const e=f||{},st={poster:e.poster_url||null,back:e.backdrop_url||null},gs=new Set(e.genres||[]);
 sheet(lpgHead(f?'ფილმის რედაქტირება':'ახალი ფილმი',`<button class="btn lpgok" id="ff_ok">${f?'შენახვა':'დამატება'}</button>`)+`<form class="ph-body ffm" id="ffm">
  <div class="ffpics"><button type="button" class="ffpic poster" id="ff_p" aria-label="პოსტერი">${st.poster?`<img src="${esc(st.poster)}" alt="">`:`${ic('image')}<small>პოსტერი</small>`}</button><button type="button" class="ffpic back" id="ff_b" aria-label="ფართო სურათი">${st.back?`<img src="${esc(st.back)}" alt="">`:`${ic('image')}<small>ფართო სურათი (16:9)</small>`}</button></div>
  <label class="fld">სახელი<input id="ff_t" maxlength="160" value="${esc(e.title||'')}" placeholder="მაგ. ფიროსმანი"></label>
  <label class="fld">ორიგინალი სახელი<input id="ff_o" maxlength="160" value="${esc(e.original_title||'')}"></label>
  <label class="fld">ფილმის ბმული<input id="ff_v" maxlength="500" value="${esc(e.video_url||'')}" placeholder="https://youtube.com/… ან https://vimeo.com/… ან ვიდეოფაილი"></label>
  <label class="fld">ტრეილერის ბმული<input id="ff_tr" maxlength="500" value="${esc(e.trailer_url||'')}" placeholder="არასავალდებულო"></label>
  <div class="flr2"><label class="fld">წელი<input id="ff_y" type="number" min="1880" max="2100" value="${e.year||''}"></label><label class="fld">ხანგრძლივობა (წთ)<input id="ff_d" type="number" min="1" max="1000" value="${e.duration_min||''}"></label></div>
  <div class="flr2"><label class="fld">ქვეყანა<input id="ff_c" maxlength="60" value="${esc(e.country||'')}"></label><label class="fld">ენა<input id="ff_l" maxlength="60" value="${esc(e.lang||'')}" placeholder="მაგ. ქართული"></label></div>
  <div class="fld"><b>ასაკი</b><div class="chips" id="ff_a">${FAGES.map(a=>`<button type="button" class="chip" data-v="${a}" aria-pressed="${e.age===a}">${a}</button>`).join('')}</div></div>
  <div class="fld"><b>ჟანრები</b><div class="chips" id="ff_g">${FGENRES.map(g=>`<button type="button" class="chip" data-v="${esc(g)}" aria-pressed="${gs.has(g)}">${esc(g)}</button>`).join('')}</div></div>
  <label class="fld">აღწერა<textarea id="ff_ds" maxlength="3000" rows="4">${esc(e.description||'')}</textarea></label>
  <label class="fld">რეჟისორი<input id="ff_dr" maxlength="160" value="${esc(e.director||'')}"></label>
  <label class="fld">როლებში<input id="ff_cs" maxlength="500" value="${esc(e.cast_names||'')}" placeholder="მძიმით გამოყოფილი"></label>
  <div class="setrow"><div class="grow"><span>რჩეული (მთავარ ბანერზე)</span></div><button type="button" class="switch" role="switch" id="ff_f" aria-checked="${!!e.featured}" aria-label="რჩეული"></button></div>
  <div class="setrow"><div class="grow"><span>დამალული (ჩანს მხოლოდ გუნდს)</span></div><button type="button" class="switch" role="switch" id="ff_h" aria-checked="${!!e.hidden}" aria-label="დამალული"></button></div>
  ${f?`<button type="button" class="btn ghost warnbtn" id="ff_del">${ic('trash')}ფილმის წაშლა</button>`:''}</form>`,'fpk');
 const pic=async(k,ratios,box)=>{const b=await pickImage({ratios,ratio:ratios[0],max:k==='poster'?900:1600,title:k==='poster'?'პოსტერი':'ფართო სურათი'});if(!b)return;box.classList.add('busy');try{st[k]=await uploadBlob(b,'jpg');box.innerHTML=`<img src="${esc(st[k])}" alt="">`}catch(x){toast(errMsg(x))}finally{box.classList.remove('busy')}};
 $('#ff_p').onclick=()=>pic('poster',['45','orig'],$('#ff_p'));$('#ff_b').onclick=()=>pic('back',['169'],$('#ff_b'));
 $$('#ff_a .chip').forEach(b=>b.onclick=()=>{const on=b.getAttribute('aria-pressed')!=='true';$$('#ff_a .chip').forEach(x=>x.setAttribute('aria-pressed','false'));b.setAttribute('aria-pressed',String(on))});
 $$('#ff_g .chip').forEach(b=>b.onclick=()=>b.setAttribute('aria-pressed',String(b.getAttribute('aria-pressed')!=='true')));
 ['ff_f','ff_h'].forEach(i=>$('#'+i).onclick=x=>x.currentTarget.setAttribute('aria-checked',String(x.currentTarget.getAttribute('aria-checked')!=='true')));
 if(f)$('#ff_del').onclick=()=>confirmSheet('ფილმის წაშლა',`„${esc(f.title)}“ წაიშლება ყველასთვის, ნანახით და შეფასებებით.`,'წაშლა',async()=>{await q(sb.from('films').delete().eq('id',f.id));FM.list=FM.list.filter(x=>x.id!==f.id);closeSheet();toast('ფილმი წაიშალა');openPage('films')},true);
 $('#ff_ok').onclick=async()=>{const v=id=>$('#'+id).value.trim(),num=id=>v(id)?Math.floor(+v(id)):null;
  const row={title:v('ff_t'),original_title:v('ff_o')||null,video_url:v('ff_v'),trailer_url:v('ff_tr')||null,year:num('ff_y'),duration_min:num('ff_d'),country:v('ff_c')||null,lang:v('ff_l')||null,
   age:($('#ff_a .chip[aria-pressed="true"]')||{}).dataset?.v||null,genres:$$('#ff_g .chip[aria-pressed="true"]').map(b=>b.dataset.v),description:v('ff_ds')||null,director:v('ff_dr')||null,cast_names:v('ff_cs')||null,
   poster_url:st.poster,backdrop_url:st.back,featured:$('#ff_f').getAttribute('aria-checked')==='true',hidden:$('#ff_h').getAttribute('aria-checked')==='true',updated_at:new Date().toISOString()};
  if(!row.title){toast('ჩაწერე ფილმის სახელი');return}if(!/^https:\/\//.test(row.video_url)){toast('ფილმის ბმული https://-ით უნდა იწყებოდეს');return}if(row.trailer_url&&!/^https:\/\//.test(row.trailer_url)){toast('ტრეილერის ბმული https://-ით უნდა იწყებოდეს');return}
  const b=$('#ff_ok');b.disabled=true;try{const r=f?await q(sb.from('films').update(row).eq('id',f.id).select(FSEL).single()):await q(sb.from('films').insert(row).select(FSEL).single());
   if(f){const i=FM.list.findIndex(x=>x.id===f.id);FM.list[i]=r}else FM.list.unshift(r);closeSheet();toast(f?'შენახულია':'ფილმი დაემატა');if(f&&$('#fdb'))fDet(r);else openPage('film',r.id)}catch(x){toast(errMsg(x));b.disabled=false}}}
