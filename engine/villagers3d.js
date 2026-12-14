/* Match-three engine: the people of the 3D village.
   Men, women and children made of jointed parts (drawn as instanced sets, so dozens cost very little), dressed as
   the theme says. Each has a job that follows what the player has rebuilt: builders hammer at scaffolding,
   porters carry loads between buildings, water carriers bring jars from the pool or the river, traders call out at
   their stalls, worshippers stand at temples, neighbours chat in the plaza and children run about.
   They walk along the plaza's spokes and the ring road rather than through walls.
   Used by engine/village3d.js; the look comes from THEME_VILLAGE.people. */
(function(){
'use strict';
const T=window.THREE;if(!T)return;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),TAU=Math.PI*2;
const VG={};window.Villagers3D=VG;

VG.create=function(o){// o: {root, center, side, TV, ringR, plazaR, shadows, max}
 const TV=o.TV,PP=TV.people||{},MAX=o.max||96,cx=o.center.x,cz=o.center.z,cy=o.center.y,RING=(o.ringR[0]+o.ringR[1])/2;
 const skin=PP.skin||[0xc98a4a],cloth=PP.cloth||[0xfff8e6],hair=PP.hair||[0x1a1410],accent=PP.accent||[0xe9b949,0x2f6fd6],kiltC=PP.kilt||0xfbf6ea;
 const PROPC=Object.assign({jar:0xb8643a,basket:0xc8a060,sack:0xe8dcc0,tool:0x7a4a1a,staff:0x8a5a2a},PP.props||{});

 /* ---------- the body parts ---------- */
 const cyl=(a,b,h,y,n=10)=>{const g=new T.CylinderGeometry(a,b,h,n);g.translate(0,y,0);return g};
 const sph=(r,y,sx=1,sy=1,sz=1,z=0)=>{const g=new T.SphereGeometry(r,12,9);g.scale(sx,sy,sz);g.translate(0,y,z);return g};
 const merge=list=>{const gs=list.map(g=>g.index?g.toNonIndexed():g);const out=new T.BufferGeometry();for(const a of['position','normal']){let n=0;gs.forEach(g=>n+=g.attributes[a].array.length);const arr=new Float32Array(n);let k=0;gs.forEach(g=>{arr.set(g.attributes[a].array,k);k+=g.attributes[a].array.length});out.setAttribute(a,new T.BufferAttribute(arr,3))}return out};
 const leg=()=>{const g=merge([cyl(0.085,0.07,0.8,-0.4,8),(()=>{const f=new T.BoxGeometry(0.13,0.07,0.26);f.translate(0,-0.8,0.06);return f})()]);return g};
 const arm=()=>merge([cyl(0.07,0.06,0.66,-0.33,8),sph(0.07,-0.68)]);
 // [name, geometry, colour source, pivot (for limbs), upper body?]
 const PD=[
  ['kilt',cyl(0.2,0.34,0.5,0.88,12),'kilt',null,false],
  ['dress',cyl(0.2,0.42,1.3,0.75,12),'cloth',null,false],
  ['torso',merge([cyl(0.24,0.19,0.52,1.36,12),sph(0.24,1.6,1,0.45,0.85)]),'torso',null,true],
  ['neck',cyl(0.07,0.08,0.16,1.72,8),'skin',null,true],
  ['collar',(()=>{const g=new T.CylinderGeometry(0.27,0.27,0.05,16);g.translate(0,1.64,0);return g})(),'accent',null,true],
  ['head',merge([sph(0.17,1.93,0.95,1.12,1),sph(0.04,1.92,1,1,1,0.17)]),'skin',null,true],
  ['hairM',sph(0.185,1.97,1,0.9,1.05,-0.02),'hair',null,true],
  ['hairW',merge([sph(0.19,1.97,1.02,0.95,1.08,-0.02),cyl(0.15,0.19,0.45,1.75,10).translate(0,0,-0.07)]),'hair',null,true],
  ['legL',leg(),'skin',[-0.11,0.9,0],false,'legL'],['legR',leg(),'skin',[0.11,0.9,0],false,'legR'],
  ['armL',arm(),'skin',[-0.3,1.62,0],true,'armL'],['armR',arm(),'skin',[0.3,1.62,0],true,'armR'],
  ['jar',merge([sph(0.17,2.33,1,1.25,1),cyl(0.07,0.09,0.12,2.55,10)]),'jar',null,true],
  ['basket',merge([cyl(0.28,0.2,0.2,2.2,14),sph(0.12,2.33,1.6,0.6,1.6)]),'basket',null,true],
  ['sack',sph(0.24,1.82,1.15,0.75,0.85,-0.05).translate(0.25,0,0),'sack',null,true],
  ['tool',merge([cyl(0.025,0.025,0.6,-0.55,6),(()=>{const b=new T.BoxGeometry(0.18,0.1,0.1);b.translate(0,-0.86,0);return b})()]),'tool',[0.3,1.62,0],true,'armR']].concat(PP.parts?PP.parts(T,{cyl,sph,merge}):[]);   // a theme can add ears, tusks, helmets
 const mat=new T.MeshStandardMaterial({color:0xffffff,roughness:0.78});
 const M={};const parts=PD.map(([name,geo,col,piv,upper,limb,who])=>{geo.computeVertexNormals&&!geo.attributes.normal&&geo.computeVertexNormals();
  const m=new T.InstancedMesh(geo,mat,MAX);m.userData.cs=true;m.castShadow=!!o.shadows;m.receiveShadow=true;m.count=0;m.frustumCulled=false;o.root.add(m);
  const q={name,m,col,piv,upper,limb,who};M[name]=q;return q});
 // a soft dark patch under each person, so they sit on the ground even without shadows
 const blobTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(0,0,0,.45)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new T.CanvasTexture(c)})();
 const blobG=new T.PlaneGeometry(1.1,1.1);blobG.rotateX(-Math.PI/2);blobG.translate(0,0.04,0);
 const blob=new T.InstancedMesh(blobG,new T.MeshBasicMaterial({map:blobTex,transparent:true,depthWrite:false}),MAX);blob.count=0;blob.frustumCulled=false;o.root.add(blob);

 /* ---------- who they are ---------- */
 const rnd=(()=>{let s=12345;return()=>{s=(s*16807)%2147483647;return s/2147483647}})();
 const pick=a=>a[Math.floor(rnd()*a.length)];
 const ppl=[];
 for(let i=0;i<MAX;i++){const kid=i%9==8,woman=!kid&&i%2==1;
  const p={i,kid,woman,sc:kid?0.62:0.94+rnd()*0.12,x:(rnd()-0.5)*20,z:(rnd()-0.5)*20,r:rnd()*TAU,sp:kid?3.4:1.7+rnd()*0.8,ph:rnd()*TAU,
   job:'walk',route:[],wait:rnd()*3,prop:null,pose:'idle',w:0,face:null,home:null};
  const col={skin:pick(skin),cloth:pick(cloth),hair:pick(hair),accent:pick(accent),kilt:kiltC,jar:PROPC.jar,basket:PROPC.basket,sack:PROPC.sack,tool:PROPC.tool};if(PP.kind)Object.assign(col,PP.kind(p));   // ...and decide who is what
  col.torso=woman?col.cloth:(rnd()<0.65?col.skin:col.cloth);   // many men bare-chested, some in a tunic
  parts.forEach(q=>q.m.setColorAt(i,new T.Color(col[q.col]!=null?col[q.col]:0xffffff)));ppl.push(p)}
 parts.forEach(q=>{q.m.instanceColor.needsUpdate=true});

 /* ---------- getting about: plaza spokes and the ring road ---------- */
 let spokes=[0,1,2,3,4,5].map(k=>k*TAU/6);
 const ang=(x,z)=>Math.atan2(z,x),rad=(x,z)=>Math.hypot(x,z);
 function setSpokes(inner){// gaps between the inner ring of buildings
  const a=inner.map(([x,z])=>ang(x,z)).sort((p,q)=>p-q);if(a.length<2)return;spokes=a.map((v,k)=>{const n=a[(k+1)%a.length]+(k==a.length-1?TAU:0);return(v+n)/2})}
 function nearestSpoke(a){let best=spokes[0],d=9;for(const s of spokes){const e=Math.abs(Math.atan2(Math.sin(s-a),Math.cos(s-a)));if(e<d){d=e;best=s}}return best}
 function route(p,tx,tz){const r0=rad(p.x,p.z),r1=rad(tx,tz),out=[],PL=o.plazaR;
  if(r0<PL+3&&r1<PL+3){out.push([tx,tz]);return out}
  if(r0>RING+20&&r1>RING+20&&Math.hypot(tx-p.x,tz-p.z)<30){out.push([tx,tz]);return out}   // moving about in the fields
  let a0=ang(p.x,p.z),a1=ang(tx,tz);
  if(r0<RING-4){const s=nearestSpoke(a0);out.push([Math.cos(s)*(PL-1),Math.sin(s)*(PL-1)],[Math.cos(s)*RING,Math.sin(s)*RING]);a0=s}
  else out.push([Math.cos(a0)*RING,Math.sin(a0)*RING]);
  let e=r1<RING-4?nearestSpoke(a1):a1,d=Math.atan2(Math.sin(e-a0),Math.cos(e-a0));const n=Math.ceil(Math.abs(d)/0.3);
  for(let k=1;k<=n;k++){const a=a0+d*k/n;out.push([Math.cos(a)*RING,Math.sin(a)*RING])}
  if(r1<RING-4){out.push([Math.cos(e)*(PL-1),Math.sin(e)*(PL-1)])}
  out.push([tx,tz]);return out}
 function go(p,tx,tz,then){p.route=route(p,tx,tz);p.then=then||null}

 /* ---------- jobs, from what stands in the village ---------- */
 let sites=[],count=0,blds=[];
 const front=(b,dist=9.6,off=0)=>{const dx=cx-b.w.x,dz=cz-b.w.z,l=Math.hypot(dx,dz)||1,nx=dx/l,nz=dz/l;return[b.w.x-cx+nx*dist-nz*off,b.w.z-cz+nz*dist+nx*off]};
 VG.list=()=>ppl;
 function plan(){const open=blds.filter(b=>b.open),done=open.filter(b=>b.shown>=2),jobs=TV.jobs||{};
  const by=k=>done.filter(b=>jobs[b.style]===k);
  const building=open.filter(b=>b.shown===1),homes=by('home'),stores=by('store'),docks=by('load'),wells=by('water'),markets=by('trade'),temples=by('pray');
  const roles=[],LF=o.life;
  building.forEach(b=>{for(let k=0;k<3;k++)roles.push({job:'build',b,off:(k-1)*3.2})});
  // out in the fields: a ploughman behind each ox, and farmers hoeing
  if(LF){LF.ploughers().forEach(a=>roles.push({job:'follow',a}));LF.fields.forEach(f=>roles.push({job:'farm',f}))}
  markets.forEach(b=>{for(let k=0;k<2;k++)roles.push({job:'trade',b,off:(k-0.5)*4})});
  temples.forEach(b=>{for(let k=0;k<2;k++)roles.push({job:'pray',b,off:(k-0.5)*2.5})});
  docks.forEach(b=>{for(let k=0;k<2;k++)roles.push({job:'load',b,to:pick(stores.length?stores:done.length?done:[b])})});
  (wells.length?wells:[null]).forEach(b=>{for(let k=0;k<2;k++)roles.push({job:'water',b,to:homes.length?pick(homes):null})});
  if(LF)LF.fields.forEach(f=>roles.push({job:'farm',f}));
  let r=0;
  ppl.forEach((p,i)=>{if(i>=count){p.job='off';return}
   if(p.kid){p.job='play';return}
   if(r<roles.length&&i%5!=4){Object.assign(p,{job:roles[r].job,site:roles[r]});if(p.job==='follow')p.follow=roles[r].a;r++;return}
   p.job=i%4==0?'chat':(i%3==0&&done.length?'errand':'walk');p.site=null});
  // chatting groups of two or three in the plaza
  const chat=ppl.filter(p=>p.job=='chat');chat.forEach((p,k)=>{const g=Math.floor(k/3),a=g*2.1+0.4,R=o.plazaR-4,c=[Math.cos(a)*R,Math.sin(a)*R],s=k%3;
   p.spot=[c[0]+Math.cos(s*2.1)*0.9,c[1]+Math.sin(s*2.1)*0.9];p.look=c});
  ppl.forEach(p=>{p.wait=Math.min(p.wait,0.5+rnd()*2);p.route=[];p.prop=null;
   // the first time, field hands start out at work rather than walking all the way from the plaza
   if(!p.placed&&p.job==='farm'&&LF){const [x,z]=LF.farmSpot(p.site.f);p.x=x;p.z=z}p.placed=true})}

 VG.setBuildings=function(list,n){blds=list;count=Math.min(MAX,n);
  setSpokes(list.filter(b=>rad(b.w.x-cx,b.w.z-cz)<30).map(b=>[b.w.x-cx,b.w.z-cz]));
  parts.forEach(q=>q.m.count=count);blob.count=count;plan()};

 // what each person does next, once they arrive somewhere
 function next(p){const s=p.site;
  switch(p.job){
   case'build':{const f=front(s.b,8.4,s.off);go(p,f[0],f[1],()=>{p.pose='hammer';p.wait=6+rnd()*6;p.face=[s.b.w.x-cx,s.b.w.z-cz]});break}
   case'trade':{const f=front(s.b,6.5,s.off);go(p,f[0],f[1],()=>{p.pose='call';p.wait=8+rnd()*8;p.face=[0,0]});break}
   case'pray':{const f=front(s.b,10.5,s.off);go(p,f[0],f[1],()=>{p.pose='pray';p.wait=10+rnd()*10;p.face=[s.b.w.x-cx,s.b.w.z-cz]});break}
   case'load':{// fetch a sack at the dock, carry it to the store, and back
    if(!p.prop){const f=front(s.b,9.6,(rnd()-0.5)*3);go(p,f[0],f[1],()=>{p.prop='sack';p.pose='lift';p.wait=1.2})}
    else{const f=front(s.to,9.6,(rnd()-0.5)*3);go(p,f[0],f[1],()=>{p.prop=null;p.pose='lift';p.wait=1.2})}break}
   case'water':{// fill a jar at the pool (or the river bank) and take it home
    if(!p.prop){let f;if(s.b)f=front(s.b,7.5,(rnd()-0.5)*4);else{f=[-o.side*58,(rnd()-0.5)*30]}
     go(p,f[0],f[1],()=>{p.prop='jar';p.pose='lift';p.wait=1.5})}
    else{const h=s.to||pick(blds.filter(b=>b.open&&b.shown>=2))||null;const f=h?front(h,9.6,(rnd()-0.5)*3):[(rnd()-0.5)*20,(rnd()-0.5)*20];
     go(p,f[0],f[1],()=>{p.prop=null;p.pose='lift';p.wait=1.5})}break}
   case'farm':{const [x,z]=o.life.farmSpot(s.f);p.prop=null;go(p,x,z,()=>{p.pose='hoe';p.wait=4+rnd()*6;p.face=null});break}
   case'chat':{go(p,p.spot[0],p.spot[1],()=>{p.pose='chat';p.wait=12+rnd()*15;p.face=p.look});break}
   case'errand':{const b=pick(blds.filter(b=>b.open&&b.shown>=2));const f=b?front(b,9.6,(rnd()-0.5)*4):[0,0];
    p.prop=rnd()<0.5?'basket':null;go(p,f[0],f[1],()=>{p.pose='idle';p.wait=2+rnd()*4;p.face=b?[b.w.x-cx,b.w.z-cz]:null});break}
   case'play':{const a=rnd()*TAU,R=rnd()*(o.plazaR-2);go(p,Math.cos(a)*R,Math.sin(a)*R,()=>{p.pose='idle';p.wait=rnd()*1.5});break}
   default:{const a=rnd()*TAU,R=rnd()<0.5?rnd()*(o.plazaR-1):RING+(rnd()-0.5)*3;go(p,Math.cos(a)*R,Math.sin(a)*R,()=>{p.pose='idle';p.wait=1+rnd()*4})}}}

 /* ---------- every frame ---------- */
 const _m=new T.Matrix4(),_mu=new T.Matrix4(),_mp=new T.Matrix4(),_mr=new T.Matrix4(),_h=new T.Matrix4(),_hi=new T.Matrix4(),_q=new T.Quaternion(),_v=new T.Vector3(),_s=new T.Vector3(),Y=new T.Vector3(0,1,0),ZERO=new T.Matrix4().makeScale(0,0,0);
 _h.makeTranslation(0,0.95,0);_hi.makeTranslation(0,-0.95,0);
 VG.update=function(dt,t){
  for(let i=0;i<count;i++){const p=ppl[i];
   // the ploughman walks behind his ox, holding the plough
   if(p.job==='follow'&&p.follow){const a=p.follow,bk=3.4*a.d.sc[2];p.x=a.x-Math.sin(a.r)*bk;p.z=a.z-Math.cos(a.r)*bk;p.r=a.r;p.moving=a.moving;p.pose='plough';p.route=[];
    p.w+=((p.moving?1:0)-p.w)*Math.min(1,dt*6);pose(p,t,dt);continue}
   // move along the route, or wait at the spot doing the job
   if(p.route.length){const [tx,tz]=p.route[0],dx=tx-p.x,dz=tz-p.z,d=Math.hypot(dx,dz),st=p.sp*dt*(p.prop?0.8:1);
    if(d<=st){p.x=tx;p.z=tz;p.route.shift();if(!p.route.length&&p.then){const f=p.then;p.then=null;f()}}
    else{p.x+=dx/d*st;p.z+=dz/d*st;const want=Math.atan2(dx,dz);p.r+=Math.atan2(Math.sin(want-p.r),Math.cos(want-p.r))*Math.min(1,dt*8)}
    p.moving=true}
   else{p.moving=false;p.wait-=dt;if(p.face){const want=Math.atan2(p.face[0]-p.x,p.face[1]-p.z);p.r+=Math.atan2(Math.sin(want-p.r),Math.cos(want-p.r))*Math.min(1,dt*5)}
    if(p.wait<=0){p.pose='idle';p.face=null;next(p)}}
   p.w+=((p.moving?1:0)-p.w)*Math.min(1,dt*6);
   pose(p,t,dt)}
  parts.forEach(q=>{q.m.instanceMatrix.needsUpdate=true});blob.instanceMatrix.needsUpdate=true};

 function pose(p,t,dt){const i=p.i,w=p.w,cyc=t*p.sp*3.4+p.ph,sw=Math.sin(cyc)*0.65*w;
  let armL=-sw*0.8,armR=sw*0.8,armLz=0,armRz=0,legL=sw,legR=-sw,bend=0,bob=Math.abs(Math.cos(cyc))*0.07*w,turn=0;
  const carry=p.prop==='jar'||p.prop==='basket',shoulder=p.prop==='sack';
  if(carry){armR=0;armRz=2.75}          // one hand steadies the load on the head
  if(shoulder){armR=-0.4;armRz=2.2}
  if(p.pose==='plough'){armL=-0.75;armR=-0.75;bend=0.25}
  else if(!p.moving){const k=t+p.ph;
   if(p.pose==='hammer'){armR=-1.2-Math.max(0,Math.sin(k*6))*1.3;armL=-0.5;bend=0.18}
   else if(p.pose==='call'){armR=-1.4+Math.sin(k*3)*0.5;armRz=0.3;armL=-0.3+Math.sin(k*2.2)*0.2;turn=Math.sin(k*0.7)*0.4}
   else if(p.pose==='pray'){armL=-2.6;armR=-2.6;armLz=-0.35;armRz=0.35;bend=0.08*Math.max(0,Math.sin(k*0.8))}
   else if(p.pose==='chat'){armR=-0.5+Math.sin(k*2.6)*0.45;armL=-0.15+Math.sin(k*1.7+1)*0.2;turn=Math.sin(k*0.9)*0.35;bend=0.04*Math.sin(k*1.3)}
   else if(p.pose==='lift'){bend=0.5;armL=-1.1;armR=-1.1}
   else if(p.pose==='hoe'){const h=Math.max(0,Math.sin(k*2.6));bend=0.35+h*0.15;armR=-2.2+h*1.7;armL=-1.9+h*1.5}
   else{armL=Math.sin(t*1.1+p.ph)*0.06;armR=-armL}}
  // out past the flat ground, follow the slope
  const r2=p.x*p.x+p.z*p.z;_v.set(cx+p.x,(r2>7700&&o.gh?o.gh(p.x,p.z):cy)+bob,cz+p.z);_q.setFromAxisAngle(Y,p.r);_s.setScalar(p.sc);_m.compose(_v,_q,_s);
  // the upper body bends at the hips
  _mu.copy(_m).multiply(_h).multiply(_mr.makeRotationX(bend)).multiply(_hi);if(turn)_mu.multiply(_mr.makeRotationY(turn));
  for(const q of parts){let show=q.who?q.who(p):true;const n=q.name;
   if(n==='kilt')show=!p.woman;else if(n==='dress')show=p.woman;else if(n==='hairM')show=!p.woman;else if(n==='hairW')show=p.woman;
   else if(n==='collar')show=!p.kid;else if(n==='jar')show=p.prop==='jar';else if(n==='basket')show=p.prop==='basket';else if(n==='sack')show=p.prop==='sack';
   else if(n==='tool')show=(p.job==='build'||p.job==='farm')&&!p.moving;
   if(!show){q.m.setMatrixAt(i,ZERO);continue}
   const base=q.upper?_mu:_m;
   if(q.piv){const a=q.limb==='legL'?legL:q.limb==='legR'?legR:q.limb==='armL'?armL:armR,z=q.limb==='armL'?armLz:q.limb==='armR'?armRz:0;
    _mr.makeRotationX(a);if(z)_mr.premultiply(_mp.makeRotationZ(q.limb==='armL'?-z:z));_mr.setPosition(q.piv[0],q.piv[1],q.piv[2]);
    q.m.setMatrixAt(i,_mp.multiplyMatrices(base,_mr))}
   else q.m.setMatrixAt(i,base)}
  blob.setMatrixAt(i,_m)}
 VG.count=()=>count;
 return VG};
})();
