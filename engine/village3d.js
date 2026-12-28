/* Match-three engine: the 3D village, a place on the journey map that the player rebuilds.
   Each plot shows its building in one of four stages: ruins, scaffolding, finished, golden. Restoring a building
   makes it rise out of the ground (a clipping plane sweeps up through it) with dust and a shake. Villagers walk
   between finished buildings, chimneys smoke, and a short day passes so lamps and windows light up at dusk.
   Tap the village on the journey to fly in; drag to turn around it, pinch or scroll to zoom.
   The look comes from window.THEME_VILLAGE; the map engine (engine/map3d.js) provides the world and the camera. */
(function(){
'use strict';
const TV=window.THEME_VILLAGE,M3=window.Map3D;
if(!TV||!M3||!M3.ctx)return;
const V={active:false};M3.village=V;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)},ease=k=>k<0.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;
const _mp=new (window.THREE.Matrix4)(),_mr=new (window.THREE.Matrix4)();
let C,T,root,center,side=1,styles,goldMat,ruinMat,woodMat,gr,blds=[],list=[],VGI=null,LIFE=null,smoke=[],smokeTex,glowTex,lamps=[],tweens=[],dayT=0.34;
const orb={az:0.7,el:0.62,dist:165},cur={az:0.7,el:0.62,dist:165};let focusPos=null,blend=0,dir=0,startPos=null,startTgt=null,onTap=null,idleT=0;
const Z=Object.assign({dist:[45,280,165],behind:135,el:1.25,tilt:0.62,look:4,turn:0},TV.view);let W=null;   // a theme may set how near and far the camera goes, and put the village in a world of its own (THEME_VILLAGE.world)
const FR=[0.3,0.62,1.02,1.02];   // how much of a building stands at each stage

function softTex(){return C.KIT.canvasTex(64,64,(x,w)=>{const g=x.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);g.addColorStop(0,'rgba(255,255,255,.9)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,w,w)})}

/* ---------- one-time setup: the terrace's plaza, ring road, lamps, and an empty plot for every building ---------- */
function setup(){if(root)return;C=M3.ctx();T=C.T;C.R.localClippingEnabled=true;
 const VC=C.VC;center=new T.Vector3(VC.x,VC.y,-VC.u);side=VC.side;root=new T.Group();C.scene.add(root);
 styles=TV.styles(C.KIT);gr=TV.ground(C.KIT);goldMat=gr.gold;smokeTex=softTex();glowTex=softTex();
 ruinMat=new T.MeshStandardMaterial({color:0xb9a888,roughness:0.95,flatShading:true});woodMat=new T.MeshStandardMaterial({color:0x8a5a2a,roughness:0.9});
 if(C.KIT.D&&C.KIT.surf){C.KIT.D.surface(woodMat,{tex:C.KIT.surf.walls,ch:3,scale:0.9,amount:0.5,bump:0.4});C.KIT.D.surface(ruinMat,{tex:C.KIT.surf.walls,ch:1,scale:0.2,amount:0.8,bump:0.9})}
 const y=center.y,add=(geo,mat,x,yy,z,rx=0)=>{const m=new T.Mesh(geo,mat);m.position.set(center.x+x,yy,center.z+z);m.rotation.x=rx;m.receiveShadow=true;root.add(m);return m};
 add(new T.CircleGeometry(gr.plazaR,40),gr.pave,0,y+0.06,0,-Math.PI/2);
 add(new T.RingGeometry(gr.ringR[0],gr.ringR[1],64),gr.pave,0,y+0.05,0,-Math.PI/2);
 // a fountain in the middle of the plaza, with whatever centrepiece the theme puts on it
 const f=add(new T.CylinderGeometry(4,4.4,1,24),gr.stone,0,y+0.5,0);f.userData.cs=true;f.castShadow=C.tier>0;add(new T.CylinderGeometry(3.4,3.4,0.2,24),gr.water,0,y+1.02,0);
 if(gr.centre){const cm=new T.Mesh(gr.centre.geo,gr.centre.mats);cm.position.set(center.x,y+1,center.z);cm.userData.cs=true;cm.castShadow=C.tier>0;root.add(cm)}
 for(let i=0;i<gr.lamps;i++){const a=i/gr.lamps*Math.PI*2,x=Math.cos(a)*(gr.plazaR+2.5),z=Math.sin(a)*(gr.plazaR+2.5);add(new T.CylinderGeometry(0.12,0.16,3.4,6),gr.lampPost,x,y+1.7,z);
  add(new T.SphereGeometry(0.35,8,6),gr.lampGlow,x,y+3.5,z);const s=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:0xffc870,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}));
  s.position.set(center.x+x,y+3.5,center.z+z);s.scale.set(5,5,1);root.add(s);lamps.push(s)}
 TV.plots.forEach((p,id)=>blds.push(makePlot(id,p)));
 // the villagers (engine/villagers3d.js): jobs follow what has been rebuilt
 // fields, animals and everyday clutter (engine/villagelife3d.js)
 if(window.VillageLife3D)LIFE=VillageLife3D.create({root,center,side,TV,shadows:C.tier>0,gh:(x,z)=>C.groundH(center.x+x,-(center.z+z))});
 if(window.Villagers3D)VGI=Villagers3D.create({root,center,side,TV,ringR:gr.ringR,plazaR:gr.plazaR,shadows:C.tier>0,max:96,life:LIFE,gh:(x,z)=>C.groundH(center.x+x,-(center.z+z))});
 for(let i=0;i<40;i++){const s=new T.Sprite(new T.SpriteMaterial({map:smokeTex,color:0xe8e4dc,transparent:true,opacity:0,depthWrite:false}));s.visible=false;root.add(s);smoke.push({s,life:0})}
 if(TV.world)W=TV.world(C,{root,center,side,M3})}

function plotWorld(p){return new T.Vector3(center.x+p[0]*side,center.y,center.z+p[1])}
function makePlot(id,p){const g=new T.Group(),w=plotWorld(p);
 // keep every plot on dry land; the docks go right to the water's edge
 const u=-w.z,edge=C.riverX(u)+side*(C.riverW(u)/2),off=(w.x-edge)*side;if(id===0)w.x=edge+side*6;else if(off<14)w.x=edge+side*14;
 w.y=C.groundH(w.x,u);g.position.copy(w);
 // buildings face the plaza; the docks face the river
 g.rotation.y=Math.atan2(center.x-w.x,center.z-w.z);root.add(g);
 const pad=new T.Mesh(new T.CylinderGeometry(8.6,9,0.6,28),gr.stone);pad.position.y=0.3;pad.receiveShadow=true;g.add(pad);
 return{id,g,p,w,plane:new T.Plane(new T.Vector3(0,-1,0),0),style:null,stage:-1,shown:-2,mesh:null,mats:null,scaf:null,rubble:null,extras:null,lock:null,h:10,frac:0}}

/* ---------- a building at a given stage ---------- */
function ensureModel(b,styleName){if(b.mesh&&b.style===styleName)return;const st=styles[styleName]||styles.house,S=TV.slots;b.style=styleName;b.h=st.h;b.def=st;
 const cloth=TV.cloths[b.id%TV.cloths.length],mk=(c,o={})=>new T.MeshStandardMaterial(Object.assign({color:c,roughness:0.8,clippingPlanes:[b.plane],clipShadows:true},o));
 const tint=new T.Color(S.main).offsetHSL(0,0,(b.id%5-2)*0.02).getHex();
 b.mats=[mk(tint,{map:null}),mk(S.trim),mk(S.paint,{roughness:0.5}),mk(S.dark),mk(S.glass,{emissive:0xffc870,emissiveIntensity:0}),mk(S.wood),mk(S.water,{roughness:0.1,metalness:0.2}),mk(cloth,{side:T.DoubleSide}),
  new T.MeshBasicMaterial({color:S.fire,toneMapped:false,clippingPlanes:[b.plane]}),mk(S.leaf||0x4f8a34,{side:T.DoubleSide}),mk(S.pot||0xb8643a,{roughness:0.7})];
 // walls, trim and woodwork get real surfaces: mudbrick, cut stone, plaster or wood grain, as the theme says
 const DT=C.KIT.D,SF=C.KIT.surf,wt=(TV.wallTex||{})[styleName];
 if(DT&&SF){DT.surface(b.mats[0],{tex:SF.walls,ch:wt==null?0:wt,scale:0.22,amount:0.55,bump:0.7});DT.surface(b.mats[1],{tex:SF.walls,ch:1,scale:0.2,amount:0.3,bump:0.4});DT.surface(b.mats[5],{tex:SF.walls,ch:3,scale:0.9,amount:0.5,bump:0.4})}
 // a ruin is all one stone, so it is drawn in one go
 b.ruin=ruinMat.clone();b.ruin.clippingPlanes=[b.plane];b.ruin.clipShadows=true;
 if(DT&&SF)DT.surface(b.ruin,{tex:SF.walls,ch:1,scale:0.2,amount:0.8,bump:0.9});
 const md=C.KIT.merge(st.parts,b.mats);if(b.mesh){b.g.remove(b.mesh);b.mesh.geometry.dispose()}
 b.mesh=new T.Mesh(md.geo,b.mats);b.mesh.position.y=0.6;b.mesh.userData.cs=true;b.mesh.castShadow=C.tier>0;b.mesh.receiveShadow=true;b.mesh.userData.bid=b.id;b.g.add(b.mesh);
 md.geo.computeBoundingBox();const bb=md.geo.boundingBox;b.bb=bb;
 // scaffolding round the bounding box: poles, rails and planks
 const P=C.KIT.part,parts=[],x0=bb.min.x-0.6,x1=bb.max.x+0.6,z0=bb.min.z-0.6,z1=bb.max.z+0.6,H=Math.max(4,b.h*0.78);
 for(const x of[x0,(x0+x1)/2,x1])for(const z of[z0,z1])parts.push(P(new T.BoxGeometry(0.25,H,0.25),0,[x,H/2,z]));
 for(let yy=2.4;yy<H;yy+=2.6){parts.push(P(new T.BoxGeometry(x1-x0,0.18,0.18),0,[(x0+x1)/2,yy,z0]),P(new T.BoxGeometry(x1-x0,0.18,0.18),0,[(x0+x1)/2,yy,z1]),
  P(new T.BoxGeometry(0.18,0.18,z1-z0),0,[x0,yy,(z0+z1)/2]),P(new T.BoxGeometry(0.18,0.18,z1-z0),0,[x1,yy,(z0+z1)/2]),P(new T.BoxGeometry(x1-x0,0.12,1.1),0,[(x0+x1)/2,yy-0.1,z1+0.5]))}
 parts.push(P(new T.BoxGeometry(1.4,1,1.4),0,[x1+1.4,0.5,z1]),P(new T.BoxGeometry(1,1,1),0,[x1+1.2,1.5,z1]));
 if(b.scaf)b.g.remove(b.scaf);const sm=C.KIT.merge(parts,[woodMat]);b.scaf=new T.Mesh(sm.geo,woodMat);b.scaf.position.y=0.6;b.scaf.userData.cs=true;b.scaf.castShadow=C.tier>0;b.g.add(b.scaf);
 // rubble lying about a ruin
 const rp=[];for(let i=0;i<9;i++){const a=i*0.7+b.id,r=3+((i*37+b.id*11)%50)/10;rp.push(P(new T.BoxGeometry(1+(i%3)*0.5,0.6+(i%2)*0.5,1),0,[Math.cos(a)*r,0.4,Math.sin(a)*r],[0,a,0.2]))}
 if(b.rubble)b.g.remove(b.rubble);const rm=C.KIT.merge(rp,[ruinMat]);b.rubble=new T.Mesh(rm.geo,ruinMat);b.rubble.position.y=0.6;b.rubble.userData.cs=true;b.rubble.castShadow=C.tier>0;b.g.add(b.rubble);
 // gold extras: banners on poles and a warm glow
 const ex=new T.Group();[[x0+0.3,z1+0.6],[x1-0.3,z1+0.6]].forEach(([x,z])=>{const pole=new T.Mesh(new T.CylinderGeometry(0.12,0.12,b.h+2,6),goldMat);pole.position.set(x,(b.h+2)/2+0.6,z);ex.add(pole);
  const fl=new T.Mesh(new T.BoxGeometry(0.06,1.8,2.4),new T.MeshStandardMaterial({color:cloth,side:T.DoubleSide}));fl.position.set(x,b.h+1.6,z+1.2);fl.userData.flag=1;ex.add(fl)});
 const gl=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:0xffd870,transparent:true,opacity:0.28,blending:T.AdditiveBlending,depthWrite:false}));gl.position.y=b.h*0.5;gl.scale.set(b.h*1.6+8,b.h*1.3+6,1);ex.add(gl);
 if(b.extras)b.g.remove(b.extras);b.extras=ex;b.g.add(ex);
 // a roped-off plot for chapters not reached yet
 if(!b.lock){const lp=[];for(let i=0;i<8;i++){const a=i/8*Math.PI*2;lp.push(P(new T.CylinderGeometry(0.12,0.12,1.6,5),0,[Math.cos(a)*7.4,0.8,Math.sin(a)*7.4]))}
  for(let i=0;i<8;i++){const a=(i+0.5)/8*Math.PI*2;lp.push(P(new T.BoxGeometry(5.6,0.06,0.06),0,[Math.cos(a)*7.2,1.3,Math.sin(a)*7.2],[0,-a+Math.PI/2,0]))}
  const lm=C.KIT.merge(lp,[woodMat]);b.lock=new T.Mesh(lm.geo,woodMat);b.lock.position.y=0.6;b.g.add(b.lock)}}
function show(b,stage,open,frac){b.mesh.material=stage===0||!open?b.ruin:stage===3?b.mats.map((m,i)=>i===1?goldMat:m):b.mats;
 b.frac=frac!=null?frac:open?FR[stage]:0.12;setClip(b);
 b.scaf.visible=open&&stage===1;b.scaf.scale.y=1;b.rubble.visible=!open||stage===0;b.extras.visible=open&&stage===3;b.lock.visible=!open;b.shown=stage;b.open=open}
function setClip(b){b.g.updateMatrixWorld();b.plane.constant=b.g.position.y+0.6+b.h*b.frac}

/* ---------- what the game tells us: every building's style, stage and whether its chapter is reached ---------- */
V.set=function(L,riseId){setup();list=L;for(const it of L){const b=blds[it.id];if(!b)continue;ensureModel(b,it.style);
  if(it.style==='dock')b.g.rotation.y=Math.atan2(-side,0);
  if(it.id===riseId&&it.stage>0)show(b,it.stage-1,it.open);else show(b,it.stage,it.open);b.stage=it.stage}
 if(M3.buildYard)M3.buildYard(blds.filter(Boolean).map(b=>[b.w.x,b.w.z]));
 V._total=L.reduce((a,it)=>a+(it.open?it.stage:0),0);crowd();C.kick()};
// how many villagers: more as the city grows, fewer on slow devices
function crowd(){if(LIFE)LIFE.setBuildings(blds);if(!VGI)return;const cap=window.Quality3D?Quality3D.f().people:96,n=Math.min(cap,14+(V._total||0)*3);VGI.setBuildings(blds,n)}
let fx=1;V.quality=f=>{fx=f.effects;crowd()};
V.plotTop=id=>{const b=blds[id];if(!b)return null;return[b.w.x,b.w.y+b.h+3.5,b.w.z]};
V.centerTop=()=>{setup();return[center.x,center.y+30,center.z]};

/* ---------- restoring: fly over, then the building rises out of the ground ---------- */
V.rise=function(id){const b=blds[id];if(!b)return Promise.resolve();const to=b.stage,ms=1500;focusOn(b);
 return new Promise(res=>{setTimeout(()=>{
  if(to===1){show(b,1,true,FR[0]);b.scaf.scale.y=0.01;tween(500,e=>{b.scaf.scale.y=0.01+0.99*e*(1+0.25*Math.sin(e*Math.PI))})}
  if(to===3){show(b,3,true);b.extras.scale.setScalar(0.01);tween(900,e=>{const k=e<0.7?e/0.7*1.15:1.15-(e-0.7)/0.3*0.15;b.extras.scale.setScalar(Math.max(0.01,k))});
   b.mats.concat([goldMat]).forEach(m=>{if(m.emissive){m.userData.e0=m.emissiveIntensity}});tween(1200,e=>{goldMat.emissive.setHex(0xffd060);goldMat.emissiveIntensity=Math.sin(Math.PI*e)*0.9});
   puff(b,20,0xfff0b0);setTimeout(res,1300);return}
  const f0=to===1?FR[0]:FR[to-1],f1=FR[to];puff(b,26,0xd9c49a);shakeCam(900);
  tween(ms,e=>{b.frac=lerp(f0,f1,e);setClip(b);if(e>0.15&&Math.random()<0.25)puff(b,2,0xd9c49a)},()=>{
   if(to===2){tween(450,e=>{b.scaf.scale.y=1-e;b.scaf.position.y=0.6-e*2},()=>{b.scaf.visible=false;b.scaf.position.y=0.6})}
   b.shown=to;crowd();res()})},800)})};
function focusOn(b){focusPos=b.w.clone();focusPos.y+=b.h*0.45;const d=Math.atan2(b.w.x-center.x,b.w.z-center.z);orb.az=d;orb.dist=Math.min(Z.dist[1],Math.max(55,b.h*4.2));orb.el=0.5;idleT=-6}
function tween(ms,fn,done){tweens.push({t0:performance.now(),ms,fn,done});C.kick()}
let shakeUntil=0;function shakeCam(ms){shakeUntil=performance.now()+ms}
function puff(b,n,col){for(let i=0;i<n;i++){const s=smoke.find(q=>!q.s.visible);if(!s)return;const a=Math.random()*6.28,r=4+Math.random()*4;
 s.s.position.set(b.w.x+Math.cos(a)*r,b.w.y+1+Math.random()*2,b.w.z+Math.sin(a)*r);s.s.material.color.setHex(col);s.vy=1.5+Math.random()*2;s.vx=Math.cos(a)*2;s.vz=Math.sin(a)*2;s.life=s.max=1.2+Math.random()*0.8;s.k=3;s.s.visible=true}}

/* ---------- flying in and out, and turning around the village ---------- */
V.enter=function(o={}){setup();onTap=o.onBuilding||null;V.active=true;dir=1;startPos=C.cam.position.clone();startTgt=C.target.clone();
 focusPos=null;if(o.focus!=null&&blds[o.focus]){const b=blds[o.focus];orb.az=Math.atan2(b.w.x-center.x,b.w.z-center.z)}else orb.az=Math.atan2(-side,1)*0.35+0.4+Z.turn;orb.el=Z.tilt;orb.dist=Z.dist[2];
 Object.assign(cur,orb);M3.flyTo(TV.level-1,0);M3.override=override;M3.vin={drag,zoom,tap};C.kick();return new Promise(r=>V._entered=r)};
// the village as a living backdrop behind the board: already there, slowly turning, and it can be dragged round
V.behind=function(o={}){V.enter({});blend=1;if(!V.seen){V.seen=1;dayT=0.46}V.back=true;spin=o.still?0:0.018;orb.dist=o.dist||Z.behind;orb.el=o.el||0.4;
 // begin on the side where most has been built
 let bx=0,bz=0;for(const it of list){const b=blds[it.id];if(b&&it.open&&it.stage){bx+=(b.w.x-center.x)*it.stage;bz+=(b.w.z-center.z)*it.stage}}if(bx||bz)orb.az=Math.atan2(bx,bz)-0.45;
 Object.assign(cur,orb);idleT=0;if(V._entered){V._entered();V._entered=null}M3.vin={drag,zoom,tap:null};C.kick()};
V.exit=function(){if(!V.active)return Promise.resolve();dir=-1;M3.vin=null;focusPos=null;C.kick();return new Promise(r=>V._exited=r)};
V.wide=function(){focusPos=null;orb.dist=Z.dist[2];orb.el=Z.tilt};
V.zoom=k=>zoom(k);
V.time=d=>{if(d!=null)dayT=d;return dayT};
// leave at once (the screen was closed): the journey camera takes over again next time
V.leaveNow=function(){if(C){C.opts.overlay.classList.remove('vfar');dayLight(0)}V.active=false;V.back=false;spin=0.04;blend=0;dir=0;M3.override=null;M3.vin=null;focusPos=null;V._tg=null}
function drag(dx,dy){orb.az-=dx*0.006;orb.el=clamp(orb.el+dy*0.004,0.22,Z.el);idleT=-5}
function zoom(k){orb.dist=clamp(orb.dist/k,Z.dist[0],Z.dist[1]);idleT=-5}
function tap(x,y){if(!onTap)return;const r=C.opts.view.getBoundingClientRect(),n=new T.Vector2((x-r.left)/r.width*2-1,-((y-r.top)/r.height*2-1)),ray=new T.Raycaster();ray.setFromCamera(n,C.cam);
 const hit=ray.intersectObjects(blds.map(b=>b.mesh).filter(Boolean),false)[0];if(hit)onTap(hit.object.userData.bid)}

function override(dt,t){const now=performance.now();
 // let the journey camera place itself and its light first, so we can glide between the two
 const full=blend>=1&&dir>0;if(!full)C.placeCamera();const jp=C.cam.position.clone(),jt=C.target.clone();
 blend=clamp(blend+dir*dt/1.5,0,1);const e=ease(blend);
 idleT+=dt;if(idleT>0&&!focusPos)orb.az+=dt*spin;
 const k=1-Math.pow(0.002,dt);cur.az=lerp(cur.az,orb.az,k);cur.el=lerp(cur.el,orb.el,k);cur.dist=lerp(cur.dist,orb.dist,k);
 const tg=focusPos||new T.Vector3(center.x,center.y+Z.look,center.z);if(!V._tg)V._tg=tg.clone();V._tg.lerp(tg,k);
 const op=new T.Vector3(V._tg.x+Math.sin(cur.az)*Math.cos(cur.el)*cur.dist,V._tg.y+Math.sin(cur.el)*cur.dist,V._tg.z+Math.cos(cur.az)*Math.cos(cur.el)*cur.dist);
 const pos=(dir>0?startPos:jp).clone().lerp(op,e),tgt=(dir>0?startTgt:jt).clone().lerp(V._tg,e);
 if(now<shakeUntil){pos.x+=(Math.random()-0.5)*0.6;pos.y+=(Math.random()-0.5)*0.6}
 C.cam.position.copy(pos);C.cam.lookAt(tgt);C.cam.updateMatrixWorld();C.sky.position.copy(pos);C.target.copy(tgt);
 dayLight(e);
 C.opts.overlay.classList.toggle('vfar',cur.dist>Math.min(120,Z.dist[2]-6)&&!focusPos);
 if(blend>=1&&dir>0&&V._entered){V._entered();V._entered=null}
 if(blend<=0&&dir<0){dayLight(0);V.active=false;C.opts.overlay.classList.remove('vfar');M3.override=null;if(V._exited){V._exited();V._exited=null}}}

/* ---------- a day in the village: noon, golden hour, dusk, night, dawn ---------- */
let nightF=0,spin=0.04;
let baseExp=null;
function dayLight(e){outdoors(e);if(W)nightF=W.light(e,dayT,nightF,baseExp)}
function outdoors(e){if(baseExp==null)baseExp=C.R.toneMappingExposure;
 if(e<=0){C.R.toneMappingExposure=baseExp;C.scene.environmentIntensity=1;return}const T3=T,d=dayT,S=TV.sky,U=TV.sun;
 const dusk=sstep(0.42,0.56,d)*(1-sstep(0.62,0.7,d))+sstep(0.9,0.95,d)*(1-sstep(0.97,1,d)),night=sstep(0.58,0.7,d)*(1-sstep(0.9,0.98,d));nightF=night+dusk*0.35;
 const col=(day,du,ni)=>new T3.Color(day).lerp(new T3.Color(du),dusk).lerp(new T3.Color(ni),night);
 const top=col(S.day[0],S.dusk[0],S.night[0]),hor=col(S.day[1],S.dusk[1],S.night[1]);
 C.sky.material.uniforms.top.value.lerp(top,e);C.sky.material.uniforms.hor.value.lerp(hor,e);C.scene.fog.color.lerp(hor,e);
 C.scene.fog.near=lerp(C.scene.fog.near,260,e);C.scene.fog.far=lerp(C.scene.fog.far,1100,e);
 C.sun.color.lerp(col(U.day,U.dusk,U.night),e);C.sun.intensity=lerp(C.sun.intensity,lerp(lerp(2.5,1.5,dusk),0.45,night),e);
 const el=lerp(lerp(0.85,0.22,dusk),0.6,night),az=d*Math.PI*2;C.sun.position.set(center.x+Math.cos(az)*200,center.y+el*220,center.z+Math.sin(az)*200);C.sun.target.position.copy(center);
 C.hemi.intensity=lerp(C.hemi.intensity,lerp(0.9,0.25,night),e);
 C.R.toneMappingExposure=baseExp*lerp(1,lerp(lerp(1,0.8,dusk),0.5,night),e);C.scene.environmentIntensity=lerp(1,lerp(lerp(1,0.6,dusk),0.2,night),e)}

/* ---------- every frame: life in the village ---------- */
M3.onFrame=function(dt,t){if(!root)return;const now=performance.now();
 for(let i=tweens.length-1;i>=0;i--){const w=tweens[i],k=Math.min(1,(now-w.t0)/w.ms);w.fn(ease(k));if(k>=1){tweens.splice(i,1);w.done&&w.done()}}
 if(tweens.length)C.kick();
 const near=C.cam.position.distanceTo(center)<520;if(!near)return;
 if(V.active&&blend>0)dayT=(dayT+dt/TV.dayLength)%1;
 const nf=V.active?nightF:0;
 // windows, lamps and the tower fire glow as it gets dark
 for(const b of blds){if(!b.mats)continue;b.mats[4].emissiveIntensity=nf*1.8;b.mats[8].color.setHSL(0.08,1,0.55+0.1*Math.sin(t*12+b.id));
  if(b.extras.visible)b.extras.children.forEach(c=>{if(c.userData.flag)c.rotation.y=Math.sin(t*2+b.id)*0.25})}
 lamps.forEach(s=>{s.material.opacity=nf;s.visible=nf>0.02});
 if(LIFE)LIFE.update(dt,t);if(VGI)VGI.update(dt,t);if(W)W.update(dt,t);
 // smoke from hearths and the tower, and dust from building work
 for(const b of blds){if(!b.def||!b.def.smoke||!b.open||b.shown<2)continue;if(Math.random()<dt*2.2*fx){const s=smoke.find(q=>!q.s.visible);if(s){const o=b.def.smoke,v=new T.Vector3(o[0],o[1]+0.6,o[2]).applyMatrix4(b.g.matrixWorld);
  s.s.position.copy(v);s.s.material.color.setHex(0xe8e4dc);s.vy=1.8;s.vx=0.6;s.vz=0.2;s.life=s.max=3.5;s.k=1.4;s.s.visible=true}}}
 for(const q of smoke){if(!q.s.visible)continue;q.life-=dt;if(q.life<=0){q.s.visible=false;continue}const a=1-q.life/q.max;q.s.position.x+=q.vx*dt;q.s.position.y+=q.vy*dt;q.s.position.z+=q.vz*dt;
  const k=q.k*(1+a*2.5);q.s.scale.set(k,k,1);q.s.material.opacity=Math.sin(Math.PI*a)*0.55}};
})();
