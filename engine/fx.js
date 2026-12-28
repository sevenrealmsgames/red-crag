/* Match-three engine: lightning, fireworks, fire, paper streamers and confetti, drawn on the game's 2D effects canvas.
   The page owns the canvas and the clock: it calls FX.step() sixty times for every second that passes (however few
   pictures the device manages to draw) and FX.draw(canvasContext, scale) once per picture.
   FX.init({kick, sound(name, {x, vol, when}), level(), flash(strength), dim()}) connects it to the game. */
(function(){
'use strict';
const FX={};window.FX=FX;
let opt={kick(){},sound(){},level:()=>1,flash(){},dim:()=>1};
const TAU=Math.PI*2,rnd=Math.random,rr=(a,b)=>a+(b-a)*rnd(),pick=a=>a[(rnd()*a.length)|0];
let stars=[],bolts=[],ribs=[],paper=[],puffs=[],glows=[],jobs=[],veils=[];
FX.init=function(o){opt=Object.assign(opt,o);return FX};
// fewer pieces on slow devices and small screens, where each one is also closer to its neighbours
const many=()=>Math.max(.62,lev());
const lev=()=>Math.max(.35,Math.min(1,opt.level()))*(innerWidth<600?.72:1);

/* ---------- colours and small pictures, painted once and reused ---------- */
const cx=document.createElement('canvas').getContext('2d'),rgbs={},pics={};
function rgb(c){if(rgbs[c])return rgbs[c];cx.fillStyle='#fff';cx.fillStyle=c;const h=cx.fillStyle;return rgbs[c]=[1,3,5].map(i=>parseInt(h.substr(i,2),16))}
const css=(c,a=1)=>`rgba(${c[0]|0},${c[1]|0},${c[2]|0},${a})`,mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k),W3=[255,255,255];
function pic(key,w,h,draw){if(pics[key])return pics[key];const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);return pics[key]=c}
// a point of light: white-hot in the middle, its own colour around, fading to nothing
const glow=c=>pic('g'+c,64,64,(x,w)=>{const k=rgb(c),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,css(mix(k,W3,.92)));g.addColorStop(.14,css(mix(k,W3,.6),.95));g.addColorStop(.34,css(k,.5));g.addColorStop(.65,css(k,.13));g.addColorStop(1,css(k,0));x.fillStyle=g;x.fillRect(0,0,w,w)});
// light that falls on everything around a burst: wide and soft, no bright middle
const wash=c=>pic('w'+c,128,128,(x,w)=>{const k=rgb(c),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,css(mix(k,W3,.4),.55));g.addColorStop(.3,css(k,.26));g.addColorStop(.65,css(k,.07));g.addColorStop(1,css(k,0));x.fillStyle=g;x.fillRect(0,0,w,w)});
// a burning star with its tail, flying to the right: a thread of light that brightens toward a small hot head
const tail=c=>pic('t'+c,160,32,(x,w,h)=>{const k=rgb(c),im=x.createImageData(w,h),d=im.data;
 for(let i=0;i<w;i++)for(let j=0;j<h;j++){const u=i/142,dy=Math.abs(j-15.5),hx=i-142,r=Math.hypot(hx,dy),t=u<1?Math.pow(u,1.7):0,th=.5+1.5*Math.min(1,u);
  const core=t*Math.exp(-dy*dy/(th*th*1.4)),halo=t*.34*Math.exp(-dy*dy/(th*th*13)),head=Math.exp(-r*r/9)*1.25,hh=Math.exp(-r*r/60)*.5;
  const a=Math.min(1,core*.9+halo+head+hh),m=Math.min(1,head+core*.38*u),q=(i*1+j*w)*4;for(let z=0;z<3;z++)d[q+z]=k[z]+(255-k[z])*m;d[q+3]=a*255}x.putImageData(im,0,0)});
const spark4=c=>pic('s'+c,64,64,x=>{x.drawImage(glow(c),16,16,32,32);x.fillStyle=css(mix(rgb(c),W3,.7));x.beginPath();x.moveTo(32,0);x.quadraticCurveTo(32,32,64,32);x.quadraticCurveTo(32,32,32,64);x.quadraticCurveTo(32,32,0,32);x.quadraticCurveTo(32,32,32,0);x.fill()});
const smoke=dark=>pic('m'+dark,96,96,x=>{for(let i=0;i<9;i++){const a=i*2.4,r=i?15:0,px=48+Math.cos(a)*r,py=48+Math.sin(a)*r,R=20+(i*7)%11,g=x.createRadialGradient(px,py,0,px,py,R),v=dark?60+i*6:170+i*7;
 g.addColorStop(0,`rgba(${v},${v*.96|0},${v*(dark?.9:1.04)|0},.3)`);g.addColorStop(1,`rgba(${v},${v},${v},0)`);x.fillStyle=g;x.fillRect(0,0,96,96)}});
// a curl of flame: wrinkled noise, hottest where it is thickest, torn at the edges (four shapes, four ages)
const HEAT=[[255,250,214],[255,206,84],[255,120,26],[150,34,12]];let wrinkles=null;
function wrinkle(x,y){if(!wrinkles){wrinkles=new Float32Array(4096);for(let i=0;i<4096;i++)wrinkles[i]=rnd()}const g=(a,b)=>wrinkles[((b&63)<<6)|(a&63)];let v=0,a=.5,f=1;
 for(let o=0;o<4;o++){const X=x*f,Y=y*f,i=Math.floor(X),j=Math.floor(Y);let u=X-i,w=Y-j;u=u*u*(3-2*u);w=w*w*(3-2*w);v+=a*((g(i,j)*(1-u)+g(i+1,j)*u)*(1-w)+(g(i,j+1)*(1-u)+g(i+1,j+1)*u)*w);a*=.5;f*=2.1}return v}
const flame=(age,k)=>pic('f'+age+k,96,96,(x,w,h)=>{const im=x.createImageData(w,h),d=im.data,hot=HEAT[age],cool=HEAT[Math.min(3,age+1)];
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){const u=(i-47.5)/48,v=(j-47.5)/48,r=Math.hypot(u,v),n=wrinkle(i/17+k*9.7,j/17+k*5.3),f=Math.max(0,Math.min(1,(1-r)*1.55-(1-n)*1.05+.12)),t=f*f*(3-2*f),q=(j*w+i)*4;for(let z=0;z<3;z++)d[q+z]=cool[z]+(hot[z]-cool[z])*Math.min(1,t*1.5);d[q+3]=255*Math.min(1,t*1.35)}x.putImageData(im,0,0)});
// paper: from the shaded side to a satin shine
const papers={};
function shades(c){if(papers[c])return papers[c];const k=rgb(c),o=[];for(let i=0;i<10;i++){const f=i/9;o.push(css(f<.75?mix(k.map(v=>v*.34),k,f/.75):mix(k,W3,(f-.75)*2.2)))}return papers[c]=o}
FX.pics={glow,spark4,tail};
// the browser threw the painted pictures away together with the 3D: paint them again as they are needed
FX.fresh=()=>{for(const k in pics)delete pics[k]};

/* ---------- things done step by step: fn(0..1) every step, then end() ---------- */
FX.run=function(T,fn,end,wait=0){jobs.push({t:-wait,T,fn,end});opt.kick()};
// a soft patch of night behind a light, so that it shows up over a bright board
const night=()=>pic('night',128,128,(x,w)=>{const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(5,8,30,.8)');g.addColorStop(.5,'rgba(5,8,30,.6)');g.addColorStop(.8,'rgba(5,8,30,.2)');g.addColorStop(1,'rgba(5,8,30,0)');x.fillStyle=g;x.fillRect(0,0,w,w)});
FX.veil=function(x,y,r,l=60,a=.75){a*=opt.dim();if(a>.02&&veils.length<9)veils.push({x,y,r,l,L:l,a})};
FX.glow=function(x,y,r,col,l=18,a=1){glows.push({x,y,r,c:wash(col),l,L:l,a});opt.kick()};
function star(x,y,vx,vy,o){if(stars.length<950)stars.push(Object.assign({x,y,vx,vy,l:50,L:50,c:'#ffd54a',z:3,g:.04,d:.955,k:5,tw:0,shed:0,floor:0,pop:0},o))}
// hot sparks thrown out of a strike or a blast; they arc down, and bounce if there is something to land on
FX.sparks=function(x,y,n,sp,col='#ffb347',floor=0){n=Math.round(n*lev());for(let i=0;i<n;i++){const a=rnd()*TAU,v=sp*(.25+rnd()),l=rr(16,44);star(x,y,Math.cos(a)*v,Math.sin(a)*v-sp*.35,{l,L:l,c:col,z:rr(1.6,3),g:.2,d:.975,k:2.6,floor:floor?y+floor*rr(.5,1.6):0})}opt.kick()};
FX.smoke=function(x,y,n,r,dark=1,l=70){n=Math.max(1,Math.round(n*lev()));for(let i=0;i<n;i++){const a=rnd()*TAU,q=rnd()*r*.5,L=l*rr(.7,1.25);puffs.push({x:x+Math.cos(a)*q,y:y+Math.sin(a)*q,vx:Math.cos(a)*r*.012,vy:Math.sin(a)*r*.01-.28,r0:r*rr(.3,.5),r1:r*rr(.8,1.3),c:smoke(dark),l:L,L,a:dark?.42:.3,add:0,ro:rnd()*TAU,vr:rr(-.008,.008)})}opt.kick()};

/* ---------- lightning ---------- */
// a jagged path: keep halving it and pushing the middle aside, a little less each time, as real lightning is drawn
function jag(x0,y0,x1,y1,rough,n){let p=[[x0,y0],[x1,y1]],d=Math.hypot(x1-x0,y1-y0)*rough;
 for(let k=0;k<n;k++){const q=[p[0]];for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1,s=(rnd()-.5)*2*d,m=rr(.38,.62);q.push([a[0]+dx*m-dy/L*s,a[1]+dy*m+dx/L*s],b)}p=q;d*=.54}return p}
function grow(b){const{x0,y0,x1,y1,w,n}=b,len=Math.hypot(x1-x0,y1-y0),det=len>260?6:len>90?5:4;b.segs=[];
 const main=jag(x0,y0,x1,y1,b.rough,det);b.segs.push({p:main,w,at:0,tp:.75});
 // side branches leave at an angle, thinner and shorter, and some split again
 const side=(p,w,depth,at)=>{const m=depth?1:n;for(let i=0;i<m;i++){const k=Math.floor(rr(.12,.8)*(p.length-1)),a=p[k],e=p[p.length-1],dir=Math.atan2(e[1]-a[1],e[0]-a[0])+(rnd()<.5?-1:1)*rr(.4,1),L=Math.hypot(e[0]-a[0],e[1]-a[1])*rr(.25,.6);if(L<14)continue;
   const q=jag(a[0],a[1],a[0]+Math.cos(dir)*L,a[1]+Math.sin(dir)*L,b.rough*1.1,Math.max(3,det-2)),t=at+k/(p.length-1)*(1-at);b.segs.push({p:q,w:w*.48,at:t,tp:1});if(!depth&&rnd()<.6)side(q,w*.48,1,t)}};side(main,w,0,0)}
/* o: w width, col colour, n branches, l how long, rough, wait, hit (sparks and light where it lands) */
FX.lightning=function(x0,y0,x1,y1,o={}){const L=o.l||30,b={x0,y0,x1,y1,w:o.w||3,n:o.n==null?4:Math.round(o.n*Math.max(.6,opt.level())),rough:o.rough||.16,col:o.col||'#8fc6ff',t:-(o.wait||0),L,hit:o.hit,segs:null,I:0,show:0};bolts.push(b);if(o.hit)FX.veil((x0+x1)/2,(y0+y1)/2,Math.hypot(x1-x0,y1-y0)*.75,L+14,.6);opt.kick()};
function stepBolt(b){const t=++b.t;if(t<0)return true;if(!b.segs)grow(b);
 // the leader feels its way down, the stroke flashes, then it strikes again along a slightly different path
 const f=t/b.L;b.show=Math.min(1,(t+1)/3);const beat=t<3?.55:t<6?1:f<.3?.32:f<.42?1:f<.55?.28:f<.64?.8:Math.max(0,1-(f-.64)/.36)*.55;b.I=beat*(.85+.3*rnd());
 if(b.L>18&&(t===Math.round(b.L*.3)||t===Math.round(b.L*.55)))grow(b);
 if(t===3){FX.glow(b.x1,b.y1,b.hit?120+b.w*16:34+b.w*8,b.col,b.hit?20:12,b.hit?1:.7);if(b.hit){FX.sparks(b.x1,b.y1,18,6,'#cfe6ff',26);FX.sparks(b.x1,b.y1,10,4.5,'#ffc46b',26);FX.smoke(b.x1,b.y1,2,34,0,46)}}
 return t<b.L}
function drawBolt(c,b){if(!b.segs||b.t<0)return;const k=rgb(b.col),hot=css(mix(k,W3,.65)),pass=b.w>2?[[9,.07,css(k)],[4.6,.17,css(k)],[2,.6,hot],[.85,1,'#fff']]:[[5.5,.13,css(k)],[2.2,.5,hot],[.9,1,'#fff']];
 for(const[mw,a,col]of pass){c.strokeStyle=col;for(const s of b.segs){if(s.at>b.show)continue;const n=s.p.length,to=Math.max(2,Math.round(n*Math.min(1,(b.show-s.at)/(1-s.at||1)+.01)));
   // thinner toward the tip
   const parts=s.tp==1?2:3;for(let q=0;q<parts;q++){const i0=Math.floor((n-1)*q/parts),i1=Math.min(to-1,Math.floor((n-1)*(q+1)/parts));if(i1<=i0)continue;c.globalAlpha=Math.min(1,a*b.I*(1-q*.16));c.lineWidth=Math.max(.6,s.w*mw*(1-q/parts*.55)*(.7+.3*b.I));c.beginPath();c.moveTo(s.p[i0][0],s.p[i0][1]);for(let i=i0+1;i<=i1;i++)c.lineTo(s.p[i][0],s.p[i][1]);c.stroke()}}}}

/* ---------- fireworks ---------- */
const EMBER='#ff7a30',GOLD='#ffc04a';
/* a shell bursts into stars thrown out in every direction, slowed by the air and pulled down.
   kinds: peony (a round flower, two colours), mum (long glowing tails), willow (gold rain), ring, palm, crackle, flower */
FX.shell=function(x,y,R,col,col2,kind='peony'){const n0={peony:84,mum:70,willow:64,ring:46,palm:12,crackle:76,flower:80}[kind]||60,n=Math.max(9,Math.round(n0*(kind=='palm'?1:many()))),drag=kind=='willow'||kind=='palm'?.968:.952,v=R*(1-drag)*1.12;
 const tilt=rr(.25,.75),turn=rnd()*TAU;
 for(let i=0;i<n;i++){let vx,vy,o={c:col,d:drag,z:rr(2.8,3.9),k:11,l:rr(50,68)};
  if(kind=='ring'){const a=i/n*TAU,c=Math.cos(a),s=Math.sin(a)*tilt;vx=c*Math.cos(turn)-s*Math.sin(turn);vy=c*Math.sin(turn)+s*Math.cos(turn)}
  else if(kind=='flower'){const a=i/n*TAU,q=.42+.58*Math.abs(Math.sin(a*2.5));vx=Math.cos(a)*q;vy=Math.sin(a)*q;o.l=rr(60,70)}
  else if(kind=='palm'){const a=i/n*TAU+rr(-.1,.1),q=rr(.8,1.05);vx=Math.cos(a)*q;vy=Math.sin(a)*q-.18;Object.assign(o,{c:GOLD,z:5.4,k:20,g:.06,l:rr(64,80),shed:.75})}
  else{// evenly over a ball, seen from the front
   const u=1-2*(i+.5)/n,a=i*2.39996+turn,q=Math.sqrt(1-u*u);vx=Math.cos(a)*q;vy=u;const m=rr(.9,1.06);vx*=m;vy*=m}
  if(kind=='mum')Object.assign(o,{k:22,l:rr(62,84),shed:.12});
  if(kind=='willow')Object.assign(o,{c:GOLD,k:24,g:.05,l:rr(95,135),tw:1,shed:.1,z:rr(2,3)});
  if(kind=='crackle')o.pop=rnd()<.55?1:0;
  if(kind=='peony'&&rnd()<.3)o.tw=1;
  o.L=o.l;star(x,y,vx*v,vy*v,o)}
 FX.veil(x,y,R*1.75,kind=='willow'?110:74);
 // the heart of the flower
 if(kind=='peony'||kind=='ring'||kind=='flower')for(let i=0,m=Math.round(26*many());i<m;i++){const a=i/m*TAU,q=rr(.2,.46),l=rr(36,52);star(x,y,Math.cos(a)*v*q,Math.sin(a)*v*q,{c:col2||'#ffffff',d:drag,z:rr(2.2,3),l,L:l,tw:1,k:4})}
 FX.glow(x,y,R*2.7,col,26);glows.push({x,y,r:R*.75,c:glow('#ffffff'),l:8,L:8,a:1});FX.smoke(x,y,4,R*.75,0,95);
 opt.sound('burst',{x,vol:Math.min(1,.45+R/260)});if(kind=='crackle')opt.sound('crackle',{x,vol:.7,when:.55});if(kind=='willow'||kind=='palm')opt.sound('crackle',{x,vol:.3,when:.4});opt.flash(.16);opt.kick()};
// the climb: a spitting tail of sparks that slows toward the top, then the burst
FX.rocket=function(x0,y0,x1,y1,R,col,col2,kind,wait=0){const T=Math.round(rr(34,42)),bend=rr(-14,14);let first=true;
 FX.run(T,k=>{if(first){first=false;opt.sound('rocket',{x:x0,vol:.5})}const e=1-(1-k)**2.1,x=x0+(x1-x0)*e+Math.sin(k*Math.PI)*bend,y=y0+(y1-y0)*e,s=1-k*.6;
  glows.push({x,y,r:15,c:glow('#ffe0a0'),l:3,L:3,a:1});for(let i=0;i<2;i++){const l=rr(12,30);star(x+rr(-1,1),y+4,rr(-.6,.6),rr(.8,2.6)*s,{c:i?GOLD:EMBER,l,L:l,z:rr(1.4,2.6),g:.05,d:.95,k:3})}if(rnd()<.3)FX.smoke(x,y+6,1,11,0,38)},
  ()=>FX.shell(x1,y1,R,col,col2,kind),wait)};

/* ---------- a ball of fire ---------- */
FX.fireball=function(x,y,R,col){const n=Math.round(30*Math.max(.65,lev()));for(let i=0;i<n;i++){const a=i*2.4+rr(-.4,.4),q=Math.sqrt((i+.5)/n),l=rr(20,40)*(1.1-q*.3),v=R*.056*q*rr(.75,1.2);
  puffs.push({x:x+Math.cos(a)*R*.14*q,y:y+Math.sin(a)*R*.14*q,vx:Math.cos(a)*v,vy:Math.sin(a)*v-.25,r0:R*rr(.2,.3),r1:R*rr(.42,.64),c:null,k:i&3,l,L:l,a:.8,add:1,ro:rnd()*TAU,vr:rr(-.05,.05)})}
 FX.veil(x,y,R*1.5,50,.65);glows.push({x,y,r:R*1.25,c:glow('#fff3c4'),l:7,L:7,a:1});FX.glow(x,y,R*2.6,'#ff9a3c',26);FX.sparks(x,y,44,R*.085,'#ffab45');if(col)FX.sparks(x,y,14,R*.06,col);FX.run(1,()=>{},()=>FX.smoke(x,y,8,R*.95,1,80),9)};

/* ---------- paper streamers: each one is a real little chain of links, thrown from a popper ---------- */
const PARTY=['#ffcf3a','#ff4f5e','#3cc4ff','#59dd6a','#ff6fc2','#a77bff'];FX.party=PARTY;
FX.popper=function(x,y,dir,H,n,bits){n=Math.min(Math.round(n*lev())+1,46-ribs.length);bits=Math.round(bits*lev());
 glows.push({x,y,r:60,c:glow('#fff0c0'),l:7,L:7,a:1});FX.glow(x,y,150,'#ffd98a',14);FX.smoke(x,y,3,40,0,50);opt.sound('popper',{x,vol:.8});
 for(let i=0;i<n;i++){const a=-Math.PI/2+dir*rr(.08,.85),v=H*rr(.036,.07),N=10,r={n:N,x:new Float32Array(N),y:new Float32Array(N),ox:new Float32Array(N),oy:new Float32Array(N),seg:rr(11,17)*Math.min(1,H/500+.3),w:rr(5,7.5),c:shades(PARTY[(i+(dir>0?0:3))%6]),ph:rnd()*TAU,am:rr(4.5,7.5),cu:rr(17,29),sp:rr(.06,.12)*(rnd()<.5?-1:1),t:0,L:rr(190,260)};
  for(let j=0;j<N;j++){const k=1-j*.05;r.x[j]=x+rr(-3,3);r.y[j]=y+rr(-3,3);r.ox[j]=r.x[j]-Math.cos(a)*v*k;r.oy[j]=r.y[j]-Math.sin(a)*v*k}ribs.push(r)}
 FX.confetti(x,y,12,bits,dir,H);opt.kick()};
function stepRib(r){const t=++r.t,N=r.n,seg=r.seg*Math.min(1,.12+t/22);let low=1e9;
 for(let j=0;j<N;j++){let vx=(r.x[j]-r.ox[j])*.945,vy=(r.y[j]-r.oy[j])*.945+.13;if(t>14){vx+=Math.cos(r.ph+t*r.sp*.6+j*.5)*.09;vy+=Math.sin(r.ph*2+t*r.sp+j*.4)*.045}r.ox[j]=r.x[j];r.oy[j]=r.y[j];r.x[j]+=vx;r.y[j]+=vy;if(r.y[j]<low)low=r.y[j]}
 for(let q=0;q<3;q++)for(let j=1;j<N;j++){const dx=r.x[j]-r.x[j-1],dy=r.y[j]-r.y[j-1],d=Math.hypot(dx,dy)||.01,k=(d-seg)/d*.5;r.x[j-1]+=dx*k;r.y[j-1]+=dy*k;r.x[j]-=dx*k;r.y[j]-=dy*k}
 // paper is springy: it will bend but not fold up
 for(let j=2;j<N;j++){const dx=r.x[j]-r.x[j-2],dy=r.y[j]-r.y[j-2],d=Math.hypot(dx,dy)||.01,m=seg*1.75;if(d<m){const k=(d-m)/d*.22;r.x[j-2]+=dx*k;r.y[j-2]+=dy*k;r.x[j]-=dx*k;r.y[j]-=dy*k}}
 return t<r.L&&low<innerHeight+30}
/* a curled ribbon: the strip winds round its own line like a loose spring, with its width lying along that line.
   It is laid down as small flat pieces of paper, end to end: each one is a plain rectangle, leaned over by the transform,
   exactly as the confetti is drawn. The turns behind are in shadow and are drawn first, the ones facing us catch the light.
   (It used to be filled as outlines, hundreds of long ones a picture that lay over themselves. Chrome's graphics process stopped
   on that on some Intel chips, and took every 3D picture of the game with it. So: no outlines here, only rectangles.) */
const TURN=7;let bits=new Float32Array(256*7);
function drawRib(c,r,D){const N=r.n,open=Math.min(1,r.t/30),am=r.am*open,w=r.w;let n=0,s=0,ph=r.ph+r.t*r.sp,px=0,py=0,go=false;const at=(a,i)=>a[i<0?0:i>=N?N-1:i];
 for(let j=0;j<N-1;j++){const x0=at(r.x,j-1),x1=r.x[j],x2=r.x[j+1],x3=at(r.x,j+2),y0=at(r.y,j-1),y1=r.y[j],y2=r.y[j+1],y3=at(r.y,j+2),d=Math.hypot(x2-x1,y2-y1)||.01,step=r.cu/TURN;
  for(;s<d;s+=step){const t=s/d,t2=t*t,t3=t2*t,bx=.5*(2*x1+(x2-x0)*t+(2*x0-5*x1+4*x2-x3)*t2+(3*x1-x0-3*x2+x3)*t3),by=.5*(2*y1+(y2-y0)*t+(2*y0-5*y1+4*y2-y3)*t2+(3*y1-y0-3*y2+y3)*t3);
   let tx=.5*((x2-x0)+2*(2*x0-5*x1+4*x2-x3)*t+3*(3*x1-x0-3*x2+x3)*t2),ty=.5*((y2-y0)+2*(2*y0-5*y1+4*y2-y3)*t+3*(3*y1-y0-3*y2+y3)*t2);const m=Math.hypot(tx,ty)||1;tx/=m;ty/=m;
   ph+=TAU/TURN;const o=Math.sin(ph)*am,f=Math.cos(ph-Math.PI/TURN),x=bx-ty*o,y=by+tx*o;
   // from the last point to this one, a hair longer so that no gap shows between two pieces
   if(go&&n<256){const q=n++*7,ex=(x-px)*.06,ey=(y-py)*.06;bits[q]=px-ex;bits[q+1]=py-ey;bits[q+2]=x-px+ex*2;bits[q+3]=y-py+ey*2;bits[q+4]=tx*w-ty*w*.35*f;bits[q+5]=ty*w+tx*w*.35*f;bits[q+6]=f}go=true;px=x;py=y}s-=d}
 c.globalAlpha=Math.min(1,(r.L-r.t)/30);
 for(const front of[false,true])for(let i=0;i<n;i++){const q=i*7,f=bits[q+6];if(f>0!==front)continue;
  c.setTransform(bits[q+2]*D,bits[q+3]*D,bits[q+4]*D,bits[q+5]*D,bits[q]*D,bits[q+1]*D);c.fillStyle=r.c[front?Math.min(9,4+Math.round(f*5.4)):Math.max(0,3+Math.round(f*3))];c.fillRect(0,-.5,1,1)}}
FX.confetti=function(x,y,w,n,dir=0,H=500){for(let i=0;i<n&&paper.length<230;i++){const a=dir?-Math.PI/2+dir*rr(0,1):Math.PI/2+rr(-.3,.3),v=dir?H*rr(.012,.052):rr(.5,2),L=rr(170,270);
  paper.push({x:x+rr(-.5,.5)*w,y:y+(dir?0:-rnd()*160),vx:Math.cos(a)*v,vy:Math.sin(a)*v,a:rnd()*TAU,va:rr(-.06,.06),b:rnd()*TAU,vb:rr(.09,.24)*(rnd()<.5?-1:1),w:rr(5,9),h:rr(4,7),o:rnd()<.25,c:shades(PARTY[i%6]),l:L,L})}opt.kick()};

/* ---------- one step of the clock ---------- */
const keep=(a,f)=>{let n=0;for(let i=0;i<a.length;i++)if(f(a[i]))a[n++]=a[i];a.length=n;return a};
FX.busy=()=>stars.length+bolts.length+ribs.length+paper.length+puffs.length+glows.length+jobs.length>0;
FX.count=()=>({stars:stars.length,bolts:bolts.length,ribs:ribs.length,paper:paper.length,puffs:puffs.length,glows:glows.length,jobs:jobs.length});
FX.clear=()=>{veils=[];stars=[];bolts=[];ribs=[];paper=[];puffs=[];glows=[];jobs=[]};
FX.step=function(){
 const now=jobs;jobs=[];for(const j of now){j.t++;if(j.t<=0){jobs.push(j);continue}j.fn(Math.min(1,j.t/j.T));if(j.t<j.T)jobs.push(j);else if(j.end)j.end()}
 keep(bolts,stepBolt);keep(ribs,stepRib);keep(glows,g=>--g.l>0);keep(veils,v=>--v.l>0);
 keep(puffs,p=>{p.x+=p.vx;p.y+=p.vy;p.vx*=.955;p.vy=p.vy*.97-.006;p.ro+=p.vr;return--p.l>0});
 keep(paper,p=>{p.vx=p.vx*.955+Math.sin(p.b)*.075;p.vy=p.vy*.955+.085;p.x+=p.vx;p.y+=p.vy;p.a+=p.va;p.b+=p.vb;return--p.l>0&&p.y<innerHeight+20});
 const born=[];keep(stars,s=>{s.vx*=s.d;s.vy=s.vy*s.d+s.g;s.x+=s.vx;s.y+=s.vy;if(s.floor&&s.y>s.floor&&s.vy>0){s.y=s.floor;s.vy*=-.38;s.vx*=.7}
  if(s.shed&&rnd()<s.shed)born.push([s.x,s.y,rr(-.25,.25),rr(0,.4),{c:s.c,l:18,L:24,z:s.z*.6,g:.03,d:.96,k:2}]);
  if(--s.l>0)return true;if(s.pop){glows.push({x:s.x,y:s.y,r:rr(9,17),c:spark4('#fff4cf'),l:6,L:6,a:1});for(let i=0;i<3;i++)born.push([s.x,s.y,rr(-2,2),rr(-2,2),{c:GOLD,l:9,L:9,z:1.6,g:.05,d:.93,k:3}])}return false});
 for(const b of born)star(...b)};

/* ---------- draw everything: smoke and paper as solid things, light added on top ---------- */
FX.draw=function(c,D){c.lineCap=c.lineJoin='round';
 const put=(im,x,y,w,h,ro,a)=>{const co=Math.cos(ro)*D,s=Math.sin(ro)*D;c.globalAlpha=a;c.setTransform(co,s,-s,co,x*D,y*D);c.drawImage(im,-w/2,-h/2,w,h)},back=()=>c.setTransform(D,0,0,D,0,0);
 c.globalCompositeOperation='source-over';
 for(const v of veils){const f=v.l/v.L;put(night(),v.x,v.y,v.r*2,v.r*2,0,v.a*Math.min(1,f*2)*Math.min(1,(1-f)*14))}
 for(const p of puffs)if(!p.add){const f=p.l/p.L,r=p.r1+(p.r0-p.r1)*f*f;put(p.c,p.x,p.y,r*2,r*2,p.ro,p.a*Math.min(1,f*1.6)*Math.min(1,(1-f)*8))}
 for(const p of paper){const f=Math.cos(p.b),q=Math.abs(f),co=Math.cos(p.a)*D,s=Math.sin(p.a)*D;c.globalAlpha=Math.min(1,p.l/24);c.setTransform(co,s,-s*(q*.95+.05),co*(q*.95+.05),p.x*D,p.y*D);c.fillStyle=p.c[f>0?Math.min(9,3+Math.round(q*6.4)):Math.max(0,1+Math.round(q*3))];
  if(p.o){c.beginPath();c.arc(0,0,p.w*.5,0,TAU);c.fill()}else c.fillRect(-p.w/2,-p.h/2,p.w,p.h)}
 for(const r of ribs)drawRib(c,r,D);back();
 c.globalCompositeOperation='lighter';
 for(const g of glows){const f=g.l/g.L;put(g.c,g.x,g.y,g.r*2,g.r*2,0,g.a*f)}
 for(const p of puffs)if(p.add){const f=p.l/p.L,r=p.r1+(p.r0-p.r1)*f*f;put(flame(f>.8?0:f>.55?1:f>.28?2:3,p.k),p.x,p.y,r*2,r*2,p.ro,p.a*Math.min(1,f*2.2))}
 for(const s of stars){const f=s.l/s.L,sp=Math.hypot(s.vx,s.vy);if(s.tw&&f<.45&&rnd()<.45)continue;
  // white-hot at first, then its own colour, then a dying ember
  const h=s.z*(.6+.4*f)*4.2,a=Math.min(1,f*2.6),col=f>.93?'#fff6dc':f<.14?EMBER:s.c;
  if(sp>.35){const len=Math.max(h*.9,Math.min(120,sp*s.k+s.z)),co=s.vx/sp*D,si=s.vy/sp*D;c.globalAlpha=a;c.setTransform(co,si,-si,co,s.x*D,s.y*D);c.drawImage(tail(col),-len*.89,-h/2,len,h)}else put(glow(col),s.x,s.y,h*.8,h*.8,0,a)}
 back();for(const b of bolts)drawBolt(c,b);
 c.globalAlpha=1;c.globalCompositeOperation='source-over'};
})();
