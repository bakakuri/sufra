/* The joker table as the app draws it: a picture of a room with the table seen from behind my chair (one stage of
   1080×1920 laid over the screen as a film frame, filling it), and over it the cards on the felt, the others' plates,
   the trump lying up on the felt, the tricks taken in piles; at the top the hand and what has been said, the score
   notebook in the corner; at the bottom what happens now, my choice (the trump, my bid), my plate and my cards in a fan.
   The engine (games-engines.js) stays as it is: this only draws it. The online table draws through the same stage. */

/* where things are on the stage: 0 is me (at the bottom), 1 left, 2 across, 3 right */
const JKST={w:1080,h:1920,focus:905,cardW:150,trump:[330,640],trumpTurn:-.18,felt:[540,905],feltR:[468,352],
 seats:[{hand:[540,1790],plate:[540,1560],pile:[700,1215],slot:[540,1036],turn:-.03},{hand:[60,860],plate:[206,905],pile:[230,1120],slot:[392,905],turn:.13},
  {hand:[540,470],plate:[540,405],pile:[745,640],slot:[540,770],turn:.04},{hand:[1020,860],plate:[874,905],pile:[850,1120],slot:[688,905],turn:-.12}]};
const JKA={note:false,said:{},bids:null,dealt:null,sweepK:'',sweepT:0,lastK:'',from:null};
/* the stage over a box: filling it, cut at the sides (a narrow phone) or at the top and the bottom around the felt */
function jkaMap(W,H){const s=Math.max(W/JKST.w,H/JKST.h),dx=(W-JKST.w*s)/2,h=JKST.h*s,dy=h<=H+.5?(H-h)/2:Math.min(0,Math.max(H-h,H*.48-JKST.focus*s));
 return{W,H,s,dx,dy,at:([x,y])=>[dx+x*s,dy+y*s],len:v=>v*s,cw:JKST.cardW*s}}
const jkaPos=(p,extra='')=>`left:${p[0].toFixed(1)}px;top:${p[1].toFixed(1)}px;${extra}`;
const JKAC={light:'#F2EEE6',muted:'rgb(242 238 230/.7)',gold:'#F5B544',ok:'#3CCB9A',bad:'#FF6B6B'};
const jkaInk=s=>c4On()?SC4[s]:isRed(s)?'#D3122E':'#17110E';
const jkaInkDark=s=>c4On()?({s:'#F2EEE6',c:'#62D18E',h:'#FF8A9A',d:'#8DB0FF'})[s]:isRed(s)?'#FF8A9A':'#F2EEE6';
const jkaKey=c=>c.j?'j'+c.j:c.s+c.r;
/* a little turn of its own for every card, the same each time */
function jkaJit(c,amt){const k=jkaKey(c);let h=0;for(let i=0;i<k.length;i++)h=(h*31+k.charCodeAt(i))%1000;return(h/1000-.5)*2*amt}
const JKSTAR='<svg viewBox="0 0 100 100" aria-hidden="true"><path fill="currentColor" d="M50 6l12.9 31.2 33.6 2.6-25.6 21.9 8 32.8L50 76.8 21.1 94.5l8-32.8L3.5 39.8l33.6-2.6z"/></svg>';
/* a card's face as the app paints it: cream paper, the rank and the suit in the corner, a big suit (or the court's picture) */
function jkaCard(c,w,o={}){const st=`--w:${w.toFixed(1)}px;${o.style||''}`,tag=o.tag||'div',at=o.attr||'';
 const cls=`jkc${o.dim?' dim':''}${o.glow?' glow':''}${o.cls?' '+o.cls:''}`;
 if(!c)return `<${tag} class="${cls} back" style="${st}"${at}><i class="jkc-bk"><i>${JKSTAR}</i></i></${tag}>`;
 if(c.j)return `<${tag} class="${cls} jk${c.j===2?' j2':''}" style="${st}"${at}><span class="jkc-j">${JKSTAR}<b>ჯოკერი</b></span>${o.under||''}</${tag}>`;
 const court=c.r>=11&&c.r<=13;
 return `<${tag} class="${cls}${court?' court':''}" style="${st};--ink:${jkaInk(c.s)}"${at}>${court?`<span class="jkc-pic">${jFci(c)}</span>`:`<span class="jkc-big">${suitSvg(c.s)}</span>`}<span class="jkc-cor"><b${c.r===10?' class="t"':''}>${rkTxt(c.r)}</b>${suitSvg(c.s)}</span>${o.under||''}</${tag}>`}
const jkaTile=(t,choosing,size=26)=>`<span class="jka-tt" style="--z:${size}px">${choosing?'<b>?</b>':t?`<i style="color:${jkaInk(t)}">${suitSvg(t)}</i>`:`<i class="x">${ic('x')}</i>`}</span>`;

/* the view of a table: the same for a game against the computer and one with people. Seats are counted from me */
function jkaPips(b,t){const col=b==null?JKAC.muted:t>b?JKAC.bad:t===b?JKAC.ok:JKAC.light;
 return `<span class="jka-pips" style="--c:${col};--a:${b==null?.06:.13}"><span><small>ნათქვამი</small><b${b==null?' class="mu"':''}>${b==null?'–':b===0?'პასი':b}</b></span><i></i><span><small>წაიღო</small><b class="tk">${t}</b></span></span>`}
function jkaResult(v,r){if(v.phase!=='handover'||!v.hist||!v.hist.length)return'';const{hand,prem}=jLast(v.hist);if(!hand)return'';const p=v.P(r),x=hand.p[p]+(prem?prem.p[p]:0),ok=hand.b[p]===hand.t[p],kh=hand.b[p]>0&&hand.t[p]===0,col=ok?JKAC.ok:kh?JKAC.bad:JKAC.muted;
 return `<span class="jka-res" style="--c:${col}">${ok?'✓':'✗'} ${x>0?'+':x<0?'−':''}${Math.abs(x)}</span>`}
const jkaFace=(v,r,size,turn)=>`<span class="jka-face${turn?' turn':''}" style="--s:${size}px">${v.face(r,size)}</span>`;
function jkaPlate(v,r,m){const p=v.P(r),turn=v.turnOf(r),t=v.took(r);
 return `<div class="jka-plate${turn?' turn':''}" style="${jkaPos(m.at(JKST.seats[r].plate))}" data-k="pl${r}"><span class="jka-pf">${jkaFace(v,r,40,turn)}${p===v.dealer?'<i class="jka-dl" title="დამრიგებელი">დ</i>':''}${turn&&v.phase!=='play'?'<i class="jka-think">…</i>':''}</span>
  <b class="jka-pn">${esc(v.name(r))}</b>${v.away&&v.away(r)?'<small class="jka-aw">გავიდა · ბოტი</small>':''}${jkaPips(v.bids[p],t)}<small class="jka-psc${v.score[p]<0?' neg':''}">${v.score[p]} ქულა</small>${jkaResult(v,r)}</div>`}
function jkaPile(n,w){let h='';for(let i=0;i<Math.min(n,6);i++)h+=`<span class="jka-pc" style="transform:translate(${(i*1.2).toFixed(1)}px,${(-i*1.6).toFixed(1)}px) rotate(${((i%2?-1:1)*(.05+i*.012)).toFixed(3)}rad)">${jkaCard(null,w)}</span>`;
 return `${h}<b class="jka-pn2${n?'':' z'}">${n}</b>`}
function jkaTrump(v,w){const ch=v.phase==='trump';let thing;
 if(ch)thing=jkaCard(null,w);else if(v.trumpCard)thing=jkaCard(v.trumpCard,w);
 else thing=`<span class="jka-plq" style="--w:${w.toFixed(1)}px">${v.trump?`<i style="color:${jkaInk(v.trump)}">${suitSvg(v.trump)}</i>`:'<i class="x"><svg viewBox="0 0 10 10"><path d="M2 2l6 6M8 2l-6 6"/></svg></i>'}<b>${v.trump?SN[v.trump]:'უკოზირო'}</b></span>`;
 return `<span class="jka-trc" style="transform:rotate(${JKST.trumpTurn}rad)" data-k="tr${v.h}${ch?'c':''}">${thing}</span><span class="jka-trl">${ch?'კოზირი ირჩევა…':v.trump?'კოზირი: '+SN[v.trump]:'უკოზირო'}</span>`}
function jkaTrick(v,m){const sw=v.win!=null&&v.trick.length===4;
 return `<div class="jka-trick${sw?' full':''}" data-k="tk${v.h}-${v.tricksN}">${v.trick.map((e,i)=>{const r=v.R(e.p),seat=JKST.seats[r],to=m.at(seat.slot),j=[jkaJit(e.card,m.len(10)),jkaJit(e.card,m.len(8))],x=to[0]+j[0],y=to[1]+j[1],rot=seat.turn+jkaJit(e.card,.07);
  const from=r===0&&JKA.from?JKA.from:m.at(seat.hand),pile=sw?m.at(JKST.seats[v.R(v.win)].pile):null,won=v.win!=null&&e.p===v.win;
  const call=e.card.j?`<span class="jka-call">${e.jm==='hi'?'მაღალი':e.js?'წაიღოს':'დაბალი'}${e.js?`<i style="color:${jkaInkDark(e.js)}">${suitSvg(e.js)}</i>`:''}</span>`:'';
  return jkaCard(e.card,m.cw,{cls:'jka-tc'+(r?' op':' me'),glow:won,under:call,attr:` data-k="c${jkaKey(e.card)}"`,style:`left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;--r:${rot.toFixed(3)}rad;--fx:${(from[0]-x).toFixed(1)}px;--fy:${(from[1]-y).toFixed(1)}px;--r0:${r===0?0:r===1?-.6:r===3?.6:.3}rad;--s0:${r===0?1.05:.55};--d:${r===0?360:520}ms${pile?`;--px:${(pile[0]-x).toFixed(1)}px;--py:${(pile[1]-y).toFixed(1)}px;--pr:${i%2?-.06:.06}rad;--pd:${i*35}ms`:''}`})}).join('')}</div>`}
/* a ხიშტი stamped in red, a section premium in gold */
function jkaHandFx(v,m){const{hand,prem}=jLast(v.hist||[]);if(!hand)return'';const kh=[0,1,2,3].filter(p=>hand.b[p]>0&&hand.t[p]===0),pr=prem?[0,1,2,3].filter(p=>prem.p[p]!==0):[];if(!kh.length&&!pr.length)return'';
 const sg=x=>`${x>0?'+':x<0?'−':''}${Math.abs(x)}`;
 return `<div class="jka-hfx${kh.length?' kh':''}" style="${jkaPos(m.at(JKST.felt))}" data-k="hfx${v.hist.length}">${kh.length?`<b class="r">ხიშტი!</b><span>${kh.map(p=>esc(v.who(p))+' '+sg(hand.p[p])).join(' · ')}</span>`:''}${pr.length?`<b class="g">${JKSTAR}სექციის პრემია</b><span>${pr.map(p=>esc(v.who(p))+' '+sg(prem.p[p])).join(' · ')}</span>`:''}</div>`}
/* the score notebook as it lies on the table: a little page with everyone's points */
function jkaMini(v){const best=Math.max(...v.score);
 return `<button class="jka-mini" data-a="jkanote" aria-label="ქულების ფურცელი"><b>რვეული</b><i></i>${[0,1,2,3].map(r=>{const p=v.P(r);return `<span${r===0?' class="me"':''}><em>${esc(r===0?'მე':v.short(r))}</em>${v.score[p]===best&&best>0?`<i class="st">${JKSTAR}</i>`:''}<b${v.score[p]<0?' class="neg"':''}>${v.score[p]}</b></span>`}).join('')}</button>`}
function jkaTop(v){const said=['bid','play'].includes(v.phase)?v.bids.filter(b=>b!=null):[],t=said.reduce((a,b)=>a+b,0),all=said.length===4,d=t-v.n,bc=all&&d!==0?(d<0?'#8DB0FF':JKAC.bad):'';
 return `<div class="jka-top"><button class="jka-back" data-a="${v.back}" aria-label="უკან">${ic('back')}</button><div class="jka-tl"><span class="jka-gl">${jkaTile(v.trump,v.phase==='trump')}<b>${v.title?esc(v.title)+' · ':''}ხელი ${Math.min(v.h+1,v.of)}/${v.of} · ${v.n} კარტი</b></span>
  ${said.length?`<span class="jka-gl said"${bc?` style="--bc:${bc}"`:''}><span class="mu">ნაძახები </span><b>${t}/${v.n}</b>${all&&d!==0?`<b style="color:${bc}">&nbsp; ${d<0?'შეტენვა '+(-d):'წაგლეჯა '+d}</b>`:!all?`<span class="mu">&nbsp; ${4-said.length} ამბობს</span>`:''}</span>`:''}</div>${jkaMini(v)}</div>`}
function jkaBidPad(v){const n=v.n,f=v.forbidden,hn=v.hint,N=n+1,cols=N<=5?N:Math.ceil(N/2);
 return `<div class="jka-bids" style="--c:${cols}">${Array.from({length:N},(_,x)=>{const no=x===f,on=x===hn&&!no;return `<button data-a="${v.acts.bid}" data-v="${x}" class="${no?'no':''}${on?' on':''}"${no?` disabled aria-label="${x}: დამრიგებელს არ შეუძლია"`:''}><b>${x}</b>${x===0?'<small>პასი</small>':''}</button>`}).join('')}</div>`}
function jkaTrumpPad(v){const hint=v.trumpHint;
 return `<div class="jka-tps">${SUITS.map(x=>`<button data-a="${v.acts.trump}" data-s="${x}" class="${hint===x?'on':''}" aria-label="${SN[x]}"><i style="color:${jkaInk(x)}">${suitSvg(x)}</i><span>${SN[x]}</span></button>`).join('')}<button class="nt${hint===null?' on':''}" data-a="${v.acts.trump}" data-s="">${ic('x')}<span>უკოზირო</span></button></div>`}
function jkaPanel(v){if(v.phase==='trump'&&v.myTurn)return `<div class="jka-pane">${jkaTrumpPad(v)}</div>`;if(v.phase==='bid'&&v.myTurn)return `<div class="jka-pane">${jkaBidPad(v)}</div>`;
 if(v.phase==='handover'&&(v.acts.next||v.acts.rev))return `<div class="jka-two">${v.acts.rev?`<button class="jka-ob" data-a="${v.acts.rev}">მიმოხილვა</button>`:''}${v.acts.next?`<button class="jka-gb" data-a="${v.acts.next}">შემდეგი ხელი</button>`:''}</div>`;
 if(v.phase==='over')return `<div class="jka-two over"><button class="jka-ob" data-a="jkanote">ქულები</button>${v.acts.again?`<button class="jka-gb big" data-a="${v.acts.again}">ახალი თამაში</button>`:`<p class="jka-an">${esc(v.againNote||'')}</p>`}</div>`;return''}
function jkaStatus(v){let t='';const L=v.left||'';
 if(v.phase==='trump')t=v.myTurn?'პირველი სამი კარტით აირჩიე კოზირი'+L:esc(v.name(v.R(v.cur)))+' ირჩევს კოზირს…';
 else if(v.phase==='bid'){if(!v.myTurn)t=esc(v.name(v.R(v.cur)))+' ამბობს…';else{const f=v.forbidden;t='რამდენს წაიღებ?'+(f>=0?` დამრიგებელი ხარ, ${f}-ს ვერ იტყვი`:'')+L}}
 else if(v.phase==='play')t=v.win!=null?(v.R(v.win)===0?'ეს ხელი შენ წაიღე':esc(v.took1(v.win))):v.myTurn?'შენი სვლაა'+L:esc(v.name(v.R(v.cur)))+' ფიქრობს…';
 else if(v.phase==='handover'){const{hand,prem}=jLast(v.hist||[]);const me=v.P(0),x=(hand?hand.p[me]:0)+(prem?prem.p[me]:0);t=`ხელი დასრულდა. შენ: ${x>0?'+':''}${x}${prem?' · სექციის პრემია':''}`}
 return `<div class="jka-sr">${v.lastT&&v.phase==='play'&&v.acts.last?`<button class="jka-last" data-a="${v.acts.last}">${ic('cards')}<span>ბოლო ხელი</span></button>`:''}<p class="jka-st status${v.myTurn?' mine':''}" role="status">${t}</p></div>`}
function jkaMe(v){if(!v.seated)return `<div class="jka-me watch"><span>შენ უყურებ. კარტები მხოლოდ მოთამაშეებს უჩანთ.</span></div>`;const p=v.P(0),turn=v.turnOf(0),b=v.bids[p],need=b==null?null:b-v.took(0);
 return `<div class="jka-me${turn?' turn':''}"><span class="jka-pf">${jkaFace(v,0,32,turn)}${p===v.dealer?'<i class="jka-dl">დ</i>':''}</span><span class="grow"><b>${esc(ME.name)}</b><small><b${v.score[p]<0?' class="neg"':''}>${v.score[p]}</b> ქულა${v.phase==='play'&&need!=null&&(need>0||b>0)?`<b style="color:${need===0?JKAC.ok:need>0?JKAC.gold:JKAC.bad}"> · ${need>0?'კიდევ '+need:need===0?'შესრულდა':'მეტი წაიღე'}</b>`:''}</small></span>${jkaPips(b,v.took(0))}${jkaResult(v,0)}</div>`}
/* my cards: a fan held at the bottom, the ones I may play standing up */
function jkaHand(v,W){if(!v.seated)return'';const cw=Math.max(54,Math.min(78,W/5.4)),ch=cw*1.43,choosing=v.phase==='trump'&&v.myTurn,cards=choosing?v.first3:v.hand,total=choosing?v.n:cards.length,playing=v.phase==='play'&&v.myTurn;
 const step=total<=1?0:Math.min(cw*.8,(W-cw-24)/(total-1)),turn=total<=1?0:Math.min(.07,.5/(total-1)),fresh=JKA.dealt!==v.dealKey;
 let h='';for(let i=0;i<total;i++){const k=i-(total-1)/2,c=cards[i],up=c&&playing&&v.legal.includes(c),left=W/2+k*step-cw/2,top=12+k*k*1.6+(up?-12:0);
  const st=`left:${left.toFixed(1)}px;top:${top.toFixed(1)}px;--r:${(k*turn).toFixed(3)}rad;--o:${i}`;
  h+=c?jkaCard(c,cw,{tag:'button',cls:'jka-hc'+(up?' up':'')+(fresh?' in':''),dim:playing&&!v.legal.includes(c),style:st,attr:` data-a="${v.acts.card}" data-i="${v.idx(c)}" data-k="h${jkaKey(c)}" aria-label="${cardName(c)}"`})
   :jkaCard(null,cw,{cls:'jka-hc ghost',style:st})}
 return `<div class="jka-hand" style="height:${(ch+30).toFixed(0)}px" aria-label="შენი კარტები">${h}</div>`}
/* the end: the first three on a podium, the fourth beside it */
function jkaOver(v){const order=[0,1,2,3].sort((a,b)=>v.score[b]-v.score[a]),won=v.seated&&order[0]===v.P(0);
 const step=pl=>{const p=order[pl-1],r=v.R(p),hs={1:58,2:40,3:28}[pl];return `<div class="jka-ps">${pl===1?`<i class="st">${JKSTAR}</i>`:''}${jkaFace(v,r,pl===1?54:44,pl===1)}<b${r===0?' class="me"':''}>${esc(v.who(p))}</b><span${v.score[p]<0?' class="neg"':''}>${v.score[p]}</span><em class="${pl===1?'g':''}" style="height:${hs}px">${pl}</em></div>`};
 const four=order[3];
 return `<div class="jka-over" data-k="over"><div class="jka-ob2"><b class="t${won?' w':''}">${won?'მოიგე!':'თამაში დასრულდა'}</b><span class="s">${won?'ყველაზე მეტი ქულა შენ დააგროვე':'გაიმარჯვა: '+esc(v.who(order[0]))}</span>${won&&v.reward?`<span class="rw">${ic('coin')}+${v.reward} მონეტა</span>`:''}
  <div class="jka-pod">${step(2)}${step(1)}${step(3)}</div><div class="jka-4"><em>4</em><b${v.R(four)===0?' class="me"':''}>${esc(v.who(four))}</b><span${v.score[four]<0?' class="neg"':''}>${v.score[four]}</span></div></div></div>`}
/* the notebook opened over the table: the whole score sheet */
function jkaNote(v){return `<div class="jka-note" data-k="note"><div class="jka-nbg" data-a="jkanote"></div><div class="jka-np"><div class="jka-nh"><b>ქულების ფურცელი</b><button class="ibtn" data-a="jkanote" aria-label="დახურვა">${ic('x')}</button></div><div class="jka-nb">${jNoteHTML(v.hist,v.score,[0,1,2,3].map(p=>v.full(p)),{len:v.len,h:v.phase==='over'?99:v.h,prem:v.prem!==false,last:0})}</div></div></div>`}
A.jkanote=()=>{JKA.note=!JKA.note;const v=JKA.v;if(v&&v.redraw)v.redraw()};

function jkaHTML(v){return `<div class="view-pad game gx jka" data-g="${v.g}">${jkaInner(v)}</div>`}
function jkaInner(v){const W=window.innerWidth,H=window.innerHeight,m=jkaMap(W,H),over=v.phase==='over';
 const piles=[0,1,2,3].map(r=>{const n=v.took(r);return n>0?`<div class="jka-pile" style="${jkaPos(m.at(JKST.seats[r].pile))}" data-k="pi${r}">${jkaPile(n,m.cw*.4)}</div>`:''}).join('');
 const fr=JKST.feltR,f=m.at(JKST.felt);
 return `<div class="jka-st" aria-hidden="true"><div class="jka-bg" style="left:${m.dx.toFixed(1)}px;top:${m.dy.toFixed(1)}px;width:${(JKST.w*m.s).toFixed(1)}px;height:${(JKST.h*m.s).toFixed(1)}px"><img class="jka-room" src="icons/jk/room.jpg" alt=""><img class="jka-tbl" src="icons/jk/table.webp" alt=""></div>
  <i class="jka-pool" style="left:${f[0].toFixed(0)}px;top:${f[1].toFixed(0)}px;width:${(m.len(fr[0])*2.3).toFixed(0)}px;height:${(m.len(fr[1])*2.3).toFixed(0)}px"></i><i class="jka-vig"></i></div>
 <div class="jka-lay">${over?'':`<div class="jka-tr" style="${jkaPos(m.at(JKST.trump))}">${jkaTrump(v,m.cw*.72)}</div>${piles}${jkaTrick(v,m)}${[1,2,3].map(r=>jkaPlate(v,r,m)).join('')}${v.phase==='handover'?jkaHandFx(v,m):''}`}<div class="jka-fx" data-keep="1"></div></div>
 ${over?jkaOver(v):''}${jkaTop(v)}<div class="jka-bot">${jkaStatus(v)}${jkaPanel(v)}${over?'':jkaMe(v)+jkaHand(v,W)}</div>${JKA.note?jkaNote(v):''}`}
/* what moves on its own: a word said pops over its player's head; the deal flies out from the dealer; the trick, taken,
   is swept to the taker's pile */
function jkaAfter(v){const el=$('.jka',view);if(!el)return;const W=window.innerWidth,H=window.innerHeight,m=jkaMap(W,H),fx=$('.jka-fx',el);
 const bk=v.dealKey;if(!JKA.bids||JKA.bids.k!==bk)JKA.bids={k:bk,b:v.bids.slice()};
 v.bids.forEach((b,p)=>{if(b!=null&&JKA.bids.b[p]==null&&fx){const r=v.R(p),pt=m.at(JKST.seats[r].plate),at=r===2?[pt[0]+m.len(250),pt[1]]:[pt[0],pt[1]-m.len(150)];
  const e=document.createElement('span');e.className='jka-say';e.textContent=b===0?'პასი':String(b);e.style.left=at[0]+'px';e.style.top=at[1]+'px';fx.appendChild(e);setTimeout(()=>e.remove(),2600)}});
 JKA.bids.b=v.bids.slice();
 if(JKA.dealt!==v.dealKey){JKA.dealt=v.dealKey;if(fx&&!RM()&&['bid','trump'].includes(v.phase)){const from=m.at(JKST.seats[v.R(v.dealer)].hand),rounds=Math.min(3,v.n),first=(v.dealer+1)%4,w=m.cw*.7;
   for(let k=0;k<rounds*4;k++){const r=v.R((first+k)%4),to=m.at(JKST.seats[r].hand),e=document.createElement('span');e.className='jka-dc';e.innerHTML=jkaCard(null,w);e.style.left=from[0]+'px';e.style.top=from[1]+'px';fx.appendChild(e);
    const a=e.animate([{transform:'translate(-50%,-50%) rotate(-.4rad) scale(.8)',opacity:1},{transform:`translate(calc(-50% + ${to[0]-from[0]}px),calc(-50% + ${to[1]-from[1]}px)) rotate(${k%2?-.2:.2}rad) scale(.9)`,opacity:0}],{duration:340,delay:k*70,easing:'cubic-bezier(.2,.8,.2,1)',fill:'both'});a.onfinish=()=>e.remove()}}}
 const sk=v.win!=null&&v.trick.length===4?v.dealKey+':'+v.tricksN+':'+v.win:'';
 if(sk&&sk!==JKA.sweepK){JKA.sweepK=sk;clearTimeout(JKA.sweepT);JKA.sweepT=setTimeout(()=>{const t=$('.jka .jka-trick.full',view);if(t)t.classList.add('sw')},740)}}
/* the card I play flies from where it was in my hand */
document.addEventListener('pointerdown',e=>{const b=e.target.closest&&e.target.closest('.jka-hc');if(b){const r=b.getBoundingClientRect();JKA.from=[r.left+r.width/2,r.top+r.height/2]}},true);
addEventListener('resize',()=>{const v=JKA.v;if(v&&v.redraw&&$('.jka',view))v.redraw()});

/* ---------- against the computer ---------- */
function jkaFromJK(g){const nm=p=>p===0?ME.name:g.nm(p),first=s=>String(s||'').split(' ')[0];
 const v={g:'joker',back:'lobby',phase:g.phase,h:g.h,of:JSEQ[g.len].length,len:g.len,n:g.n,trump:g.trump,trumpCard:g.trumpCard,bids:g.bids,taken:g.taken,score:g.score,dealer:g.dealer,cur:g.cur,win:g.win,trick:g.trick||[],hist:g.hist,lastT:g.lastT,
  tricksN:(g.tricks||[]).length,dealKey:'jk'+g.tk+':'+g.h,seated:true,P:r=>r,R:p=>p,name:r=>nm(r),short:r=>first(nm(r)),full:p=>p===0?first(ME.name):first(nm(p)),who:p=>p===0?'შენ':nm(p),took1:w=>castErg(g.ids[w])+' წაიღო ხელი',
  face:(r,s)=>r===0?av('me',s):avAny(g.ids[r],s),myTurn:g.cur===0&&['bid','play','trump'].includes(g.phase)&&g.win==null,prem:!g.opt||g.opt.prem!==false,
  hand:g.hands?g.hands[0]:[],first3:g.first3?g.first3[0]:[],idx:c=>g.hands[0].indexOf(c),reward:10,redraw:()=>g.render(),
  acts:{bid:'jbid',trump:'jtrump',card:'jcard',last:'jlast',rev:g.rev?'jrev':null,next:'jnext',again:'jagain'}};
 v.took=r=>g.taken[r]-(g.win===r&&v.trick.length===4?1:0);v.turnOf=r=>g.cur===r&&['bid','play','trump'].includes(g.phase)&&g.win==null;
 v.forbidden=g.phase==='bid'&&g.cur===0?g.forbidden(0):-1;v.hint=v.myTurn&&g.phase==='bid'&&jHintOn()?jHint(g.hands[0],g.trump,g.n,v.forbidden):-1;
 v.trumpHint=v.myTurn&&g.phase==='trump'&&jHintOn()?g.botTrump(0):undefined;v.legal=g.phase==='play'&&v.myTurn?g.legal(0):[];return v}
{const r0=JK.render;JK.render=function(){if(S.tab!=='games'||S.game!=='joker'||S.page)return;if(this.phase==='setup'){r0.call(this);return}
 const mine=this.cur===0&&['bid','play','trump'].includes(this.phase)&&this.win==null;gTurnSnd(this,mine);
 if(this.hands&&this.hands[0]){if(this.phase==='trump')jSortHand(this.first3[0],null);else jSortHand(this.hands[0],this.trump)}
 if(this.dealAnim){this.dealAnim=0;gSnd('deal')}if(this.newCard!=null){this.newCard=null;gSnd('card')}
 const v=jkaFromJK(this);JKA.v=v;gSaveLater(this);GSCR.html=jkaHTML(v);jkaAfter(v);if(typeof jAuto1==='function')jAuto1(this)}}
/* back from the table: to the joker's page it was opened from */
{const lb=A.lobby;A.lobby=function(...a){const back=S.gFrom;S.gFrom=0;JKA.note=false;const r=lb.apply(this,a);if(back&&PG[back]&&!S.page){S._dir=-1;openPage(back,undefined,null,true)}return r}}

/* ---------- with people (joker-online.js): the same stage, seats counted from my chair ---------- */
function jkaFromJO(){const s=JO.st,t=JO.t,me=JO.seat,base=me>=0?me:0,P=r=>(base+r)%4,R=p=>(p-base+4)%4,live=['bid','play','trump'].includes(s.phase),first=x=>String(x||'').split(' ')[0];
 const myTurn=me>=0&&s.cur===me&&s.win==null&&!JO.wait,hand=me>=0?JO.hand:[],sec=s.dl?Math.max(0,Math.round((s.dl-Date.now())/1000)):0;
 const v={g:'jko',back:'back',title:'მაგიდა #'+JO.id,phase:s.phase,h:s.h,of:JSEQ[s.len].length,len:s.len,n:s.n,trump:s.trump,trumpCard:s.trumpCard||null,bids:s.bids,taken:s.taken,score:s.score||[0,0,0,0],dealer:s.dealer,cur:s.cur,win:s.win,trick:s.trick||[],hist:s.hist,lastT:JO.lastT&&!(s.trick&&s.trick.length===4)?JO.lastT:null,
  tricksN:(s.taken||[]).reduce((a,b)=>a+b,0),dealKey:'jo'+JO.id+':'+s.deal,seated:me>=0,P,R,name:r=>{const p=P(r);return p===me?ME.name:joShort(p)},short:r=>joShort(P(r)),full:p=>p===me?first(ME.name):joShort(p),who:p=>p===me?'შენ':joName(p),took1:w=>joShort(w)+' წაიღო ხელი',
  face:(r,sz)=>{const p=P(r);return p===me?avR('me',sz):joAv(p,sz)},away:r=>joAway(P(r)),myTurn,prem:!s.opt||s.opt.prem!==false,left:myTurn&&sec&&sec<=30?` · ${sec} წმ`:'',
  hand,first3:hand,idx:c=>JO.hand.indexOf(c),reward:0,redraw:()=>joDraw(),againNote:'მასპინძელს შეუძლია ახალი პარტიის დაწყება.',
  acts:{bid:'jkobid',trump:'jkotrump',card:'jkocard',last:'jkolast',rev:JO.rev&&JO.rev.deal===s.deal?'jkorev':null,next:null,again:joIsHost()?'jkoagain':null}};
 v.took=r=>{const p=P(r);return(s.taken[p]||0)-(s.win===p&&v.trick.length===4?1:0)};v.turnOf=r=>{const p=P(r);return s.cur===p&&s.win==null&&live};
 v.forbidden=myTurn&&s.phase==='bid'?JK.forbidden.call({dealer:s.dealer,n:s.n,bids:s.bids},me):-1;v.hint=myTurn&&s.phase==='bid'&&jHintOn()?jHint(JO.hand,s.trump,s.n,v.forbidden):-1;
 v.trumpHint=myTurn&&s.phase==='trump'&&jHintOn()?JK.botTrump.call({first3:{[me]:JO.hand}},me):undefined;v.legal=myTurn&&s.phase==='play'?JK.legal.call({hands:{[me]:JO.hand},trick:s.trick,trump:s.trump},me):[];return v}
{const d0=joDraw;joDraw=function(){const el=$('#jko');if(!el||!JO.t||!joHere(JO.id))return;const t=JO.t,s=JO.st;
 if(t.status!=='play'||!s){el.classList.remove('jka');return d0()}
 const me=JO.seat;if(me>=0&&JO.hand.length>1)jSortHand(JO.hand,s.phase==='trump'?null:s.trump);if(typeof joTrk==='function')joTrk(s);
 if(s.trick&&s.trick.length===4&&s.win!=null)JO.lastT={t:s.trick.map(e=>Object.assign({},e)),w:s.win,deal:s.deal};if(JO.lastT&&JO.lastT.deal!==s.deal)JO.lastT=null;
 const myTurn=me>=0&&s.cur===me&&s.win==null&&!JO.wait;gTurnSnd(JO,myTurn&&['bid','play','trump'].includes(s.phase));
 const v=jkaFromJO();JKA.v=v;if(!el.classList.contains('jka')){el.className='view-pad game jko gx jka';el.innerHTML=''}gPatch(el,jkaInner(v));jkaAfter(v);if(typeof joAuto1==='function')joAuto1()}}

/* the room before the game, as the app's: the table's number, the four chairs two by two (me ringed in the accent), the
   length as three buttons, open to everyone or not, inviting friends, and the start with the bots it will take */
joWaitHTML=function(){const t=JO.t,host=joIsHost(),free=t.seats.filter(x=>!x).length,me=JO.seat;
 const hd=$('#jkoh');if(hd)hd.innerHTML=host?`<button class="ibtn" data-a="jkoclose" aria-label="მაგიდის დახურვა">${ic('trash')}</button>`:'';
 const seat=i=>{const u=t.seats[i];return `<div class="jkw-s${u&&u===ME.id?' me':''}">${u?avR(u,52):`<span class="jkw-e">${ic('plus')}</span>`}<b${u?'':' class="mu"'}>${u?esc(u===ME.id?'შენ':String(pname(u)).split(' ')[0]):'ცარიელი'}</b><small>${u&&u===t.host?'მასპინძელი':u?'მოთამაშე':'ბოტი ჩაჯდება'}</small></div>`};
 const lens=[['quick','სწრაფი','8 ხელი'],['full','სრული','24 ხელი'],['nines','ცხრიანები','16 ხელი']].filter(x=>x[0]!=='nines'||joSrv());
 return `<div class="jkw"><h2>მაგიდა #${t.id}</h2><p>${host?'მოიწვიე მეგობრები ან დაელოდე სხვებს. ცარიელ ადგილებზე დაწყებისას ბოტები ჩასხდებიან.':'ელოდება მასპინძელს, რომ თამაში დაიწყოს.'}</p>
  <div class="jkw-g">${[0,1,2,3].map(seat).join('')}</div><h3>თამაში</h3><div class="jkw-l">${lens.map(([k,l,d])=>`<button data-a="jkolen" data-m="${k}" aria-pressed="${t.len===k}"${host?'':' disabled'}><b>${l}</b><small>${d}</small></button>`).join('')}</div>
  ${host?`${joSrv()?`<label class="jkw-pub"><span class="grow"><b>ღია მაგიდა</b><small>სხვებიც ნახავენ ღია მაგიდებში და შემოუერთდებიან</small></span><input type="checkbox" class="tgl" data-a="jkopub"${t.pub?' checked':''}></label>`:''}<button class="btn ghost jkw-b" data-a="jkoinvite">${ic('uadd')}მეგობრების მოწვევა</button><button class="btn jkw-b big" data-a="jkostart">${free===0?'დაწყება':'დაწყება · '+(free===3?'სამი ბოტით':free===2?'ორი ბოტით':'ერთი ბოტით')}</button>`
   :me>=0?`<button class="btn ghost jkw-b" data-a="jkoleave">მაგიდიდან ადგომა</button>`:`<button class="btn jkw-b big" data-a="jkojoin"${free?'':' disabled'}>${free?'დაჯდომა':'მაგიდა სავსეა'}</button>`}</div>`};
