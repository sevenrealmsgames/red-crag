/* Match-three engine: the people of the 3D village.
   Men, women and children made of jointed parts (hips, knees and ankles, shoulders, elbows, a turning head) (drawn as instanced sets, so dozens cost very little), dressed as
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

 /* ---------- the body: made standing, each piece where it sits, so a joint turns about its own point ---------- */
 // a grown-up is about 2 tall, seven and a half heads; children and dwarves change the length of the legs, dwarves the width too
 const V3=(x,y,z)=>new T.Vector3(x,y,z);
 const J={waist:V3(0,.97,0),neck:V3(0,1.69,0),hip:[V3(-.1,.97,0),V3(.1,.97,0)],knee:[V3(-.1,.52,.012),V3(.1,.52,.012)],ankle:[V3(-.1,.085,0),V3(.1,.085,0)],
  shoulder:[V3(-.205,1.555,0),V3(.205,1.555,0)],elbow:[V3(-.215,1.255,-.01),V3(.215,1.255,-.01)],wrist:[V3(-.22,.99,.01),V3(.22,.99,.01)]};
 const merge=list=>{const gs=list.map(g=>{const q=g.index?g.toNonIndexed():g;if(!q.attributes.normal)q.computeVertexNormals();return q});const out=new T.BufferGeometry();for(const a of['position','normal']){let n=0;gs.forEach(g=>n+=g.attributes[a].array.length);const arr=new Float32Array(n);let k=0;gs.forEach(g=>{arr.set(g.attributes[a].array,k);k+=g.attributes[a].array.length});out.setAttribute(a,new T.BufferAttribute(arr,3))}return out};
 const cyl=(a,b,h,y,n=10)=>{const g=new T.CylinderGeometry(a,b,h,n);g.translate(0,y,0);return g};
 const sph=(r,y,sx=1,sy=1,sz=1,z=0,x=0,a=10,b=7)=>{const g=new T.SphereGeometry(r,a,b);g.scale(sx,sy,sz);g.translate(x,y,z);return g};
 // a limb or a lock of hair: a tube between two points, r0 at the first, r1 at the second, with round ends
 const limb=(p,q,r0,r1,n=7,end=0)=>{const A=new T.Vector3(...p),d=new T.Vector3(...q).sub(A),l=d.length(),g=new T.CylinderGeometry(r1,r0,l,n,1);g.translate(0,l/2,0);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()));g.translate(A.x,A.y,A.z);
  return merge([g,sph(r0,p[1],1,1,1,p[2],p[0],n,5)].concat(end?[sph(r1,q[1],1,1,1,q[2],q[0],n,5)]:[]))};   // the far end is rounded off by the next piece (end=1 rounds it here)
 // the trunk: narrow at the waist, broad across the chest, flatter front to back
 const trunk=(prof,y0,sx=1,sz=.64,n=16)=>{const g=new T.LatheGeometry(prof.map(([r,y])=>new T.Vector2(r,y)),n);g.scale(sx,1,sz);g.translate(0,y0,0);return g};
 const two=f=>merge([f(-1,0),f(1,1)]);
 const side=(f,k)=>f(k?1:-1,k);
 // [name, geometry, colour, null, unused, segment, who]. Segments: hips, torso (the chest, made broader for dwarves), chest,
 // head, legL legL2 footL (thigh, shin, foot), armL armL2 (upper arm, forearm and hand), and the same on the right
 const PD=[
  ['pelvis',sph(.17,.98,1.08,.72,.78),'legs',null,0,'hips'],
  ['torso',merge([trunk([[.001,0],[.15,.02],[.152,.12],[.17,.3],[.19,.44],[.2,.54],[.17,.62],[.07,.67],[.001,.69]],.95),sph(.075,1.53,1,1,1,0,-.185),sph(.075,1.53,1,1,1,0,.185)]),'torso',null,0,'torso'],
  ['neck',cyl(.05,.058,.16,1.7,9),'skin',null,0,'chest'],
  ['head',merge([sph(.112,1.865,.9,1.1,1),sph(.08,1.795,.84,.78,.95,.03),sph(.021,1.845,.8,1,1.3,.108),sph(.03,1.852,.45,1,.8,0,-.102),sph(.03,1.852,.45,1,.8,0,.102)]),'skin',null,0,'head'],
  ['eyes',merge([sph(.016,1.868,1,.8,.6,.096,-.038,8,6),sph(.016,1.868,1,.8,.6,.096,.038,8,6)]),'eye',null,0,'head'],
  ['hairM',merge([sph(.12,1.9,.94,.95,1.04,-.012,0,12,8),sph(.07,1.94,.9,.5,.9,.06)]),'hair',null,0,'head'],
  ['hairW',merge([sph(.122,1.9,.96,.96,1.06,-.015),limb([0,1.88,-.06],[0,1.64,-.1],.1,.085,10,1)]),'hair',null,0,'head'],
  ['kilt',cyl(.17,.27,.44,.79,14),'kilt',null,0,'hips'],
  ['dress',merge([cyl(.155,.3,.9,.53,16),cyl(.15,.16,.08,1.0,16)]),'cloth',null,0,'hips'],
  ['collar',(()=>{const g=new T.TorusGeometry(.078,.014,5,16);g.rotateX(Math.PI/2);g.translate(0,1.64,.008);return g})(),'accent',null,0,'chest'],
  ...[0,1].flatMap(k=>{const L=k?'R':'L',x=k?.1:-.1,ax=k?1:-1;return[
   ['thigh'+L,limb([x,.97,0],[x,.52,.012],.078,.056),'legs',null,0,'leg'+L],['shin'+L,limb([x,.52,.012],[x,.09,0],.054,.038),'legs',null,0,'leg'+L+'2'],
   ['foot'+L,merge([sph(.055,.05,.78,.6,1.0,.0,x),sph(.05,.035,.8,.5,1.3,.07,x)]),'shoe',null,0,'foot'+L],
   ['arm'+L,limb([ax*.205,1.555,0],[ax*.215,1.255,-.01],.052,.042),'skin',null,0,'arm'+L],['fore'+L,limb([ax*.215,1.255,-.01],[ax*.22,1.0,.01],.04,.031),'skin',null,0,'arm'+L+'2'],
   ['hand'+L,merge([sph(.04,.955,.62,1.15,.95,.022,ax*.222),sph(.017,.985,1,1.5,1,.05,ax*.2)]),'skin',null,0,'arm'+L+'2']]}),
  ['jar',merge([sph(.15,2.14,1,1.2,1),cyl(.06,.075,.1,2.33,10)]),'jar',null,0,'head'],
  ['basket',merge([cyl(.25,.18,.18,2.07,14),sph(.11,2.19,1.6,.6,1.6)]),'basket',null,0,'head'],
  ['sack',sph(.22,1.7,1.15,.75,.85,-.04,.2),'sack',null,0,'chest'],
  ['tool',merge([limb([.22,.96,-.12],[.22,.96,.46],.02,.02,6),(()=>{const b=new T.BoxGeometry(.16,.09,.09);b.translate(.22,.96,.46);return b})()]),'tool',null,0,'armR2']];
 const extra=PP.parts?PP.parts(T,{cyl,sph,merge,limb,trunk,two,J}):[];   // a theme can add ears, beards, cloaks, helmets; a part with the name of one of these replaces it
 const ALL=PD.filter(d=>!extra.some(e=>e[0]===d[0])).concat(extra);
 // a centaur's horse half (THEME_VILLAGE.people.centaur), from engine/beasts3d.js
 const CH=PP.centaur&&window.Beasts3D?Beasts3D.horse(T,{s:PP.centaur.s||.78,z:PP.centaur.z!=null?PP.centaur.z:-.52,neck:false}):null;
 if(CH)CH.parts.forEach(q=>ALL.push(['c_'+q.name,q.geo,q.col==='coat'?'horse':q.col==='hair'?'hair':q.col==='hoof'?'hoof':'horse',null,0,'c_'+q.seg,PP.centaur.who]));
 const mat=new T.MeshStandardMaterial({color:0xffffff,roughness:0.74});
 const M={};const parts=ALL.map(([name,geo,col,piv,upper,seg,who])=>{if(!geo.attributes.normal)geo.computeVertexNormals();
  // an older theme part: made at its pivot (piv), following a limb, the upper body or the hips
  if(piv||(typeof seg!=='string'&&seg!=null)||(upper===true&&!seg)||(upper===false&&!seg&&piv==null&&!/^c_/.test(name))){const lim=typeof seg==='string'?seg:null;
   if(piv&&lim){const j=lim.startsWith('leg')?J.hip[lim.endsWith('R')?1:0]:J.shoulder[lim.endsWith('R')?1:0];geo=geo.clone();geo.translate(piv[0],piv[1],piv[2]);seg=lim}
   else{geo.computeBoundingBox();const y=(geo.boundingBox.min.y+geo.boundingBox.max.y)/2;seg=upper?(y>1.74?'head':'chest'):'hips'}}
  const q={name,geo,col,seg,who};M[name]=q;return q});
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
   job:'walk',route:[],wait:rnd()*3,prop:null,pose:'idle',w:0,face:null,home:null,legs:kid?.86:1,wide:1,lift:0,look:0,lookT:rnd()*8};
  const col={skin:pick(skin),cloth:pick(cloth),hair:pick(hair),accent:pick(accent),kilt:kiltC,legs:null,shoe:PP.shoe||0x4a3020,eye:0x16100c,hoof:0x3a3028,jar:PROPC.jar,basket:PROPC.basket,sack:PROPC.sack,tool:PROPC.tool};if(PP.kind)Object.assign(col,PP.kind(p));   // ...and decide who is what
  if(col.legs==null||col.legs===0)col.legs=col.skin;
  if(col.torso==null)col.torso=woman?col.cloth:(rnd()<0.65?col.skin:col.cloth);   // many men bare-chested, some in a tunic
  p.col=col;ppl.push(p)}
 // each part is drawn only for the people who have it (a beard for dwarves, a horse's body for centaurs), so hidden parts cost nothing
 const isCent=p=>!!(CH&&PP.centaur.who(p));
 const has=(q,p)=>{const n=q.name;if(q.who&&!/^c_/.test(n)&&!q.who(p))return false;if(n==='kilt')return!p.woman;if(n==='dress')return p.woman;if(n==='hairM')return!p.woman;if(n==='hairW')return p.woman;if(n==='collar')return!p.kid;
  if(/^c_/.test(n))return isCent(p);if(isCent(p)&&(q.seg==='hips'||/^(leg|foot)/.test(q.seg)))return false;return true};
 parts.forEach(q=>{q.slot=new Int16Array(MAX).fill(-1);q.list=[];ppl.forEach(p=>{if(has(q,p)){q.slot[p.i]=q.list.length;q.list.push(p.i)}});
  const m=new T.InstancedMesh(q.geo,mat,Math.max(1,q.list.length));const tiny=/^(eyes|ears|earsLong|earsShort|nose|belt|clasp|collar|hand|tusks|braids|cuff)/.test(q.name);m.userData.cs=!tiny;m.castShadow=!!o.shadows&&!tiny;m.receiveShadow=true;m.count=0;m.frustumCulled=false;o.root.add(m);q.m=m;   // small things cast no shadow worth drawing
  q.list.forEach((i,k)=>{const c=ppl[i].col;m.setColorAt(k,new T.Color(c[q.col]!=null?c[q.col]:typeof q.col==='number'?q.col:0xffffff))});if(m.instanceColor)m.instanceColor.needsUpdate=true});
 const horseOut={},horseJ=CH&&CH.J;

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
  parts.forEach(q=>{let n=0;while(n<q.list.length&&q.list[n]<count)n++;q.m.count=n});blob.count=count;plan()};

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
 const _mp=new T.Matrix4(),_q=new T.Quaternion(),_v=new T.Vector3(),_s=new T.Vector3(),Y=new T.Vector3(0,1,0),ZERO=new T.Matrix4().makeScale(0,0,0);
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

 // every joint of one person, every frame
 const _b=new T.Matrix4(),_lb=new T.Matrix4(),_ub=new T.Matrix4(),_t1=new T.Matrix4(),_r1=new T.Matrix4(),_e=new T.Euler(),SEG={};
 ['hips','torso','chest','head','legL','legL2','footL','legR','legR2','footR','armL','armL2','armR','armR2'].forEach(k=>SEG[k]=new T.Matrix4());
 const about=(out,parent,j,rx,ry,rz)=>{out.copy(parent).multiply(_t1.makeTranslation(j.x,j.y,j.z)).multiply(_r1.makeRotationFromEuler(_e.set(rx,ry,rz,'YXZ'))).multiply(_t1.makeTranslation(-j.x,-j.y,-j.z));return out};
 function pose(p,t,dt){const i=p.i,w=p.w,kid=p.kid,run=kid?1:0,cyc=t*p.sp*(kid?2.6:2.9)+p.ph,s=Math.sin(cyc),c=Math.cos(cyc);
  const cent=CH&&PP.centaur.who(p);
  // walking: the legs swing from the hips and bend at the knee as they come forward; arms swing against them
  const A=(.4+run*.22)*w,K=(.85+run*.45)*w;
  let th=[-A*s,A*s],kn=[.06*w+K*Math.max(0,c)**1.5,.06*w+K*Math.max(0,-c)**1.5],ft=[0,0];
  let ax=[A*.75*s,-A*.75*s],az=[.06,.06],el=[.22+.25*w*Math.max(0,-s),.22+.25*w*Math.max(0,s)],bend=.03*w+run*.08*w,turn=0,twist=.07*w*s,hy=0,hp=0,drop=0;
  let bob=.028*w*(1+Math.cos(2*cyc))*(1+run),sway=.018*w*s;
  const carry=p.prop==='jar'||p.prop==='basket',shoulder=p.prop==='sack';
  // one hand steadies a load on the head, or a sack on the shoulder
  if(carry){ax[1]=-.15;az[1]=2.45;el[1]=1.35}
  if(shoulder){ax[1]=-.5;az[1]=.35;el[1]=2.2}
  if(p.pose==='plough'){ax=[-.75,-.75];el=[.5,.5];az=[.12,.12];bend+=.18}
  else if(!p.moving){const k=t+p.ph,breath=Math.sin(t*1.6+p.ph);
   // looking about now and then
   p.lookT-=dt;if(p.lookT<0){p.lookT=3+rnd()*6;p.look=(rnd()-.5)*1.1}p.hy=(p.hy||0)+(p.look-(p.hy||0))*Math.min(1,dt*2.5);hy=p.hy*.7;
   ax=[.04*breath,-.04*breath];el=[.18,.18];az=[.07,.07];
   if(p.pose==='hammer'){const h=Math.max(0,Math.sin(k*5.2)),hit=Math.pow(1-h,3);ax[1]=-1.35-1.05*h;el[1]=.35+.5*h;ax[0]=-.75;el[0]=1.1;az[0]=-.15;bend=.2+.1*hit;kn=[.15,.15];hp=.2;hy=0}
   else if(p.pose==='call'){ax[1]=-1.25+Math.sin(k*3)*.35;az[1]=.45;el[1]=1.2+Math.sin(k*3)*.4;ax[0]=-.2+Math.sin(k*2.2)*.15;el[0]=.4;turn=Math.sin(k*.7)*.4;hy=turn*.5}
   else if(p.pose==='pray'){ax=[-.55,-.55];az=[-.32,-.32];el=[1.55,1.55];hp=.32*Math.max(.3,Math.sin(k*.6));bend=.06;hy=0}
   else if(p.pose==='chat'){ax[1]=-.45+Math.sin(k*2.6)*.35;el[1]=1.0+Math.sin(k*2.1)*.4;az[1]=.12;ax[0]=-.1+Math.sin(k*1.7+1)*.15;el[0]=.35+Math.sin(k*1.3)*.15;turn=Math.sin(k*.9)*.3;hy=Math.sin(k*.5)*.4;hp=-.05+.06*Math.sin(k*1.9)}
   else if(p.pose==='lift'){bend=.65;th=[-.85,-.85];kn=[1.35,1.35];ft=[.5,.5];drop=.16;ax=[-1.1,-1.1];el=[.25,.25];az=[.1,.1];hp=-.3}
   else if(p.pose==='hoe'){const h=Math.max(0,Math.sin(k*2.6));bend=.35+h*.15;ax=[-1.6+h*1.2,-1.75+h*1.25];el=[.7-h*.4,.6-h*.4];th=[-.28,.12];kn=[.3,.12];hp=.2;hy=0}
   else{th=[-.03,.03+.02*Math.sin(t*.4+p.ph)];sway=.015*Math.sin(t*.4+p.ph)}}
  // children skip, hands loose
  const lf=p.legs,uy=(lf-1)*.97;
  _b.compose(_v.set(cx+p.x,(p.x*p.x+p.z*p.z>7700&&o.gh?o.gh(p.x,p.z):cy),cz+p.z),_q.setFromAxisAngle(Y,p.r),_s.setScalar(p.sc));
  _b.multiply(_t1.makeTranslation(sway,bob-drop+(cent?.27:0)*0,0));
  _lb.copy(_b).multiply(_r1.makeScale(1,lf,1));_ub.copy(_b).multiply(_t1.makeTranslation(0,uy+(cent?.06:0),cent?.08:0));
  about(SEG.hips,_ub,J.waist,0,twist,0);
  about(SEG.chest,_ub,J.waist,bend,turn-twist*1.3,0);
  SEG.torso.copy(SEG.chest);if(p.wide!==1)SEG.torso.multiply(_t1.makeTranslation(0,.97,0)).multiply(_r1.makeScale(p.wide,1,p.wide*.96)).multiply(_t1.makeTranslation(0,-.97,0));
  about(SEG.head,SEG.chest,J.neck,hp-bend*.5,hy,0);
  for(const k of[0,1]){const L=k?'R':'L',sg=k?1:-1;
   about(SEG['leg'+L],_lb,J.hip[k],th[k],0,0);about(SEG['leg'+L+'2'],SEG['leg'+L],J.knee[k],kn[k],0,0);about(SEG['foot'+L],SEG['leg'+L+'2'],J.ankle[k],ft[k]-(th[k]+kn[k])*.55,0,0);
   const ar=SEG['arm'+L];ar.copy(SEG.chest);if(p.wide!==1)ar.multiply(_t1.makeTranslation(sg*.2*(p.wide-1),0,0));about(ar,ar,J.shoulder[k],ax[k],0,sg*az[k]);
   about(SEG['arm'+L+'2'],ar,J.elbow[k],-el[k],0,0)}
  if(cent)// the horse half walks like a horse
   Beasts3D.pose(T,horseJ,{walk:w,ph:((t*p.sp*.5+p.ph)%1+1)%1,tail:Math.sin(t*1.7+p.ph)*.35,breathe:Math.sin(t*1.5+p.ph)},horseOut);
  for(const q of parts){const k=q.slot[i];if(k<0)continue;const n=q.name;let show=true;
   // things carried come and go
   if(n==='jar')show=p.prop==='jar';else if(n==='basket')show=p.prop==='basket';else if(n==='sack')show=p.prop==='sack';else if(n==='tool')show=(p.job==='build'||p.job==='farm')&&!p.moving;
   if(!show){q.m.setMatrixAt(k,ZERO);continue}
   if(q.seg.startsWith('c_'))q.m.setMatrixAt(k,_mp.multiplyMatrices(_b,horseOut[q.seg.slice(2)]));
   else q.m.setMatrixAt(k,SEG[q.seg]||_b)}
  blob.setMatrixAt(i,_b)}
 VG.count=()=>count;
 return VG};
})();
