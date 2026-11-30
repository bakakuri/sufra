/* games: lobby, online play over realtime, tournaments, leaderboard */
/* pl: players at the table. on: can be played online with people. ac: accent colour taken from the board's own material (key art in icons/g, rendered with the game's 3D engine) */
const GAMES=[{id:'nardi',n:'ნარდი',d:'ტავლა, ქვის მოჭრით და ზარით',ic:'dice',net:1,on:1,pl:2,ac:'#E3A04A'},{id:'shashi',n:'შაში',d:'რუსული წესები, მფრინავი დამით',ic:'checker',net:1,on:1,pl:2,ac:'#E0574C'},{id:'chess',n:'ჭადრაკი',d:'კლასიკური წესები, როქით და გავლით აღებით',ic:'chess',net:1,on:1,pl:2,ac:'#EAD9B8'},{id:'joker',n:'ჯოკერი',d:'ქართული ბანქო ოთხ მოთამაშეზე',ic:'cards',on:1,pl:4,ac:'#4FC383'},{id:'domino',n:'დომინო',d:'წყვილებში, 101 ქულამდე',ic:'domino',on:1,pl:4,ac:'#4BB4DA'},{id:'durak',n:'დურაკი',d:'ორიდან ოთხამდე, ყველა თავისთვის',ic:'cards',pl:'2–4',ac:'#E58A4E'},{id:'bura',n:'ბურა',d:'ერთი ერთზე, „31“ და სამი კოზირი',ic:'cards',pl:2,ac:'#A88BE6'},{id:'loto',n:'ლოტო',d:'90 კასრი, ბილეთები და „ლოტო!“',ic:'grid',on:1,pl:'2–4',ac:'#E7C14A'},{id:'egg',n:'კვერცხის ჭახუნი',d:'აღდგომის თამაში წითელი კვერცხებით',ic:'star',pl:2,ac:'#D9433B'}];
const GART=(id,w)=>`/icons/g/${id}-${w}.webp?v=4`;
/* the big poster moves a little: a short silent loop of the table, unless motion is turned down or data is being saved */
const GLOOP=id=>{try{if(RM()||ECO()||navigator.connection&&navigator.connection.saveData)return ''}catch(e){}return `<video class="gs-pic gs-vid" autoplay muted loop playsinline disablepictureinpicture preload="auto" poster="${GART(id,1000)}" aria-hidden="true" tabindex="-1"><source src="/icons/g/${id}-loop.webm?v=4" type="video/webm"><source src="/icons/g/${id}-loop.mp4?v=4" type="video/mp4"></video>`};
const GAME={};
const JK_BOTS=['ნინო','ლუკა','დათო'];
/* the people at the card tables: ten drawn characters, each with a name (and the name's ergative, for "…მა წაიღო").
   every new game seats some of them at random, or the ones chosen in the players sheet; TCAST holds who sits where now (seats 1-3) */
const CAST=[{id:'m1',n:'გურამი',e:'გურამმა',d:'სმოკინგში'},{id:'m2',n:'რეზო',e:'რეზომ',d:'ქუდით და ულვაშით'},{id:'m3',n:'ლუკა',e:'ლუკამ',d:'ლურჯ მაისურში'},{id:'m4',n:'დათო',e:'დათომ',d:'ჟილეტით, კამათლით'},{id:'m5',n:'ნიკა',e:'ნიკამ',d:'კეპით, ჰუდით'},
 {id:'f1',n:'თამარი',e:'თამარმა',d:'წითელ კაბაში'},{id:'f2',n:'ნინო',e:'ნინომ',d:'კრუპიე, პეპელა-ჰალსტუხით'},{id:'f3',n:'ანა',e:'ანამ',d:'მწვანე ქურთუკში'},{id:'f4',n:'მარიამი',e:'მარიამმა',d:'თეთრ პერანგში'},{id:'f5',n:'სალომე',e:'სალომემ',d:'ყვავილებიან კაბაში'}];
const castBy=id=>CAST.find(c=>c.id===id)||null,castNamed=n=>CAST.find(c=>c.n===String(n||'').replace(/ \(ბოტი\)$/,''))||null;
const castRandOn=()=>store.get('jkcastr',true)!==false;
const castFixed=()=>{const f=store.get('jkcast',null);return Array.isArray(f)&&f.length===3&&f.every(castBy)&&new Set(f).size===3?f.slice():null};
const TCAST=[null,'f1','m1','f2'];
/* the people whose hands are free: at the tables they hold nothing but their cards (the other pictures hold dice, a chip or a bingo card) */
const CAST_FREE=['m1','m3','m5','f1','f2','f3'];
const castFree=()=>CAST.filter(c=>CAST_FREE.includes(c.id));
function castFreeIds(ids){const used=new Set(),out=ids.map(c=>CAST_FREE.includes(c)&&!used.has(c)?(used.add(c),c):null),pool=shuffle(CAST_FREE.filter(c=>!used.has(c)));return out.map(c=>c||pool.shift())}
/* a new game: three at random (all different), unless a choice was saved */
function castRoll(){const f=!castRandOn()&&castFixed();const ids=f?castFreeIds(f):shuffle(CAST_FREE.slice()).slice(0,3);TCAST[1]=ids[0];TCAST[2]=ids[1];TCAST[3]=ids[2];castSync()}
/* the names in the games follow the seats: joker's ids, and the players of durak, bura and loto */
function castSync(){for(const p of[1,2,3]){const c=castBy(TCAST[p]);if(!c)continue;if(typeof cPlayers!=='undefined')cPlayers[p]={n:c.n,h:cPlayers[p]&&cPlayers[p].h||200,cast:c.id};
  if(typeof DMN!=='undefined')DMN[p]={n:c.n,h:DMN[p]&&DMN[p].h||150,cast:c.id};
  if(typeof JK!=='undefined'&&JK.ids&&JK.ids[p]&&typeof JK.ids[p]==='object')JK.ids[p]={n:c.n,h:JK.ids[p].h,cast:c.id}}}
/* the card games whose players are the cast; a saved game keeps its people */
const CASTG=['joker','durak','bura','domino','loto'];
function castResume(a){if(!Array.isArray(a)||a.length!==3||!a.every(castBy)||new Set(a).size!==3)return;a=castFreeIds(a);TCAST[1]=a[0];TCAST[2]=a[1];TCAST[3]=a[2];castSync()}
/* the character picked for someone who has not chosen one: from who they are, the same on every phone */
const castPool=fem=>fem==null?CASTI:CASTI.filter(c=>(c[0]==='f')===!!fem);
const castHashOf=(k,fem)=>{let h=0;for(const ch of String(k||''))h=(h*31+ch.charCodeAt(0))>>>0;const P=castPool(fem);return P[h%P.length]};
const castPicOn=()=>store.get('gcast','pic')!=='3d';
/* a big picture of a character for the game card: the upper part of their cell in the table picture */
const castPortrait=(cid,nm)=>{const i=Math.max(0,CASTI.indexOf(cid)),x=(i%5)*409*.5,y=Math.floor(i/5)*516*.5;return `<span class="cport" style="background-position:${-x}px ${-y+6}px,0 0" role="img" aria-label="${esc(nm||'')}"></span>`};
const castErg=x=>{const c=x&&(castBy(x.cast)||castNamed(x.n));return c?c.e:String((x&&x.n)||'')+'მ'};
/* the computer's players in the watched games and the weekly tournament: seven of the ten characters (name, hue, character) */
const BOTN=[['ლუკა',205,'m3'],['დათო',12,'m4'],['რეზო',150,'m2'],['ნინო',340,'f2'],['ანა',275,'f3'],['გურამი',95,'m1'],['თამარი',190,'f1']];
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const BOT={n:'ბ',h:42};
/* a game opens over the whole screen, like a game app; one back step closes it */
/* games against the computer are kept on the phone and go on where they stopped (two weeks at most) */
const GSV='gs:';
function gSaveLater(G){const c=G&&G.ctx;if(!c||c.mode!=='bot'||!c.gk)return;clearTimeout(G.svT);G.svT=setTimeout(()=>{try{const over=G.res&&G.res(),s=over?null:(G.save?G.save():G.snap());store.set(GSV+c.gk,s==null?null:Object.assign({t:Date.now(),s},CASTG.includes(c.gk)?{cast:TCAST.slice(1)}:{}))}catch(e){}},300)}
const gSaved=id=>{const v=store.get(GSV+id,null);return v&&v.s&&Date.now()-v.t<14*864e5?v:null};
const gUnsave=id=>store.set(GSV+id,null);
/* starting a game from a page or another tab is one step: the tab change rides along with the game's own step,
   so back closes the game and lands where the person pressed play */
function gToTab(){if(!S.page&&S.tab==='games')return;NAV.busy++;try{go('games')}finally{NAV.busy--}}
function startGame(id,ctx,sv){const G=GAME[id],fresh=!S.game;if(fresh&&(!ctx||ctx.mode!=='watch')&&GAMES.some(g=>g.id===id))store.set('glast',id);S.game=id;const bc=['nardi','shashi','chess'].includes(id)&&typeof botChar==='function'?botChar(id):null;G.ctx=Object.assign({mode:'bot',side:1,names:{1:ME.name,'-1':bc?bc.n:'Peera ბოტი'},avs:{1:'me','-1':bc?botAv(bc):BOT},seq:0,gk:id},ctx||{});
 if(G.ctx.mode==='bot'&&!(ctx&&'tc' in ctx)&&typeof gTcOf==='function')G.ctx.tc=gTcOf(id);if(G.ctx.tc)clkInit(G.ctx);
 G.resHide=0;G.resSnd=0;G.wasMine=false;G.start();if(sv){try{G.restore?G.restore(sv.s):G.load(sv.s);castResume(sv.cast);if(G.ctx.gk==='chess'&&G.st){G.mv=[];G.ps=G.st;G.full=false}}catch(e){gUnsave(id)}}view.scrollTop=0;if(fresh){fsEnter();g3Intro(id)}G.render();if(G.kick)G.kick();if(fresh)navOpen('game')}
const isPlayer=c=>['bot','online','tour','puzzle','career','learn','local'].includes(c.mode);
/* under the name: a small disc in the player's colour (side 1 plays white in every two-player game), then rating or connection */
function plSub(c,s){const col=`<i class="pc ${s===1?'w':'b'}"></i>`,cn=s===1?'თეთრები':'შავები';if(c.mode==='watch'||c.mode==='netwatch')return col+cn;if(s===c.side&&c.mode!=='local')return col+'რეიტინგი '+myRating(c.gk);if(c.mode==='local')return col+cn;return col+(c.mode==='online'&&!c.corr?(c.gone?'გავიდა':'ონლაინ'):cn+(c.gk&&botSide(c)?', '+BLV[c.lvl||bLvl(c.gk)].n.toLowerCase():''))}
/* my rating in one game (online games only change it) */
const MYR={};const myRating=g=>MYR[g]??1500;
const gTag=c=>(c.wn&&c.mode!=='netwatch'?`<span class="gtag gw" title="უყურებენ">${ic('eye')}${c.wn}</span>`:'')+gTag0(c);
const gTag0=c=>c.corr?'<span class="gtag">მიმოწერით</span>':c.mode==='online'?'<span class="gtag">ონლაინ</span>':c.mode==='tour'?'<span class="gtag">ტურნირი</span>':c.mode==='watch'||c.mode==='netwatch'?'<span class="gtag">ყურება</span>':'';
const gTop=(t,c,back='lobby')=>`<div class="gtop"><button class="ibtn gb" data-a="${back}" aria-label="თამაშიდან გასვლა">${ic('back')}</button><h2>${t}</h2>${c?gTag(c):''}<span class="sp"></span>${gTools()}</div>`;
/* the game screen: the board fills the screen, the players and controls float over it */
function gShellParts(o){const w=g3Want()&&!o.center;return{w,html:`${w?`<div class="gstage">${o.stage||''}</div>`:''}<div class="ghud top">${o.top||''}</div><div class="gmid">${o.center||(w?'':o.mid||'')}</div><div class="ghud bot">${o.bot||''}</div>${o.res||''}`}}
/* the game screen is patched in place, not built anew: what did not change stays as it is (the 3D canvas among it),
   so a move costs the few nodes that changed instead of a whole new screen to style and lay out. a different game, or anything
   else on the screen, is still drawn from scratch */
const GSCR={set html(h){gPaint(h)}};
function gPaint(h){const cur=view.firstElementChild;if(!cur||view.childNodes.length!==1||!cur.classList.contains('gx')){view.innerHTML=h;return}
 const t=document.createElement('template');t.innerHTML=h;const nu=t.content.firstElementChild;
 if(!nu||t.content.childNodes.length!==1||!nu.classList.contains('gx')||nu.getAttribute('data-g')!==cur.getAttribute('data-g')){view.innerHTML=h;return}
 try{gMorph(cur,nu)}catch(e){view.innerHTML=h}}
const gKeep=n=>(typeof G3D!=='undefined'&&n===G3D.cv)||(n.nodeType===1&&n.hasAttribute('data-keep'));
const gSame=(a,b)=>a.nodeType===b.nodeType&&a.nodeName===b.nodeName&&(a.nodeType!==1||(a.id===b.id&&a.getAttribute('data-k')===b.getAttribute('data-k')));
function gMorph(a,b){if(a.nodeType!==1){if(a.nodeValue!==b.nodeValue)a.nodeValue=b.nodeValue;return}
 const ba=b.attributes,aa=a.attributes;for(let i=aa.length-1;i>=0;i--){const n=aa[i].name;if(!b.hasAttribute(n)&&!(n==='style'&&a._g3p))a.removeAttribute(n)}
 for(let i=0;i<ba.length;i++){const x=ba[i];if(a.getAttribute(x.name)!==x.value)a.setAttribute(x.name,x.value)}
 gKids(a,b)}
function gKids(a,b){let ac=a.firstChild,bc=b.firstChild;
 while(bc){const nb=bc.nextSibling;while(ac&&gKeep(ac))ac=ac.nextSibling;if(ac&&gSame(ac,bc)){const na=ac.nextSibling;gMorph(ac,bc);ac=na}else a.insertBefore(bc,ac);bc=nb}
 while(ac){const na=ac.nextSibling;if(!gKeep(ac))a.removeChild(ac);ac=na}}
/* the same for a box whose contents are drawn again (the online tables) */
function gPatch(el,h){if(!el.firstChild){el.innerHTML=h;return}const t=document.createElement('div');t.innerHTML=h;try{gKids(el,t)}catch(e){el.innerHTML=h}}
/* every table game wears the night lounge's look (navy glass, thin light borders, gold for what is mine), in 3D and flat alike */
function gShell(id,o){const P=gShellParts(o);return `<div class="view-pad game gx lux${P.w?' is3d':''}" data-g="${id}">${P.html}</div>`}
/* a player's plate. while it is their move a gold ring turns around the avatar; an opponent who is thinking shows three dots */
const plThink='<span class="think" aria-label="ფიქრობს"><i></i><i></i><i></i></span>';
const plCard=(c,s,turn,plx)=>{const k=c.clk,v=k?clkLeft(c,s):0;return `<div class="pl${s===c.side?' me':''}${turn?' turn':''}" data-side="${s}"><span class="plav${k?' pclk':''}"${k?` style="--ck:${clkFrac(c,v)}"`:''}>${avAny(c.avs[s],34)}</span><span class="pln"><b>${esc(c.names[s])}${turn&&!(s===c.side&&isPlayer(c))?plThink:''}</b><span class="muted">${plSub(c,s)}</span></span>${k?`<span class="gclk${turn&&k.n>=1&&!c.finished?' run':''}${v<3e4?' low':''}" data-clk="${s}" role="timer" aria-label="დარჩენილი დრო">${clkFmt(v)}</span>`:''}${plx?plx(s):''}</div>`};
/* the online clock: each player has a bank of minutes that runs only on their move and gets a few seconds back after each move.
   the first move of the game is free. each phone keeps its own clock and sends what is left with the move;
   whoever's clock runs out loses on time (the other phone waits a moment longer for a move still on its way) */
const GCLK={chess:[600,5],shashi:[600,5],nardi:[420,8]};
function clkInit(c){const tc=c.tc||(c.mode==='online'?GCLK[c.gk]:null);if(!tc||!['online','bot','local'].includes(c.mode))return;c.clk={t:{1:tc[0]*1e3,'-1':tc[0]*1e3},base:tc[0]*1e3,inc:tc[1]*1e3,turn:null,at:0,n:0};if(!clkTick.iv)clkTick.iv=setInterval(clkTick,500)}
const clkLeft=(c,s)=>{const k=c.clk;if(!k)return 0;let v=k.t[s];if(k.turn===s&&k.n>=1&&!c.finished)v-=Date.now()-k.at;return Math.max(0,v)};
const clkFrac=(c,v)=>Math.max(0,Math.min(1,v/c.clk.base)).toFixed(3);
const clkFmt=v=>{const t=Math.ceil(v/1e3);return v<1e4?(v/1e3).toFixed(1):Math.floor(t/60)+':'+String(t%60).padStart(2,'0')};
function clkTurn(G){const c=G.ctx,k=c&&c.clk;if(!k||c.finished)return;const ts=G.turnSide?G.turnSide():null,now=Date.now();if(ts===k.turn)return;
 if(k.turn!=null){if(k.n>=1)k.t[k.turn]=Math.max(0,k.t[k.turn]-(now-k.at))+k.inc;k.n++}k.turn=ts;k.at=now}
function clkTick(){const G=S.game&&GAME[S.game],c=G&&G.ctx,k=c&&c.clk;if(!k||c.finished||S.tab!=='games'||S.page)return;
 for(const s of[1,-1]){const v=clkLeft(c,s);$$(`[data-clk="${s}"]`,view).forEach(el=>{el.textContent=clkFmt(v);el.classList.toggle('low',v<3e4)});$$(`.pl[data-side="${s}"] .plav`,view).forEach(pv=>pv.style.setProperty('--ck',clkFrac(c,v)))}
 if(k.turn==null||k.n<1||c.syncing)return;const over=Date.now()-k.at-k.t[k.turn];
 if(over>=0&&k.turn===c.side&&G.resign)G.resign(c.side,'time');else if(over>2500&&k.turn===-c.side&&G.resign)G.resign(-c.side,'time')}
function gview(id,title,board,status,extra='',plx=null,topx=''){if(S.tab!=='games'||S.game!==id||S.page)return;const G=GAME[id],c=G.ctx,ts=G.turnSide?G.turnSide():null,mine=!!(G.mine&&G.mine());gTurnSnd(G,mine);
 /* with the opponent sitting across a 3D board, their plate floats over their head instead of in the top bar */
 const op=g3Want()&&gPplOn()&&['chess','shashi','nardi'].includes(id),oppl=plCard(c,-c.side,ts===-c.side,plx);
 GSCR.html=gShell(id,{stage:op?board+`<div class="g3op">${oppl}</div>`:board,mid:board,top:gTop(title,c)+(op?`<div class="oppt">${oppl}</div>`:oppl)+topx,bot:plCard(c,c.side,ts===c.side,plx)+`<div class="status${mine?' mine':''}" role="status">${status}</div>${extra}`,res:gResHTML(G)});gSaveLater(G)}
/* a chime when the turn comes to you */
function gTurnSnd(G,mine){if(mine&&!G.wasMine&&typeof gSnd==='function'){gSnd('turn');gBuzz([18,60,26])}G.wasMine=mine}
/* the end of a game: a card over the board with the result and what to do next */
const RESWHY={give:'წაგებანა: ქვები და სვლა აღარ დარჩა',gone:'მეტოქე გავიდა',time:'დრო ამოიწურა',mate:'მატი',stale:'პატი',rep:'პოზიცია სამჯერ განმეორდა',mat:'მატისთვის საკმარისი ფიგურები აღარ დარჩა','50':'50 სვლა აყვანისა და პაიკის სვლის გარეშე',resign:'დანებება',blocked:'სვლა აღარ დარჩა',kings:'15 სვლა მხოლოდ დამებით',k31:'სამმა დამამ ერთი ვერ აიყვანა'};
const CINE_MS=2300;
const gLate=G=>{const c=G&&G.ctx;if(!c||!c.finAt||RM()||!g3Want()||!['chess','shashi','nardi','domino'].includes(c.gk||S.game))return 0;return Math.max(0,Math.round(CINE_MS-(performance.now()-c.finAt)))};
function gResBox(G,{title,sub,kind,more='',again='',share='',leave='<button class="btn ghost" data-a="lobby">ლობი</button>'}){if(G.resHide)return '';const late=gLate(G);if(!G.resSnd&&typeof gSnd==='function'){G.resSnd=1;setTimeout(()=>gSnd(kind==='win'?'win':kind==='draw'?'draw':'lose'),250+late);if(kind==='win'&&typeof gWinFx==='function')setTimeout(()=>gWinFx(),late)}
 const clip=G.ctx&&G.ctx.clip?`<button class="btn ghost gshr" data-a="gclip">${ic('play')}ვიდეოს გაზიარება</button>`:'';
 return `<div class="gend ${kind}${late?' late':''}"${late?` style="--late:${late}ms"`:''} role="dialog" aria-label="${esc(title)}"><div class="gendc"><span class="gendi">${ic(kind==='win'?'trophy':kind==='draw'?'flag':'chess')}</span><h2>${title}</h2>${sub?`<p>${sub}</p>`:''}${more}
  <div class="gendb">${again}${share}${clip}<button class="btn ghost" data-a="gresx">დაფის ნახვა</button>${leave}</div></div></div>`}
function gResHTML(G){const r=G.res&&G.res();if(!r)return '';if(G.ctx.mode==='puzzle')return pzResHTML(G);if(G.ctx.mid&&typeof nMatchHTML==='function')return nMatchHTML(G);const c=G.ctx,me=isPlayer(c),draw=r.w===2,win=me&&!draw&&r.w===c.side;
 const loc=c.mode==='local',title=draw?'ფრე':loc||!me?esc(c.names[r.w])+' მოიგო':win?'მოიგე!':'წააგე';
 let sub=r.why==='resign'?(me?(win?'მეტოქე დანებდა':'დანებდი'):esc(c.names[-r.w])+' დანებდა'):r.why==='time'&&me?(win?'მეტოქეს დრო ამოეწურა':'დრო ამოგეწურა'):RESWHY[r.why]||'';if(r.mult>1)sub=(sub?sub+' · ':'')+MULT[r.mult];if(c.gone&&!sub)sub='მეტოქე გავიდა';
 const more=(me?gEloHTML(c):'')+gRemHTML(c);
 const again=c.mode==='bot'||c.mode==='learn'?'<button class="btn gold" data-a="restart">ახალი პარტია</button>':loc?'<button class="btn gold" data-a="glocalagain">ახალი პარტია</button>':c.mode==='career'?cResBtn(c):c.mode==='tour'&&c.finished?'<button class="btn gold" data-a="page" data-p="tour">ტურნირზე</button>':c.corr&&c.finished?`<button class="btn gold" data-a="corrnew">${ic('turn')}ახალი პარტია მიმოწერით</button>`:c.mode==='online'&&!c.gone&&c.finished?`<button class="btn gold" data-a="grem"${c.remSent&&!c.remIn?' disabled':''}>${ic('turn')}${c.remIn?'რევანში, თანახმა ვარ':'რევანში'}</button>`:'';
const anb=G===GAME.chess&&G.hist&&G.hist.length>2?`<button class="btn ghost" data-a="chan">${ic('chart')}პარტიის ანალიზი</button>`:'';
 const share=win&&!loc?gShareBtn(G.ctx.gk||S.game,c.mode==='online'?'მეტოქე: '+c.names[-c.side]:c.mode==='tour'?'ნარდის თასი':c.mode==='career'?'კარიერა: '+c.names[-c.side]:'„'+c.names[-c.side]+'“-სთან, '+BLV[c.lvl||bLvl(c.gk||S.game)].n.toLowerCase()+' დონე'):'';
 return gResBox(G,{title,sub,kind:draw?'draw':win||!me||loc?'win':'lose',more,again,share:anb+share})}
A.gresx=()=>{if(S.page&&S.page.id==='jktable'){JO.resHide=1;joDraw();return}const G=GAME[S.game];if(G){G.resHide=1;G.render()}};
function endMsg(c,w){if(w===2)return 'ფრე';if(!isPlayer(c))return esc(c.names[w])+' მოიგო';return w===c.side?'მოიგე!':esc(c.names[w])+' მოიგო. სცადე ისევ'}
const tourBack=c=>c.mode==='tour'&&c.finished?'<button class="btn" data-a="page" data-p="tour" style="align-self:flex-start">ტურნირზე დაბრუნება</button>':'';
async function gameResult(game,win){try{const before=ME.rating??1500,r=await rpc('game_result',{p_game:game,p_win:win});r.dr=(r.rating??before)-before;ME.rating=r.rating??ME.rating;setCoins(r.coins);
 if(win){const t=[r.dr?(r.dr>0?'+':'')+r.dr+' რეიტინგი':'',r.reward?'+'+r.reward+' მონეტა':''].filter(Boolean).join(', ');toast('მოიგე!'+(t?' '+t:''))}return r}catch(e){return null}}
/* online games: both phones say the game began and how it ended; the server checks that they agree and moves the ratings (when it can: until then the old result counts) */
function gMeet(c){if(c.mode!=='online'||!c.opp||!okGid(c.gid)||!['nardi','shashi','chess'].includes(c.gk))return;rpc('match_meet',{p_gid:c.gid,p_game:c.gk,p_opp:c.opp,p_side:c.side}).then(r=>{c.mid=r&&r.id;c.rated=!!(r&&r.rated);if(!c.mid)c.noElo=1;if(c.repW!=null)gReport(GAME[c.gk],c.repW)}).catch(()=>{c.noElo=1;if(c.repW!=null)gReport(GAME[c.gk],c.repW)})}
function gReport(G,w){const c=G&&G.ctx;if(!c)return;if(!c.mid&&!c.noElo){c.repW=w;return}c.repW=null;
 if(c.mid){rpc('match_report',{p_gid:c.gid,p_res:w}).then(r=>{c.elo=r||{};if(r&&!r.pending&&r.rating){MYR[c.gk]=r.rating;ME.rating=Math.max(ME.rating||0,r.rating)}if(r&&!r.pending&&r.delta>0)toast(`+${r.delta} რეიტინგი`);if(G.ctx===c)G.render()}).catch(()=>{c.elo={err:1};if(G.ctx===c)G.render()});return}
 if(w!==2)gameResult(c.gk,w===c.side).then(r=>{c.gres=r;if(G.ctx===c)G.render()})}
function gEloHTML(c){if(c.mode==='online'&&c.mid){const e=c.elo;const t=!e?'რეიტინგი ითვლება…':e.err?'რეიტინგი ვერ დაითვალა':e.pending?'რეიტინგი მეტოქის დადასტურების შემდეგ':!e.rated?'ეს პარტია რეიტინგში არ ითვლება':`${e.delta>0?'+':''}${e.delta} რეიტინგი · ${e.rating}`;return `<span class="gendd">${t}</span>`}
 const r=c.gres;if(!r)return '';const t=[r.dr?(r.dr>0?'+':'')+r.dr+' რეიტინგი':'',r.reward?'+'+r.reward+' მონეტა':''].filter(Boolean).join(' · ');return t?`<span class="gendd">${t}</span>`:''}
function finish(G,w){const c=G.ctx;if(c.finished)return;c.finished=1;c.finAt=performance.now();if(c.mode==='puzzle'){pzSolved(G);G.render();return}if(isPlayer(c))gEndGest(()=>w===2?'nod':w===-c.side?'cheer':'shake',[-c.side]);if(c.mode==='bot'&&c.gk)gUnsave(c.gk);if(botSide(c)&&Math.random()<.6){const id=S.game;setTimeout(()=>{if(S.game===id&&G.ctx===c)gRxShow(-c.side,5)},1400)}if(c.mode==='online'){if(!c.corr)gReport(G,w)}else if(isPlayer(c)&&w!==2&&c.mode!=='local'&&c.mode!=='learn'){const win=w===c.side;gameResult(c.gk||G.title,win).then(r=>{c.gres=r;if(G.ctx===c)G.render()});if(c.mode==='tour')tourResult(win)}G.render()}
A.play=t=>{const g=GAMES.find(x=>x.id===t.dataset.g);if(g.soon||!GAME[g.id]){toast(g.n+' მალე დაემატება');return}const sv=gSaved(g.id);startGame(g.id,null,sv);if(sv)toast('პარტია გაგრძელდა იქიდან, სადაც შეჩერდი')};
A.lobby=()=>{closeSheet();fsExit();navKill('game');if(typeof gAmbStop==='function')gAmbStop();const G=GAME[S.game];if(G&&G.ctx&&G.ctx.mode==='online'&&!G.ctx.finished&&!G.ctx.gone&&G.ctx.mid&&G.ctx.seq>=3){rpc('match_report',{p_gid:G.ctx.gid,p_res:-G.ctx.side}).catch(()=>{});toast('პარტია დატოვე. მოგება მეტოქეს ჩაეთვალა')}if(G){if(G.ctx&&G.ctx.gr)netLeave();G.ctx={mode:'dead',side:1,names:{},avs:{}};G.tk=(G.tk||0)+1}S.game=null;R.games()};
A.restart=()=>{const G=GAME[S.game];if(!G)return;closeSheet();gUnsave(S.game);G.resHide=0;G.resSnd=0;if(S.game==='joker'){G.start();G.render();return}const c=G.ctx||{},m=c.mode==='learn'?'learn':'bot';startGame(S.game,{mode:m,lvl:m==='learn'?1:undefined,names:c.names,avs:c.avs,tc:m==='bot'&&typeof gTcOf==='function'?gTcOf(S.game):undefined})};
const LIVEG=[{gt:'nardi',a:0,b:1},{gt:'chess',a:2,b:4},{gt:'shashi',a:3,b:5}];
A.watch=t=>{const g=LIVEG[+t.dataset.i],a=BOTN[g.a],b=BOTN[g.b];startGame(g.gt,{mode:'watch',names:{1:a[0]+' (ბოტი)','-1':b[0]+' (ბოტი)'},avs:{1:{n:a[0],h:a[1],cast:a[2]},'-1':{n:b[0],h:b[1],cast:b[2]}}})};

/* online: lobby presence + challenges, game rooms over broadcast */
const NET={lobby:null,peers:[],pending:null,inv:null,gr:null,state:null};
function netInit(){const ch=sb.channel('lobby',{config:{presence:{key:ME.id},broadcast:{self:false}}});
 ch.on('presence',{event:'sync'},()=>{const st=ch.presenceState();S.online=new Set(Object.keys(st));NET.peers=Object.entries(st).filter(([k])=>k!==ME.id).map(([k,arr])=>Object.assign({id:k},arr[arr.length-1]));if(S.tab==='games'&&!S.game&&!S.page){const ol=$('#onl');if(ol)ol.innerHTML=onlineHTML();gLobbyLive()}})
  .on('broadcast',{event:'chal'},({payload})=>onChal(payload)).on('broadcast',{event:'acc'},({payload})=>onAcc(payload)).on('broadcast',{event:'decl'},({payload})=>onDecl(payload))
  .subscribe(st=>{if(st==='SUBSCRIBED')netPresence()});NET.lobby=ch}
function netPresence(){if(!NET.lobby)return;if(ME.privacy&&ME.privacy.online===false){NET.lobby.untrack();return}NET.lobby.track(Object.assign({nm:ME.name,hu:ME.hue,av:ME.avatar_url||null,st:'idle',gt:null,g:null,vs:null},NET.state||{}))}
const lsendRaw=(ev,payload)=>NET.lobby&&NET.lobby.send({type:'broadcast',event:ev,payload:Object.assign({from:ME.id},payload)});
/* a challenge (not a cup match, whose players already agreed) goes only to someone this person may reach: an adult and a pupil under 18 who do not know each other do not play one to one */
const lsend=(ev,payload)=>{const to=payload&&payload.to;if(ev!=='chal'||payload.cup||!to)return lsendRaw(ev,payload);reachTalk([to]).then(s=>{if(s.has(to))lsendRaw(ev,payload);else{if(NET.pending&&NET.pending.to===to)NET.pending=null;toast(errMsg({message:'minor_protected'}))}})};
function onlineHTML(){const others=NET.peers.filter(p=>!BLOCKED.has(p.id)),off=ME.privacy?.online===false?'<p class="note" style="margin-bottom:8px">შენი ონლაინ სტატუსი დამალულია, ამიტომ სხვები ლობიში ვერ გხედავენ.</p>':'';
 if(!others.length)return off+`<div class="ohint"><p>ახლა სხვა ონლაინ არავინაა. მოიწვიე მეგობარი და როცა შემოვა, აქ გამოჩნდება.</p><button class="btn sm ghost" data-a="invite">${ic('share')}მოწვევა</button></div>`;
 return off+`<div class="olist">${others.slice(0,30).map(p=>{const g=GAMES.find(x=>x.id===p.gt);return `<div class="orow"><button data-a="user" data-u="${p.id}" aria-label="${esc(p.nm)}">${av(Object.assign({},prof(p.id),{name:p.nm,hue:p.hu,avatar_url:p.av}),40)}</button><div class="grow"><b>${esc(String(p.nm||'').slice(0,40))}${FRIENDS.has(p.id)?' · მეგობარი':''}</b><span class="sub">${p.st==='play'&&g?'თამაშობს: '+g.n+(p.vs?' · '+esc(String(p.vs).slice(0,40)):''):p.st==='watch'?'უყურებს პარტიას':'თავისუფალია'}</span></div>${p.st==='play'&&p.g?`<button class="btn sm ghost" data-a="netwatch" data-u="${p.id}">ყურება</button>`:`<button class="btn sm" data-a="netchal" data-u="${p.id}">გამოწვევა</button>`}</div>`}).join('')}</div>`}
const okGid=g=>/^g[a-z0-9]{4,14}$/.test(String(g));
A.netchal=t=>{const to=t.dataset.u;if(!S.online.has(to)){toast('ახლა ონლაინ არ არის. ითამაშე ბოტთან ან სცადე მოგვიანებით');return}sheet(head('რა ვითამაშოთ?')+`<div class="jchoice">${GAMES.filter(g=>g.net&&(typeof GAMES_ON==='undefined'||GAMES_ON.has(g.id))).map(g=>`<button data-a="netsend" data-u="${to}" data-g="${g.id}">${g.n}</button>`).join('')}</div>`,'short')};
A.challenge=A.netchal;
A.netsend=t=>{const gid='g'+Math.random().toString(36).slice(2,12),to=t.dataset.u,gt=t.dataset.g,tc=typeof gTcSet==='function'&&gTcSet(gt)!=='none'?gTcSet(gt):undefined;NET.pending={gid,gt,to,tc};closeSheet();lsend('chal',{to,gt,gid,nm:ME.name,tc});toast('გამოწვევა გაიგზავნა. ველოდებით პასუხს');setTimeout(()=>{if(NET.pending&&NET.pending.gid===gid){NET.pending=null;toast('პასუხი არ მოვიდა')}},45000)};
function onChal(d){if(!d||d.to!==ME.id)return;const g=GAMES.find(x=>x.id===d.gt&&x.net);if(!g||!okGid(d.gid))return;const pr=ME.privacy?.chal||'all';
 if(BLOCKED.has(d.from)||pr==='none'||(pr==='friends'&&!FRIENDS.has(d.from))){lsend('decl',{to:d.from,gid:d.gid});return}
 if(!d.cup&&!FRIENDS.has(d.from)&&!(RCH.get(d.from)&&RCH.get(d.from).v)){reachTalk([d.from]).then(s=>{if(s.has(d.from))onChal(d);else lsend('decl',{to:d.from,gid:d.gid})});return}
 const nm=String(d.nm||'მოთამაშე').slice(0,40),tc=typeof tcParse==='function'&&tcParse(d.tc)?d.tc:undefined;NET.inv={from:d.from,gid:d.gid,gt:d.gt,nm,tc};
 sheet(`<div class="match"><p class="eyebrow">გამოწვევა</p><h2 style="font-size:34px">${g.n}</h2><p><b>${esc(nm)}</b> გიწვევს თამაშში.${tc?` დრო: ${esc(tc.replace('+',' წუთი, +'))} წამი.`:''}</p><button class="btn" data-a="netacc">მიღება</button><button class="btn ghost" data-a="netdecl">უარი</button></div>`,'short')}
A.netacc=async()=>{const v=NET.inv;if(!v)return;closeSheet();NET.inv=null;lsend('acc',{to:v.from,gid:v.gid});try{await joinGame(v.gid,v.gt,-1,{nm:v.nm,id:v.from},v.from,false,{tc:v.tc})}catch(e){toast('დაკავშირება ვერ მოხერხდა')}};
A.netdecl=()=>{const v=NET.inv;closeSheet();NET.inv=null;if(v)lsend('decl',{to:v.from,gid:v.gid})};
function onAcc(d){const p=NET.pending;if(!d||d.to!==ME.id||!p||d.gid!==p.gid)return;NET.pending=null;if(S.openConv)closeSheet();const peer=NET.peers.find(x=>x.id===d.from);joinGame(p.gid,p.gt,1,{nm:String(peer?.nm||pname(d.from)).slice(0,40),hu:peer?.hu,id:d.from},d.from,false,{tc:p.tc}).catch(()=>toast('დაკავშირება ვერ მოხერხდა'))}
function onDecl(d){if(!d||d.to!==ME.id||!NET.pending||d.gid!==NET.pending.gid)return;NET.pending=null;toast('გამოწვევაზე უარი მიიღე')}
A.netwatch=t=>{const p=NET.peers.find(x=>x.id===t.dataset.u);if(!p||!okGid(p.g)||!GAMES.find(x=>x.id===p.gt&&x.net))return;joinGame(p.g,p.gt,1,{a:String(p.nm).slice(0,40),b:String(p.vs||'მოთამაშე').slice(0,40)},null,true).catch(()=>toast('ყურება ვერ დაიწყო'))};
async function joinGame(gid,gt,side,opp,oppId,watch,jo={}){netLeave();const G=GAME[gt];
 const names=watch?{1:opp.a,'-1':opp.b}:{[side]:ME.name,[-side]:opp.nm},avs=watch?{1:{n:opp.a,h:200},'-1':{n:opp.b,h:20}}:{[side]:'me',[-side]:oppId?Object.assign({},prof(oppId),{name:opp.nm}):{n:opp.nm,h:opp.hu}};
 const ch=sb.channel('game-'+gid,{config:{presence:{key:ME.id},broadcast:{self:false}}});
 const ctx={mode:watch?'netwatch':'online',side:watch?1:side,names,avs,gid,opp:oppId,seq:0,gk:gt,syncing:watch||side===-1,tc:typeof tcParse==='function'?tcParse(jo.tc):undefined,gr:{ch,emit:(ev,p)=>ch.send({type:'broadcast',event:ev,payload:p})}};clkInit(ctx);
 if(S.page)S.page=null;if(S.tab!=='games'){S.tab='games';if(typeof markTabs==='function')markTabs('games');else $$('.tab').forEach(b=>b.setAttribute('aria-current',String(b.dataset.tab==='games')));view.className='';$('#app').classList.remove('media');moveInd('games')}
 {const fresh=!S.game;S.game=gt;G.ctx=ctx;G.start();NET.gr=ctx.gr;if(fresh)navOpen('game')}
 ch.on('broadcast',{event:'rx'},({payload:d})=>{if(G.ctx!==ctx||!d||!GRX[+d.i]||Date.now()-(ctx.rxAt||0)<900)return;ctx.rxAt=Date.now();const s=+d.s;if(ctx.mode==='netwatch'?(s===1||s===-1):s===-ctx.side)gRxShow(s,+d.i)})
  .on('broadcast',{event:'rem'},({payload:d})=>{if(G.ctx!==ctx||!d||!okGid(d.gid)||!ctx.finished||ctx.mode!=='online')return;if(ctx.remSent){gRematch(G,ctx.remSent<d.gid?ctx.remSent:d.gid);return}ctx.remIn=d.gid;G.resHide=0;G.render();if(typeof gSnd==='function')gSnd('turn')})
  .on('broadcast',{event:'remok'},({payload:d})=>{if(G.ctx===ctx&&d&&d.gid===ctx.remSent)gRematch(G,d.gid)})
  .on('presence',{event:'sync'},()=>{if(G.ctx!==ctx)return;let n=0,lk=null;try{const st=ch.presenceState();for(const k in st){if((st[k]||[]).some(x=>x&&x.w))n++;if(oppId&&k===oppId){const e=(st[k]||[]).find(x=>x&&x.lk);if(e)lk=lkClean(e.lk)}}}catch(e){}
   const lkc=JSON.stringify(lk)!==JSON.stringify(ctx.olk||null);if(lk)ctx.olk=lk;if(n!==(ctx.wn||0)||lkc){ctx.wn=n;G.render()}});
 ch.on('broadcast',{event:'st'},({payload:d})=>{if(G.ctx!==ctx||!d||typeof d!=='object'||!(Number(d.seq)>ctx.seq)||!d.s)return;try{G.load(d.s);ctx.seq=Number(d.seq);ctx.syncing=false;
   if(ctx.clk){const k=ctx.clk,o=-ctx.side,ck=d.ck;if(ck&&typeof ck==='object'){if(Number(ck.n)>k.n)k.n=Number(ck.n);if(Number.isFinite(+ck[o]))k.t[o]=Math.max(0,Math.min(k.base*3,+ck[o]))}clkTurn(G);if(ck&&Number.isFinite(+ck[o]))k.t[o]=Math.max(0,Math.min(k.base*3,+ck[o]))}
   G.render();if(G.checkEnd)G.checkEnd()}catch(e){}})
  .on('broadcast',{event:'need'},()=>{if(G.ctx===ctx&&ctx.mode==='online'&&side===1)netSend()})
  .on('broadcast',{event:'cmt'},({payload:d})=>{if(G.ctx===ctx&&typeof gCmtShow==='function')gCmtShow(d)})
  .on('broadcast',{event:'bye'},({payload:d})=>{if(G.ctx===ctx&&d&&d.from===oppId){ctx.gone=1;ctx.bye=1;gGone(G,ctx,4000);G.render()}})
  .on('presence',{event:'leave'},({key})=>{if(G.ctx===ctx&&oppId&&key===oppId&&!ctx.finished){ctx.gone=1;gGone(G,ctx,60000);if(ctx.mode==='online')toast('მეტოქე გავიდა. თუ წუთში არ დაბრუნდება, მოგება შენ ჩაგეთვლება');G.render()}})
  .on('presence',{event:'join'},({key})=>{if(G.ctx===ctx&&oppId&&key===oppId&&ctx.gone&&!ctx.bye&&!ctx.finished){ctx.gone=0;clearTimeout(ctx.goneT);G.render()}})
  .subscribe(st=>{if(st!=='SUBSCRIBED')return;ch.track(watch?{w:1}:{w:0,lk:myLook()});if(!watch&&!ctx.met){ctx.met=1;gMeet(ctx)}if(watch||side===-1)ctx.gr.emit('need',{});else netSend()});
 NET.state={st:watch?'watch':'play',gt,g:gid,vs:watch?null:String(opp.nm).slice(0,40)};netPresence();view.scrollTop=0;G.render()}
function netSend(){const G=GAME[S.game];if(!G||!G.ctx||G.ctx.mode!=='online'||!G.ctx.gr)return;const c=G.ctx;clkTurn(G);c.seq++;const k=c.clk;c.gr.emit('st',Object.assign({seq:c.seq,s:G.snap()},k?{ck:{[c.side]:Math.round(k.t[c.side]),n:k.n}}:{}))}
function netLeave(){if(NET.gr){const g=NET.gr;NET.gr=null;try{g.emit('bye',{from:ME.id})}catch(e){}setTimeout(()=>sb.removeChannel(g.ch),400)}NET.state=null;netPresence()}

/* weekly tournament (nardi, 8 players, bots play the other seats) */
S.tour=store.get('tour',null);
const tName=x=>x==='me'?ME.name:BOTN[x][0];
const tourParts=k=>k===0?S.tour.pl:S.tour.r[k-1];
function tourRound(){for(let k=0;k<3;k++)if(S.tour.r[k].filter(v=>v!==null).length<tourParts(k).length/2)return k;return 3}
function tourMy(){if(!S.tour)return null;const k=tourRound();if(k>2)return null;const parts=tourParts(k),i=parts.indexOf('me');return i<0?null:{k,i,opp:parts[i^1]}}
function tourSim(k){const T=S.tour,parts=tourParts(k);for(let m=0;m<parts.length/2;m++)if(T.r[k][m]===null)T.r[k][m]=Math.random()<.5?parts[2*m]:parts[2*m+1]}
function tourResult(win){const my=tourMy();if(!my)return;const T=S.tour;T.r[my.k][my.i>>1]=win?'me':my.opp;tourSim(my.k);if(!win)for(let k=my.k+1;k<3;k++)tourSim(k);if(win&&my.k===2){toast('ჩემპიონი ხარ!');if(typeof gWinFx==='function')gWinFx(1)}store.set('tour',T)}
PG.tour={r(){const T=S.tour;let body;
 if(!T)body=`<section class="tourcard"><span class="tag" style="align-self:flex-start">კვირის ტურნირი</span><h3>ნარდის თასი</h3><p class="note">8 მოთამაშე, გამოთიშვის სისტემა: მეოთხედფინალი, ნახევარფინალი, ფინალი. ყოველი მოგება მონეტებს გმატებს.</p><button class="btn" data-a="tourreg" style="align-self:flex-start">რეგისტრაცია</button><p class="note">ამ ეტაპზე მეტოქეების მაგივრად ბოტები თამაშობენ. ცოცხალ მეგობართან თამაში ლობიდანაა შესაძლებელი.</p></section>`;
 else{const my=tourMy(),champ=T.r[2][0];const col=(k,title)=>{const parts=k===0?T.pl:T.r[k-1];let h=`<div class="bcol"><h4>${title}</h4>`;for(let m=0;m<4/2**k;m++){const a=parts[2*m],b=parts[2*m+1],w=T.r[k][m];h+=`<div class="bm">${[a,b].map(x=>`<div class="${x!=null&&w!=null?(x===w?'w':'l'):''}${x==='me'?' me':''}"><span>${x!=null&&x!=='me'&&BOTN[x]?castAv(BOTN[x][2],20):''}${x!=null?esc(tName(x)):'…'}</span>${x!=null&&w===x?'✓':''}</div>`).join('')}</div>`}return h+'</div>'};
  body=`<section class="tourcard"><h3>ნარდის თასი</h3>${champ!=null?`<p><b>${champ==='me'?'შენ მოიგე ტურნირი!':esc(tName(champ))+' გახდა ჩემპიონი.'}</b></p><button class="btn ghost" data-a="tourreset" style="align-self:flex-start">ახალი ტურნირი</button>`
  :my?`<p>შემდეგი მატჩი: <b>${esc(tName(my.opp))} (ბოტი)</b> · ${['მეოთხედფინალი','ნახევარფინალი','ფინალი'][my.k]}</p><button class="btn gold" data-a="tourplay" style="align-self:flex-start">მატჩის დაწყება</button>`
  :`<p>ამჯერად გამოეთიშე ტურნირს.</p><button class="btn ghost" data-a="tourreset" style="align-self:flex-start">ახალი ტურნირი</button>`}<div class="bwrap"><div class="bracket">${col(0,'მეოთხედფინალი')}${col(1,'ნახევარფინალი')}${col(2,'ფინალი')}</div></div></section>`}
 view.innerHTML=pgHead('ტურნირი')+`<div class="view-pad">${body}</div>`}};
A.tourreg=()=>{S.tour={pl:shuffle(['me',0,1,2,3,4,5,6]),r:[[null,null,null,null],[null,null],[null]]};store.set('tour',S.tour);rp();toast('დარეგისტრირდი')};
A.tourreset=()=>{S.tour=null;store.set('tour',null);rp()};
A.tourplay=()=>{const my=tourMy();if(!my)return;gToTab();const b=BOTN[my.opp];startGame('nardi',{mode:'tour',names:{1:ME.name,'-1':b[0]+' (ბოტი)'},avs:{1:'me','-1':{n:b[0],h:b[1],cast:b[2]}}})};

/* the lobby: a shelf of games (the last one played is the big poster), the cup, who is online, bot matches, top 10 */
const gPlaying=id=>NET.peers.filter(p=>p.st==='play'&&p.gt===id).length;
function gMeta(g){const n=gPlaying(g.id);return `<span class="gs-meta"><span>${g.pl} მოთამაშე, ${g.on?'ონლაინ':'ბოტებთან'}</span>${n?`<span class="on"><i></i>${n} თამაშობს</span>`:''}</span>`}
function gPic(g,big){const v=big?GLOOP(g.id):'';return v||`<img class="gs-pic" src="${GART(g.id,big?1000:600)}" srcset="${GART(g.id,600)} 600w, ${GART(g.id,1000)} 1000w" sizes="${big?'(min-width:600px) 528px, 100vw':'(min-width:600px) 258px, 50vw'}" alt="" decoding="async"${big?'':' loading="lazy"'}>`}
/* the egg game lives with the fast games now */
function gShelf(){const last=store.get('glast',null),BG=GAMES,f=BG.find(g=>g.id===last)||BG[0];
 return `<div class="gs-shelf"><button class="gs-post big" data-a="play" data-g="${f.id}" style="--ac:${f.ac}" aria-label="${f.n}. ${f.d}">${gPic(f,1)}${gSaved(f.id)?'<small class="gs-last">გააგრძელე პარტია</small>':last===f.id?'<small class="gs-last">ბოლოს ითამაშე</small>':''}<span class="gs-body"><b class="gs-name">${f.n}</b><span class="gs-desc">${f.d}</span><span class="gs-cta"><span class="btn gold">${ic('play')}ითამაშე</span>${gMeta(f)}</span></span></button>`
 +BG.filter(g=>g!==f).map(g=>`<button class="gs-post" data-a="play" data-g="${g.id}" style="--ac:${g.ac}" aria-label="${g.n}. ${g.d}">${gPic(g)}${gSaved(g.id)?'<small class="gs-last">გააგრძელე</small>':''}<span class="gs-body"><b class="gs-name">${g.n}</b>${gMeta(g)}</span></button>`).join('')+`</div>`}
function gLobbyLive(){const lv=$('#glive');if(lv){const n=gLiveList().length;lv.hidden=!n;if(n)lv.lastChild.innerHTML=gLiveHTML()}const o=$('#gonl');if(o){o.hidden=!S.online.size;o.lastChild.textContent=S.online.size+' ონლაინ'}$$('.gs-post[data-g]').forEach(b=>{const g=GAMES.find(x=>x.id===b.dataset.g),m=g&&b.querySelector('.gs-meta');if(m)m.outerHTML=gMeta(g)})}
R.games=()=>{if(S.game&&GAME[S.game])return GAME[S.game].render();g3Warm();
 const tour=S.tour?(tourMy()?'შენი შემდეგი მატჩი გელოდება':'ნახე, როგორ დასრულდა'):'კვირის ტურნირი 8 მოთამაშეზე. რეგისტრაცია უფასოა';
 view.innerHTML=`<div class="view-pad gs-page"><header class="gs-head"><h2>სამაგიდო თამაშები</h2><div class="gs-chips"><span class="live" id="gonl"${S.online.size?'':' hidden'}><i></i>${S.online.size} ონლაინ</span><span class="gs-rt" id="gmyr">${gMyRtHTML()}</span><button class="gs-lk" data-a="glook">${ic('user')}პერსონაჟი</button></div></header>
 ${gShelf()}
 ${pzCardHTML()}
 ${typeof gModesHTML==='function'?gModesHTML():''}
 <button class="gs-tour" data-a="page" data-p="tour"><span class="gs-medal">${ic('trophy')}</span><span class="grow"><b>ნარდის თასი</b><small>${tour}</small></span><span class="gs-chev">${ic('back')}</span></button>
 <section><h3 class="sec">ონლაინ ახლა</h3><div id="onl">${onlineHTML()}</div></section>
 <section id="glive"${gLiveList().length?'':' hidden'}><h3 class="sec">ახლა თამაშობენ</h3><div class="livegames">${gLiveHTML()}</div></section>
 <section><h3 class="sec">ბოტების პარტიები</h3><div class="livegames">${LIVEG.map((g,i)=>{const G=GAMES.find(x=>x.id===g.gt),A1=BOTN[g.a],B1=BOTN[g.b];return `<button class="lgcard" data-a="watch" data-i="${i}" style="--ac:${G.ac}"><span class="gs-mini"><img src="${GART(g.gt,600)}" alt="" loading="lazy" decoding="async"><em>${G.n}</em></span><span class="vsn"><span class="gs-avs">${avAny({n:A1[0],h:A1[1],cast:A1[2]},24)}${avAny({n:B1[0],h:B1[1],cast:B1[2]},24)}</span>${A1[0]} და ${B1[0]}</span><small>უყურე, როგორ თამაშობენ</small></button>`}).join('')}</div></section>
 <section class="gs-lbs"><h3 class="sec">რეიტინგი</h3><div id="lbc">${gLbCtl()}</div><div id="lb" class="gs-lb">${skel(2)}</div></section></div>`;
 gLbLoad();gMyRtLoad();if(Date.now()-(gMyRtLoad.st||0)>6e4){gMyRtLoad.st=Date.now();rpc('match_settle_mine').then(n=>{if(n)gMyRtLoad()}).catch(()=>{})}};

/* ---------- 3D boards, fullscreen, the game menu ----------
   the 3D code loads only when a game opens. without WebGL, or when the person picks the flat board, everything stays flat.
   the game screen always covers the app; the browser's own fullscreen is asked for too, where the browser allows it */
const G3W={p:null,ready:false,fail:false};
const g3Pref=()=>{const v=store.get('g3d',null);return v===null?!ECO():!!v};
const g3Can=()=>!G3W.fail&&!!window.WebGLRenderingContext;
/* the joker's table is the app's picture, never 3D */
const g3Want=()=>!((S.game==='joker'||S.game==='nardi')&&S.tab==='games'||S.page&&S.page.id==='jktable')&&g3Pref()&&g3Can();
function g3On(){if(!g3Want())return false;if(G3W.ready)return true;g3Load();return false}
/* while the games list is open, the 3D engine is fetched and its programs compiled when the phone has nothing else to do,
   so the first game opens without that wait */
function g3Warm(){if(G3W.p||G3W.warmT||!g3Want()||(typeof ECO==='function'&&ECO()))return;G3W.warmT=setTimeout(()=>{G3W.warmT=0;if(S.tab!=='games'||S.game||G3W.p)return;
 const go=()=>{if(S.tab==='games'&&!G3W.p)g3Load()};if(window.requestIdleCallback)window.requestIdleCallback(go,{timeout:5000});else go()},1500)}
function g3Load(){if(G3W.p)return G3W.p;const v=(($('script[src*="/js/core.js"]')||{}).src||'').split('v=')[1]||'';
 const one=f=>new Promise((res,rej)=>{const s=document.createElement('script');s.src=`/js/${f}.js${v?'?v='+v:''}`;s.onload=res;s.onerror=rej;document.head.appendChild(s)});
 G3W.p=one('g3d').then(()=>one('g3d-art')).then(()=>one('g3d-games')).then(()=>one('g3d-casino')).then(()=>{G3W.ready=typeof g3Init==='function'&&g3Init();if(!G3W.ready)G3W.fail=true;g3Redraw()},()=>{G3W.fail=true;G3W.p=null;g3Redraw()});return G3W.p}
function g3Redraw(){const on=g3Want();$$('[data-a="g3tog"]').forEach(b=>{b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))});
 if(S.page){if(S.page.id==='jktable'&&typeof joDraw==='function')joDraw();if(S.page.id==='dmtable'&&typeof dmoDraw==='function')dmoDraw();if(S.page.id==='lotable'&&typeof lotDraw==='function')lotDraw();return}const G=S.tab==='games'&&GAME[S.game];if(G)G.render()}
const g3Rv=()=>`<button class="g3rv" data-a="g3reset" aria-label="ხედის აღდგენა">${ic('turn')}</button>`;
const g3Board=(id,dom)=>g3Want()?`<div class="g3 g3-${id}${G3W.ready?'':' loading'}"><div class="g3sr">${dom}</div>${g3Rv()}${G3W.ready?'':'<span class="g3load" aria-hidden="true"></span>'}</div>`:dom;
function g3After(id){if(g3On()&&typeof g3Show==='function')g3Show(id)}
function g3Intro(id){if(typeof G3D!=='undefined')G3D.intro=id;else G3W.intro=id}
/* the browser's own fullscreen; where it is missing (iPhone) the game still covers the whole app */
const GFS={native:false};
function fsEnter(){const d=document.documentElement;if(!store.get('gfs',true)||document.fullscreenElement||!d.requestFullscreen)return;
 try{d.requestFullscreen({navigationUI:'hide'}).then(()=>{GFS.native=true;fsSync()},()=>{})}catch(e){}}
function fsExit(){const was=GFS.native;GFS.native=false;try{if(was&&document.fullscreenElement)document.exitFullscreen().catch(()=>{})}catch(e){}}
function fsSync(){const on=!!document.fullscreenElement;$$('[data-a="gfull"]').forEach(b=>{b.setAttribute('aria-pressed',String(on));const s=b.querySelector('.sw');if(s)s.classList.toggle('on',on);else b.innerHTML=ic(on?'unfull':'full')})}
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)GFS.native=false;fsSync();setTimeout(()=>{if(typeof G3D!=='undefined'&&G3D.sc)g3Need()},60)});
{const sm=stopMedia;stopMedia=function(){sm();if(GFS.native&&S.game)fsExit()}}
A.gfull=()=>{if(document.fullscreenElement){store.set('gfs',false);fsExit();GFS.native=false;try{document.exitFullscreen().catch(()=>{})}catch(e){}}else{store.set('gfs',true);fsEnter()}};
A.g3tog=t=>{const on=!g3Want();store.set('g3d',on);if(on&&!g3Can()){toast('ამ მოწყობილობაზე 3D დაფა ვერ ჩაირთო');return}const b=t&&t.closest&&t.closest('button'),s=b&&b.querySelector('.sw');if(s)s.classList.toggle('on',on);else toast(on?'3D დაფა':'ბრტყელი დაფა');g3Redraw()};
const gTools=()=>{const on=g3Want(),fs=!!document.fullscreenElement,rx=S.page&&['jktable','dmtable','lotable'].includes(S.page.id)||gRxCan(),flat=gCur()==='loto';const wc=!S.page&&S.game&&GAME[S.game]&&GAME[S.game].ctx&&GAME[S.game].ctx.mode==='netwatch';return `${rx?`<button class="ibtn grxb" data-a="grx" aria-label="რეაქცია">${ic('smile')}</button>`:''}${wc?`<button class="ibtn" data-a="gcmt" aria-label="კომენტარი">${ic('comment')}</button>`:''}${flat?'':`<button class="ibtn g3tg${on?' on':''}" data-a="g3tog" aria-pressed="${on}" aria-label="3D დაფა">${ic('cube')}</button>`}<button class="ibtn" data-a="gfull" aria-pressed="${fs}" aria-label="სრული ეკრანი">${ic(fs?'unfull':'full')}</button><button class="ibtn" data-a="gmenu" aria-label="მენიუ">${ic('more')}</button>`};
/* the game menu: board, screen, sound, rules, a new game, resign, leave */
const GRULES={
 loto:'ტომარაში 90 კასრია, 1-დან 90-მდე. ყოველ ბილეთზე სამი ხაზია, თითოში ხუთი რიცხვი. წამყვანი თითო კასრს ამოიღებს და რიცხვს იტყვის; თუ შენს ბილეთზეა, შეეხე და მოინიშნება (მონიშვნა მხოლოდ ამოსულ რიცხვზეა შესაძლებელი). ვინც პირველი შეავსებს ერთ ხაზს, ან გრძელ თამაშში მთელ ბილეთს, დააჭერს „ლოტო!“ და იგებს. „თავისით მონიშვნა“ რიცხვებს თვითონ აღნიშნავს და ლოტოსაც თვითონ იძახის.',
 egg:'აღდგომის ძველი თამაში. კალათიდან კვერცხს ირჩევ: დააკაკუნე და მოუსმინე, მაღალი, წკრიალა ხმა მაგარ ნაჭუჭზე მეტყველებს. ჯერ წვერს წვერს ურტყამთ, მერე ძირს ძირს. მომრტყმელი ისრის შუაში გაჩერებით ურტყამს, მეორე რგოლის დროზე დაჭერით მაგრად იჭერს. ვისი კვერცხიც ორივე მხრიდან გატყდება, წააგებს, და კვერცხი მოგებულს რჩება. თუ ორივეს თითო მხარე გაუტყდა, მთელი მხარეები ერთხელ კიდევ შეხვდება.',
 durak:'36 კარტი, ექვს-ექვსი თითოს. დასტის ბოლო კარტი კოზირს აჩვენებს და დასტის ძირში დევს. პირველს ის იწყებს, ვისაც ყველაზე დაბალი კოზირი აქვს. მომგერიებელმა ყოველი კარტი უნდა გადაფაროს იმავე ფრის უფრო მაღალით ან კოზირით (კოზირს მხოლოდ უფრო მაღალი კოზირი ფარავს); თუ ვერ ან არ უნდა, მაგიდიდან ყველაფერს აიღებს. მომგერიებლის გარდა ყველას შეუძლია მიუმატოს მაგიდაზე უკვე არსებული ღირსების კარტი, ექვსამდე და არა იმაზე მეტი, რამდენიც მომგერიებელს ჰქონდა. აღებისასაც შეიძლება მიმატება. გადაფარული კარტები ბიტაში მიდის და შემდეგს მომგერიებელი იწყებს; აღებისას რიგი მის შემდეგ მჯდომზე გადადის. ყველა ექვსამდე ავსებს: ჯერ თავდამსხმელი, მომგერიებელი ბოლოს. დასტის გათავების შემდეგ ვინც კარტებს გაათავებს, გამოდის; ბოლოს კარტით დარჩენილი დურაკია.',
 bura:'ორ კაცზე, 36 კარტი, სამ-სამი თითოს; შემდეგი კარტი კოზირია და დასტის ძირში დევს. ძალით: ტუზი, ათიანი, მეფე, ქალი, ვალეტი, 9, 8, 7, 6. ქულა: ტუზი 11, ათიანი 10, მეფე 4, ქალი 3, ვალეტი 2, სულ 120. სვლაზე ერთი ფრის 1, 2 ან 3 კარტი ჩამოდის, მეორე იმდენივეთი პასუხობს: თუ თითოეულს გადაფარავს (იმავე ფრის უფრო მაღალით ან კოზირით), ხელს ის წაიღებს, თუ არა, ჩამომსვლელი. მერე ორივე სამამდე ავსებს, წამღები პირველი, და ის იწყებს. ვინც წაღებულში 31 ქულას დააგროვებს, თავის სვლაზე ამბობს „31 მაქვს“ და დარიგება მისია; თუ შეცდა, დარიგება მეტოქეს რჩება. სამი კოზირი ერთად ჩამოსვლისას ბურაა და დარიგებას მაშინვე იგებს. კარტის გათავებისას მეტი ქულა იგებს, 60:60 ფრეა. დარიგება 1 ქულაა, ბურა ან მშრალად მოგება (მეტოქეს ქულა არ აქვს) 2. მატჩი 5 ქულამდეა (იცვლება „თამაშის სახეში“).',
 chess:'კლასიკური ჭადრაკი. მეფეს ქიშიდან უნდა გაიყვანო; როქი შესაძლებელია, თუ მეფე და ეტლი ჯერ არ დაძრულან და გზა ცარიელი და დაუცველია. გავლით აღება მხოლოდ მომდევნო სვლაზეა. ბოლო ხაზამდე მისული პაიკი შენს არჩეულ ფიგურად იქცევა. მატი იგებს. ფრეა პატი, სამჯერ განმეორებული პოზიცია, 50 სვლა აყვანისა და პაიკის სვლის გარეშე და მატისთვის არასაკმარისი ფიგურები. ფიგურის გადასატანად შეეხე მას და შემდეგ უჯრას, ან უბრალოდ გადაათრიე.',
 shashi:'რუსული შაში. ქვა წინ, დიაგონალზე დადის, ჭრა კი წინაც შეუძლია და უკანაც. ჭრა სავალდებულოა და ზედიზედ გრძელდება; მოჭრილი ქვები სვლის ბოლოს იხსნება და ერთ ქვას ორჯერ ვერ მოჭრი. ბოლო ხაზამდე მისული ქვა დამა ხდება და, თუ ჭრა გრძელდება, უკვე დამასავით აგრძელებს. დამა მთელ დიაგონალზე დადის და მოჭრის შემდეგ იქ უნდა დაჯდეს, საიდანაც ჭრას გააგრძელებს. იგებს ის, ვინც მეტოქეს ქვებს მოუჭრის ან სვლას წაართმევს. ფრეა სამჯერადი გამეორება, 15 სვლა მხოლოდ დამებით და სამი დამა ერთის წინააღმდეგ 15 სვლაში.',
 nardi:'ტავლა. პირველ სვლას კამათლის გაგორებით ირჩევენ: ვისაც მეტი მოუვა, ის იწყებს და ორივე რიცხვს თამაშობს. ქვები 24-დან 1-ისკენ მოძრაობს. ორივე კამათლის გამოყენება სავალდებულოა; თუ მხოლოდ ერთი გამოდის, უფრო დიდი უნდა ითამაშო. წყვილი ოთხ სვლას იძლევა. ორი ან მეტი ქვა პუნქტს კეტავს, მარტოხელა ქვა იჭრება და ზარზე გადადის, ზარიდან კი ჯერ უნდა შემოიყვანო. როცა ყველა ქვა სახლშია, იწყებ გატანას. ვინც პირველი გაიტანს 15 ქვას, იგებს; თუ მეტოქეს ერთიც არ გაუტანია, მარსია (ორმაგი), თუ ქვა ზარზე ან შენს სახლშიც უდგას, კოქსი (სამმაგი).',
 domino:'ოთხი მოთამაშე, ორ-ორი გუნდში: შენ და პირისპირ მჯდომი, გვერდებზე მსხდომი ორის წინააღმდეგ. თითოეულს 7 ქვა აქვს, საბაზრო არ არის. პირველ ხელს ის იწყებს, ვისაც ექვს-ექვსი აქვს, შემდეგ ხელებს წინა ხელის გამარჯვებული. ქვა ერთ-ერთ ღია ბოლოს უნდა მიუდო; თუ შესაფერისი არ გაქვს, პასობ. გუნდი, რომლის მოთამაშეც პირველი დაცლის ხელს, იღებს მეტოქეების ქვებზე დარჩენილ ქულებს. თუ თამაში ჩაიკეტა, იგებს გუნდი, რომელსაც ნაკლები ქულა დარჩა. თამაში 101 ქულამდეა. ქვა შეგიძლია მაგიდაზე გადაათრიო.'};
const gCur=()=>S.page&&S.page.id==='jktable'?'joker':S.page&&S.page.id==='dmtable'?'domino':S.page&&S.page.id==='lotable'?'loto':S.game;
A.gmenu=()=>{const id=gCur(),G=GAME[id],c=G&&G.ctx,sw=on=>`<i class="sw${on?' on':''}" aria-hidden="true"></i>`,rules=id==='joker'?JK_RULES:GRULES[id]||'';
 navMark('gmenu',()=>A.gmenu());
 sheet(head('თამაში')+`<div class="gmenu">
  ${id==='loto'?`<button data-a="lotosay" aria-pressed="${lotoSayOn()}">${ic('mic')}<span>რიცხვების გახმოვანება</span>${sw(lotoSayOn())}</button>`:''}${`<button data-a="g3tog" aria-pressed="${g3Want()}">${ic('cube')}<span>3D დაფა</span>${sw(g3Want())}</button>`}
  ${id==='joker'&&JK.lastT&&JK.phase==='play'?`<button data-a="jlast">${ic('cards')}<span>ბოლო ხელი</span><small class="gmv">ან შეეხე გროვას</small></button>`:''}${S.page&&S.page.id==='jktable'&&typeof JO!=='undefined'&&JO.lastT&&JO.st&&JO.st.phase==='play'?`<button data-a="jkolast">${ic('cards')}<span>ბოლო ხელი</span><small class="gmv">ან შეეხე გროვას</small></button>`:''}
  <button data-a="gfull" aria-pressed="${!!document.fullscreenElement}">${ic('full')}<span>სრული ეკრანი</span>${sw(!!document.fullscreenElement)}</button>
  <button data-a="gsnd" aria-pressed="${GS.on}">${ic('mic')}<span>ხმა და ვიბრაცია</span>${sw(GS.on)}</button>
  ${g3Want()?`<button data-a="genvm">${ic('tree')}<span>მაგიდა და გარემო</span><small class="gmv">გრაფიკა, სტილი, ამინდი…</small></button>`:''}
  ${c&&c.mode==='bot'&&!S.page?`<button data-a="gbot">${ic('user')}<span>ბოტის დონე</span><small class="gmv">${BLV[bLvl(id)].n}</small></button>`:''}
  ${castEdit(id)?`<button data-a="gcast">${ic('users')}<span>მოთამაშეები</span><small class="gmv">${castSeatsOf(id).map(p=>esc(castBy(TCAST[p]).n)).join(', ')}</small></button>`:''}
  ${['joker','durak','bura'].includes(id)?`<button data-a="gc4" aria-pressed="${c4On()}">${ic('cards')}<span>ოთხფერიანი დასტა</span>${sw(c4On())}</button>`:''}
  ${id==='joker'&&typeof JKSORTN!=='undefined'?`<button data-a="jksortm">${ic('cards')}<span>კარტების დალაგება</span><small class="gmv">${JKSORTN[jSortSet()]}</small></button><button data-a="jkauto1" aria-pressed="${jAuto1On()}">${ic('play')}<span>ერთადერთი სვლა თავისით</span>${sw(jAuto1On())}</button>`:''}
  ${id==='joker'&&!S.page&&JK.rev?`<button data-a="jrev">${ic('cards')}<span>წინა ხელის მიმოხილვა</span></button>`:''}${id==='joker'&&S.page&&S.page.id==='jktable'&&typeof JO!=='undefined'&&JO.rev?`<button data-a="jkorev">${ic('cards')}<span>წინა ხელის მიმოხილვა</span></button>`:''}
  ${id==='joker'&&typeof jkStat!=='undefined'?`<button data-a="jstat">${ic('chart')}<span>ჯოკერის სტატისტიკა</span></button>`:''}
  ${id==='bura'?`<button data-a="bupts" aria-pressed="${buShowPts()}">${ic('chart')}<span>ჩემი ქულის ჩვენება</span>${sw(buShowPts())}</button>`:''}
  ${id==='joker'&&c&&c.mode==='bot'&&!S.page?`<button data-a="ghint" aria-pressed="${jHintOn()}">${ic('help')}<span>ნათქვამის რჩევა</span>${sw(jHintOn())}</button>`:''}
  ${!S.page&&c&&['bot','local','learn'].includes(c.mode)&&(id!=='chess'||true)?`<button data-a="gvar">${ic('dice')}<span>თამაშის სახე და დრო</span></button>`:''}
  ${id==='nardi'&&c&&['bot','local','learn'].includes(c.mode)?`<button data-a="ghint2" aria-pressed="${gHintOn()}">${ic('help')}<span>რჩევები და შეცდომები</span>${sw(gHintOn())}</button>`:''}
  ${id==='nardi'?`<button data-a="gshaket" aria-pressed="${gShakeOn()}">${ic('dice')}<span>შერხევით გაგორება</span>${sw(gShakeOn())}</button>`:''}
  ${typeof gLiveCan==='function'&&gLiveCan()?`<button data-a="glivet" aria-pressed="${GLV.on}">${ic('live')}<span>ლაივი: მეგობრები უყურებენ</span>${sw(GLV.on)}</button>`:''}
  ${c&&(GLV.on&&c===GLV.ctx||c.mode==='online'&&!c.corr&&c.wn)?`<button data-a="gcmt">${ic('comment')}<span>კომენტარი მაყურებლებს</span></button>`:''}
  <button data-a="gsayt" aria-pressed="${gSayOn()}">${ic('comment')}<span>საუბარი მაგიდასთან</span>${sw(gSayOn())}</button>
  <button data-a="gbigt" aria-pressed="${gBigOn()}">${ic('search')}<span>დიდი ღილაკები და ასოები</span>${sw(gBigOn())}</button>
  ${typeof gHcOn==='function'?`<button data-a="ghct" aria-pressed="${gHcOn()}">${ic('eye')}<span>კონტრასტული ფერები</span>${sw(gHcOn())}</button><button data-a="gspkt" aria-pressed="${gSpkOn()}">${ic('mic')}<span>სვლების გახმოვანება</span>${sw(gSpkOn())}</button>`:''}
  ${rules?'<button data-a="grules">'+ic('book')+'<span>წესები</span></button>':''}
  ${c&&c.mode==='bot'&&!S.page?'<button data-a="restart">'+ic('turn')+'<span>ახალი პარტია</span></button>':''}
  ${G&&G.resign&&canResign(G)&&!S.page?'<button data-a="gresign">'+ic('flag')+'<span>დანებება</span></button>':''}
  <button data-a="${S.page?'back':'lobby'}">${ic('back')}<span>${S.page?'მაგიდიდან გასვლა':'ლობიში გასვლა'}</span></button></div>`,'short')};
/* the table and what is around it, in a sheet of its own so the game menu stays short; back returns to it */
A.genvm=()=>{const id=gCur(),sw=on=>`<i class="sw${on?' on':''}" aria-hidden="true"></i>`;if(!g3Want()){A.gmenu();return}
 navMark('genvm',()=>A.genvm());
 sheet(head('მაგიდა და გარემო')+`<div class="gmenu">
  ${g3Want()?`<button data-a="gambt" aria-pressed="${GAMB.on}">${ic('tree')}<span>ფონური ხმა</span>${sw(GAMB.on)}</button>`:''}
  ${g3Want()?`<button data-a="gqual">${ic('gear')}<span>გრაფიკა</span><small class="gmv">${GQN[gqSet()]}${gqSet()==='auto'?', '+GQN[gqLevel()].toLowerCase():''}</small></button>`:''}
  ${g3Want()&&GSTY[id]?`<button data-a="gsty">${ic('star')}<span>სტილი</span><small class="gmv">${GSTY[id].find(x=>x[0]===gStyle(id))[1]}</small></button>`:''}
  ${g3Want()?`<button data-a="genv">${ic('clock')}<span>დღე თუ საღამო</span><small class="gmv">${GEN[genvSet()]}</small></button>`:''}
  ${g3Want()&&['joker','durak','bura','loto'].includes(id)?`<button data-a="jkroom">${ic('home')}<span>ოთახი</span><small class="gmv">${JKROOMN[jkRoomSet()]}</small></button><button data-a="gcam">${ic('eye')}<span>კამერა</span><small class="gmv">${GLOOKN[gLookSet2()]}</small></button>`:''}
  ${g3Want()&&(id==='domino'||S.page&&S.page.id==='dmtable')?`<button data-a="dmroom">${ic('home')}<span>ოთახი</span><small class="gmv">${DMROOMN[dmRoomSet()]}</small></button><button data-a="gcam">${ic('eye')}<span>კამერა</span><small class="gmv">${GLOOKN[gLookSet2()]}</small></button>`:''}
  ${g3Want()&&['chess','shashi','nardi'].includes(id)?`<button data-a="gppl" aria-pressed="${gPplOn()}">${ic('users')}<span>მეტოქე მაგიდასთან</span>${sw(gPplOn())}</button>`:''}
  ${g3Want()&&CASTP.includes(id)?`<button data-a="gcaststy2" aria-pressed="${store.get('gcast','pic')!=='3d'}">${ic('user')}<span>ნახატი პერსონაჟები</span>${sw(store.get('gcast','pic')!=='3d')}</button>`:''}
  ${g3Want()&&['chess','shashi','nardi','domino'].includes(id)?`<button data-a="ghands" aria-pressed="${gHandsOn()}">${ic('user')}<span>ჩემი ხელები</span>${sw(gHandsOn())}</button>`:''}
  ${g3Want()&&['shashi','nardi','domino'].includes(id)?`<button data-a="gwx">${ic('drop')}<span>ამინდი</span><small class="gmv">${GWX[gwxSet()]}</small></button>`:''}
  ${g3Want()&&['chess','shashi','nardi'].includes(id)&&typeof GPLACE!=='undefined'?`<button data-a="gplace">${ic('map')}<span>ადგილი</span><small class="gmv">${GPLACE[gPlaceOf(id)].n}</small></button>`:''}
  </div>`,'short')};
/* graphics quality: automatic by default (steps down by itself when frames come slowly), or chosen by hand */
const GQN={auto:'ავტომატური',high:'მაღალი',mid:'საშუალო',low:'დაბალი'};
const gqSet=()=>{const v=store.get('gq','auto');return GQN[v]?v:'auto'};
const gqLevel=()=>{const s=gqSet();if(s!=='auto')return s;const a=store.get('gqa',null);if(a&&GQN[a]&&a!=='auto')return a;const m=navigator.deviceMemory||8,c=navigator.hardwareConcurrency||8;return m<=3||c<=4?'mid':'high'};
A.gqual=()=>{const cur=gqSet();sheet(head('გრაფიკა')+`<div class="gmenu">${['auto','high','mid','low'].map(k=>`<button data-a="gqset" data-v="${k}"${k===cur?' aria-pressed="true"':''}>${ic(k===cur?'check':'cube')}<span><b>${GQN[k]}</b><br><small class="muted">${{auto:'თავისით ირჩევს შენი ტელეფონის მიხედვით',high:'ყველაზე ლამაზი: ჩრდილები, ანარეკლი, მკვეთრი სურათი',mid:'ჩრდილებით, ანარეკლის გარეშე',low:'ყველაზე მსუბუქი, სუსტი ტელეფონისთვის'}[k]}</small></span></button>`).join('')}</div>`,'short')};
A.gqset=t=>{store.set('gq',t.dataset.v);if(t.dataset.v==='auto')store.set('gqa',null);closeSheet();if(typeof g3Need==='function'){try{G3D.qSeen=null}catch(e){}g3Need()}};
A.grules=()=>{const id=gCur(),rules=id==='joker'?JK_RULES:GRULES[id]||'';sheet(head('წესები')+`<div class="ph-body"><p class="grules">${rules}</p></div>`,'short')};

/* ---------- at the table: reactions, a rematch, sharing a win ---------- */
/* a quick word to the table. it pops up over the player's plate; where the players sit at a 3D table, the character makes the gesture too */
const GRX=[['👏','ბრავო!','nod'],['😂','ჰა-ჰა','laugh'],['😮','ვაა!','wow'],['🎉','ყოჩაღ!','cheer'],['😤','ეჰ…','shake'],['🤝','კარგი თამაში','nod']];
const gRxCan=()=>{if(S.page&&S.page.id==='jktable')return JO.seat>=0&&!!JO.st;if(S.page&&S.page.id==='dmtable')return DMO.seat>=0&&!!DMO.st;if(S.page&&S.page.id==='lotable')return LOT.seat>=0&&!!LOT.st;const G=GAME[S.game],c=G&&G.ctx;return !!c&&isPlayer(c)&&!c.finished&&c.mode!=='puzzle'&&c.mode!=='local'};
A.grx=()=>{if(!gRxCan()){toast(S.page?'რეაქცია მაგიდასთან მსხდომებს შეუძლიათ':'პარტია დასრულდა');return}
 sheet(head('რეაქცია')+`<div class="grx">${GRX.map((r,i)=>`<button data-a="grxs" data-i="${i}"><span aria-hidden="true">${r[0]}</span><small>${r[1]}</small></button>`).join('')}</div>`,'short')};
A.grxs=t=>{const i=+t.dataset.i;closeSheet();if(!GRX[i]||Date.now()-(A.grxs.t||0)<1500)return;A.grxs.t=Date.now();gRxShow('me',i);
 if(S.page&&S.page.id==='jktable'){try{if(JO.ch)JO.ch.send({type:'broadcast',event:'rx',payload:{i,seat:JO.seat}})}catch(e){}return}
 if(S.page&&S.page.id==='dmtable'){try{if(DMO.ch)DMO.ch.send({type:'broadcast',event:'rx',payload:{i,seat:DMO.seat}})}catch(e){}return}
 if(S.page&&S.page.id==='lotable'){try{if(LOT.ch)LOT.ch.send({type:'broadcast',event:'rx',payload:{i,seat:LOT.seat}})}catch(e){}return}
 const G=GAME[S.game],c=G&&G.ctx;if(!c)return;if(c.mode==='online'&&c.gr){c.gr.emit('rx',{i,s:c.side});return}
 if(botSide(c))gRxBots(S.game,i)};
/* who: 'me', a side (1 or -1) in a game of two, or a seat counted from me ('r1' left, 'r2' across, 'r3' right) */
function gRxEl(who){const v=S.page&&S.page.id==='jktable'?$('#jko'):S.page&&S.page.id==='dmtable'?$('#dmo'):S.page&&S.page.id==='lotable'?$('#lot'):view;if(!v)return null;
 if(who==='me')return $('.ghud.bot .pl.me',v)||$('.pl.me',v);if(typeof who==='number')return $$(`.pl[data-side="${who}"]`,v).find(e=>e.offsetParent)||null;
 return $('.seat.'+({r1:'left',r2:'top',r3:'right'}[who]||'top'),v)}
function gRxShow(who,i){const r=GRX[i];if(!r)return;const el=gRxEl(who);let L=$('#rxl');if(!L){L=document.createElement('div');L.id='rxl';L.setAttribute('aria-live','polite');document.body.appendChild(L)}
 const b=document.createElement('div'),W=innerWidth,rc=el&&el.isConnected?el.getBoundingClientRect():{left:W/2-40,right:W/2+40,top:innerHeight/2,bottom:innerHeight/2},cx=Math.max(90,Math.min(W-90,(rc.left+rc.right)/2)),up=rc.top>130;
 b.className='rxb '+(up?'up':'dn');b.innerHTML=`<span aria-hidden="true">${r[0]}</span><b>${r[1]}</b>`;b.style.left=cx+'px';b.style.top=(up?rc.top-8:rc.bottom+8)+'px';L.appendChild(b);setTimeout(()=>b.remove(),2700);
 if(typeof g3Gest==='function')try{g3Gest(who,r[2])}catch(e){}if(typeof gSnd==='function')gSnd('tap',.6)}
/* the computer's players answer: a toast is answered by the whole table, a handshake with a handshake, the rest now and then */
function gRxBots(id,i){const at=(who,j,ms)=>{const tk=GAME[id]&&GAME[id].tk;setTimeout(()=>{if(S.game===id&&!S.page&&GAME[id].tk===tk)gRxShow(who,j)},ms)},one=()=>'r'+(1+Math.floor(Math.random()*3));
 if(id==='joker'||id==='domino'){if(i===3){[1,2,3].forEach((r,n)=>at('r'+r,3,700+n*420));return}if(i===5){at(one(),5,900);return}if(Math.random()<.5)at(one(),Math.random()<.5?0:1,900);return}
 const o=-GAME[id].ctx.side;if(i===3||i===5){at(o,i,900);return}if(Math.random()<.45)at(o,Math.floor(Math.random()*3),900)}
/* a rematch with the same person: a new room, colours swapped. if both ask at once, both go to the same new room */
A.grem=()=>{const G=GAME[S.game],c=G&&G.ctx;if(!c||c.mode!=='online'||!c.gr||c.gone||!c.finished)return;
 if(c.remIn){c.gr.emit('remok',{gid:c.remIn});gRematch(G,c.remIn);return}if(c.remSent)return;
 const gid='g'+Math.random().toString(36).slice(2,12);c.remSent=gid;c.gr.emit('rem',{gid});G.render()};
function gRematch(G,gid){const c=G.ctx;if(c.remGo)return;c.remGo=1;G.resHide=0;G.resSnd=0;joinGame(gid,S.game,-c.side,{nm:c.names[-c.side],id:c.opp},c.opp,false).catch(()=>toast('დაკავშირება ვერ მოხერხდა'))}
function gRemHTML(c){if(c.mode!=='online'||c.gone)return '';if(c.remIn)return `<p class="gendr">${ic('turn')}<span><b>${esc(c.names[-c.side])}</b> რევანშს გთავაზობს</span></p>`;if(c.remSent)return `<p class="gendr">${ic('clock')}<span>რევანში შესთავაზე. ველოდებით პასუხს…</span></p>`;return ''}
/* share a win to the feed: a picture of the game with the result, and a line of text you can change */
const gIn=n=>(n.endsWith('ი')?n.slice(0,-1):n)+'ში';
async function gWinPic(id,title,sub){const S2=1080,cv=document.createElement('canvas');cv.width=cv.height=S2;const x=cv.getContext('2d'),FS='"Noto Sans Georgian","DejaVu Sans",system-ui,sans-serif';
 try{const im=await loadImg(GART(id,1000));const k=Math.max(S2/im.width,S2/im.height);x.drawImage(im,(S2-im.width*k)/2,(S2-im.height*k)/2,im.width*k,im.height*k)}catch(e){x.fillStyle='#2a1a12';x.fillRect(0,0,S2,S2)}
 const g=x.createLinearGradient(0,S2*.35,0,S2);g.addColorStop(0,'rgba(10,6,4,0)');g.addColorStop(.55,'rgba(10,6,4,.78)');g.addColorStop(1,'rgba(10,6,4,.94)');x.fillStyle=g;x.fillRect(0,0,S2,S2);
 const fit=(t,w,px,wt)=>{let s=px;x.font=`${wt} ${s}px ${FS}`;while(s>22&&x.measureText(t).width>w){s-=2;x.font=`${wt} ${s}px ${FS}`}};
 x.fillStyle='#F4BC4C';x.fillRect(72,S2-404,64,6);x.font=`800 46px ${FS}`;x.fillText(title,72,S2-342);
 x.fillStyle='#FFF7EA';x.font=`800 132px ${FS}`;x.fillText('მოვიგე!',66,S2-205);
 x.fillStyle='rgba(255,247,234,.85)';fit(sub,S2-144,42,600);x.fillText(sub,72,S2-112);
 const d=new Date(),MN=['იანვარი','თებერვალი','მარტი','აპრილი','მაისი','ივნისი','ივლისი','აგვისტო','სექტემბერი','ოქტომბერი','ნოემბერი','დეკემბერი'];
 x.fillStyle='rgba(255,247,234,.55)';x.font=`600 30px ${FS}`;x.fillText(`${d.getDate()} ${MN[d.getMonth()]}, ${d.getFullYear()}`,72,S2-56);
 x.font=`800 34px ${FS}`;const bw=x.measureText('Peera').width+44+50;x.fillStyle='rgba(10,6,4,.55)';x.beginPath();x.roundRect?x.roundRect(S2-bw-48,48,bw,62,31):x.rect(S2-bw-48,48,bw,62);x.fill();kDraw(x,S2-bw-48+14,52,52);x.fillStyle='#FFF7EA';x.fillText('Peera',S2-bw-48+72,91);
 return await new Promise(r=>cv.toBlob(r,'image/jpeg',.88))}
A.gshare=async t=>{const id=t.dataset.g||gCur(),g=GAMES.find(x=>x.id===id);if(!g)return;const sub=String(t.dataset.sub||'').slice(0,80);
 t.disabled=true;let pic=null;try{pic=await gWinPic(id,g.n,sub)}catch(e){}t.disabled=false;
 compose({text:`მოვიგე ${gIn(g.n)}${sub?' · '+sub:''}! #თამაშები`,files:pic?[pic]:[]})};
const gShareBtn=(id,sub)=>`<button class="btn ghost gshr" data-a="gshare" data-g="${id}" data-sub="${esc(sub||'')}">${ic('share')}გაზიარება</button>`;
/* games being played right now by people in the lobby, one card a game, to watch */
function gLiveList(){const seen=new Set(),out=[];for(const p of NET.peers){if(p.st!=='play'||!okGid(p.g)||seen.has(p.g)||BLOCKED.has(p.id))continue;const g=GAMES.find(x=>x.id===p.gt&&x.net);if(!g)continue;seen.add(p.g);out.push({p,g})}return out.slice(0,6)}
function gLiveHTML(){return gLiveList().map(({p,g})=>`<button class="lgcard" data-a="netwatch" data-u="${p.id}" style="--ac:${g.ac}"><span class="gs-mini"><img src="${GART(g.id,600)}" alt="" loading="lazy" decoding="async"><em>${g.n}</em></span><span class="vsn"><span class="gs-avs">${av(Object.assign({},prof(p.id),{name:p.nm,hue:p.hu,avatar_url:p.av}),24)}</span>${esc(String(p.nm||'').split(' ')[0])}${p.vs?' და '+esc(String(p.vs).split(' ')[0]):''}</span><small>${p.live?'ლაივი · ':''}${FRIENDS.has(p.id)?'მეგობარი · ':''}უყურე პარტიას</small></button>`).join('')}
/* a game invitation in the messenger: two-player games start right away when both are here; joker opens a table to sit at */
function gameMsg(g,me,m){if(g&&g.gt==='corr'&&+g.tbl>0&&CORRG.includes(g.gk)){const G=GAMES.find(x=>x.id===g.gk);return `<div class="gamemsg${me?' me':''}" style="--ac:${G.ac}"><img src="${GART(G.id,600)}" alt="" loading="lazy" decoding="async"><div class="gmb"><b>${G.n} მიმოწერით</b><small>${me?'შენი სვლა გაგზავნილია':'პარტია გელოდება'}</small><button class="btn sm${me?' ghost':' gold'}" data-a="corropen" data-id="${+g.tbl}">${ic('play')}პარტია</button></div></div>`}
 const G=GAMES.find(x=>x.id===(g&&g.gt)&&x.on),tb=!!G&&['joker','domino','loto'].includes(G.id);if(!G||(tb?!(+g.tbl>0):!okGid(g.gid)))return '';const at=new Date(m.created_at).getTime()||0;
 const btn=tb?`<button class="btn sm${me?' ghost':' gold'}" data-a="chgamejoin" data-g="${G.id}" data-t="${+g.tbl}">${me?'მაგიდაზე':'მაგიდასთან დაჯდომა'}</button>`
  :me?'':`<button class="btn sm gold" data-a="chgamejoin" data-g="${G.id}" data-gid="${g.gid}" data-u="${esc(m.sender)}" data-at="${at}">${ic('play')}თამაში</button>`;
 return `<div class="gamemsg${me?' me':''}" style="--ac:${G.ac}"><img src="${GART(G.id,600)}" alt="" loading="lazy" decoding="async"><div class="gmb"><b>${G.n}</b><small>${me?'შენ გამოიწვიე':'გიწვევს თამაშში'}</small>${btn}</div></div>`}
A.chgame=()=>{closeLayer();const st=CHAT;if(!st||!st.other)return;layer(lhead('რა ვითამაშოთ?')+`<div class="reasons">${GAMES.filter(g=>g.on).map(g=>`<button data-a="chgamego" data-g="${g.id}">${ic(g.ic)} ${g.n}</button>`).join('')}<button data-a="chcorr">${ic('msg')} მიმოწერით: სვლა როცა გცალია</button></div>`)};
A.chcorr=()=>{const st=CHAT;closeLayer();if(!st||!st.other)return;A.corrpick({dataset:{u:st.other}})};
A.chgamego=async t=>{const st=CHAT,gt=t.dataset.g,g=GAMES.find(x=>x.id===gt&&x.on);closeLayer();if(!st||!st.other||!g)return;const to=st.other;
 if(gt==='loto'){try{const id=await lotNewTable();await st.send({body:'🎱 ლოტო: მაგიდა გავშალე, შემოდი!',media:{game:{gt,tbl:id}}});closeSheet();openPage('lotable',id)}catch(e){toast(errMsg(e))}return}
 if(gt==='domino'){try{const id=await dmoNew();await st.send({body:'🎲 დომინო: მაგიდა გავშალე, შემოდი!',media:{game:{gt,tbl:id}}});closeSheet();openPage('dmtable',id)}catch(e){toast(errMsg(e))}return}
 if(gt==='joker'){try{const r=await q(sb.from('jk_tables').insert({host:ME.id,len:'quick',seats:[ME.id,null,null,null]}).select('id').single());await st.send({body:'🃏 ჯოკერი: მაგიდა გავშალე, შემოდი!',media:{game:{gt,tbl:r.id}}});closeSheet();openPage('jktable',r.id)}catch(e){toast(errMsg(e))}return}
 const gid='g'+Math.random().toString(36).slice(2,12);await st.send({body:`🎲 ${g.n}: მოდი ვითამაშოთ!`,media:{game:{gt,gid}}});
 if(S.online.has(to)){NET.pending={gid,gt,to};lsend('chal',{to,gt,gid,nm:ME.name});setTimeout(()=>{if(NET.pending&&NET.pending.gid===gid)NET.pending=null},45000);toast('გამოწვევა გაიგზავნა. მიღებისთანავე თამაში გაიხსნება')}
 else toast('გამოწვევა გაიგზავნა. როცა შემოვა, შეძლებს მიღებას')};
A.chgamejoin=t=>{const gt=t.dataset.g;if(['joker','domino','loto'].includes(gt)){const id=+t.dataset.t;if(id>0){closeSheet();openPage({joker:'jktable',domino:'dmtable',loto:'lotable'}[gt],id)}return}
 const u=t.dataset.u,gid=t.dataset.gid,at=+t.dataset.at||0,g=GAMES.find(x=>x.id===gt&&x.net);if(!g||!u||u===ME.id)return;
 if(NET.inv&&NET.inv.gid===gid){A.netacc();return}
 if(!S.online.has(u)){toast(String(pname(u)).split(' ')[0]+' ახლა ონლაინ არ არის. როცა შემოვა, გამოიწვიე');return}
 if(okGid(gid)&&Date.now()-at<45e3){closeSheet();lsend('acc',{to:u,gid});joinGame(gid,gt,-1,{nm:String(pname(u)).slice(0,40),id:u},u,false).catch(()=>toast('დაკავშირება ვერ მოხერხდა'));return}
 const ng='g'+Math.random().toString(36).slice(2,12);NET.pending={gid:ng,gt,to:u};lsend('chal',{to:u,gt,gid:ng,nm:ME.name});setTimeout(()=>{if(NET.pending&&NET.pending.gid===ng)NET.pending=null},45000);toast('გამოწვევა გაიგზავნა. ველოდებით პასუხს')};
/* ---------- my character: how I look sitting at a table on other people's screens ----------
   kept on the phone (and on the profile once the profile can hold it); sent to the others at an online table */
const LKO={fem:[[0,'კაცი'],[1,'ქალი']],style:[['short','მოკლე'],['curly','ხვეული'],['long','გრძელი'],['pony','კუდი'],['bald','მელოტი']],mus:[[0,'არა'],[1,'კი']],beard:[[0,'არა'],[1,'კი']],glasses:[[0,'არა'],[1,'კი']],hat:[[0,'არა'],[1,'კეპი']]};
const LKC={skin:['#F2CDB0','#EBC0A0','#E2AF8C','#D69C77','#C08261','#8D5A3B'],hair:['#1A120D','#2E2219','#4E3220','#7A4A2A','#B8875A','#8A8580','#D9D4CB'],shirt:['#2F5D8A','#8E3047','#3E6B47','#2C2C34','#C9A227','#6A4C93','#D9D4C7']};
const LKN={fem:'სახე',style:'თმა',mus:'ულვაში',beard:'წვერი',glasses:'სათვალე',hat:'ქუდი',skin:'კანი',hair:'თმის ფერი',shirt:'სვიტრი'};
function lkClean(o){o=o&&typeof o==='object'?o:{};const hx=v=>typeof v==='string'&&/^#[0-9a-fA-F]{6}$/.test(v);
 return{cast:CASTI.includes(o.cast)?o.cast:null,fem:o.fem?1:0,style:['short','curly','long','pony','bald'].includes(o.style)?o.style:'short',mus:o.mus&&!o.fem?1:0,beard:o.beard&&!o.fem?1:0,glasses:o.glasses?1:0,hat:o.hat?1:0,skin:hx(o.skin)?o.skin:LKC.skin[2],hair:hx(o.hair)?o.hair:LKC.hair[1],shirt:hx(o.shirt)?o.shirt:LKC.shirt[0]}}
function myLook(){const s=store.get('mylook',null)||(ME&&ME.look);if(s)return lkClean(s);const fem=ME&&ME.gender==='f';let k=0;for(const ch of String(ME&&ME.id||'x'))k=(k*31+ch.charCodeAt(0))>>>0;
 return lkClean({fem:fem?1:0,style:fem?'long':'short',skin:LKC.skin[k%4],hair:LKC.hair[(k>>3)%3],shirt:LKC.shirt[(k>>5)%LKC.shirt.length]})}
let LKD=null;
function lkOptsHTML(){const d=LKD,row=(k,body)=>`<div class="lkrow"><span class="lkn">${LKN[k]}</span><div class="lkv">${body}</div></div>`;
 const seg=k=>row(k,`<div class="seg${LKO[k].length>3?' lkwrap':''}" role="group" aria-label="${LKN[k]}">${LKO[k].map(([v,l])=>`<button data-a="glk" data-k="${k}" data-v="${v}" aria-pressed="${String(d[k])===String(v)}"${(k==='mus'||k==='beard')&&d.fem?' disabled':''}>${l}</button>`).join('')}</div>`);
 const sw=k=>row(k,`<div class="lksw" role="group" aria-label="${LKN[k]}">${LKC[k].map(c=>`<button data-a="glk" data-k="${k}" data-v="${c}" style="--c:${c}" aria-pressed="${d[k]===c}" aria-label="${LKN[k]} ${c}"></button>`).join('')}</div>`);
 /* first the drawn character (or none: then one is picked for you), then the sculpted figure for those who chose 3D figures */
 const pic=`<div class="lkcast"><span class="lkn">ნახატი პერსონაჟი</span><div class="cgrid lkcg">${CAST.map(c=>`<button class="cpick${d.cast===c.id?' cur':''}" data-a="glk" data-k="cast" data-v="${c.id}" aria-pressed="${d.cast===c.id}" aria-label="${esc(c.n)}, ${esc(c.d)}">${castAv(c.id,48)}<b>${esc(c.n)}</b></button>`).join('')}</div>
  <button class="lkauto" data-a="glk" data-k="cast" data-v="" aria-pressed="${!d.cast}">${ic(d.cast?'dice':'check')}<span>არ ვირჩევ: ვინც მომხვდება</span></button></div>
  <p class="lksub">3D ფიგურა <small>(მათთვის, ვისაც „3D ფიგურები“ აქვს არჩეული)</small></p>`;
 return pic+seg('fem')+seg('style')+(d.fem?'':seg('mus')+seg('beard'))+seg('glasses')+seg('hat')+sw('skin')+sw('hair')+sw('shirt')}
A.glook=()=>{LKD=myLook();sheet(head('ჩემი პერსონაჟი')+`<div class="ph-body lked"><div class="lkprev" id="lkp">${g3Can()?'<span class="g3load" aria-hidden="true"></span>':`<span class="lkflat">${av('me',72)}</span>`}</div><div id="lkopts">${lkOptsHTML()}</div><p class="note">ასე გამოჩნდები ონლაინ: ჯოკერისა და დომინოს მაგიდასთან, ჭადრაკის, შაშისა და ნარდის დაფის მეორე მხარეს. ერთ მაგიდაზე ორი ერთნაირი არ ზის: თუ შენი პერსონაჟი სხვას უკვე ჰყავს, სხვა მოგხვდება.</p><button class="btn" data-a="glooksave" style="width:100%">შენახვა</button></div>`);lkPrev()};
function lkPrev(){if(!g3Can())return;g3Load().then(()=>{const el=$('#lkp');if(!el||!G3W.ready||typeof G3B==='undefined')return;const sc=G3S.look||(G3S.look=G3B.look());sc.host='look';sc.lk=LKD;if(!g3Mount(el,sc))return;try{G3U.look(sc)}catch(e){}$('.g3load',el)?.remove();g3Need()}).catch(()=>{})}
A.glk=t=>{if(!LKD)return;const k=t.dataset.k,v=t.dataset.v;LKD[k]=['fem','mus','beard','glasses','hat'].includes(k)?+v:k==='cast'?(v||null):v;if(k==='fem'){LKD.style=LKD.fem?'long':'short';if(LKD.fem){LKD.mus=0;LKD.beard=0}}LKD=lkClean(LKD);const o=$('#lkopts');if(o)o.innerHTML=lkOptsHTML();
 if(typeof G3S!=='undefined'&&G3S.look&&G3D.sc===G3S.look){G3S.look.lk=LKD;try{G3U.look(G3S.look)}catch(e){}}};
A.glooksave=async()=>{if(!LKD)return;const L=lkClean(LKD);store.set('mylook',L);ME.look=L;closeSheet();toast('პერსონაჟი შენახულია');netPresence();
 try{await sb.from('profiles').update({look:L}).eq('id',ME.id)}catch(e){}};
const gPplOn=()=>store.get('gppl',true)!==false;
A.gppl=t=>{const on=!gPplOn();store.set('gppl',on);gSwFlip(t,on);gRedraw()};
function gGone(G,c,ms){if(c.mode!=='online'||c.finished)return;clearTimeout(c.goneT);c.goneT=setTimeout(()=>{if(G.ctx===c&&c.gone&&!c.finished&&G.resign)G.resign(-c.side,'gone')},ms)}
/* ---------- ratings: one a game, from games with people; a season every month (Tbilisi time) ----------
   until the server keeps per-game ratings, the old single rating is shown */
const GR={ok:null,season:null};
const gSeason=()=>{try{return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Tbilisi',year:'numeric',month:'2-digit'}).format(new Date()).slice(0,7)}catch(e){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')}};
const GMON=['იანვრის','თებერვლის','მარტის','აპრილის','მაისის','ივნისის','ივლისის','აგვისტოს','სექტემბრის','ოქტომბრის','ნოემბრის','დეკემბრის'];
const LBG=['nardi','shashi','chess'];
const lbGame=()=>{const g=store.get('lbg',null)||store.get('glast',null);return LBG.includes(g)?g:'nardi'};
const lbScope=()=>{const s=store.get('lbs','all');return['all','friends','month','regions','groups'].includes(s)?s:'all'};
function gMyRtHTML(){const g=lbGame(),n=GAMES.find(x=>x.id===g).n,r=GR.ok?myRating(g):ME.rating??1500,lg=typeof gLeague==='function'?`<small>${gLeague(r)}</small>`:'';return GR.ok?`${ic('trophy')}<span>${n} <b>${r}</b>${lg}</span>`:`${ic('trophy')}<span>შენი რეიტინგი <b>${r}</b>${lg}</span>`}
function gMyRtLoad(){q(sb.from('game_ratings').select('game,rating,games,season,season_pts,season_games').eq('user_id',ME.id)).then(rows=>{GR.ok=true;GR.mine={};(rows||[]).forEach(r=>{MYR[r.game]=r.rating;GR.mine[r.game]=r});const e=$('#gmyr');if(e)e.innerHTML=gMyRtHTML()}).catch(()=>{GR.ok=false})}
function gLbCtl(){const g=lbGame(),s=lbScope(),m=+gSeason().slice(5)-1;
 return `<div class="gs-lbt" role="group" aria-label="თამაში">${LBG.map(id=>`<button data-a="glbg" data-g="${id}" aria-pressed="${id===g}">${GAMES.find(x=>x.id===id).n}</button>`).join('')}</div>
 <div class="seg flat lbsc" role="group" aria-label="ვინ">${[['all','ყველა'],['friends','მეგობრები'],['month',MONTHS[m]],['regions','კუთხეები'],['groups','ჯგუფები']].map(([k,l])=>`<button data-a="glbs" data-s="${k}" aria-pressed="${k===s}">${l}</button>`).join('')}</div>`}
A.glbg=t=>{store.set('lbg',t.dataset.g);const c=$('#lbc');if(c)c.innerHTML=gLbCtl();const e=$('#gmyr');if(e)e.innerHTML=gMyRtHTML();gLbLoad()};
A.glbs=t=>{store.set('lbs',t.dataset.s);const c=$('#lbc');if(c)c.innerHTML=gLbCtl();gLbLoad()};
async function gLbLoad(){const el=$('#lb');if(!el)return;const g=lbGame(),s=lbScope(),m2=+gSeason().slice(5)-1,tk=(gLbLoad.tk=(gLbLoad.tk||0)+1),fr=[ME.id,...FRIENDS].slice(0,300);el.innerHTML=skel(2);
 const draw=(rows,val,sub,empty)=>{if(gLbLoad.tk!==tk||!$('#lb'))return;rows.forEach(p=>{if(p.p)PC.set(p.p.id,Object.assign(PC.get(p.p.id)||{},p.p))});
  $('#lb').innerHTML=rows.length?`<table class="lb"><tbody>${rows.map((r,i)=>`<tr${r.p.id===ME.id?' class="mine"':''}><td><span class="gs-rk${i<3?' r'+(i+1):''}">${i+1}</span></td><td><button class="lbn" data-a="user" data-u="${r.p.id}">${av(r.p,28)}<span class="lbnn"><span>${esc(r.p.name)}${vb(r.p)}</span>${sub&&sub(r)?`<small>${sub(r)}</small>`:''}</span></button></td><td>${val(r)}</td></tr>`).join('')}</tbody></table>`:`<p class="note">${empty}</p>`};
 /* the leagues of regions and of groups: the month's rating points of their members, added up on the server */
 if(s==='regions'||s==='groups'){try{const rows=await rpc(s==='regions'?'game_region_board':'game_group_board',{p_game:g,p_season:gSeason()});if(gLbLoad.tk!==tk||!$('#lb'))return;const L=(rows||[]).slice(0,15);
   $('#lb').innerHTML=L.length?`<table class="lb"><tbody>${L.map((r,i)=>`<tr><td><span class="gs-rk${i<3?' r'+(i+1):''}">${i+1}</span></td><td><span class="lbnn"><span>${esc(r.name||r.region||'—')}</span><small>${r.players||r.members||0} მოთამაშე</small></span></td><td>${(r.pts>0?'+':'')+(r.pts||0)}</td></tr>`).join('')}</tbody></table>`:`<p class="note">${s==='regions'?'ამ თვეში კუთხეებს ჯერ ქულა არ დაუგროვებიათ. კუთხე პროფილში მიეთითება (საიდან ხარ).':'ამ თვეში ჯგუფებს ჯერ ქულა არ დაუგროვებიათ.'}</p>`}
  catch(e){if(gLbLoad.tk===tk&&$('#lb'))$('#lb').innerHTML=`<p class="note">${s==='regions'?'კუთხეების':'ჯგუფების'} ლიგა ბაზის განახლების შემდეგ ჩაირთვება: ქულას ყოველი წევრის თვის რეიტინგული მოგებები დაუგროვებს.</p>`}return}
 if(GR.ok!==false){try{let qq=sb.from('game_ratings').select('user_id,rating,games,wins,season,season_pts,season_games,profiles(id,name,avatar_url,hue,verified)').eq('game',g);
   if(s==='month')qq=qq.eq('season',gSeason()).gt('season_games',0).order('season_pts',{ascending:false}).limit(10);else if(s==='friends')qq=qq.in('user_id',fr).gt('games',0).order('rating',{ascending:false}).limit(50);else qq=qq.gt('games',0).order('rating',{ascending:false}).limit(10);
   const rows=(await q(qq)).filter(r=>r.profiles).map(r=>Object.assign(r,{p:r.profiles}));GR.ok=true;
   draw(rows,r=>s==='month'?(r.season_pts>0?'+':'')+r.season_pts:r.rating,r=>s==='month'?r.season_games+' პარტია':r.games+' პარტია'+(r.wins?', '+r.wins+' მოგება':''),s==='month'?`${GMON[m2]} სეზონში ჯერ არავის უთამაშია. პირველი რეიტინგული პარტია სეზონს გახსნის.`:s==='friends'?'მეგობრებს ჯერ რეიტინგული პარტია არ უთამაშიათ. გამოიწვიე რომელიმე.':'ჯერ არავის უთამაშია რეიტინგული პარტია.');return}catch(e){GR.ok=false}}
 if(s==='month'){draw([],null,null,'თვის სეზონი ჩაირთვება, როცა რეიტინგი თამაშების მიხედვით დაითვლება.');return}
 try{let qq=sb.from('profiles').select('id,name,avatar_url,hue,rating,verified').eq('onboarded',true);qq=s==='friends'?qq.in('id',fr).order('rating',{ascending:false}).limit(50):qq.order('rating',{ascending:false}).limit(10);
  const rows=(await q(qq)).map(p=>({p,rating:p.rating}));draw(rows,r=>r.rating,null,'აქ ჯერ არავინაა.')}catch(e){if(gLbLoad.tk===tk&&$('#lb'))$('#lb').innerHTML=`<p class="note">${errMsg(e)}</p>`}}
/* when a game or a round ends, the people at the 3D table act it out: who: seat ids ('r1'..) or a side; what(who) names the gesture */
function gEndGest(what,whos){if(typeof g3Gest!=='function')return;setTimeout(()=>{for(const w of whos){const k=what(w);try{g3Gest(typeof w==='number'&&Math.abs(w)===1&&!['joker','domino','durak','bura'].includes(S.game)?w:'r'+w,k)}catch(e){}}},700)}
/* the time of day at the 3D tables: by the clock (day from 7 to 19), or always day, or always evening */
const GEN={auto:'საათის მიხედვით',day:'დღე',eve:'საღამო'};
const genvSet=()=>{const v=store.get('genv','auto');return GEN[v]?v:'auto'};
A.genv=()=>{const cur=genvSet();sheet(head('დღე თუ საღამო')+`<div class="gmenu">${Object.keys(GEN).map(k=>`<button data-a="genvset" data-v="${k}"${k===cur?' aria-pressed="true"':''}>${ic(k===cur?'check':'clock')}<span><b>${GEN[k]}</b><br><small class="muted">${{auto:'დილის 7-დან საღამოს 7-მდე დღეა, მერე საღამო',day:'ნათელი, ფანჯრიდან ცა მოჩანს',eve:'თბილი შუქი, ანთებული ნათურები'}[k]}</small></span></button>`).join('')}</div>`,'short')};
A.genvset=t=>{store.set('genv',t.dataset.v);closeSheet();gRedraw()};
/* ---------- styles for the 3D tables: another board, deck or set, bought with coins ----------
   tap a style to see it on the table at once; the table goes back to your own style when the sheet closes */
const GSTY={nardi:[['classic','კლასიკური','ხის დაფა, ნეკერჩხლისა და ვარდის ხის პუნქტებით',0,'#b27f52,#f2dcb4,#6e3420'],['orn','ორნამენტული','შავი ხე, სადაფის ინკრუსტაცია, ოქროს ჩუქურთმა და ბორჯღალი',300,'#3a2a24,#efe9e4,#d9b060']],
 joker:[['classic','კლასიკური','ჩვეულებრივი დასტა, ბორდოსფერი ზურგით',0,'#7a1430,#fffdf8,#e8be64'],['geo','ქართული','ზურგზე ბორჯღალი და ჩუქურთმა, ფიგურებზე გვირგვინი, დიადემა და ფრთიანი ქუდი',250,'#5e0f24,#fff4dc,#e8be64']],
 chess:[['classic','კლასიკური','ბზისა და შავი ხის ფიგურები',0,'#ead3a8,#3a2a24,#8a5a34'],['carved','ხის ნაკვეთი','იგივე ფორმები ზეთისხილისა და ვარდის ხისგან',200,'#d8be8c,#6e3420,#a8743a'],['modern','თანამედროვე','სადა ფორმები, მქრქალი სპილოსძვლისფერი და ნახშირისფერი',300,'#eee9df,#2c2b2e,#9a9690']]};
const GOWN=new Set((()=>{try{return store.get('gown',[])||[]}catch(e){return[]}})());
let GPRV=null;
function gStyle(g){if(GPRV&&GPRV.g===g)return GPRV.s;const L=GSTY[g];if(!L)return 'classic';const s=store.get('gsty:'+g,'classic'),it=L.find(x=>x[0]===s);return it&&(!it[3]||GOWN.has(g+':'+s))?s:'classic'}
function gOwnLoad(){if(gOwnLoad.at&&Date.now()-gOwnLoad.at<6e4)return;gOwnLoad.at=Date.now();q(sb.from('game_items').select('item').eq('user_id',ME.id)).then(rows=>{GOWN.clear();(rows||[]).forEach(r=>GOWN.add(r.item));store.set('gown',[...GOWN])}).catch(()=>{})}
const gOwns=(g,it)=>!it[3]||GOWN.has(g+':'+it[0]);
function gStyHTML(g){const cur=gStyle(g),mine=store.get('gsty:'+g,'classic'),sel=GSTY[g].find(x=>x[0]===cur);
 return GSTY[g].map(it=>{const own=gOwns(g,it),on=it[0]===cur,c=it[4].split(',');return `<button class="gsty${on?' on':''}" data-a="gstyp" data-s="${it[0]}" aria-pressed="${on}"><span class="gsw" style="--a:${c[0]};--b:${c[1]};--c:${c[2]}"></span><span class="gstx"><b>${it[1]}</b><small>${it[2]}</small></span><span class="gpr">${own?(it[0]===mine?'შენი':'გაქვს'):ic('coin')+it[3]}</span></button>`}).join('')
 +(sel&&sel[0]!==mine?(gOwns(g,sel)?`<button class="btn" data-a="gstyset" data-s="${sel[0]}" style="width:100%">„${sel[1]}“ არჩევა</button>`:`<button class="btn gold" data-a="gstybuy" data-s="${sel[0]}" style="width:100%">${ic('coin')}ყიდვა ${sel[3]} მონეტით</button><p class="note gstynote">შენ გაქვს ${ME.coins??0} მონეტა.</p>`):'')}
A.gsty=()=>{const g=gCur();if(!GSTY[g])return;GPRV=null;gOwnLoad();sheet(head('სტილი')+`<div class="ph-body"><p class="note">შეეხე სტილს და მაგიდაზე მაშინვე ნახავ.</p><div class="gstyl" id="gstyl">${gStyHTML(g)}</div></div>`,'short gclear',()=>{if(GPRV){GPRV=null;gRedraw()}})};
A.gstyp=t=>{const g=gCur();if(!GSTY[g])return;GPRV={g,s:t.dataset.s};gRedraw();const l=$('#gstyl');if(l)l.innerHTML=gStyHTML(g)};
A.gstyset=t=>{const g=gCur(),it=GSTY[g]&&GSTY[g].find(x=>x[0]===t.dataset.s);if(!it||!gOwns(g,it))return;store.set('gsty:'+g,it[0]);GPRV=null;closeSheet();gRedraw();toast('სტილი: '+it[1])};
A.gstybuy=async t=>{const g=gCur(),it=GSTY[g]&&GSTY[g].find(x=>x[0]===t.dataset.s);if(!it)return;if((ME.coins??0)<it[3]){toast(`ამას ${it[3]} მონეტა სჭირდება. მონეტებს მოგებით და ყოველდღიური ბონუსით აგროვებ`);return}
 t.disabled=true;try{const r=await rpc('buy_item',{p_item:g+':'+it[0]});GOWN.add(g+':'+it[0]);store.set('gown',[...GOWN]);if(r&&r.coins!=null)setCoins(r.coins);store.set('gsty:'+g,it[0]);GPRV=null;closeSheet();gRedraw();toast('იყიდე: '+it[1]);if(typeof confetti==='function')confetti()}
 catch(e){t.disabled=false;const m=String(e&&(e.code||'')+' '+(e.message||''));toast(/PGRST202|Could not find the function|does not exist/i.test(m)?'მაღაზია ბაზის განახლების შემდეგ გაიხსნება. მანამდე სტილების ნახვა შეგიძლია':errMsg(e))}};
/* the puzzle of the day in the lobby: a small board, whose move, and how many days in a row you solved it */
const pzDay=()=>{const s=gSeason(),d=new Date();let t;try{t=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Tbilisi',year:'numeric',month:'2-digit',day:'2-digit'}).format(d)}catch(e){t=d.toISOString().slice(0,10)}return t||s};
function pzToday(){if(typeof CPZ==='undefined'||!CPZ.length)return null;const day=pzDay(),n=Math.floor(Date.parse(day+'T00:00:00Z')/864e5),p=CPZ[((n%CPZ.length)+CPZ.length)%CPZ.length].split('|');
 return{b:[...p[0]].map(ch=>ch==='.'?'':ch),t:p[1]==='w'?1:-1,cs:p[2]==='-'?'':p[2],ep:+p[3],k:p[4],day}}
function pzState(){const s=store.get('pz',null)||{};return{last:s.last||null,streak:s.streak||0}}
function pzCardHTML(){const p=pzToday();if(!p||typeof chMini!=='function')return '';const s=pzState(),done=s.last===p.day;
 return `<button class="gs-pz" data-a="pzplay"><span class="gs-pzb">${chMini(p.b,p.t===-1,[])}</span><span class="grow"><b>დღის ამოცანა</b><small>მატი ორ სვლაში · ${p.t===1?'თეთრები':'შავები'} იწყებენ</small><small class="gs-pzs">${done?'ამოხსნილია ✓':'ჯერ არ ამოგიხსნია'}${s.streak>1?` · ზედიზედ ${s.streak} დღე`:''}</small></span><span class="gs-chev">${ic('back')}</span></button>`}
A.pzplay=()=>{const p=pzToday();if(!p)return;startGame('chess',{mode:'puzzle',side:p.t,names:{[p.t]:ME.name,[-p.t]:'დღის ამოცანა'},avs:{[p.t]:'me',[-p.t]:{n:'?',h:40}},gk:'chess-pz'});
 const G=GAME.chess,st=Object.assign(chInit(),{b:p.b,turn:p.t,cs:p.cs,ep:p.ep,last:[],over:0,hm:0,rep:[]});G.st=st;G.ps=st;G.hist=[st];G.mv=[];G.full=false;G.an=null;G.moves=chLegal(st,st.turn);G.sel=null;G.pz={k:p.k,step:0,tries:0,day:p.day};G.render()};
function pzSolved(G){const P=G.pz;if(!P)return;const s=pzState();if(s.last!==P.day){const y=new Date(Date.parse(P.day+'T00:00:00Z')-864e5).toISOString().slice(0,10);store.set('pz',{last:P.day,streak:s.last===y?s.streak+1:1})}}
function pzResHTML(G){const P=G.pz||{tries:0},s=pzState();return gResBox(G,{title:'ამოხსნილია!',sub:(P.tries?`${P.tries} შეცდომით`:'პირველივე ცდაზე')+(s.streak>1?` · ზედიზედ ${s.streak} დღე`:''),kind:'win',more:'<p class="gendr">ხვალ ახალი ამოცანა დაგხვდება.</p>',again:'',share:gShareBtn('chess','დღის ამოცანა, მატი ორ სვლაში')})}
/* ---------- a player's game card: their character, a rating in each game and the season medals ---------- */
async function gCardOpen(uid){const p=prof(uid)||{},mine=uid===ME.id,nm=mine?ME.name:p.name||'მოთამაშე';
 sheet(head('სათამაშო ბარათი')+`<div class="ph-body gpcard"><div class="gcpic" id="gcpic">${av(mine?'me':uid,96)}</div><h3>${esc(nm)}</h3><div id="gcr">${skel(1)}</div><div id="gcm"></div>
  <div class="gcb">${mine?`<button class="btn" data-a="gcplay">${ic('play')}თამაში</button><button class="btn ghost" data-a="glook">${ic('user')}პერსონაჟი</button>`:`<button class="btn" data-a="netchal" data-u="${uid}">${ic('play')}გამოწვევა</button>`}</div></div>`);
 /* the character, drawn by the 3D engine when it can */
 if(castPicOn()){const lk=mine?myLook():p.look,cid=lk&&CASTI.includes(lk.cast)?lk.cast:castHashOf(mine?ME.id:uid,lk&&typeof lk==='object'?!!lk.fem:p.gender?p.gender==='f':null),el=$('#gcpic');if(el)el.innerHTML=castPortrait(cid,nm)}
 else if(g3Can())g3Load().then(()=>{const look=mine?myLook():(p.look||(typeof jkLook==='function'?jkLook(p.name,p.hue):null));const url=look&&typeof g3Portrait==='function'?g3Portrait(look):null,el=$('#gcpic');if(url&&el)el.innerHTML=`<img src="${url}" alt="${esc(nm)}">`}).catch(()=>{});
 let rows=null;try{rows=await q(sb.from('game_ratings').select('game,rating,games,wins,season,season_pts,season_games').eq('user_id',uid))}catch(e){rows=null}
 const el=$('#gcr');if(!el)return;
 if(mine&&typeof gBadgesHTML==='function'){const bx=$('#gcm');if(bx)bx.insertAdjacentHTML('afterend',`<div id="gcb">${gBadgesHTML()}</div>`)}
 if(!rows){const rr=p.rating??(mine?ME.rating:1500)??1500;el.innerHTML=`<div class="gcrs"><span><b>${rr}</b>რეიტინგი<small>${typeof gLeague==='function'?gLeague(rr):''}</small></span></div>`;return}
 el.innerHTML=`<div class="gcrs">${LBG.map(g=>{const r=rows.find(x=>x.game===g);return `<span><b>${r?r.rating:1500}</b>${GAMES.find(x=>x.id===g).n}<small>${typeof gLeague==='function'?gLeague(r?r.rating:1500)+' · ':''}${r&&r.games?`${r.games} პარტია, ${r.wins} მოგება`:'ჯერ არ უთამაშია'}</small></span>`}).join('')}</div>`;
 /* medals: a top-three place in a finished month */
 try{const past=await q(sb.from('game_seasons').select('game,season,pts').eq('user_id',uid).order('season',{ascending:false}).limit(12));const med=[];
  for(const s of past.slice(0,8)){const top=await q(sb.from('game_seasons').select('user_id,pts').eq('game',s.game).eq('season',s.season).order('pts',{ascending:false}).limit(3));const k=top.findIndex(x=>x.user_id===uid);if(k>=0)med.push({k,g:s.game,s:s.season})}
  const m=$('#gcm');if(m)m.innerHTML=med.length?`<div class="gcmed">${med.map(x=>`<span class="m${x.k+1}" title="${x.s}">${['🥇','🥈','🥉'][x.k]}<small>${GAMES.find(g=>g.id===x.g).n}, ${MONTHS[+x.s.slice(5)-1]} ${x.s.slice(0,4)}</small></span>`).join('')}</div>`:`<p class="note">მედალი თვის სეზონის პირველ სამეულში მოხვედრისთვის ეძლევა.</p>`}catch(e){}}
A.gcplay=()=>{closeSheet();go('games')};
/* the background sound follows the game on screen; it stops in the lobby, off the games tab, and when the phone locks */
function gAmbSync(){if(typeof gAmb!=='function')return;const sc=typeof G3D!=='undefined'&&G3D.sc;const inGame=S.tab==='games'&&(S.game||S.page&&['jktable','dmtable'].includes(S.page.id))&&g3Want();if(!inGame||!sc||!sc.envK||!G3D.cv||!G3D.cv.isConnected){gAmbStop();return}gAmb(sc.envK,sc.envT,sc.host==='jko'?'joker':sc.host,sc.wx&&sc.wx.k)}
A.gambt=t=>{GAMB.on=!GAMB.on;store.set('gamb',GAMB.on);gSwFlip(t,GAMB.on);if(GAMB.on)gAmbSync();else gAmbStop()};
{const sm=stopMedia;stopMedia=function(){sm();if(typeof gAmbStop==='function')gAmbStop()}}
/* a win: two party poppers, gold at the rim, swing in and touch; confetti flies up and it is said aloud */
let GWFX=-1e9;
function gWinFx(big){const now=performance.now();if(now-GWFX<3500)return;GWFX=now;$$('.ghorn').forEach(e=>e.remove());
 const horn=(id)=>`<defs><linearGradient id="hb${id}" x1="0" y1="1" x2=".6" y2="0"><stop offset="0" stop-color="#2E2A8F"/><stop offset=".55" stop-color="#5B54F0"/><stop offset="1" stop-color="#A5A0FF"/></linearGradient>
  <linearGradient id="hs${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#D97706"/><stop offset=".45" stop-color="#FDE68A"/><stop offset="1" stop-color="#B45309"/></linearGradient>
  <clipPath id="hc${id}"><path d="M0 0C-16-38-2-92 28-118L68-104C40-82 20-44 7 2Z"/></clipPath></defs>
  <path d="M0 0C-16-38-2-92 28-118L68-104C40-82 20-44 7 2Z" fill="url(#hb${id})"/>
  <path d="M5-12C-4-44 8-86 33-109" stroke="#E0E7FF" stroke-opacity=".5" stroke-width="3" fill="none" stroke-linecap="round"/>
  <g clip-path="url(#hc${id})"><path d="M14.1-120.7L80.6-97.5L77.6-89L11.2-112.2Z" fill="url(#hs${id})"/><path d="M-14-71L52-56L51-51L-15-66Z" fill="url(#hs${id})" opacity=".9"/></g>
  <ellipse cx="48" cy="-111" rx="21.5" ry="6.2" transform="rotate(19.3 48 -111)" fill="url(#hs${id})"/><ellipse cx="48" cy="-111" rx="17.5" ry="4.2" transform="rotate(19.3 48 -111)" fill="#FFF7D6"/>
  <circle cx="3" cy="1" r="4.2" fill="url(#hs${id})"/>`;
 const el=document.createElement('div');el.className='ghorn'+(RM()?' still':'')+(big?' big':'');el.setAttribute('aria-hidden','true');
 el.innerHTML=`<svg viewBox="0 0 240 190"><g class="hglow"><circle cx="120" cy="44" r="40" fill="url(#hglw)"/></g><defs><radialGradient id="hglw"><stop offset="0" stop-color="#ffd98a" stop-opacity=".75"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient></defs>
  <g transform="translate(50 162)"><g class="hl">${horn('l')}</g></g><g transform="translate(190 162) scale(-1 1)"><g class="hr">${horn('r')}</g></g>
  <g transform="translate(120 44)"><g class="hspark"><path d="M0-15L3-3L15 0L3 3L0 15L-3 3L-15 0L-3-3Z" fill="#fff4cc"/></g></g>
  <g class="hdrops" transform="translate(120 44)">${[[-14,-26],[-4,-34],[8,-30],[16,-20]].map(([dx,dy],i)=>`<circle class="hd" style="--dx:${dx}px;--dy:${dy}px;--dl:${i*40}ms" r="${2.6-i*.3}" fill="${['#F472B6','#FBBF24','#34D399','#60A5FA'][i]}"/>`).join('')}</g></svg>
  <b>ყოჩაღ!</b>`;
 document.body.appendChild(el);setTimeout(()=>{if(typeof gSnd==='function')gSnd('horn')},RM()?150:1150);gBuzz&&gBuzz([0,0,14]);setTimeout(()=>el.remove(),RM()?1900:2700)}
/* ---------- a clip of the win: the closing shot is recorded with the result written on it, and it can go to the feed ----------
   only when you won (or anyone won on a phone two people share); nothing is kept unless you share it */
function gClipStart(G,sc,I){const c=G&&G.ctx,r=G&&G.res?G.res():(G===GAME.domino&&G.phase==='over'?{w:G.score[0]>G.score[1]?c.side:-c.side}:null);
 if(!c||!r||ECO()||typeof MediaRecorder==='undefined'||typeof G3D==='undefined')return null;const win=c.mode==='local'?r.w!==2:isPlayer(c)&&r.w===c.side;if(!win)return null;
 const src=G3D.cv;if(!src||typeof src.captureStream!=='function')return null;
 const mt=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm','video/mp4;codecs=avc1','video/mp4'].find(t=>{try{return MediaRecorder.isTypeSupported(t)}catch(e){return false}});if(!mt)return null;
 const k=Math.min(1,960/Math.max(src.width,src.height)),W=Math.max(2,Math.round(src.width*k/2)*2),H=Math.max(2,Math.round(src.height*k/2)*2),cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d');
 let rec;try{rec=new MediaRecorder(cv.captureStream(30),{mimeType:mt,videoBitsPerSecond:3e6})}catch(e){return null}
 const g=GAMES.find(z=>z.id===(c.gk||S.game))||{n:''},FS='"Noto Sans Georgian","DejaVu Sans",system-ui,sans-serif',chunks=[],u=Math.min(W,H)/100;
 const big=c.mode==='local'?String(c.names[r.w]||'').split(' ')[0]+' მოიგო!':'მოვიგე!';
 G3D.rec=(s,now)=>{x.drawImage(s,0,0,W,H);const a=Math.max(0,Math.min(1,(now-I.t0-500)/700));if(!a)return;x.save();x.globalAlpha=a;
  const gr=x.createLinearGradient(0,H*.62,0,H);gr.addColorStop(0,'rgba(10,6,4,0)');gr.addColorStop(1,'rgba(10,6,4,.82)');x.fillStyle=gr;x.fillRect(0,H*.62,W,H*.38);
  x.fillStyle='#F4BC4C';x.font=`800 ${5.2*u}px ${FS}`;x.fillText(g.n,6*u,H-17*u);x.fillStyle='#FFF7EA';x.font=`800 ${11*u}px ${FS}`;x.fillText(big,5.5*u,H-6*u);
  x.font=`800 ${4.2*u}px ${FS}`;x.fillStyle='rgba(255,247,234,.8)';const t='Peera',tw=x.measureText(t).width;x.fillText(t,W-tw-5*u,7*u);kDraw(x,W-tw-12.4*u,1.6*u,6.6*u);x.restore()};
 rec.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data)};
 rec.onstop=()=>{if(G3D.rec)G3D.rec=null;const b=new Blob(chunks,{type:mt.split(';')[0]});if(b.size>1500&&G.ctx===c){c.clip=b;if(S.game===(c.gk||S.game)&&G.render)G.render()}};
 try{rec.start(250)}catch(e){G3D.rec=null;return null}
 let done=false;const stop=()=>{if(done)return;done=true;setTimeout(()=>{try{if(rec.state!=='inactive')rec.stop()}catch(e){}G3D.rec=null},700)};setTimeout(stop,I.d+2500);return stop}
A.gclip=()=>{const G=GAME[S.game],c=G&&G.ctx;if(!c||!c.clip)return;const g=GAMES.find(z=>z.id===(c.gk||S.game))||{n:''},ext=c.clip.type.includes('mp4')?'mp4':'webm';
 const f=new File([c.clip],'sufra-'+(g.id||'game')+'.'+ext,{type:c.clip.type});compose({text:`მოვიგე ${gIn(g.n)}! #თამაშები`,files:[f]})};
/* my own hands at the 3D table, and the weather in the yards (by the season, or as chosen) */
const gHandsOn=()=>store.get('ghands',true)!==false;
A.ghands=t=>{const on=!gHandsOn();store.set('ghands',on);gSwFlip(t,on);gRedraw()};
const GWX={auto:'სეზონის მიხედვით',clear:'მოწმენდილი',snow:'თოვლი',rain:'წვიმა'};
const gwxSet=()=>{const v=store.get('gwx','auto');return GWX[v]?v:'auto'};
A.gwx=()=>{const cur=gwxSet();sheet(head('ამინდი')+`<div class="gmenu">${Object.keys(GWX).map(k=>`<button data-a="gwxset" data-v="${k}"${k===cur?' aria-pressed="true"':''}>${ic(k===cur?'check':'drop')}<span><b>${GWX[k]}</b><br><small class="muted">${{auto:'ზამთარში ზოგჯერ თოვს, გაზაფხულსა და შემოდგომაზე წვიმს',clear:'ყოველთვის მშრალი ამინდი',snow:'ეზოში და აივანზე თოვს',rain:'ეზოში და აივანზე წვიმს'}[k]}</small></span></button>`).join('')}</div>`,'short')};
/* the card table's room, and a camera that looks round the table like a pair of eyes */
/* ---------- who sits at the card table: the players sheet ----------
   the seats along the top (tap one), the ten characters below (tap one to seat it there; if it sat elsewhere the two swap).
   a choice made here stays for the next games; "every game at random" brings the shuffle back. the sheet redraws in place, so back closes it in one step */
const CASTSN={1:'მარცხნივ',2:'პირისპირ',3:'მარჯვნივ'};
const castEdit=id=>{const c=GAME[id]&&GAME[id].ctx;return CASTG.includes(id)&&!S.page&&(!c||c.mode==='bot')};
const castSeatsOf=id=>id==='bura'?[2]:id==='durak'&&DK.SE?DK.SE.filter(p=>p):id==='domino'&&typeof dmSeats==='function'?dmSeats(DM.np||4).filter(p=>p):[1,2,3];
/* a seat plate that opens the sheet on that seat */
const castTap=p=>castEdit(gCur())?` data-a="gcast" data-s="${p}" role="button" tabindex="0" title="მოთამაშის შეცვლა"`:'';
let CASTSEL=1;
function castSheetHTML(){const id=gCur(),seats=castSeatsOf(id);if(!seats.includes(CASTSEL))CASTSEL=seats[0];const rnd=castRandOn(),pic=store.get('gcast','pic')!=='3d';
 const who=c=>{const p=seats.find(q=>TCAST[q]===c);return p?p:0};
 return head('მოთამაშეები')+`<div class="castsh">
  ${seats.length>1?`<div class="cseats" role="group" aria-label="ადგილი">${seats.map(p=>{const c=castBy(TCAST[p]);return `<button class="cseat" data-a="gcastseat" data-s="${p}" aria-pressed="${p===CASTSEL}">${castAv(c.id,46)}<b>${esc(c.n)}</b><small>${CASTSN[p]}</small></button>`}).join('')}</div>
  <p class="chint">${esc(CASTSN[CASTSEL])} ზის <b>${esc(castBy(TCAST[CASTSEL]).n)}</b>. აირჩიე, ვინ დაჯდეს მის ადგილზე</p>`:`<p class="chint">პირისპირ ზის <b>${esc(castBy(TCAST[CASTSEL]).n)}</b>. აირჩიე, ვინ დაჯდეს მის ადგილზე</p>`}
  <div class="cgrid">${castFree().map(c=>{const p=who(c.id);return `<button class="cpick${p===CASTSEL?' cur':p?' busy':''}" data-a="gcastpick" data-c="${c.id}" aria-pressed="${p===CASTSEL}" aria-label="${esc(c.n)}, ${esc(c.d)}${p&&p!==CASTSEL?', ზის '+CASTSN[p]:''}">${castAv(c.id,58)}<b>${esc(c.n)}</b>${p&&p!==CASTSEL?`<small>${CASTSN[p]}</small>`:''}</button>`}).join('')}</div>
  <div class="gmenu">
   <button data-a="gcastroll">${ic('dice')}<span>აურიე ახლავე</span></button>
   <button data-a="gcastr" aria-pressed="${rnd}">${ic('turn')}<span>ყოველ ახალ თამაშზე შემთხვევით</span><i class="sw${rnd?' on':''}" aria-hidden="true"></i></button>
  </div>
  ${g3Want()?`<div class="seg" role="group" aria-label="პერსონაჟების სახე"><button data-a="gcaststy" data-v="pic" aria-pressed="${pic}">ნახატი პერსონაჟები</button><button data-a="gcaststy" data-v="3d" aria-pressed="${!pic}">3D ფიგურები</button></div>`:''}
 </div>`}
A.gcast=t=>{const s=t&&t.dataset&&+t.dataset.s;if(s)CASTSEL=s;navMark('gcast',()=>A.gcast());sheet(castSheetHTML(),'short castp')};
const castRedrawSheet=()=>{const pn=$('#sheet .panel.castp');if(pn)pn.innerHTML=castSheetHTML()};
/* a change at the table: names everywhere, the durak tally keeps counting for the same company, and the game draws again */
function castChanged(save){castSync();if(save){store.set('jkcast',TCAST.slice(1));store.set('jkcastr',false)}else if(!castRandOn())store.set('jkcast',TCAST.slice(1));
 if(typeof DK!=='undefined'&&DK.fools)DK.fools.cast=TCAST.slice();castRedrawSheet();gRedraw();if(typeof g3Need==='function')g3Need()}
A.gcastseat=t=>{CASTSEL=+t.dataset.s||1;castRedrawSheet()};
A.gcastpick=t=>{const c=t.dataset.c;if(!castBy(c))return;const cur=TCAST[CASTSEL];if(cur===c)return;const o=[1,2,3].find(p=>p!==CASTSEL&&TCAST[p]===c);if(o)TCAST[o]=cur;TCAST[CASTSEL]=c;if(typeof gSnd==='function')gSnd('card',.5);castChanged(true)};
A.gcastroll=()=>{const pool=shuffle(CAST_FREE.slice());TCAST[1]=pool[0];TCAST[2]=pool[1];TCAST[3]=pool[2];castChanged(false)};
A.gcastr=()=>{const on=!castRandOn();store.set('jkcastr',on);if(!on)store.set('jkcast',TCAST.slice(1));castRedrawSheet()};
/* the games with people at the table, and the switch between the drawn characters and the sculpted figures (the table menu has it too) */
const CASTP=['joker','durak','bura','domino','loto','chess','shashi','nardi','egg'];
A.gcaststy2=t=>{const on=store.get('gcast','pic')==='3d';store.set('gcast',on?'pic':'3d');gSwFlip(t,on);gRedraw();if(typeof g3Need==='function')g3Need()};
A.gcaststy=t=>{store.set('gcast',t.dataset.v==='3d'?'3d':'pic');castRedrawSheet();gRedraw();if(typeof g3Need==='function')g3Need()};
const JKROOMN={lounge:'ღამის ლაუნჯი',room:'ძველი ოთახი ხალიჩით'},GLOOKN={auto:'თვალებით',tilt:'თვალებით და ტელეფონის მოტრიალებით',off:'გაჩერებული'};
const jkRoomSet=()=>store.get('jkroom','lounge')==='room'?'room':'lounge';
const gLookSet2=()=>{const v=store.get('glook','auto');return GLOOKN[v]?v:'auto'};
A.jkroom=()=>{const cur=jkRoomSet();sheet(head('ოთახი')+`<div class="gmenu">${Object.keys(JKROOMN).map(k=>`<button data-a="jkroomset" data-v="${k}"${k===cur?' aria-pressed="true"':''}>${ic(k===cur?'check':'home')}<span><b>${JKROOMN[k]}</b><br><small class="muted">${{lounge:'მუქი ლურჯი მაგიდა ოქროსფრით, მინის კედლის მიღმა ღამის ქალაქი',room:'მწვანე მაუდი, კედელზე ქართული ხალიჩა'}[k]}</small></span></button>`).join('')}</div>`,'short')};
A.jkroomset=t=>{store.set('jkroom',t.dataset.v==='room'?'room':'lounge');closeSheet();gRedraw()};
/* the domino table's room: the yard as it always was, or the night lounge of the card table */
const DMROOMN={yard:'ეზო',lounge:'ღამის ლაუნჯი'};
const dmRoomSet=()=>store.get('dmroom','yard')==='lounge'?'lounge':'yard';
A.dmroom=()=>{const cur=dmRoomSet();sheet(head('ოთახი')+`<div class="gmenu">${Object.keys(DMROOMN).map(k=>`<button data-a="dmroomset" data-v="${k}"${k===cur?' aria-pressed="true"':''}>${ic(k===cur?'check':'home')}<span><b>${DMROOMN[k]}</b><br><small class="muted">${{yard:'ეზოს ფიცრები, ფირუზისფერი მაუდი',lounge:'მუქი ლურჯი მაგიდა ოქროსფრით, მინის კედლის მიღმა ღამის ქალაქი'}[k]}</small></span></button>`).join('')}</div>`,'short')};
A.dmroomset=t=>{store.set('dmroom',t.dataset.v==='lounge'?'lounge':'yard');closeSheet();gRedraw()};
A.gcam=()=>{const cur=gLookSet2();sheet(head('კამერა')+`<div class="gmenu">${Object.keys(GLOOKN).map(k=>`<button data-a="glookset" data-v="${k}"${k===cur?' aria-pressed="true"':''}>${ic(k===cur?'check':'eye')}<span><b>${GLOOKN[k]}</b><br><small class="muted">${{auto:'ვისი სვლაცაა, იქით გაიხედავ. თითის გასმით მაგიდის გარშემო მიმოიხედავ',tilt:'იგივე, და ტელეფონს საითაც მიატრიალებ, იქით გაიხედავ, როგორც თავის მიბრუნებით',off:'კადრი არ მოძრაობს'}[k]}</small></span></button>`).join('')}</div>`,'short')};
A.glookset=async t=>{const v=t.dataset.v;if(!GLOOKN[v])return;
 if(v==='tilt'){const D=window.DeviceOrientationEvent;if(!D){toast('ამ მოწყობილობას დახრის სენსორი არ აქვს');return}if(typeof D.requestPermission==='function'){try{if(await D.requestPermission()!=='granted'){toast('დახრაზე წვდომა არ მოგვცა');return}}catch(e){toast('დახრაზე წვდომა ვერ მივიღეთ');return}}}
 store.set('glook',v);closeSheet();if(typeof g3GyroOn==='function')g3GyroOn(v==='tilt');if(typeof G3D!=='undefined'&&G3D.sc&&G3D.sc.look){G3D.sc.look.on=v!=='off';g3Need()}gRedraw()};
A.gwxset=t=>{store.set('gwx',t.dataset.v);closeSheet();if(typeof G3S!=='undefined')for(const k of['nardi','shashi','domino'])delete G3S[k];gRedraw()};
