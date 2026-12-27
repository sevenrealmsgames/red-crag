/* Match-three engine: everyday life around the 3D village.
   Farm fields on the open land beyond the buildings (half planted and swaying, half being ploughed by an ox with a
   ploughman behind it), animals (a herd grazing in a fenced pen, pack animals waiting by the market or the docks),
   and the clutter of people living there (pots, sacks, crates, baskets and firewood) around every finished building.
   Everything is drawn as instanced sets, so it costs little. The farmers and the ploughman are villagers
   (engine/villagers3d.js); this file tells them where the work is.
   The look (crop colours, which animals, how many) comes from THEME_VILLAGE.life. */
(function(){
'use strict';
const T=window.THREE;if(!T)return;
const TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const L={};window.VillageLife3D=L;

L.create=function(o){// o: {root, center, side, TV, shadows, kit}
 const LF=o.TV.life||{},cx=o.center.x,cy=o.center.y,cz=o.center.z,side=o.side,root=o.root;
 const rnd=(()=>{let s=777;return()=>{s=(s*16807)%2147483647;return s/2147483647}})();
 const mk=(geo,mat,n)=>{const m=new T.InstancedMesh(geo,mat,n);m.userData.cs=true;m.castShadow=!!o.shadows;m.receiveShadow=true;m.frustumCulled=false;m.count=0;root.add(m);return m};
 const _m=new T.Matrix4(),_m2=new T.Matrix4(),_mr=new T.Matrix4(),_q=new T.Quaternion(),_v=new T.Vector3(),_s=new T.Vector3(),Y=new T.Vector3(0,1,0),ZERO=new T.Matrix4().makeScale(0,0,0);
 const rel=(px,pz)=>[px*side,pz],gh=o.gh||(()=>cy);   // gh: ground height at an offset from the centre   // theme's plan coordinates (x away from the river) -> offsets from the village centre

 const mergeG=list=>{const gs=list.map(g=>g.index?g.toNonIndexed():g),out=new T.BufferGeometry();for(const a of['position','normal']){const n=gs.reduce((s,g)=>s+g.attributes[a].array.length,0),arr=new Float32Array(n);let k=0;gs.forEach(g=>{arr.set(g.attributes[a].array,k);k+=g.attributes[a].array.length});out.setAttribute(a,new T.BufferAttribute(arr,3))}return out};
 /* ---------- fields ---------- */
 const FD=LF.fields||{},fields=[];
 const angs=FD.angles||[-62,-31,0,31,62],FR=FD.r||79,FW=FD.w||17,FDp=FD.d||11;
 const soil=new T.Color(FD.soil||0x6b4a2a);
 const furrowTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.fillStyle='#'+soil.getHexString();x.fillRect(0,0,128,128);
  for(let i=0;i<16;i++){x.fillStyle=i%2?'rgba(0,0,0,.22)':'rgba(255,230,190,.12)';x.fillRect(i*8,0,4,128)}   // furrows run outwards, the way the ox ploughs
  for(let i=0;i<500;i++){x.fillStyle=`rgba(${rnd()<0.5?'0,0,0':'255,240,210'},${0.05+rnd()*0.1})`;x.fillRect(rnd()*128,rnd()*128,1+rnd()*2,1+rnd()*2)}
  const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t})();
 const fieldMat=new T.MeshStandardMaterial({map:furrowTex,roughness:1});
 const crops=FD.crops||[0xd8b04a,0x86b03c];
 // a tuft: a few thin blades leaning out, each with a seed head
 const tuftG=(()=>{const gs=[];for(let k=0;k<6;k++){const a=k/6*TAU,l=0.12+0.1*(k%2),h=0.75+0.2*((k*7)%3)/2;
   const b=new T.ConeGeometry(0.05,h,3,1,true);b.translate(0,h/2,0);b.rotateZ(l);b.rotateY(a);gs.push(b);
   const e=new T.SphereGeometry(0.06,5,4);e.scale(1,2.4,1);e.translate(0,h+0.05,0);e.rotateZ(l);e.rotateY(a);gs.push(e)}
  return mergeG(gs)})();
 const tuftMat=new T.MeshStandardMaterial({color:0xffffff,roughness:0.85,side:T.DoubleSide});
 // the crops lean in the wind
 tuftMat.onBeforeCompile=sh=>{sh.uniforms.uT=LT;sh.vertexShader='uniform float uT;\n'+sh.vertexShader.replace('#include <begin_vertex>',
  `#include <begin_vertex>
   vec4 wp=instanceMatrix*vec4(0.,0.,0.,1.);float k=position.y*position.y*0.35;transformed.x+=sin(uT*1.8+wp.x*0.35+wp.z*0.2)*k;transformed.z+=cos(uT*1.4+wp.z*0.3)*k*0.5;`)};
 const LT={value:0};
 const tufts=mk(tuftG,tuftMat,1800);tufts.castShadow=false;
 const edgeMat=new T.MeshStandardMaterial({color:0x9a7a4a,roughness:1});
 const ditchG=new T.BoxGeometry(1,0.25,1),ditch=mk(ditchG,new T.MeshStandardMaterial({color:0x3f86c0,roughness:0.15,metalness:0.1}),12);ditch.castShadow=false;
 let nt=0;const col=new T.Color();
 angs.forEach((a,fi)=>{const th=a*Math.PI/180,[x,z]=rel(Math.cos(th)*FR,Math.sin(th)*FR),rot=Math.atan2(x,z);   // the field's long side runs around the village
  // the field lies on the ground, following its slope, with a low bank round the edge
  const ry=rot,lay=(w,d,lift,mat)=>{const g=new T.PlaneGeometry(w,d,10,7);g.rotateX(-Math.PI/2);g.rotateY(ry);const P=g.attributes.position,uv=g.attributes.uv;
   for(let i=0;i<P.count;i++){P.setY(i,gh(x+P.getX(i),z+P.getZ(i))-cy+lift);uv.setXY(i,uv.getX(i)*w/8,uv.getY(i)*d/8)}g.computeVertexNormals();
   const m=new T.Mesh(g,mat);m.position.set(cx+x,cy,cz+z);m.receiveShadow=true;root.add(m);return m};
  lay(FW,FDp,0.16,fieldMat);lay(FW+1.2,FDp+1.2,0.08,edgeMat);
  // an irrigation channel along the inner edge, fed from the river
  const ax=Math.cos(rot),az=-Math.sin(rot),rx=Math.sin(rot),rz=Math.cos(rot);   // along the field, and outwards
  _v.set(cx+x-rx*(FDp/2+1.1),gh(x-rx*(FDp/2+1.1),z-rz*(FDp/2+1.1))-0.02,cz+z-rz*(FDp/2+1.1));_q.setFromAxisAngle(Y,ry);_s.set(FW+1,1,0.8);ditch.setMatrixAt(fi,_m.compose(_v,_q,_s));
  // the planted part: rows of crop tufts; the rest is freshly ploughed
  const planted=fi%2?0.45:0.6,crop=crops[fi%crops.length];
  const f={i:fi,x,z,rot:ry,ax,az,rx,rz,planted};fields.push(f);
  for(let r=0;r<10;r++)for(let k=0;k<Math.floor(FW*planted/0.7);k++){if(nt>=1800)break;
   const along=-FW/2+0.5+k*0.7+(rnd()-0.5)*0.15,out=-FDp/2+0.6+r*(FDp-1.2)/9+(rnd()-0.5)*0.2;
   const tx=x+ax*along+rx*out,tz=z+az*along+rz*out;_v.set(cx+tx,gh(tx,tz)+0.05,cz+tz);_q.setFromAxisAngle(Y,rnd()*TAU);_s.setScalar(0.75+rnd()*0.5);
   tufts.setMatrixAt(nt,_m.compose(_v,_q,_s));col.set(crop).offsetHSL((rnd()-0.5)*0.03,0,(rnd()-0.5)*0.12);tufts.setColorAt(nt,col);nt++}});
 tufts.count=nt;ditch.count=angs.length;tufts.instanceMatrix.needsUpdate=true;if(tufts.instanceColor)tufts.instanceColor.needsUpdate=true;ditch.instanceMatrix.needsUpdate=true;
 // a point on a field, in its planted part (a) or its ploughed part (b); along/out from -0.5 to 0.5
 const fieldPt=(f,along,out)=>[f.x+f.ax*along*FW+f.rx*out*FDp,f.z+f.az*along*FW+f.rz*out*FDp];
 L.fields=fields;L.fieldPt=fieldPt;L.fieldSize=[FW,FDp];
 L.farmSpot=f=>fieldPt(f,-0.48+rnd()*(f.planted-0.04),(rnd()-0.5)*0.9);

 /* ---------- fences (the animal pen) ---------- */
 const PEN=LF.pen||{at:[0,80],w:16,d:11};const [px,pz]=rel(PEN.at[0],PEN.at[1]),pRot=Math.atan2(px,pz)+Math.PI/2;
 const pax=Math.cos(pRot),paz=-Math.sin(pRot),prx=Math.sin(pRot),prz=Math.cos(pRot);
 {const posts=[],rails=[];const W=PEN.w,D=PEN.d,step=2.2;
  const edge=(x0,z0,x1,z1,gap)=>{const L=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.round(L/step));for(let i=0;i<=n;i++){const t=i/n;if(gap&&Math.abs(t-0.5)<0.12)continue;posts.push([x0+(x1-x0)*t,z0+(z1-z0)*t])}
   for(let i=0;i<n;i++){const t0=i/n,t1=(i+1)/n;if(gap&&Math.abs((t0+t1)/2-0.5)<0.12)continue;rails.push([x0+(x1-x0)*t0,z0+(z1-z0)*t0,x0+(x1-x0)*t1,z0+(z1-z0)*t1])}};
  const c=(a,b)=>[px+pax*a*W/2+prx*b*D/2,pz+paz*a*W/2+prz*b*D/2];
  const C4=[c(-1,-1),c(1,-1),c(1,1),c(-1,1)];for(let k=0;k<4;k++)edge(...C4[k],...C4[(k+1)%4],k==0);   // a gateway on the village side
  const woodM=new T.MeshStandardMaterial({color:0x7a5230,roughness:0.95});
  const postG=new T.CylinderGeometry(0.09,0.11,1.4,5);postG.translate(0,0.7,0);const pm=mk(postG,woodM,posts.length);
  posts.forEach(([x,z],i)=>{_v.set(cx+x,cy,cz+z);_q.identity();_s.setScalar(1);pm.setMatrixAt(i,_m.compose(_v,_q,_s))});pm.count=posts.length;
  const railG=new T.BoxGeometry(0.07,0.07,1);const rm=mk(railG,woodM,rails.length*2);
  rails.forEach(([x0,z0,x1,z1],i)=>{for(const [h,j] of[[0.55,0],[1.1,1]]){_v.set(cx+(x0+x1)/2,cy+h,cz+(z0+z1)/2);_q.setFromAxisAngle(Y,Math.atan2(x1-x0,z1-z0));_s.set(1,1,Math.hypot(x1-x0,z1-z0));rm.setMatrixAt(i*2+j,_m.compose(_v,_q,_s))}});rm.count=rails.length*2;
  // a feeding trough and a water trough
  const tr=new T.Mesh(new T.BoxGeometry(2.4,0.5,0.8),woodM);tr.position.set(cx+px+prx*2.5,cy+0.25,cz+pz+prz*2.5);tr.rotation.y=pRot;tr.castShadow=!!o.shadows;tr.userData.cs=true;root.add(tr)}
 const inPen=()=>{const a=(rnd()-0.5)*0.8,b=(rnd()-0.5)*0.75;return[px+pax*a*PEN.w+prx*b*PEN.d,pz+paz*a*PEN.w+prz*b*PEN.d]};

 /* ---------- animals: body, head on a neck, four legs, tail, horns or long ears; facing +z ---------- */
 const sph=(r,sx,sy,sz,x,y,z)=>{const g=new T.SphereGeometry(r,12,8);g.scale(sx,sy,sz);g.translate(x,y,z);return g};
 const cylG=(a,b,h,x,y,z,rx=0,n=7)=>{const g=new T.CylinderGeometry(a,b,h,n);g.translate(0,-h/2,0);g.rotateX(rx);g.translate(x,y,z);return g};
 const AP=[
  ['body',mergeG([sph(0.5,0.86,0.8,1.5,0,1.05,0),sph(0.4,0.95,0.98,0.9,0,1.1,0.42),sph(0.38,0.98,0.92,0.85,0,1.08,-0.45)]),'body',null],
  ['head',mergeG([(()=>{const g=new T.CylinderGeometry(0.13,0.19,0.6,7);g.rotateX(1.01);g.translate(0,0.14,0.2);return g})(),sph(0.2,0.85,0.85,1.5,0,0.28,0.48),sph(0.12,1,0.8,1,0,0.2,0.74)]),'head',[0,1.2,0.62]],
  ['horns',mergeG([cylG(0.05,0.02,0.36,-0.1,0.42,0.38,-0.6,5),cylG(0.05,0.02,0.36,0.1,0.42,0.38,-0.6,5)]).translate(0,0,0),'horn',[0,1.2,0.62]],
  ['ears',mergeG([sph(0.07,0.6,1.7,0.45,-0.12,0.5,0.32),sph(0.07,0.6,1.7,0.45,0.12,0.5,0.32)]),'body',[0,1.2,0.62]],
  ['legFL',cylG(0.1,0.07,0.88,0,0,0),'leg',[-0.22,0.88,0.5]],['legFR',cylG(0.1,0.07,0.88,0,0,0),'leg',[0.22,0.88,0.5]],
  ['legBL',cylG(0.1,0.07,0.88,0,0,0),'leg',[-0.22,0.88,-0.52]],['legBR',cylG(0.1,0.07,0.88,0,0,0),'leg',[0.22,0.88,-0.52]],
  ['tail',cylG(0.04,0.02,0.55,0,0,0,0.25,5),'body',[0,1.18,-0.74]],
  ['plough',mergeG([cylG(0.06,0.06,2.6,0,0,0,-1.25,5),cylG(0.05,0.05,0.9,0,-0.9,-2.4,-0.4,5)]),'wood',[0,1.0,-0.4]]].concat(LF.parts?LF.parts(T,{sph,cylG,mergeG}):[]);   // a theme can add a horn, a mane, wings: [name, geometry, colour, pivot, which animals]; names that begin with 'head' follow the head
 const AK=Object.assign({
  goat:{n:8,col:[0xe8e0d0,0x5a4030,0x2a2420,0xb08860],sc:[0.55,0.6,0.62],horns:1,ears:1,sp:1.1,home:'pen'},
  ox:{n:2,col:[0x9a6038,0xe0d2b8,0x6a4026],sc:[1.15,1.08,1.25],horns:1.4,ears:1,sp:0.9,home:'plough'},
  donkey:{n:3,col:[0x8a837c,0x6e6660,0x9a8f84],sc:[0.8,0.98,0.95],horns:0,ears:1.8,sp:1.2,home:'market'}},LF.animals||{});
 const animals=[];for(const k in AK){const d=AK[k];for(let i=0;i<d.n;i++)animals.push({kind:k,d,i,x:0,z:0,r:rnd()*TAU,w:0,ph:rnd()*TAU,graze:0,wait:rnd()*3,route:[],moving:false,col:d.col[i%d.col.length]})}
 const NA=animals.length,amat=new T.MeshStandardMaterial({color:0xffffff,roughness:0.9});
 const AC={horn:0xe8dcc0,leg:null,wood:0x6a4424};
 const aparts=AP.map(([name,geo,c,piv,who])=>{geo.computeVertexNormals&&geo.attributes.normal||geo.computeVertexNormals();const m=mk(geo,amat,NA);m.count=NA;
  animals.forEach((a,i)=>{const cc=c==='body'||c==='head'?a.col:c==='leg'?new T.Color(a.col).multiplyScalar(0.8).getHex():typeof c==='number'?c:AC[c];m.setColorAt(i,new T.Color(cc))});m.instanceColor.needsUpdate=true;return{name,m,piv,who}});
 // lifelike beasts (plan: horse, donkey, ox, goat or boar) from engine/beasts3d.js; a horse may have a horn (unicorn) or wings (winged)
 const groups={};animals.forEach(a=>{const pl=a.d.plan;if(!pl||!window.Beasts3D)return;(groups[pl]=groups[pl]||[]).push(a)});
 const hgroups=Object.keys(groups).map(pl=>{const HA=groups[pl],H=pl==='horse'?Beasts3D.horse(T,{wings:HA.some(a=>a.d.winged),horn:HA.some(a=>a.d.unicorn)}):Beasts3D.beast(T,{kind:pl,horns:HA.some(a=>a.d.horns!==0)?1:0});
  const hmat=new T.MeshStandardMaterial({color:0xffffff,roughness:0.74}),out={};
  HA.forEach((a,j)=>{a.hj=j;a.hg=null;a.gph=rnd();a.rouse=4+rnd()*12;a.flick=0});
  const parts=H.parts.map(q=>{const m=mk(q.geo,hmat,HA.length);m.count=HA.length;
   HA.forEach(a=>{const d=a.d,c=new T.Color(a.col),hsl={};c.getHSL(hsl);const pick=v=>v==null?null:new T.Color(Array.isArray(v)?v[a.i%v.length]:v);
    const cc={coat:c,dark:pick(d.dark)||(hsl.l>.75?new T.Color(0x8c8690):c.clone().multiplyScalar(.55)),pale:pick(d.pale)||c.clone().lerp(new T.Color(0xf0ebe2),.6),hair:pick(d.hair)||c.clone().offsetHSL(0,0,-.25),
     hoof:pick(d.hoof)||new T.Color(0x3a3028),eye:new T.Color(0x0c0806),horn:pick(d.hornCol)||new T.Color(0xe6dcc4),wing:new T.Color(0xffffff),wingTip:pick(d.wingTip)||new T.Color(0xe2eaf4)}[q.col];m.setColorAt(a.hj,cc||c)});
   m.instanceColor.needsUpdate=true;const who=q.name==='horn'?d=>d.unicorn:/^wing/.test(q.name)?d=>d.winged:q.name==='horns'?d=>d.horns!==0:null;return{m,seg:q.seg,who}});
  const g={pl,J:H.J,parts,out,stride:{horse:1.75,donkey:1.3,ox:1.6,goat:.9,boar:.9}[pl]};HA.forEach(a=>a.hg=g);return g});
 // where each animal belongs
 let ploughers=[],market=null;
 function home(a){if(a.kind&&a.d.home==='plough'){const f=fields[(a.i*2+1)%fields.length];a.field=f;a.row=0;a.dirn=1;
   const [x,z]=fieldPt(f,f.planted-0.5+0.04,-0.42);a.x=x;a.z=z;return}
  if(a.d.home==='market'){a.x=0;a.z=0;return}
  const [x,z]=inPen();a.x=x;a.z=z}
 animals.forEach(a=>{a.dirn=-1;home(a)});ploughers=animals.filter(a=>a.d.home==='plough');
 // the next furrow across the ploughed part of the field, then step along and come back
 function plough(a){const f=a.field,rows=8,a0=f.planted-0.5+0.04,al=a0+(0.46-a0)*(a.row/(rows-1));
  a.dirn=-a.dirn;const [x,z]=fieldPt(f,al,a.dirn*0.42);a.route=[[x,z]];a.row=(a.row+1)%rows}
 function graze(a){if(a.d.home==='pen'){const [x,z]=inPen();a.route=[[x,z]]}
  else if(market){const s=a.i-1;a.route=[[market[0]+market[2]*s*2.2,market[1]+market[3]*s*2.2]]}}
 L.setMarket=function(b){if(!b){market=null;return}const dx=cx-b.w.x,dz=cz-b.w.z,l=Math.hypot(dx,dz)||1,nx=dx/l,nz=dz/l;
  // tethered beside the building, in a row going outwards
  const ox=b.w.x-cx+nx*2-nz*12,oz=b.w.z-cz+nz*2+nx*12;market=[ox,oz,-nx,-nz];animals.filter(a=>a.d.home==='market').forEach(a=>{a.x=ox-nx*(a.i-1)*2.4;a.z=oz-nz*(a.i-1)*2.4;a.r=Math.atan2(nz,-nx);a.route=[]})};
 L.animals=animals;L.ploughers=()=>ploughers;

 /* ---------- clutter around finished buildings ---------- */
 const PC=Object.assign({pot:0xb8643a,sack:0xe2d6b8,crate:0x9a6a3a,basket:0xc8a060,wood:0x7a5230},LF.props||{});
 const PG={
  pot:mergeG([sph(0.34,1,1.1,1,0,0.38,0),cylG(0.16,0.2,0.2,0,0.86,0),(()=>{const g=new T.TorusGeometry(0.17,0.04,5,10);g.rotateX(Math.PI/2);g.translate(0,0.86,0);return g})()]),
  sack:mergeG([sph(0.36,1,0.9,0.85,0,0.32,0),cylG(0.12,0.16,0.18,0,0.78,0)]),
  crate:(()=>{const g=new T.BoxGeometry(0.8,0.7,0.8);g.translate(0,0.35,0);return g})(),
  basket:mergeG([cylG(0.4,0.3,0.4,0,0.4,0,0,12),sph(0.3,1.2,0.5,1.2,0,0.4,0)]),
  wood:mergeG([0,1,2,3,4].map(i=>{const g=new T.CylinderGeometry(0.11,0.11,1.3,6);g.rotateZ(Math.PI/2);g.translate(0,0.12+(i>2?0.2:0),(i%3-1)*0.22+(i>2?0.11:0));return g}))};
 const pmat=new T.MeshStandardMaterial({color:0xffffff,roughness:0.88});
 const props={};for(const k in PG){props[k]=mk(PG[k],pmat,140);for(let i=0;i<140;i++)props[k].setColorAt(i,new T.Color(PC[k]).offsetHSL(0,0,(rnd()-0.5)*0.1));props[k].instanceColor.needsUpdate=true}
 const MIX={home:['pot','pot','wood','basket'],store:['sack','sack','sack','crate'],load:['crate','crate','sack','pot'],trade:['basket','pot','basket','sack'],water:['pot','pot','pot'],pray:['pot','basket']};
 L.setBuildings=function(blds){const n={};for(const k in props)n[k]=0;const jobs=o.TV.jobs||{};
  blds.forEach(b=>{if(!b.open||b.shown<2)return;const mix=MIX[jobs[b.style]]||['pot','basket','sack'],r2=(()=>{let s=b.id*97+13;return()=>{s=(s*16807)%2147483647;return s/2147483647}})();
   const dx=cx-b.w.x,dz=cz-b.w.z,l=Math.hypot(dx,dz)||1,nx=dx/l,nz=dz/l,cnt=3+Math.floor(r2()*3);
   for(let i=0;i<cnt;i++){const k=mix[Math.floor(r2()*mix.length)];if(n[k]>=140)continue;const sgn=i%2?1:-1,lat=sgn*(3.6+r2()*3.2),fw=6+r2()*2.5;
    const x=b.w.x+nx*fw-nz*lat,z=b.w.z+nz*fw+nx*lat;
    // stack a second sack or crate now and then
    _v.set(x,cy,z);_q.setFromAxisAngle(Y,r2()*TAU);_s.setScalar(0.85+r2()*0.35);props[k].setMatrixAt(n[k]++,_m.compose(_v,_q,_s));
    if((k==='crate'||k==='sack')&&r2()<0.4&&n[k]<140){_v.y=cy+(k==='crate'?0.7:0.55)*_s.x;_q.setFromAxisAngle(Y,r2()*TAU);props[k].setMatrixAt(n[k]++,_m.compose(_v,_q,_s))}}});
  for(const k in props){props[k].count=n[k];props[k].instanceMatrix.needsUpdate=true}
  const mk2=blds.find(b=>b.open&&b.shown>=2&&jobs[b.style]==='trade')||blds.find(b=>b.open&&b.shown>=2&&jobs[b.style]==='load');L.setMarket(mk2||null)};

 /* ---------- every frame ---------- */
 L.update=function(dt,t){LT.value=t;
  for(let i=0;i<NA;i++){const a=animals[i],d=a.d;
   if(a.route.length){const [tx,tz]=a.route[0],dx=tx-a.x,dz=tz-a.z,dd=Math.hypot(dx,dz),st=d.sp*dt;
    if(dd<=st){a.x=tx;a.z=tz;a.route.shift();if(!a.route.length){a.wait=d.home==='plough'?0.8:3+rnd()*7;a.graze=d.home==='pen'?1:0}}
    else{a.x+=dx/dd*st;a.z+=dz/dd*st;const want=Math.atan2(dx,dz),diff=Math.atan2(Math.sin(want-a.r),Math.cos(want-a.r));a.r+=diff*Math.min(1,dt*(d.home==='plough'?1.6:4));
     // turn first, then walk (an ox at the end of a furrow swings round slowly)
     if(Math.abs(diff)>1.2){a.x-=dx/dd*st*0.8;a.z-=dz/dd*st*0.8}}
    a.moving=true}
   else{a.moving=false;a.wait-=dt;if(a.wait<=0){if(d.home==='plough')plough(a);else if(d.home==='pen'||rnd()<0.15)graze(a);else a.wait=4+rnd()*6}}
   a.w+=((a.moving?1:0)-a.w)*Math.min(1,dt*5);
   if(a.hg)a.gph=(a.gph+dt*d.sp*a.w/(a.hg.stride*d.sc[2]))%1;
   pose(a,i,t,dt)}
  aparts.forEach(q=>{q.m.instanceMatrix.needsUpdate=true});hgroups.forEach(g=>g.parts.forEach(q=>{q.m.instanceMatrix.needsUpdate=true}))};
 // a horse: walks in four beats, nods as it goes, grazes with its neck right down, swishes its tail; a winged horse
 // shakes out its wings now and then
 function horse(a,i,t,dt){const d=a.d,k=t+a.ph,grazing=!a.moving&&a.graze>0;
  a.gn=(a.gn||0)+((grazing?1:0)-(a.gn||0))*Math.min(1,dt*1.2);
  a.flick-=dt;if(a.flick<-4-rnd()*6)a.flick=.6;
  let wing=0,flap=0;if(d.winged){a.rouse-=dt;if(a.rouse<0){const e=-a.rouse;wing=Math.min(1,e/0.8)*Math.min(1,Math.max(0,(3.2-e)/0.9));flap=wing*(.25+.35*Math.sin(e*7));if(e>3.2)a.rouse=10+rnd()*16}}
  const low=a.hg.pl==='boar'||a.hg.pl==='goat'?.75:a.hg.pl==='ox'?.9:1;const q={walk:a.w,ph:a.gph,neck:a.gn*low*(1.32+Math.sin(k*1.7)*.05)+(1-a.gn)*(a.moving?.05:.1+Math.sin(k*.45)*.12)-wing*.2,head:a.gn*.35+(1-a.gn)*(.05+.05*Math.sin(k*.6)),
   look:a.moving?0:Math.sin(k*.33)*.45*(1-a.gn*.7),tail:Math.sin(t*1.4+a.ph)*.22+(a.flick>0?Math.sin(a.flick*18)*.5:0),tailLift:a.flick>0?.25:0,breathe:Math.sin(t*1.5+a.ph),wing,flap,fold:.25};
  const G=a.hg;Beasts3D.pose(T,G.J,q,G.out);
  for(const hp of G.parts){if(hp.who&&!hp.who(d)){hp.m.setMatrixAt(a.hj,ZERO);continue}hp.m.setMatrixAt(a.hj,_m2.multiplyMatrices(_m,G.out[hp.seg]))}}
 function pose(a,i,t,dt){const d=a.d,cyc=t*d.sp*4.2+a.ph,sw=Math.sin(cyc)*0.55*a.w;
  const k=t+a.ph,grazing=!a.moving&&a.graze>0,head=grazing?0.95+Math.sin(k*2.2)*0.12:(a.moving?0.12+Math.sin(cyc*2)*0.04:Math.sin(k*0.5)*0.15),look=a.moving?0:Math.sin(k*0.37)*0.5*(grazing?0.3:1);
  _v.set(cx+a.x,(a.d.home==='plough'?gh(a.x,a.z):cy)+Math.abs(Math.cos(cyc))*0.04*a.w,cz+a.z);_q.setFromAxisAngle(Y,a.r);_s.set(d.sc[0],d.sc[1],d.sc[2]);_m.compose(_v,_q,_s);
  if(a.hg){_v.y=(a.d.home==='plough'?gh(a.x,a.z):cy);_m.compose(_v,_q,_s);horse(a,i,t,dt||0);for(const q of aparts)q.m.setMatrixAt(i,q.name==='plough'&&d.home==='plough'?_m:ZERO);return}
  for(const q of aparts){const n=q.name;
   if((q.who&&!q.who(d))||(n==='horns'&&!d.horns)||(n==='plough'&&d.home!=='plough')){q.m.setMatrixAt(i,ZERO);continue}
   if(!q.piv){q.m.setMatrixAt(i,_m);continue}
   let rx=0,ry=0;
   if(n==='legFL'||n==='legBR')rx=sw;else if(n==='legFR'||n==='legBL')rx=-sw;
   else if(n.startsWith('head')||n==='horns'||n==='ears'){rx=head;ry=look}
   else if(n==='tail'){rx=0.2;ry=Math.sin(t*3+a.ph)*0.5}
   _mr.makeRotationY(ry).multiply(_m2.makeRotationX(rx));
   if(n==='ears'&&d.ears!==1)_mr.multiply(_m2.makeTranslation(0,0.42,0)).multiply(_m2.makeScale(1,d.ears,1)).multiply(_m2.makeTranslation(0,-0.42,0));   // long ears grow up from their base
   if(n==='horns'&&d.horns!==1)_mr.multiply(_m2.makeScale(d.horns,d.horns,d.horns));
   _mr.setPosition(q.piv[0],q.piv[1],q.piv[2]);q.m.setMatrixAt(i,_m2.multiplyMatrices(_m,_mr))}}
 return L};
})();
