/* Nardi as the app has it: the people at the table drawn in code as round cartoon figures that breathe, blink, think,
   shake the dice, reach for a checker, cheer and sulk; a flat wooden board (cream felt, red and green points, a tray on
   the right); the other player above the board with what is happening in words, me below it, the dice button at the
   bottom. The rules stay the site's (GAME.nardi); only the picture and the taps are the app's. */
const NDA={sel:null,anim:null,rollAt:0,rollKey:'',seed:1,mood:{},moodT:{},pass:null,moved:0,undo0:null,board:null,dirty:true,raf:0};
const NDK=new WeakMap();

/* ---------- the figures ---------- */
function ndLookOf(id,fem){let k=0;const s=String(id||'');for(let i=0;i<s.length;i++)k=(k*31+s.charCodeAt(i))>>>0;
 const skins=['#F2CDB0','#EBC0A0','#E2AF8C','#D69C77'],hairs=['#1A120D','#2E2219','#4E3220'],shirts=['#2F5D8A','#8E3047','#3E6B47','#2C2C34','#C9A227','#6A4C93','#D9D4C7'];
 const s32=k|0,hi=(s32>>3)%3,si=(s32>>5)%7;return{skin:skins[k%4],hair:hairs[hi<0?1:hi],shirt:shirts[si<0?0:si],fem:fem?1:0,style:fem?'long':'short'}}
const ndPersonLook=id=>{const p=id&&typeof prof==='function'?prof(id):null;return ndLookOf(id,p&&p.gender==='f')};
const NDF={idle:[0,0,.35,0,0,0,0,0],think:[.08,.02,.1,0,.5,0,0,0],roll:[-.05,-.03,.5,.15,.3,0,0,0],reach:[0,.06,.3,0,0,0,0,0],happy:[0,-.05,1,.6,.8,0,1,.5],sad:[.12,.12,-.9,0,.2,1,.2,0],angry:[-.06,.03,-.5,.25,-1,0,0,1]};
const ndHand=(m,right,down)=>m==='think'?(right?[9,-47]:[34,-8]):m==='roll'?(right?[46,-74]:[34,-8]):m==='reach'?(right?[26,down?-4:-92]:[34,-8]):m==='happy'?[50,-100]:m==='sad'?[26,-6]:m==='angry'?[22,-16]:[34,-8];
const ndRGB=h=>{h=String(h||'').replace('#','');if(h.length!==6)h='4F46E5';return[parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)]};
const ndMix=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*t));
const ndCss=(c,a=1)=>`rgba(${c[0]},${c[1]},${c[2]},${a})`;
const ndBack=t=>{const c1=1.70158,c3=c1+1;return 1+c3*Math.pow(t-1,3)+c1*Math.pow(t-1,2)};
function ndFigure(x,w,h,look,o){const W=[255,255,255],K=[0,0,0],WM=[0x7A,0x3B,0x2A],u=w/140,skin=ndRGB(look.skin||'#EBC0A0'),hair=ndRGB(look.hair||'#2E2219'),shirt=ndRGB(look.shirt||'#4F46E5'),fem=!!look.fem,st=look.style||'short';
 const e=ndBack(Math.max(0,Math.min(1,o.blend))),A=NDF[o.from]||NDF.idle,B=NDF[o.mood]||NDF.idle,f=A.map((v,i)=>v+(B[i]-v)*e),mood=o.mood,t=o.t,since=o.since;
 const breath=Math.sin(t*2*Math.PI/3.2)*.9;let bounce=0,shake=0;
 if(mood==='happy')bounce=Math.abs(Math.sin(since*9))*5*Math.max(0,1-since/2.5);
 if(mood==='angry')shake=Math.sin(since*40)*1.6*Math.max(0,1-since/1.2);
 const skinL=ndMix(skin,W,.35),skinD=ndMix(skin,WM,.28);
 const oval=(cx,cy,ww,hh,fill)=>{x.beginPath();x.ellipse(cx,cy,ww/2,hh/2,0,0,Math.PI*2);x.fillStyle=fill;x.fill()};
 const lin=(x0,y0,x1,y1,cols,stops)=>{const g=x.createLinearGradient(x0,y0,x1,y1);cols.forEach((c,i)=>g.addColorStop(stops?stops[i]:i/(cols.length-1),c));return g};
 const rad=(cx,cy,r,cols,stops,fx,fy)=>{const g=x.createRadialGradient(fx??cx,fy??cy,0,cx,cy,r);cols.forEach((c,i)=>g.addColorStop(stops[i],c));return g};
 const stroke=(wd,c)=>{x.lineWidth=wd;x.strokeStyle=c;x.lineCap='round';x.lineJoin='round';x.stroke()};
 const rr=(l,tp,ww,hh,r)=>{x.beginPath();if(x.roundRect)x.roundRect(l,tp,ww,hh,r);else x.rect(l,tp,ww,hh)};
 x.save();x.translate(w/2+shake*u,h-bounce*u);x.scale(u,u);
 /* the body */
 const torso=()=>{x.beginPath();x.moveTo(-52,0);x.bezierCurveTo(-52,-22,-48,-34,-34,-38);x.lineTo(34,-38);x.bezierCurveTo(48,-34,52,-22,52,0);x.closePath()};
 x.save();x.translate(0,3);torso();x.fillStyle=ndCss(K,.1);x.fill();x.restore();
 torso();x.fillStyle=lin(-52,-38,52,0,[ndCss(ndMix(shirt,W,.25)),ndCss(shirt),ndCss(ndMix(shirt,K,.3))],[0,.55,1]);x.fill();
 x.fillStyle=rad(-14,-30,40,[ndCss(W,.18),ndCss(W,0)],[0,1]);x.fill();
 x.beginPath();x.moveTo(-12,-38);x.quadraticCurveTo(0,-24,12,-38);x.closePath();x.fillStyle=ndCss(ndMix(skin,K,.12));x.fill();
 x.beginPath();x.moveTo(-13,-38.5);x.quadraticCurveTo(0,-22,13,-38.5);stroke(2.6,ndCss(ndMix(shirt,K,.25)));
 rr(-9,-56,18,22,6);x.fillStyle=lin(-9,0,9,0,[ndCss(ndMix(skin,K,.08)),ndCss(ndMix(skin,K,.2))]);x.fill();
 /* the arms: each hand goes where the pose puts it, the elbow bends outward */
 const arm=right=>{const s=right?1:-1,a=ndHand(o.from,right,o.down),b=ndHand(mood,right,o.down);let hx=s*(a[0]+(b[0]-a[0])*e),hy=a[1]+(b[1]-a[1])*e;
  if(right&&mood==='roll'){hx+=Math.sin(since*24)*3;hy+=Math.cos(since*24)*2}
  const l1=21,l2=21,sx=s*38,sy=-31,most=l1+l2-.5;let dx=hx-sx,dy=hy-sy,d=Math.hypot(dx,dy);
  if(d>most){hx=sx+dx/d*most;hy=sy+dy/d*most;dx=hx-sx;dy=hy-sy;d=most}
  const base=Math.atan2(dy,dx),k=Math.acos(Math.max(-1,Math.min(1,(l1*l1+d*d-l2*l2)/(2*l1*Math.max(d,.001))))),ang=base+s*(dy<0?k:-k),ex=sx+Math.cos(ang)*l1,ey=sy+Math.sin(ang)*l1;
  const ln=(x0,y0,x1,y1,wd,c)=>{x.beginPath();x.moveTo(x0,y0);x.lineTo(x1,y1);stroke(wd,c)};
  ln(sx,sy,ex,ey,15,ndCss(ndMix(shirt,K,.12)));ln(ex,ey,hx,hy,12,ndCss(ndMix(shirt,K,.06)));ln(sx,sy,ex,ey,6,ndCss(W,.07));
  oval(hx,hy,15,14,rad(hx,hy,8,[ndCss(skinL),ndCss(skin),ndCss(ndMix(skin,WM,.15))],[0,.7,1],hx-2.5,hy-2.5));
  oval(hx-s*5,hy-1.5,6,8,ndCss(ndMix(skin,W,.12)));
  if(right&&mood==='roll')for(const[ox,oy]of[[-5,-9],[4,-7]]){x.save();x.translate(hx+ox,hy+oy);x.rotate(ox*.12);rr(-4.5,-4.5,9,9,2);x.fillStyle='#FFFDF5';x.fill();stroke(.8,'#CFC6B4');oval(-2,-2,2,2,'#1F1612');oval(2,2,2,2,'#1F1612');x.restore()}};
 arm(false);arm(true);
 /* the head */
 x.save();x.translate(0,-84+f[1]*8+breath);x.rotate(f[0]);
 const hairD=ndMix(hair,K,.25);
 if(st==='long'){x.beginPath();x.moveTo(-30,-26);x.bezierCurveTo(-44,-6,-42,30,-36,44);x.quadraticCurveTo(0,52,36,44);x.bezierCurveTo(42,30,44,-6,30,-26);x.closePath();x.fillStyle=lin(-40,-20,40,44,[ndCss(ndMix(hair,W,.12)),ndCss(hairD)]);x.fill()}
 if(st==='pony')oval(30,-26,22,30,ndCss(ndMix(hair,K,.1)));
 for(const s of[-1,1]){oval(s*31.5,2,11,15,ndCss(ndMix(skin,WM,.12)));oval(s*31.5,2,5,8,ndCss(ndMix(skin,WM,.3)))}
 const face=rad(0,0,40,[ndCss(skinL),ndCss(skin),ndCss(skinD)],[0,.55,1],-11,-12);
 oval(0,-3,64,60,face);oval(0,9,58,46,face);oval(-7,-17,28,16,ndCss(W,.16));
 const blush=.22+f[7]*.5;for(const s of[-1,1])oval(s*19,13,15,9,rad(s*19,13,9,[`rgba(232,117,122,${.55*blush})`,'rgba(232,117,122,0)'],[0,1]));
 const shut=Math.max(o.blink,f[6]),lash=ndCss(ndMix(hair,K,.4));
 for(const s of[-1,1]){const ex=s*12.5,ey=-1;
  if(shut>.85){x.beginPath();if(f[2]>.5)x.arc(ex,ey+3,7,Math.PI*1.15,Math.PI*1.85);else{x.moveTo(ex-7,ey+1);x.quadraticCurveTo(ex,ey+4,ex+7,ey+1)}stroke(2.4,ndCss(ndMix(skin,K,.6)))}
  else{x.save();x.beginPath();x.ellipse(ex,ey,8.6,9.8,0,0,Math.PI*2);x.clip();
   x.fillStyle=lin(0,ey-10,0,ey+10,['#DCDFE8','#FFFFFF','#F4F4F8'],[0,.35,1]);x.fillRect(ex-9.6,ey-10.8,19.2,21.6);
   const gz=mood==='think'?[-2.4,-3.2]:mood==='reach'?[0,o.down?3:2.6]:[Math.sin(t*.7)*1.2,.6],ix=ex+gz[0],iy=ey+gz[1];
   oval(ix,iy,14,14,rad(ix,iy,7,['#8A5A32','#5A3518','#2A1608'],[0,.65,1]));oval(ix,iy,7.4,7.4,'#120C10');oval(ix-2.6,iy-2.8,4.6,4.6,'#fff');oval(ix+2.6,iy+2.4,1.8,1.8,'rgba(255,255,255,.85)');
   if(shut>0){x.fillStyle=ndCss(skin);x.fillRect(ex-10,ey-11,20,22*shut)}
   x.restore();
   x.beginPath();x.ellipse(ex,ey,8.8,10,0,Math.PI*1.08,Math.PI*1.92);stroke(fem?2.4:1.8,lash);
   if(fem){x.beginPath();x.moveTo(ex+s*7.6,ey-5);x.lineTo(ex+s*10.6,ey-7.6);stroke(1.8,lash)}}
  const bl=f[4],inner=f[5],by=ey-15-Math.max(0,bl)*2.6;
  x.beginPath();x.moveTo(ex-s*7,by-inner*2.8+(bl<0?-bl*4:0)+2);x.quadraticCurveTo(ex,by-2.6,ex+s*7.5,by+1);stroke(fem?2.6:3.8,ndCss(ndMix(hair,K,.1)))}
 if(look.glasses){for(const s of[-1,1]){x.beginPath();x.arc(s*12.5,-1,11,0,Math.PI*2);stroke(2,'#2A2A30')}x.beginPath();x.moveTo(-2,-2);x.quadraticCurveTo(0,-4,2,-2);stroke(2,'#2A2A30')}
 oval(0,9,9,7,rad(0,9,6,[ndCss(ndMix(skin,WM,.18)),ndCss(skin,0)],[0,1]));
 x.beginPath();x.moveTo(-3.2,10.5);x.quadraticCurveTo(0,13,3.2,10.5);stroke(1.8,ndCss(ndMix(skin,WM,.4)));oval(-1,6,3,3,ndCss(W,.35));
 if(look.beard&&!fem){x.beginPath();x.moveTo(-31,4);x.bezierCurveTo(-30,30,-14,40,0,40);x.bezierCurveTo(14,40,30,30,31,4);x.bezierCurveTo(26,22,16,24,10,20);x.quadraticCurveTo(0,16,-10,20);x.bezierCurveTo(-16,24,-26,22,-31,4);x.closePath();x.fillStyle=lin(0,4,0,40,[ndCss(ndMix(hair,W,.08)),ndCss(ndMix(hair,K,.2))]);x.fill()}
 const my=21,curve=f[2],open=f[3],mw=8.5*(1+open*.25);
 if(open>.05){const m=()=>{x.beginPath();x.moveTo(-mw,my-curve*2);x.quadraticCurveTo(0,my+curve*6+open*12,mw,my-curve*2);x.quadraticCurveTo(0,my+curve*1.5,-mw,my-curve*2);x.closePath()};
  m();x.fillStyle='#6E2430';x.fill();x.save();m();x.clip();oval(0,my-1,mw*1.6,5,'#fff');oval(0,my+curve*6+open*10,mw,6,'#D4636C');x.restore()}
 else{x.beginPath();x.moveTo(-mw,my-curve*2);x.quadraticCurveTo(0,my+curve*7,mw,my-curve*2);stroke(2.4,ndCss(ndMix(skin,[0x6B,0x2B,0x2B],.65)))}
 if(look.mus&&!fem)for(const s of[-1,1]){x.beginPath();x.moveTo(0,my-6);x.bezierCurveTo(s*6,my-10,s*12,my-8,s*14,my-2);x.bezierCurveTo(s*10,my-4,s*5,my-3,0,my-3);x.closePath();x.fillStyle=ndCss(ndMix(hair,K,.05));x.fill()}
 /* the hair in front */
 const hg=lin(-30,-36,30,0,[ndCss(ndMix(hair,W,.22)),ndCss(hair),ndCss(hairD)],[0,.5,1]);
 if(st!=='bald'){x.beginPath();
  if(st==='long'||st==='pony'){x.moveTo(-33,6);x.bezierCurveTo(-36,-30,-20,-38,0,-37);x.bezierCurveTo(20,-38,36,-30,33,6);x.bezierCurveTo(30,-6,26,-14,20,-20);x.quadraticCurveTo(8,-16,2,-25);x.quadraticCurveTo(-8,-14,-20,-20);x.bezierCurveTo(-26,-14,-30,-6,-33,6)}
  else{x.moveTo(-32,-2);x.bezierCurveTo(-36,-30,-20,-39,0,-38);x.bezierCurveTo(22,-39,36,-28,32,-2);x.bezierCurveTo(30,-12,27,-17,22,-20);x.bezierCurveTo(10,-14,-4,-22,-10,-20);x.bezierCurveTo(-18,-17,-24,-18,-27,-14);x.bezierCurveTo(-29,-10,-30,-6,-32,-2)}
  x.closePath();x.fillStyle=hg;x.fill();
  x.beginPath();x.moveTo(-18,-33);x.quadraticCurveTo(-4,-37,8,-34);stroke(3,ndCss(W,.18));
  if(st==='curly'){if(look.hat)for(const s of[-1,1]){oval(s*29,-6,10,10,hg);oval(s*31,2,10,10,hg)}else for(let i=0;i<9;i++){const a=Math.PI*(.05+.9*i/8);oval(Math.cos(a)*30,-6-Math.sin(a)*30,15,15,hg)}}}
 else{oval(-8,-26,16,7,ndCss(W,.35));for(const s of[-1,1]){x.beginPath();x.moveTo(s*31,-12);x.quadraticCurveTo(s*34,-2,s*30,8);stroke(5,ndCss(hair))}}
 if(look.hat){const hc=ndMix(shirt,K,.35);x.beginPath();x.moveTo(-35,-14);x.bezierCurveTo(-38,-40,-14,-46,6,-44);x.bezierCurveTo(28,-42,38,-30,35,-14);x.quadraticCurveTo(0,-20,-35,-14);x.closePath();x.fillStyle=lin(-30,-44,30,-14,[ndCss(ndMix(hc,W,.18)),ndCss(ndMix(hc,K,.2))]);x.fill();
  x.beginPath();x.moveTo(-30,-16);x.quadraticCurveTo(0,-24,30,-16);x.quadraticCurveTo(10,-8,-30,-16);x.closePath();x.fillStyle=ndCss(ndMix(hc,K,.35));x.fill();oval(4,-44,6,3,ndCss(ndMix(hc,K,.2)))}
 x.restore();x.restore()}
/* a figure on the page: <canvas class="ndch" data-look='…' data-mood="idle" data-down="1" data-still="1" style="--s:66px"> */
const ndChHTML=(look,size,mood='idle',o={})=>o.id&&NDA.keep&&document.getElementById(o.id)?'':`<canvas class="ndch${o.cls?' '+o.cls:''}"${o.id?` id="${o.id}" data-keep`:''} style="--s:${size}px" data-look='${esc(JSON.stringify(look))}' data-mood="${mood}"${o.down?' data-down="1"':''}${o.still?' data-still="1"':''} aria-hidden="true"></canvas>`;
const ndStill=()=>RM()||ECO();
function ndChDraw(cv,now){let k=NDK.get(cv);const s=k&&k.s||parseFloat(getComputedStyle(cv).getPropertyValue('--s'))||cv.clientWidth;if(!s)return;const dpr=Math.min(2,devicePixelRatio||1),w=s,h=s*.92;
 if(!k){let look={};try{look=JSON.parse(cv.dataset.look||'{}')}catch(e){}k={s,look,lk:cv.dataset.look,mood:cv.dataset.mood||'idle',from:cv.dataset.mood||'idle',at:-9,blinkAt:now+1.2,drawn:0};NDK.set(cv,k)}
 const m=cv.dataset.mood||'idle';if(m!==k.mood){k.from=k.mood;k.mood=m;k.at=now;k.drawn=0}
 if(cv.dataset.look&&cv.dataset.look!==k.lk){try{k.look=JSON.parse(cv.dataset.look)}catch(e){}k.lk=cv.dataset.look;k.drawn=0}
 const still=cv.dataset.still==='1'||ndStill();if(still&&k.drawn&&cv.width===Math.round(w*dpr))return;
 if(cv.width!==Math.round(w*dpr)||cv.height!==Math.round(h*dpr)){cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr)}
 let blink=0;if(!still){if(now>k.blinkAt+.14)k.blinkAt=now+2.5+Math.random()*2.5;if(now>=k.blinkAt&&now<k.blinkAt+.14)blink=Math.sin((now-k.blinkAt)/.14*Math.PI)}
 const since=now-k.at,x=cv.getContext('2d');x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,w,h);
 ndFigure(x,w,h,k.look,{mood:k.mood,from:still?k.mood:k.from,blend:still?1:since/.35,t:still?0:now,since:still?9:since,blink,down:cv.dataset.down==='1'});k.drawn=1}

/* ---------- the board ---------- */
const NDB={frame:'#7A4A24',frameD:'#4A2A10',felt:'#F1E3C4',red:'#B8432E',dark:'#2C4A3A',mine:'#FBF7EE',theirs:'#2B2A33'};
function ndGeo(W,H){const f=Math.min(W,H)*.045,tray=W*.09,w=W-2*f-tray,h=H-2*f,barW=w*.085,pw=(w-barW)/12,r=Math.min(pw*.46,h*.07);return{W,H,f,tray,w,h,barW,pw,r,gap:r*1.85,trayX:f+w+f*.4,trayW:tray-f*.4}}
const ndPt=(g,v)=>{const top=v>12;let col,right;if(v<=6){col=6-v;right=true}else if(v<=12){col=12-v;right=false}else if(v<=18){col=v-13;right=false}else{col=v-19;right=true}return[g.f+col*g.pw+(right?6*g.pw+g.barW:0)+g.pw/2,top]};
const ndChk=(g,v,k)=>{const[x,top]=ndPt(g,v),kk=Math.min(k,4)+(k>4?(k-4)*.25:0);return[x,top?g.f+g.r+kk*g.gap:g.f+g.h-g.r-kk*g.gap]};
const ndBarChk=(g,mine,k)=>[g.f+6*g.pw+g.barW/2,g.H/2+(mine?1:-1)*(g.r*1.6+Math.min(k,3)*g.r*.6)];
const ndTrayAt=(g,mine,k)=>[g.trayX+g.trayW/2,mine?g.f+g.h-g.r*.4-k*g.r*.5:g.f+g.r*.4+k*g.r*.5];
const ndDiceAt=(g,mine,i)=>[g.f+(mine?6*g.pw+g.barW+3*g.pw:3*g.pw)+(i===0?-g.r*1.35:g.r*1.35),g.H/2];
function ndHit(g,x,y){const bx=g.f+6*g.pw;if(x>=bx-4&&x<=bx+g.barW+4&&y>=g.f-4&&y<=g.f+g.h+4)return 'bar';if(x>=g.trayX-6&&x<=g.trayX+g.trayW+6&&y>=g.f-6&&y<=g.f+g.h+6)return 'tray';
 if(x<g.f||x>g.f+g.w||y<g.f||y>g.f+g.h)return null;const top=y<g.H/2,right=x>g.f+6*g.pw+g.barW/2,xx=x-g.f-(right?6*g.pw+g.barW:0),col=Math.max(0,Math.min(5,Math.floor(xx/g.pw)));
 return top?(right?19+col:13+col):(right?6-col:12-col)}
/* the site's points 0–23 against the app's picture: my home is the bottom right quarter */
const ndReal=(G,v)=>{const di=v-1,me=G.ctx.side;return me===-1?(G.v==='long'?(di+12)%24:23-di):di};
const ndView=(G,i)=>{const me=G.ctx.side;return(me===-1?(G.v==='long'?(i+12)%24:23-i):i)+1};
const ndCnt=(G,i,s)=>{const v=G.p[i];return v*s>0?Math.abs(v):0};
const ndPips=(G,s)=>{let n=0;for(let i=0;i<24;i++){const c=ndCnt(G,i,s);if(c)n+=c*(G.v==='long'?24-lStep(s,i):s===1?i+1:24-i)}return n+(G.bar?G.bar[s]||0:0)*25};
function ndMyTurn(G){return G.mine()&&G.rolled}
function ndOpts(G){if(!ndMyTurn(G))return[];return G.legal()}
function ndDraw(){const G=GAME.nardi,cv=$('#nd-bd');if(!cv||!G||!G.p)return;const box=cv.parentElement;if(!box)return;
 const bw=box.clientWidth-16,bh=box.clientHeight;if(bw<=0||bh<=0)return;let W=bw,H=W*1.08;if(H>bh){H=bh;W=H/1.08}
 const dpr=Math.min(2,devicePixelRatio||1);if(cv.width!==Math.round(W*dpr)||cv.height!==Math.round(H*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);cv.style.width=W+'px';cv.style.height=H+'px'}
 const x=cv.getContext('2d'),g=ndGeo(W,H),me=G.ctx.side,now=performance.now();NDA.geo=g;x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,W,H);
 const rr=(l,t,w,h,r)=>{x.beginPath();if(x.roundRect)x.roundRect(l,t,w,h,r);else x.rect(l,t,w,h)};
 /* the frame, the felt, the points */
 rr(0,g.f*.35,W,H,g.f*1.4);x.fillStyle='rgba(0,0,0,.25)';x.fill();
 rr(0,0,W,H,g.f*1.4);let gr=x.createLinearGradient(0,0,W,H);gr.addColorStop(0,'#9A6130');gr.addColorStop(.5,NDB.frame);gr.addColorStop(1,NDB.frameD);x.fillStyle=gr;x.fill();
 x.save();rr(0,0,W,H,g.f*1.4);x.clip();x.strokeStyle='rgba(0,0,0,.07)';x.lineWidth=1;for(let y=3;y<H;y+=7){x.beginPath();x.moveTo(0,y);x.lineTo(W,y+2);x.stroke()}x.restore();
 x.fillStyle=NDB.felt;x.fillRect(g.f,g.f,g.w,g.h);
 const rg=x.createRadialGradient(g.f+g.w/2,g.f+g.h/2,0,g.f+g.w/2,g.f+g.h/2,Math.hypot(g.w,g.h)/2*1.1);rg.addColorStop(0,'rgba(255,255,255,.18)');rg.addColorStop(.5,'rgba(255,255,255,0)');rg.addColorStop(1,'rgba(0,0,0,.18)');x.fillStyle=rg;x.fillRect(g.f,g.f,g.w,g.h);
 const ph=g.h*.42,opts=ndOpts(G),sel=NDA.sel,selOpts=sel==null?[]:opts.filter(m=>m.f===sel),movable=new Set(opts.map(m=>m.f));
 const lerp=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*t));
 for(let v=1;v<=24;v++){const[px,top]=ndPt(g,v),dark=(v%2===0)!==top,c=dark?NDB.dark:NDB.red,tip=top?g.f+ph:g.f+g.h-ph,base=top?g.f:g.f+g.h;
  x.beginPath();x.moveTo(px-g.pw*.47,base);x.lineTo(px+g.pw*.47,base);x.lineTo(px,tip);x.closePath();
  const lg=x.createLinearGradient(0,base,0,tip),cc=ndRGB(c);lg.addColorStop(0,c);lg.addColorStop(1,ndCss(lerp(cc,[255,255,255],.18)));x.fillStyle=lg;x.fill();x.strokeStyle='rgba(0,0,0,.12)';x.lineWidth=.8;x.stroke();
  const real=ndReal(G,v),canGo=selOpts.some(m=>m.to===real);
  if(canGo||(sel==null&&movable.has(real))){const y=top?g.f+ph+g.r*.9:g.f+g.h-ph-g.r*.9;
   if(canGo){x.beginPath();x.arc(px,y,g.r*.7,0,Math.PI*2);x.fillStyle='rgba(34,195,166,.25)';x.fill()}
   x.beginPath();x.arc(px,y,g.r*(canGo?.42:.26),0,Math.PI*2);x.fillStyle=canGo?'rgba(34,195,166,.95)':'rgba(255,176,32,.95)';x.fill()}}
 if(selOpts.some(m=>m.to==='off')){rr(g.trayX,g.f+g.h/2+4,g.trayW,g.h/2-4,g.f*.5);x.fillStyle='rgba(34,195,166,.28)';x.fill()}
 /* the bar and the tray */
 const bx=g.f+6*g.pw;gr=x.createLinearGradient(bx,0,bx+g.barW,0);gr.addColorStop(0,NDB.frameD);gr.addColorStop(.5,NDB.frame);gr.addColorStop(1,NDB.frameD);x.fillStyle=gr;x.fillRect(bx,g.f,g.barW,g.h);
 if(sel==='bar'||(sel==null&&movable.has('bar'))){rr(bx+2,g.f+2,g.barW-4,g.h-4,g.f*.4);x.fillStyle='rgba(255,176,32,.35)';x.fill()}
 rr(g.trayX,g.f,g.trayW,g.h,g.f*.5);x.fillStyle='#3A2010';x.fill();rr(g.trayX+2,g.f+2,g.trayW-4,g.h-4,g.f*.4);x.fillStyle='rgba(255,255,255,.05)';x.fill();
 const label=(t,cx,cy,size,col)=>{x.font=`900 ${size}px system-ui,sans-serif`;x.fillStyle=col;x.textAlign='center';x.textBaseline='middle';x.fillText(t,cx,cy)};
 for(const s of[1,-1]){const mine=s===me,n=G.off[s]||0;for(let k=0;k<n;k++){const[ox,oy]=ndTrayAt(g,mine,k);rr(ox-g.trayW*.4,oy-g.r*.21+1.5,g.trayW*.8,g.r*.42,3);x.fillStyle='rgba(0,0,0,.35)';x.fill();rr(ox-g.trayW*.4,oy-g.r*.21,g.trayW*.8,g.r*.42,3);x.fillStyle=mine?NDB.mine:NDB.theirs;x.fill()}
  if(n>0)label(String(n),g.trayX+g.trayW/2,mine?g.f+g.h-g.r*.5-n*g.r*.5-g.r*.8:g.f+g.r*.5+n*g.r*.5+g.r*.8,g.r*.95,'rgba(255,255,255,.9)')}
 /* the checkers; the one in flight is drawn last */
 const a=NDA.anim,ft=a?Math.min(1,(now-a.t0)/380):1,fly=a&&ft<1?(ft<.5?4*ft*ft*ft:1-Math.pow(-2*ft+2,3)/2):1;
 for(let i=0;i<24;i++){const v=G.p[i];if(!v)continue;const s=v>0?1:-1,mine=s===me;let n=Math.abs(v);if(a&&a.to===i&&a.s===s&&fly<1)n--;const vv=ndView(G,i);
  for(let k=0;k<Math.min(n,5);k++)ndChecker(x,g,ndChk(g,vv,k),mine,{lifted:sel===i&&k===Math.min(n,5)-1});
  if(n>5)label(String(n),...ndChk(g,vv,4),g.r*1.05,mine?NDB.theirs:NDB.mine)}
 if(G.bar)for(const s of[1,-1]){const mine=s===me;let n=G.bar[s]||0;if(a&&a.hit&&a.s!==s&&fly<1)n--;
  for(let k=0;k<Math.min(n,4);k++)ndChecker(x,g,ndBarChk(g,mine,k),mine,{lifted:sel==='bar'&&mine&&k===Math.min(n,4)-1});
  if(n>4)label(String(n),...ndBarChk(g,mine,3),g.r,mine?NDB.theirs:NDB.mine)}
 if(a&&fly<1){const mine=a.s===me,from=a.f==='bar'?ndBarChk(g,mine,G.bar[a.s]||0):ndChk(g,ndView(G,a.f),ndCnt(G,a.f,a.s)),to=a.to==='off'?ndTrayAt(g,mine,(G.off[a.s]||1)-1):ndChk(g,ndView(G,a.to),Math.max(0,ndCnt(G,a.to,a.s)-1));
  const lift=Math.sin(fly*Math.PI)*g.r*1.2;if(a.hit)ndChecker(x,g,ndChk(g,ndView(G,a.to),0),!mine);ndChecker(x,g,[from[0]+(to[0]-from[0])*fly,from[1]+(to[1]-from[1])*fly-lift],mine,{lifted:true,scale:1+Math.sin(fly*Math.PI)*.18})}
 /* the dice of whoever threw last */
 const dice=G.last&&G.last.length===2?G.last:[],of=G.rolled||G.open?G.turn:NDA.lastBy;
 if(dice.length&&of){const mine=of===me,ro=NDA.rollAt?Math.min(1,(now-NDA.rollAt)/650):1,left=G.rolled?G.dice:[];let seed=NDA.seed;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
  for(let i=0;i<2;i++){const[dx,dy]=ndDiceAt(g,mine,i);
   if(ro<1){const face=ro>.8?dice[i]:1+Math.floor(rnd()*6),hop=Math.sin(ro*Math.PI)*g.r*1.4,spin=(1-ro)*(i===0?5:-4);ndDie(x,dx-(1-ro)*(mine?1:-1)*g.pw*2.5,dy-hop,g.r*1.7,face,spin,false,1+Math.sin(ro*Math.PI)*.25)}
   else ndDie(x,dx,dy,g.r*1.7,dice[i],i===0?-.18:.14,!ndLeft(dice,left,i),1)}
  if(ro>=1&&dice[0]===dice[1]&&left.length&&G.rolled){const[dx,dy]=ndDiceAt(g,mine,1);label('×'+left.length,dx+g.r*1.9,dy-g.r*1.1,g.r*.9,NDB.frameD)}}
 NDA.busy=(a&&ft<1)||(NDA.rollAt&&now-NDA.rollAt<650);if(a&&ft>=1)NDA.anim=null}
function ndLeft(dice,left,i){if(dice[0]===dice[1])return left.length>0;const d=dice[i],before=dice.slice(0,i).filter(x=>x===d).length;return left.filter(x=>x===d).length>before}
function ndChecker(x,g,[cx,cy],mine,o={}){const r=g.r*(o.scale||1),base=ndRGB(mine?NDB.mine:NDB.theirs);
 x.beginPath();x.arc(cx+r*.12,cy+r*(o.lifted?.45:.2),r*(o.lifted?1.05:1),0,Math.PI*2);x.fillStyle=`rgba(0,0,0,${o.lifted?.3:.22})`;x.fill();
 const gr=x.createRadialGradient(cx-r*.35*.95,cy-r*.4*.95,0,cx-r*.35*.95,cy-r*.4*.95,r*.95*1.35);gr.addColorStop(0,ndCss(ndMix(base,[255,255,255],mine?.4:.35)));gr.addColorStop(.55,ndCss(base));gr.addColorStop(1,ndCss(ndMix(base,[0,0,0],mine?.22:.5)));
 x.beginPath();x.arc(cx,cy,r,0,Math.PI*2);x.fillStyle=gr;x.fill();
 x.beginPath();x.arc(cx,cy,r*.62,0,Math.PI*2);x.strokeStyle=mine?'rgba(201,180,140,.7)':'rgba(110,107,122,.7)';x.lineWidth=r*.1;x.stroke();
 x.beginPath();x.arc(cx-r*.3,cy-r*.35,r*.18,0,Math.PI*2);x.fillStyle=`rgba(255,255,255,${mine?.9:.5})`;x.fill();
 if(o.lifted){x.beginPath();x.arc(cx,cy,r*1.08,0,Math.PI*2);x.strokeStyle='#FFB020';x.lineWidth=r*.16;x.stroke()}}
const NDP={1:[[0,0]],2:[[-.28,-.28],[.28,.28]],3:[[-.28,-.28],[0,0],[.28,.28]],4:[[-.28,-.28],[.28,-.28],[-.28,.28],[.28,.28]],5:[[-.28,-.28],[.28,-.28],[0,0],[-.28,.28],[.28,.28]],6:[[-.28,-.3],[.28,-.3],[-.28,0],[.28,0],[-.28,.3],[.28,.3]]};
function ndDie(x,cx,cy,s,n,ang,used,sc){x.save();x.translate(cx,cy);x.rotate(ang);x.scale(sc,sc);const rr=()=>{x.beginPath();if(x.roundRect)x.roundRect(-s/2,-s/2,s,s,s*.22);else x.rect(-s/2,-s/2,s,s)};
 x.save();x.translate(s*.08,s*.14);rr();x.fillStyle='rgba(0,0,0,.3)';x.fill();x.restore();
 rr();const g=x.createLinearGradient(-s/2,-s/2,s/2,s/2);g.addColorStop(0,'#FFFFFF');g.addColorStop(.5,'#F3EEE2');g.addColorStop(1,'#D9D1BF');x.fillStyle=g;x.fill();
 x.fillStyle=n===1?NDB.red:'#1F1612';for(const[px,py]of NDP[n]||[]){x.beginPath();x.arc(px*s,py*s,s*.09,0,Math.PI*2);x.fill()}
 if(used){rr();x.fillStyle='rgba(241,227,196,.55)';x.fill()}x.restore()}

/* ---------- the moods of the two at the table ---------- */
function ndMood(s,m,ms=1600){NDA.mood[s]=m;clearTimeout(NDA.moodT[s]);if(m!=='idle')NDA.moodT[s]=setTimeout(()=>{if(NDA.mood[s]===m){NDA.mood[s]='idle';ndMoods()}},ms);ndMoods()}
function ndMoods(){const G=GAME.nardi;if(!G||!G.ctx)return;const me=G.ctx.side,a=$('#ndc-top'),b=$('#ndc-me');if(a)a.dataset.mood=NDA.mood[-me]||'idle';if(b)b.dataset.mood=NDA.mood[me]||'idle'}

/* ---------- the screen ---------- */
const ndBot=c=>!!(c&&typeof botSide==='function'&&botSide(c));
function ndOtherName(c){const n=c.names[-c.side]||'';return c.mode==='online'||c.opp?String(n).split(' ')[0]:n}
function ndWords(G){const c=G.ctx,me=c.side,other=ndOtherName(c);
 if(G.over)return G.over===me?'მოიგე!':`${other}-მ მოიგო`;
 if(!G.rolled){if(NDA.pass!=null&&NDA.pass!==G.turn)return NDA.pass===me?'სვლა არ გქონდა. '+(G.turn===me?'ისევ შენ აგორებ':other+' აგორებს'):other+'-ს სვლა არ ჰქონდა. შენ აგორებ';return G.turn===me?'შენი სვლაა: გააგორე კამათელი':other+' აგორებს…'}
 const first=G.open?{[1]:G.open[0],[-1]:G.open[1]}:null;
 if(G.turn!==me)return first&&!NDA.moved?`${other} იწყებს: ${first[-me]} და ${first[me]}`:other+' დადის…';
 if(NDA.sel!=null)return 'სად დავდგა?';
 if(G.bar&&G.bar[me]>0)return 'ჯერ ბარიდან შემოიყვანე';
 if(first&&!NDA.moved)return `შენ იწყებ: ${first[me]} და ${first[-me]}`;
 if(!G.legal().length)return 'სვლა არ გაქვს';
 if(G.last[0]===G.last[1])return `წყვილი! ${G.dice.length} სვლა დარჩა`;
 return 'შენი სვლაა: '+G.dice.join(' და ')}
function ndPlayer(G,s,top){const c=G.ctx,me=c.side,mine=s===me,on=!G.over&&G.turn===s,person=!mine&&(c.mode==='online'||c.opp)&&c.opp?c.opp:null;
 const look=mine?ndPersonLook(ME.id):(c.avs&&c.avs[s]&&c.avs[s].look)||ndPersonLook(person||c.names[s]);
 const clk=c.clk&&typeof clkLeft==='function'?clkLeft(c,s):null,short=on&&clk!=null&&clk<3e4;
 const who=ndChHTML(look,top?92:104,NDA.mood[s]||'idle',{id:top?'ndc-top':'ndc-me',down:top,cls:'ndfig'});
 const words=`<div class="nd-w"><div class="nd-n${on?' on':''}">${person?av(person,28):''}<b>${esc(mine?ME.name:c.names[s]||'')}</b>${!mine&&c.gone?'<small>გასულია</small>':''}</div>
  <small class="nd-pp">${ndPips(G,s)} პიპი${clk!=null?` · <span class="nd-clk${on?' on':''}${short?' low':''}" data-s="${s}">${clkFmt(clk)}</span>`:''}</small>${top?`<p class="nd-say" role="status">${esc(ndWords(G))}</p>`:''}</div>`;
 return `<div class="nd-pl ${top?'top':'me'}">${mine?words+who:who+words}</div>`}
function ndBottom(G){const c=G.ctx,me=c.side;
 if(G.over){const won=G.over===me,kind=G.mult===3?'კოქსი':G.mult===2?'მარსი':'',rw=c.gres&&c.gres.reward;
  const again=c.mode==='bot'?`<button class="btn" data-a="restart">ახალი თამაში</button>`:c.mode==='online'&&!c.corr?`<button class="btn" data-a="grem"${c.remSent&&!c.remIn?' disabled':''}>${c.remIn?'რევანში, თანახმა ვარ':'რევანში'}</button>`:'';
  return `<div class="nd-over${won?' won':''}"><b>${won?'მოიგე! 🎉':'წააგე'}</b><small>${G.mult||1} ქულა${kind?' · '+kind:''}${rw>0?' · +'+rw+' მონეტა':''}</small><div class="nd-ob"><button class="btn ghost" data-a="back">დახურვა</button>${again}</div></div>`}
 const mine=G.mine(),undo=mine&&G.rolled&&NDA.undo0&&NDA.moved>0&&G.dice.length&&c.mode!=='online';
 return `<div class="nd-bar">${undo?`<button class="btn ghost nd-undo" data-a="ndundo">${ic('rotate')}უკან</button>`:''}<span class="sp"></span>${mine&&!G.rolled?`<button class="btn nd-roll" data-a="nroll">${ic('dice')}კამათელი</button>`:''}</div>`}
function ndHTML(G){const c=G.ctx,flag=!G.over&&canResign(G)?`<button class="ibtn" data-a="gresign" aria-label="დანებება">${ic('flag')}</button>`:'';
 return `<div class="gx nda" data-g="nardi">${pgHead(c.mode==='online'?'ნარდი · ონლაინ':'ნარდი',flag)}${ndPlayer(G,-c.side,true)}<div class="nd-mid">${NDA.keep&&$('#nd-bd')?'':'<canvas id="nd-bd" data-keep aria-label="ნარდის დაფა"></canvas>'}</div>${ndPlayer(G,c.side,false)}${ndBottom(G)}</div>`}
const ndApp=G=>G&&G.ctx&&['bot','online','local'].includes(G.ctx.mode);
{const r0=NR.render;NR.render=function(){if(!ndApp(this))return r0.apply(this,arguments);if(S.tab!=='games'||S.game!=='nardi'||S.page)return;const G=this,mine=!!G.mine();gTurnSnd(G,mine);
  const k=`${G.turn}:${(G.last||[]).join('')}:${G.rolled}`;if(k!==NDA.rollKey&&G.rolled&&G.last&&G.last.length){NDA.rollAt=ndStill()?0:performance.now();NDA.seed=1+Math.floor(Math.random()*2e9)}NDA.rollKey=k;
  if(!mine||!G.rolled)NDA.sel=null;if(G.sel!==NDA.sel)G.sel=NDA.sel;
  /* the drawn figures and the board stay on the page between moves (gMorph keeps them): they are written only once */
  NDA.keep=!!(view.firstElementChild&&view.firstElementChild.classList.contains('nda'));GSCR.html=ndHTML(G);if(!$('#nd-bd')||!$('#ndc-me')){NDA.keep=false;view.innerHTML=ndHTML(G)}NDA.keep=false;
  ndCol();gSaveLater(G);ndMoods();ndDraw();const now=performance.now()/1e3;document.querySelectorAll('canvas.ndch').forEach(cv=>{try{ndChDraw(cv,now)}catch(e){}});ndRun()}}
/* the frames: the figures breathe and blink, a checker flies, the dice roll */
function ndRun(){if(NDA.raf)return;const step=()=>{NDA.raf=0;const figs=document.querySelectorAll('canvas.ndch');if(!figs.length&&!$('#nd-bd'))return;const now=performance.now()/1e3;figs.forEach(cv=>{try{ndChDraw(cv,now)}catch(e){}});
  if($('#nd-bd')&&(NDA.busy||NDA.dirty)){NDA.dirty=false;ndDraw()}const G=GAME.nardi;if(G&&G.ctx&&G.ctx.clk)document.querySelectorAll('.nd-clk').forEach(el=>{el.textContent=clkFmt(clkLeft(G.ctx,+el.dataset.s))});
  NDA.raf=requestAnimationFrame(step)};NDA.raf=requestAnimationFrame(step)}
/* on a wide screen the table sits in the middle column, under the Peera bar, with the side columns left as they are */
function ndCol(){const h=$('header.top');if(!h||!document.body.classList.contains('wide'))return;const r=h.getBoundingClientRect();document.body.style.setProperty('--ndl',r.left+'px');document.body.style.setProperty('--ndw',r.width+'px')}
addEventListener('resize',()=>{NDA.dirty=true;ndCol()});

/* ---------- the rules' hooks: who moved, who threw, who won ---------- */
{const mv=NR.move;NR.move=function(s,from,to,d){const hit=this.v!=='long'&&typeof to==='number'&&this.p[to]===-s;if(s===this.ctx.side&&!NDA.undo0&&this.ctx.mode!=='online'){try{NDA.undo0=JSON.parse(JSON.stringify(this.snap()))}catch(e){}}
  const r=mv.apply(this,arguments);if(ndApp(this)){NDA.moved++;NDA.anim=ndStill()?null:{s,f:from,to,hit,t0:performance.now()};const me=this.ctx.side;
   if(s===me){ndMood(s,'reach',700);if(hit)ndMood(-s,'angry')}else{ndMood(s,'reach',600);if(hit){ndMood(s,'happy');ndMood(-s,'angry')}}}return r}}
{const ro=NR.roll;NR.roll=function(){const r=ro.apply(this,arguments);NDA.pass=null;NDA.moved=0;NDA.undo0=null;if(ndApp(this))ndMood(this.turn,'roll');return r}}
{const et=NR.endTurn;NR.endTurn=function(){if(ndApp(this)){NDA.pass=NDA.moved===0?this.turn:null;NDA.lastBy=this.turn;NDA.moved=0;NDA.undo0=null;NDA.sel=null;if(ndBot(this.ctx)&&this.turn===this.ctx.side)ndMood(-this.ctx.side,'think',800)}return et.apply(this,arguments)}}
{const st=NR.start;NR.start=function(){const r=st.apply(this,arguments);Object.assign(NDA,{sel:null,anim:null,pass:null,moved:0,undo0:null,lastBy:null,rollKey:''});if(ndApp(this)){ndMood(1,'roll');ndMood(-1,'roll')}return r}}
{const f0=finish;finish=function(G,w){if(G===NR&&ndApp(G)&&!G.ctx.finished&&(w===1||w===-1)){ndMood(w,'happy',4000);ndMood(-w,'sad',4000)}return f0.apply(this,arguments)}}
/* a tap on the board, as the app has it: one place to go plays at once, more than one asks where */
function ndPlay(G,m){const me=G.ctx.side;NDA.sel=null;G.sel=null;G.move(me,m.f,m.to,m.d);if(G.ctx.mode==='online')netSend();
 if(G.over){finish(G,G.over);return}if(!G.dice.length||!G.any(me)){G.render();const c=G.ctx;setTimeout(()=>{if(G.ctx===c&&G.turn===me&&G.rolled)G.endTurn()},700)}else G.render()}
function ndTap(p){const G=GAME.nardi;if(!G||!ndApp(G)||!ndMyTurn(G))return;const opts=G.legal();
 if(p==='tray')p='off';
 if(NDA.sel==null){const from=opts.filter(m=>m.f===p);if(!from.length)return;const dests=new Set(from.map(m=>m.to));
  if(dests.size===1){from.sort((a,b)=>b.d-a.d);ndPlay(G,from[0])}else{NDA.sel=p;G.render()}return}
 if(p===NDA.sel){NDA.sel=null;G.render();return}
 const to=opts.filter(m=>m.f===NDA.sel&&m.to===p).sort((a,b)=>b.d-a.d);if(to.length){ndPlay(G,to[0]);return}
 NDA.sel=opts.some(m=>m.f===p)?p:null;G.render()}
document.addEventListener('pointerdown',e=>{const cv=e.target.closest&&e.target.closest('#nd-bd');if(!cv||!NDA.geo)return;const r=cv.getBoundingClientRect(),G=GAME.nardi;
 const v=ndHit(NDA.geo,e.clientX-r.left,e.clientY-r.top);if(v==null)return;e.preventDefault();ndTap(v==='bar'||v==='tray'?v:ndReal(G,v))});
A.ndundo=()=>{const G=GAME.nardi;if(!G||!NDA.undo0||!G.mine()||G.ctx.mode==='online')return;try{G.load(NDA.undo0)}catch(e){return}NDA.undo0=null;NDA.moved=0;NDA.sel=null;NDA.anim=null;G.render()};
/* the app's table has no speech bubbles over the board */
{const rx=gRxShow;gRxShow=function(...a){if(S.game==='nardi'&&$('.gx.nda'))return;return rx.apply(this,a)}}

/* ---------- the nardi page, as the app's tab: who is online to challenge, the game going on, the four at the computer ---------- */
const NDRULES=`მოკლე ნარდი ორი კაცით თამაშდება, თითოს 15 ქვა აქვს. შენი ქვები ზედა მარჯვენა კუთხიდან საათის ისრის საწინააღმდეგოდ მოძრაობს და ქვედა მარჯვენა მეოთხედში, შენს „სახლში“ იყრის თავს.

დასაწყისში თითო კამათელს აგორებთ: ვისაც მეტი მოუვა, ის იწყებს და ამ ორი კამათლით დადის.

თითო სვლაზე ორი კამათელი გორდება. თითოეული კამათელი ცალკე სვლაა: ერთი ქვა ორივეთი შეიძლება წაიყვანო, ან ორი სხვადასხვა ქვა. წყვილი (მაგალითად 4-4) ოთხჯერ დადის.

ქვა ვერ დადგება იქ, სადაც მოწინააღმდეგის ორი ან მეტი ქვაა. სადაც მარტო ერთია, შეგიძლია „მოკლა“: ის ქვა ბარზე გადადის და მისმა პატრონმა ჯერ ის უნდა შემოიყვანოს მოწინააღმდეგის სახლში (კამათლის რიცხვი კუთხიდან ითვლება), სანამ სხვა ქვას გაანძრევს.

თუ შეიძლება, ორივე კამათელი უნდა ითამაშო. თუ მხოლოდ ერთი გამოდის, უფრო დიდი ითამაშე, როცა ისიც შესაძლებელია.

როცა 15-ივე ქვა სახლშია, იწყებ „გამოყვანას“: კამათლის ზუსტი რიცხვით ქვა გადის. უფრო დიდი რიცხვით ყველაზე შორეული ქვა გადის.

ვინც პირველი გამოიყვანს ყველა ქვას, იგებს 1 ქულას. თუ წაგებულს არცერთი ქვა არ გამოუყვანია, 2 ქულა („მარსი“); თუ ამასთან ქვა ბარზე ან შენს სახლში ჰყავს, 3 ქულა.`;
gnDraw=function(){const el=$('#gnp');if(!el)return;const lv=bLvl('nardi'),peers=(NET.peers||[]).filter(p=>!BLOCKED.has(p.id)),pend=NET.pending&&NET.pending.gt==='nardi'?NET.pending:null,sv=gSaved('nardi'),bot=botChar('nardi');
 const svPips=s=>{try{const G={p:sv.s.p,bar:sv.s.bar||{1:0,'-1':0},v:sv.s.v};return ndPips(G,s)}catch(e){return 0}};
 const peerRow=p=>{const g=GAMES.find(x=>x.id===p.gt),busy=p.st==='play'||!!pend;return `<div class="gnpeer"><button class="gnpav" data-a="user" data-u="${p.id}" aria-label="${esc(p.nm||'')}">${av(Object.assign({},prof(p.id),{name:p.nm,hue:p.hu,avatar_url:p.av}),40)}</button><span class="grow"><b>${esc(String(p.nm||pname(p.id)).slice(0,40))}${FRIENDS.has(p.id)?' · მეგობარი':''}</b><small>${p.st==='play'?'თამაშობს'+(g&&p.gt==='nardi'?': ნარდი':''):'თავისუფალია'}</small></span><button class="btn ghost gnch" data-a="netsend" data-u="${p.id}" data-g="nardi"${busy?' disabled':''}>გამოწვევა</button></div>`};
 el.innerHTML=`<h3 class="gnh">ონლაინ</h3><p class="gnp-t">ითამაშე მათთან, ვინც ახლა აქაა (საიტზეც და აპშიც).</p>
  ${pend?`<div class="gnc gnpend">${ic('dice')}<b>${esc(pname(pend.to))} — გამოწვევა გაიგზავნა. ველოდებით პასუხს…</b></div>`:''}
  ${ME.privacy?.online===false?'<p class="gnp-t">შენი ონლაინ სტატუსი დამალულია, ამიტომ სხვები აქ ვერ გხედავენ.</p>':''}
  ${peers.length?`<div class="gnpeers">${peers.slice(0,20).map(peerRow).join('')}</div>`:`<div class="gnc gnempty">ახლა სხვა ონლაინ არავინაა. როცა მეგობარი შემოვა, აქ გამოჩნდება.</div>`}
  <h3 class="gnh gnh2">კომპიუტერთან</h3>
  ${sv?`<div class="gnc gncur">${ndChHTML(bot.lk,64,'idle',{still:1})}<span class="grow"><b>მიმდინარე თამაში</b><small>${esc(bot.n)} · ${sv.s.turn===1?'შენი სვლაა':'მისი სვლაა'} · ${svPips(1)}:${svPips(-1)} პიპი</small></span><button class="btn gngo" data-a="gnplay">გაგრძელება</button></div>`:''}
  <p class="gnp-t">ოთხი მოთამაშე, სუსტიდან ძლიერამდე. აირჩიე და დაიწყე.</p>
  <div class="gnbots">${BOTC.slice(1).map((c,i)=>{const on=lv===i+1;return `<button class="gnbot${on?' on':''}" data-a="gnbot" data-v="${i+1}" aria-pressed="${on}">${ndChHTML(c.lk,66,on?'happy':'idle',{still:on?0:1})}<span class="grow"><span class="gnbn"><b>${esc(c.n)}</b><i class="gnst" aria-label="${i+1} ვარსკვლავი 4-დან">${[0,1,2,3].map(k=>`<span class="${k<=i?'f':''}">${ic('star')}</span>`).join('')}</i></span><small>${esc(c.d)}</small></span>${on?ic('check'):''}</button>`}).join('')}</div>
  <button class="btn wide gnplay" data-a="${sv?'gnnew':'gnplay'}">${ic('dice')}${sv?`ახალი თამაში ${esc(bot.n)}-თან`:'თამაშის დაწყება'}</button>
  <details class="gnc gnrules"><summary>${ic('dice')}<b>წესები</b>${ic('down')}</summary><p>${esc(NDRULES).replace(/\n\n/g,'</p><p>')}</p></details>`;
 ndRun()};
A.gnnew=()=>{gUnsave('nardi');gFromPage('gnardi',()=>startGame('nardi'))};
