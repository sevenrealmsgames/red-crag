/* Match-three engine: the 3D board renderer.
   It draws the board with WebGL (Three.js) underneath the game's own board elements and copies their every move:
   the game logic, timing and animations stay exactly as they are; this file only decides how things look.
   The look itself (gem shapes, materials, tray, light) comes from the theme pack in window.THEME3D.

   How it lines up: the game's board element gets the same perspective tilt as the 3D camera, so taps, rings and
   floating scores still land on the right cells. Each frame the renderer reads where every charm element is drawn
   (its live transform, including swaps, falls, bounces and pops) and puts the matching 3D gem there. */
(function(){
'use strict';
const T=window.THREE,TH=window.THEME3D;
const B3={on:false};window.Board3D=B3;
if(!T)return;

/* ---------- the kit handed to theme packs ---------- */
function part(geo,m=0,pos,rot,scl){return{geo,m,pos,rot,scl}}
function merge(parts,mats){parts=parts.slice().sort((a,b)=>a.m-b.m);
 const pos=[],nor=[],uv=[],groups=[];let start=0,cur=-1,count=0;
 const m4=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler();
 for(const p of parts){const g=p.geo.index?p.geo.toNonIndexed():p.geo.clone();if(!g.attributes.normal)g.computeVertexNormals();
  q.setFromEuler(e.set(...(p.rot||[0,0,0])));m4.compose(new T.Vector3(...(p.pos||[0,0,0])),q,new T.Vector3(...(p.scl||[1,1,1])));g.applyMatrix4(m4);
  const P=g.attributes.position.array,Nn=g.attributes.normal.array,U=g.attributes.uv?g.attributes.uv.array:null,n=P.length/3;
  for(let i=0;i<P.length;i++){pos.push(P[i]);nor.push(Nn[i])}for(let i=0;i<n;i++)uv.push(U?U[i*2]:0,U?U[i*2+1]:0);
  if(p.m!==cur){if(cur>=0)groups.push([start,count-start,cur]);cur=p.m;start=count}count+=n;g.dispose()}
 groups.push([start,count-start,cur]);
 const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(pos,3));G.setAttribute('normal',new T.Float32BufferAttribute(nor,3));
 G.setAttribute('uv',new T.Float32BufferAttribute(uv,2));groups.forEach(([s,c,m])=>G.addGroup(s,c,m));G.computeBoundingSphere();return{geo:G,mats}}
function canvasTex(w,h,draw,o={}){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);
 t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;if(o.repeatX||o.repeatY){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(o.repeatX||1,o.repeatY||1)}return t}
function noiseTex(n,cols,amt){return canvasTex(n,n,(x,w,h)=>{const id=x.createImageData(w,h),d=id.data,base=cols.map(c=>[c>>16&255,c>>8&255,c&255]);
 for(let i=0;i<w*h;i++){const k=Math.random()<amt?base[1+Math.floor(Math.random()*(base.length-1))]:base[0],j=Math.random()*14-7;
  d[i*4]=k[0]+j;d[i*4+1]=k[1]+j;d[i*4+2]=k[2]+j;d[i*4+3]=255}x.putImageData(id,0,0)},{repeatX:1,repeatY:1})}
const KIT={THREE:T,part,merge,canvasTex,noiseTex};B3.kit=KIT;

/* ---------- how much the device can take: 2 full, 1 middling, 0 plain; it steps down by itself if frames run slow ---------- */
const QY=window.Quality3D;
function pickTier(){const mob=/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent),cores=navigator.hardwareConcurrency||4,mem=navigator.deviceMemory||4;
 if(mob&&(cores<=4||mem<=2))return 0;if(mob||cores<=4)return 1;return 2}
const TIERS=[{dpr:1,shadow:0,shards:5,spark:6},{dpr:1.5,shadow:1024,shards:8,spark:14},{dpr:2,shadow:2048,shards:12,spark:24}];

let R,scene,cam,boardG,canvas,key,flashL,opts,tier,N=8,W=0,cw=0,P=0,tilt=0,FLOOR=-0.1;
let models={},inst={},trayG=null,traySig='',frameMs=[],lastT=0,raf=0,shakeT=0,shakeA=0,flashT=-9,flashFrom=new T.Vector3(),flashTo=new T.Vector3();
const st=new WeakMap(),info=new WeakMap(),shards=[],sparks=[],glints=new Map();let prevEls=new Set();
// conveyor belts: one shared tread texture that rolls along every belt; a step of the belt rolls it one cell
let beltTex=null,beltOff=0,beltPulseT=-9;

/* ---------- start-up: returns false (and the game keeps its flat look) if WebGL is not available ---------- */
B3.init=function(o){if(!TH)return false;opts=o;N=o.N||8;
 try{canvas=document.createElement('canvas');canvas.className='b3d';canvas.setAttribute('aria-hidden','true');
  R=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'})}catch(e){console.warn('3D board off:',e.message);return false}
 // without its 3D picture the board is the drawn one: the game's own elements were there all the time, and the level goes on
 if(QY)QY.watch(canvas,{gone(){B3.on=false;document.documentElement.classList.remove('gl3d');o.board.style.transform='';if(o.changed)o.changed()},
  fresh(){buildEnv();R.shadowMap.needsUpdate=true},back(){B3.on=true;document.documentElement.classList.add('gl3d');layout();if(o.changed)o.changed()}});
 tier=o.tier!=null?o.tier:QY?QY.tier:pickTier();
 R.outputColorSpace=T.SRGBColorSpace;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=TH.light.exposure||1;
 R.shadowMap.enabled=TIERS[tier].shadow>0;R.shadowMap.type=T.PCFShadowMap;
 o.frame.insertBefore(canvas,o.board);
 scene=new T.Scene();cam=new T.PerspectiveCamera(30,1,1,10000);
 boardG=new T.Group();scene.add(boardG);
 buildLights();buildEnv();buildModels();
 B3.on=true;document.documentElement.classList.add('gl3d');
 new ResizeObserver(layout).observe(o.board);addEventListener('resize',layout);layout();
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)kick()});
 if(QY)QY.on(n=>{if(n!==tier||QY.lowRes!==B3._lr){B3._lr=QY.lowRes;setTier(n)}});
 kick();return true};

function buildLights(){const L=TH.light;
 scene.add(new T.HemisphereLight(L.sky,L.ground,L.hemiI));
 key=new T.DirectionalLight(L.key,L.keyI);key.castShadow=TIERS[tier].shadow>0;
 if(key.castShadow){key.shadow.mapSize.set(TIERS[tier].shadow,TIERS[tier].shadow);key.shadow.bias=-0.0004;key.shadow.normalBias=0.02}
 scene.add(key,key.target);
 flashL=new T.PointLight(L.flash||0xffffff,0,0,1.4);scene.add(flashL)}

// a small painted sky for the gems to reflect: warm top, sunset horizon, dark sand below, a sun and a few bright panels
function buildEnv(){if(scene.environment)scene.environment.dispose();const L=TH.light.env,s=new T.Scene();
 const geo=new T.SphereGeometry(10,32,16),col=[],c=new T.Color(),top=new T.Color(L.top),hor=new T.Color(L.horizon),bot=new T.Color(L.bottom);
 const p=geo.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i)/10;if(y>0)c.copy(hor).lerp(top,Math.pow(y,.6));else c.copy(hor).lerp(bot,Math.min(1,-y*2.5));col.push(c.r,c.g,c.b)}
 geo.setAttribute('color',new T.Float32BufferAttribute(col,3));s.add(new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide})));
 const bright=(x,y,z,r,hex,k)=>{const m=new T.Mesh(new T.SphereGeometry(r,12,8),new T.MeshBasicMaterial({color:new T.Color(hex).multiplyScalar(k)}));m.position.set(x,y,z);s.add(m)};
 const d=TH.light.keyDir;bright(d[0]*8,d[2]*8*.6+2,d[1]*8,1.1,L.sun,6);bright(6,4,-5,1.4,L.panels,2.5);bright(-7,3,-4,1.2,L.panels,2);bright(2,6,6,1.6,0xffffff,1.6);
 const pm=new T.PMREMGenerator(R);scene.environment=pm.fromScene(s,0.03).texture;pm.dispose()}

function im(model,cap,cast=true){const m=new T.InstancedMesh(model.geo,model.mats.length==1?model.mats[0]:model.mats,cap);
 m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.userData.cs=cast;m.castShadow=cast&&tier>0;m.receiveShadow=true;m.frustumCulled=false;m.count=0;
 m.setColorAt(0,new T.Color(1,1,1));m.instanceColor.setUsage(T.DynamicDrawUsage);boardG.add(m);return m}
function glowTex(kind){return canvasTex(128,128,(x,w)=>{if(kind=='star'){const g=x.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);g.addColorStop(0,'#fff');g.addColorStop(.15,'rgba(255,250,220,.8)');g.addColorStop(1,'rgba(255,240,200,0)');
  x.fillStyle=g;x.fillRect(0,0,w,w);x.fillStyle='#fff';x.beginPath();x.moveTo(w/2,0);x.quadraticCurveTo(w/2,w/2,w,w/2);x.quadraticCurveTo(w/2,w/2,w/2,w);x.quadraticCurveTo(w/2,w/2,0,w/2);x.quadraticCurveTo(w/2,w/2,w/2,0);x.fill()}
 else{const g=x.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(.35,'rgba(255,255,255,.45)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,w,w)}})}
function additive(map,color=0xffffff){return new T.MeshBasicMaterial({map,color,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false})}

/* ---------- the charms: a theme may have several sets (TH.sets), and one is on the board at a time ---------- */
const sets=[],setIm=[],swept=new Set();let setOn=-1;
// the hint's shine: a soft diagonal band of light that slides over the charm's own surface (not across the square)
function shiny(m){if(swept.has(m))return;swept.add(m);const prev=m.onBeforeCompile,pk=m.customProgramCacheKey;
  m.onBeforeCompile=(sh,r)=>{if(prev)prev.call(m,sh,r);
   sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float aSweep;varying float vSw;varying float vSwOn;')
    .replace('#include <begin_vertex>','#include <begin_vertex>\nvSwOn=aSweep;vSw=(position.x+position.y)*0.7071-(aSweep-2.0);');
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vSw;varying float vSwOn;')
    .replace('#include <opaque_fragment>','if(vSwOn>0.5){float bnd=exp(-pow(vSw/0.075,2.0));outgoingLight+=vec3(1.0,0.95,0.8)*bnd*'+(TH.hintShine||0.4).toFixed(2)+';}\n#include <opaque_fragment>')};
  m.customProgramCacheKey=()=>(pk?pk.call(m):'')+'|sweep';m.needsUpdate=true}
// puts set n on the board. Each set is made the first time it is needed
B3.charms=function(n){if(!n||!TH.sets||!TH.sets[n])n=0;if(!sets[0]||n===setOn)return;
 if(!sets[n])sets[n]=TH.sets[n](KIT,sets[0]);
 if(!setIm[n])setIm[n]=sets[n].map(g=>{const m=im(g,96);if(!g.geo.attributes.aSweep){const a=new T.InstancedBufferAttribute(new Float32Array(96),1);a.setUsage(T.DynamicDrawUsage);g.geo.setAttribute('aSweep',a)}g.mats.forEach(shiny);return m});
 if(setIm[setOn])setIm[setOn].forEach(m=>boardG.remove(m));setOn=n;
 setIm[n].forEach((m,i)=>{models['g'+i]=sets[n][i];inst['g'+i]=m;m.count=0;m.castShadow=m.userData.cs&&tier>0;boardG.add(m)});kick()};

function buildModels(){const M=TH.materials(KIT);
 sets[0]=TH.gems(KIT,M);B3.charms(0);
 models.orb=TH.orb(KIT,M);inst.orb=im(models.orb,40);
 const ob=TH.obstacles(KIT,M);for(const k in ob){models[k]=ob[k];inst[k]=im(ob[k],72,k!='sand')}
 inst.sand.castShadow=false;
 // overlays for special charms: a soft halo, light bars for line charms, a fiery ring for bombs
 const halo=glowTex('halo');
 inst.halo=im({geo:new T.PlaneGeometry(2.1,2.1),mats:[additive(halo)]},140,false);inst.halo.receiveShadow=false;inst.halo.renderOrder=2;
 inst.beam=im({geo:new T.BoxGeometry(0.96,0.13,0.06),mats:[new T.MeshBasicMaterial({color:0xfff6d0,transparent:true,opacity:.9,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false})]},110,false);
 inst.ring=im({geo:new T.TorusGeometry(0.4,0.035,8,40),mats:[new T.MeshBasicMaterial({color:0xffffff,toneMapped:false})]},72,false);
 // an upgraded charm is charged: jagged bolts lie on a rounded shell just outside its surface, so they run over the front,
 // round the edge and behind it. Four shapes, each a white-hot core with a coloured sheath
 const boltGeo=(seed,w)=>{let r=seed*7.13+1;const rnd=()=>{r=Math.sin(r*91.7+3.1)*43758.5;r-=Math.floor(r);return r},P=[],I=[],n=11,A=1.75+rnd()*.7;let off=0;
  for(let i=0;i<=n;i++){const u=i/n,a=(u-.5)*A;off=off*.35+(rnd()-.5)*.62*Math.sin(Math.PI*Math.min(1,Math.max(0,u)));const th=w*(.35+.65*Math.sin(Math.PI*u));
   for(const s of[-1,1]){const lat=off+s*th,c=Math.cos(lat);P.push(Math.sin(a)*c*.47,Math.sin(lat)*.47,Math.cos(a)*c*.36)}if(i<n){const k=i*2;I.push(k,k+1,k+2,k+2,k+1,k+3)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(P.map(()=>0),3));g.setIndex(I);return g};
 const boltMat=()=>new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false});
 for(let i=0;i<4;i++){inst['boltS'+i]=im({geo:boltGeo(i+1,.085),mats:[boltMat()]},48,false);inst['bolt'+i]=im({geo:boltGeo(i+1,.026),mats:[boltMat()]},48,false);inst['bolt'+i].renderOrder=3;inst['boltS'+i].renderOrder=2}
 // the ring of the second upgrade: a band of fire that goes all the way round, behind the charm and in front of it
 inst.orbit=im({geo:new T.TorusGeometry(0.47,0.017,8,56),mats:[new T.MeshBasicMaterial({color:0xffffff,toneMapped:false})]},30,false);
 inst.orbitG=im({geo:new T.TorusGeometry(0.47,0.055,8,40),mats:[boltMat()]},30,false);
 // two small arrowheads that show a line charm blows both ways
 inst.arrow=im({geo:(()=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([0,.15,0,.13,0,0,.05,0,0, .13,0,0,0,-.15,0,.05,0,0, 0,.15,0,.05,0,0,-.03,.11,0, 0,-.15,0,-.03,-.11,0,.05,0,0],3));g.computeVertexNormals();return g})(),mats:[new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false})]},60,false);
 // shards for shattering charms, and twinkles of light
 inst.shard=im({geo:new T.TetrahedronGeometry(0.13),mats:[new T.MeshStandardMaterial({color:0xffffff,metalness:0.3,roughness:0.15,flatShading:true,envMapIntensity:2})]},420);
 inst.flare=im({geo:new T.PlaneGeometry(1,1),mats:[additive(glowTex('star'))]},60,false);inst.flare.receiveShadow=false;inst.flare.renderOrder=3;
 inst.spark=im({geo:new T.PlaneGeometry(1,1),mats:[additive(glowTex('star'))]},70,false);inst.spark.receiveShadow=false;inst.spark.renderOrder=3;
 // things still buried under the charms show through as a soft dark shape, like a shadow in the sand
 if(TH.buried){const Bd=TH.buried,mk=(w,h,uv0,uv1,edge)=>{const geo=new T.PlaneGeometry(1,1),a=geo.attributes.uv;for(let i=0;i<a.count;i++)a.setY(i,uv0+a.getY(i)*(uv1-uv0));
   const map=canvasTex(w,h,(x,W,H)=>Bd.draw(x,W,H,edge)),mat=edge?additive(map,new T.Color(Bd.edge).multiplyScalar(Bd.edgeI||0.5))
    :new T.MeshBasicMaterial({map,color:Bd.color||0x000000,transparent:true,opacity:Bd.opacity||0.5,depthWrite:false,toneMapped:false});
   const m=im({geo,mats:[mat]},16,false);m.receiveShadow=false;m.renderOrder=1;return m};
  inst.bur1=mk(128,128,0,1);inst.burTop=mk(128,256,0.5,1);inst.burBot=mk(128,256,0,0.5);
  if(Bd.edge){inst.bur1e=mk(128,128,0,1,1);inst.burTope=mk(128,256,0.5,1,1);inst.burBote=mk(128,256,0,0.5,1)}}}

/* ---------- sizes: the canvas sits centred on the board, a bit larger, with a matching camera ---------- */
function layout(){if(!B3.on)return;const b=opts.board;W=b.clientWidth;if(!W)return;cw=W/N;tilt=(TH.tilt||20)*Math.PI/180;P=W*2.3;
 const cwid=Math.round(W*1.5),chei=Math.round(W*1.5);
 canvas.style.width=cwid+'px';canvas.style.height=chei+'px';
 canvas.style.left=Math.round(b.offsetLeft+W/2-cwid/2)+'px';canvas.style.top=Math.round(b.offsetTop+b.offsetHeight/2-chei/2)+'px';
 R.setPixelRatio(QY?QY.dpr(TIERS[tier].dpr,cwid,chei):Math.min(devicePixelRatio||1,TIERS[tier].dpr));R.setSize(cwid,chei,false);
 cam.fov=2*Math.atan(chei/2/P)*180/Math.PI;cam.aspect=cwid/chei;cam.near=P*0.2;cam.far=P*3;cam.position.set(0,0,P);cam.lookAt(0,0,0);cam.updateProjectionMatrix();
 boardG.rotation.x=-tilt;boardG.scale.setScalar(cw);boardG.updateMatrixWorld(true);
 b.style.transform=`perspective(${P}px) rotateX(${(tilt*180/Math.PI).toFixed(3)}deg)`;
 const d=new T.Vector3(...TH.light.keyDir).normalize();key.position.copy(d.multiplyScalar(W*3));key.target.position.set(0,0,0);
 if(key.castShadow){const s=key.shadow.camera,h=W*0.85;s.left=-h;s.right=h;s.top=h;s.bottom=-h;s.near=W;s.far=W*5;s.updateProjectionMatrix()}
 traySig='';kick()}

/* ---------- the tray: slab, raised rim, recessed slots, ridges between them, painted floor ---------- */
function buildTray(){if(trayG){boardG.remove(trayG);trayG.traverse(o=>{if(o.geometry&&!o.geometry.userData.keep)o.geometry.dispose()})}
 const Y=TH.tray(KIT),g=new T.Group(),half=N/2,rw=Y.rimW,rh=Y.rimH,hole=(r,c)=>opts.isHole(r,c);trayG=g;
 const mesh=(geo,mat,x,y,z,cast=true)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.userData.cs=cast;m.castShadow=cast&&tier>0;m.receiveShadow=true;g.add(m);return m};
 const size=N+rw*2;
 // a soft dark pool under the tray so it sits on the scene
 const sh=new T.Mesh(new T.PlaneGeometry(size*1.35,size*1.35),new T.MeshBasicMaterial({map:shadeTex(),color:0x000000,transparent:true,opacity:.6,depthWrite:false,blending:T.NormalBlending}));
 sh.material.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','diffuseColor.a*=texture2D(map,vMapUv).r;')};sh.position.set(0.2,-0.35,-0.75);g.add(sh);
 mesh(new T.BoxGeometry(size+0.12,size+0.12,0.5),Y.slab,0,0,FLOOR-0.27);
 // floor: one painted picture of every slot, belts and water channels included
 const floor=canvasTex(1024,1024,(x,w)=>{const s=w/N;
  for(let r=0;r<N;r++)for(let c=0;c<N;c++){const X=c*s,Yy=r*s;
   if(hole(r,c)){x.fillStyle=Y.holeCol;x.fillRect(X,Yy,s,s);continue}
   x.fillStyle=(r+c)%2?Y.floorB:Y.floorA;x.fillRect(X,Yy,s,s);
   const gr=x.createRadialGradient(X+s/2,Yy+s/2,s*0.15,X+s/2,Yy+s/2,s*0.72);gr.addColorStop(0,'rgba(120,170,255,.18)');gr.addColorStop(.55,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(0,4,24,.75)');x.fillStyle=gr;x.fillRect(X,Yy,s,s);
   x.fillStyle='rgba(233,185,73,.25)';for(let i=0;i<5;i++){x.beginPath();x.arc(X+((i*37+r*13+c*7)%100)/100*s,Yy+((i*61+r*29+c*17)%100)/100*s,1.6,0,7);x.fill()}}
  (opts.loops?opts.loops():[]).forEach(lp=>lp.cells.forEach(([r,c],i)=>{const[nr,nc]=lp.cells[(i+1)%lp.cells.length],X=c*s,Yy=r*s;
   if(lp.kind=='belt'){x.fillStyle='#24140a';x.fillRect(X,Yy,s,s);return}
   else{const gg=x.createLinearGradient(0,Yy,0,Yy+s);gg.addColorStop(0,'#2a8fd6');gg.addColorStop(1,'#1667b0');x.fillStyle=gg;x.fillRect(X,Yy,s,s);x.fillStyle='rgba(255,255,255,.2)';for(let k=0;k<4;k++)x.fillRect(X+k*s/4,Yy+s*0.2,s/10,s*0.6)}
   x.save();x.translate(X+s/2,Yy+s/2);x.rotate(Math.atan2(nr-r,nc-c));x.strokeStyle=lp.kind=='belt'?'rgba(255,229,138,.85)':'rgba(230,246,255,.85)';x.lineWidth=8;x.lineCap='round';
   x.beginPath();x.moveTo(-s*0.12,-s*0.16);x.lineTo(s*0.08,0);x.lineTo(-s*0.12,s*0.16);x.stroke();x.restore()}))});
 const fm=new T.MeshStandardMaterial({map:floor,roughness:0.32,metalness:0.1,envMapIntensity:0.6});mesh(new T.PlaneGeometry(N,N),fm,0,0,FLOOR,false);
 // ridges between slots and gold studs where they cross; solid stone where the board has no cell
 const rid=[],stud=[],fill=[],bl=new Set(),beltCells=[];
 (opts.loops?opts.loops():[]).forEach(lp=>{if(lp.kind!='belt')return;const n=lp.cells.length;lp.cells.forEach(([r,c],i)=>{const[nr,nc]=lp.cells[(i+1)%n];beltCells.push([r,c,nr,nc]);
  bl.add(Math.min(r*N+c,nr*N+nc)+'|'+Math.max(r*N+c,nr*N+nc))})});
 const joined=(a,b)=>bl.has(Math.min(a,b)+'|'+Math.max(a,b));
 for(let r=0;r<=N;r++)for(let c=0;c<N;c++)if((!(hole(r-1,c)||r==0)||!(hole(r,c)||r==N))&&!(r>0&&r<N&&joined((r-1)*N+c,r*N+c)))rid.push([c+0.5-half,half-r,0]);
 for(let c=0;c<=N;c++)for(let r=0;r<N;r++)if((!(hole(r,c-1)||c==0)||!(hole(r,c)||c==N))&&!(c>0&&c<N&&joined(r*N+c-1,r*N+c)))rid.push([c-half,half-r-0.5,1]);
 for(let r=0;r<=N;r++)for(let c=0;c<=N;c++)stud.push([c-half,half-r]);
 for(let r=0;r<N;r++)for(let c=0;c<N;c++)if(hole(r,c))fill.push([c+0.5-half,half-r-0.5]);
 const rh2=0.17,ridM=new T.InstancedMesh(new T.BoxGeometry(1.06,0.13,rh2),Y.ridge,Math.max(1,rid.length));ridM.userData.cs=true;ridM.castShadow=tier>0;ridM.receiveShadow=true;
 const m4=new T.Matrix4(),q=new T.Quaternion(),zA=new T.Vector3(0,0,1),one=new T.Vector3(1,1,1);
 rid.forEach(([x,y,v],i)=>ridM.setMatrixAt(i,m4.compose(new T.Vector3(x,y,FLOOR+rh2/2),q.setFromAxisAngle(zA,v?Math.PI/2:0),one)));ridM.count=rid.length;g.add(ridM);
 const studM=new T.InstancedMesh(new T.CylinderGeometry(0.06,0.07,0.05,10).rotateX(Math.PI/2),Y.stud,stud.length);
 stud.forEach(([x,y],i)=>studM.setMatrixAt(i,m4.compose(new T.Vector3(x,y,FLOOR+rh2+0.02),q.identity(),one)));g.add(studM);
 if(fill.length){const fM=new T.InstancedMesh(new T.BoxGeometry(1,1,rh2),Y.slab,fill.length);fM.receiveShadow=true;fill.forEach(([x,y],i)=>fM.setMatrixAt(i,m4.compose(new T.Vector3(x,y,FLOOR+rh2/2),q.identity(),one)));g.add(fM)}
 // belt treads: dark leather slats with a gold arrow, turned to face the way each cell travels
 if(beltCells.length){if(!beltTex)beltTex=canvasTex(256,256,(x,w)=>{x.fillStyle='#4a2a12';x.fillRect(0,0,w,w);
   for(let k=0;k<4;k++){const X=k*w/4;const gr=x.createLinearGradient(X,0,X+w/4,0);gr.addColorStop(0,'#8a5428');gr.addColorStop(.45,'#6e4020');gr.addColorStop(.9,'#3a200c');gr.addColorStop(1,'#1e1006');x.fillStyle=gr;x.fillRect(X+2,10,w/4-4,w-20)}
   x.fillStyle='#c8902e';x.fillRect(0,0,w,9);x.fillRect(0,w-9,w,9);x.fillStyle='#ffe08a';for(let k=0;k<8;k++){x.beginPath();x.arc(k*w/8+w/16,4.5,2.6,0,7);x.arc(k*w/8+w/16,w-4.5,2.6,0,7);x.fill()}
   x.strokeStyle='rgba(255,214,110,.9)';x.lineWidth=14;x.lineCap='round';x.lineJoin='round';x.beginPath();x.moveTo(w*0.36,w*0.28);x.lineTo(w*0.6,w*0.5);x.lineTo(w*0.36,w*0.72);x.stroke()},{repeatX:1,repeatY:1});
  const tm=new T.MeshStandardMaterial({map:beltTex,roughness:0.55,metalness:0.15,envMapIntensity:0.7}),tg=new T.PlaneGeometry(1,0.94);
  beltCells.forEach(([r,c,nr,nc])=>{const m=mesh(tg,tm,c+0.5-half,half-r-0.5,FLOOR+0.004,false);m.castShadow=false;m.rotation.z=Math.atan2(-(nr-r),nc-c)})}
 // the raised rim: painted band on top, carved stone sides, gold trim along the inside edge
 const rimMats=[Y.rimSide,Y.rimSide,Y.rimSide,Y.rimSide,Y.rim,Y.rimSide],rz=(FLOOR-0.25+rh)/2,rd=rh-(FLOOR-0.25);
 [[0,half+rw/2,0],[0,-half-rw/2,0],[-half-rw/2,0,1],[half+rw/2,0,1]].forEach(([x,y,v])=>{const m=Y.rimGeo?mesh(Y.rimGeo(size,rw,rd),Y.rim,x,y,rz):mesh(new T.BoxGeometry(size,rw,rd),rimMats,x,y,rz);if(v)m.rotation.z=Math.PI/2*(Y.rimGeo?Math.sign(-x):1);else if(Y.rimGeo&&y<0)m.rotation.z=Math.PI;
  const t=mesh(new T.BoxGeometry(v?0.05:N+0.05,v?N+0.05:0.05,0.05),Y.stud,v?x+(x<0?rw/2:-rw/2):0,v?0:y+(y<0?rw/2:-rw/2),rh+0.01,false)});
 const md=new T.CylinderGeometry(Y.medalR,Y.medalR*1.08,0.16,32);md.rotateX(Math.PI/2);
 if(Y.corner){const C=Y.corner(tier);[[-1,1],[1,1],[-1,-1],[1,-1]].forEach(([sx,sy])=>{const o=C.clone();o.position.set(sx*(half+rw/2),sy*(half+rw/2),rh);o.rotation.y=-sx*(C.userData.turn||0);o.traverse(m=>{if(m.isMesh){m.userData.cs=true;m.castShadow=tier>0;m.receiveShadow=true}});g.add(o)})}
 else [[-1,1],[1,1],[-1,-1],[1,-1]].forEach(([sx,sy])=>{const m=mesh(md,[Y.medalRim,Y.medal,Y.medalRim],sx*(half+rw/2),sy*(half+rw/2),rh+0.08);m.rotation.z=0});
 boardG.add(g)}

/* ---------- each frame: read every charm element and put its 3D twin where it is drawn ---------- */
const _m=new T.Matrix4(),_q=new T.Quaternion(),_e=new T.Euler(),_p=new T.Vector3(),_s=new T.Vector3(),_c=new T.Color(),WHITE=new T.Color(1,1,1);
function readMatrix(str){if(!str||str==='none')return null;try{return new DOMMatrixReadOnly(str)}catch(e){return null}}
function keyOf(o){if(o.s==3)return'orb';if(o.t>=0)return'g'+o.t;if(o.t==-2)return o.hp>1?'stone2':'stone1';if(o.t==-5)return o.hp>1?'marble2':'marble1';if(o.t==-6)return'bust';if(o.t==-3)return'feather';return null}
function colOf(o){if(o.t>=0&&o.s!=3)return TH.gemColors[o.t];if(o.s==3)return 0xffffff;if(o.t==-5)return 0xf0eee8;if(o.t==-2)return 0xd9b77e;return 0xffe58a}
function add(name,x,y,z,rx,ry,rz,sx,sy,sz,col){const m=inst[name];if(!m||m.count>=m.instanceMatrix.count)return;
 _q.setFromEuler(_e.set(rx,ry,rz));m.setMatrixAt(m.count,_m.compose(_p.set(x,y,z),_q,_s.set(sx,sy,sz)));m.setColorAt(m.count,col||WHITE);m.count++}

const REST=/^tile( lh| lv| bomb| odd)?$/;
B3.beltPulse=function(){beltPulseT=performance.now();kick()};
function rollBelts(dt){if(!beltTex)return;const e=(performance.now()-beltPulseT)/420;
 // a slow idle creep, and one whole cell during a belt step (the charms slide the same distance)
 beltOff+=dt*0.12+(e>=0&&e<1?dt/0.42*(Math.PI/2)*Math.sin(Math.PI*e):0);beltTex.offset.x=-beltOff}
function sync(t,dt){rollBelts(dt);for(const k in inst)if(k!='shard'&&k!='spark')inst[k].count=0;
 const sand=opts.sand?opts.sand():null,half=N/2,tl=TIERS[tier];
 for(const o of opts.tiles())if(o&&o.el)info.set(o.el,o);
 // sand beds under the charms
 if(sand)for(let r=0;r<N;r++)for(let c=0;c<N;c++){const l=sand[r]&&sand[r][c];if(l>0){_c.set(TH.sandCol[Math.min(3,l)]);add('sand',c+0.5-half,half-r-0.5,FLOOR,0,0,0,1,1,TH.sandH[Math.min(3,l)]/0.12,_c)}}
 if(inst.bur1&&opts.buried){const lvl=i=>{const l=sand&&sand[i>>3]?sand[i>>3][i&7]||0:0;return FLOOR+TH.sandH[Math.min(3,l)]+0.008};
  for(const cs of opts.buried()){const c=cs[0]&7,rs=cs.map(i=>i>>3).sort((a,b)=>a-b),x=c+0.5-half;
   for(const e of inst.bur1e?['','e']:['']){
    if(cs.length==1)add('bur1'+e,x,half-rs[0]-0.5,lvl(cs[0])+(e?0.002:0),0,0,0,0.98,0.98,1);
    else{const top=rs[0]*8+c,bot=rs[1]*8+c;add('burTop'+e,x,half-rs[0]-0.5,lvl(top)+(e?0.002:0),0,0,0,0.98,1,1);add('burBot'+e,x,half-rs[1]-0.5,lvl(bot)+(e?0.002:0),0,0,0,0.98,1,1)}}}}
 const want=opts.wanted?new Set(opts.wanted()):null;
 // asking the page where a charm is drawn is slow on a phone, so only the ones that are being animated are asked
 const els=opts.board.getElementsByClassName('tile'),now=new Set(),live=opts.board.getAnimations?new Set():null;
 if(live)for(const a of opts.board.getAnimations({subtree:true})){let e=a.effect&&a.effect.target;for(let i=0;e&&i<4;i++,e=e.parentNode)if(e.classList&&e.classList.contains('tile')){live.add(e);break}}
 for(let i=0;i<els.length;i++){const el=els[i],o=info.get(el);if(!o)continue;now.add(el);
  let s=st.get(el);if(!s){s={ph:Math.random()*6.28,peak:false,gone:false,px:null,py:null,vx:0,vy:0};st.set(el,s)}
  const k=keyOf(o),svg=el.firstElementChild;
  // kittens stay as the game draws them; everything else is drawn here
  if(o.t==-4){if(!el.classList.contains('k2d'))el.classList.add('k2d');continue}
  if(s.gone||!k)continue;
  const rest=live&&!live.has(el)&&REST.test(el.className);
  const m=rest?null:readMatrix(getComputedStyle(el).transform),col=m?m.m41/cw:o.c,row=m?m.m42/cw:o.r;
  let sx=1,sy=1,rot=0,oy=0,op=1;
  if(svg&&!rest){const cs=getComputedStyle(svg),sm=readMatrix(cs.transform);op=+cs.opacity;if(sm){sx=Math.hypot(sm.a,sm.b);sy=Math.hypot(sm.c,sm.d);rot=Math.atan2(sm.b,sm.a);oy=sm.m42/cw}}
  const popping=el.classList.contains('popping');
  if(popping){if(sx>1.15)s.peak=true;if((s.peak&&sx<0.95)||op<0.5||(!s.peak&&sx<0.6)){shatter(s,o);s.gone=true;continue}}
  else if(op<0.05)continue;
  let x=col+0.5-half,y=half-row-0.5;
  if(s.px!=null){s.vx=s.vx*0.6+(x-s.px)*0.4;s.vy=s.vy*0.6+(y-s.py)*0.4}s.px=x;s.py=y;
  const fx=Math.abs(col-Math.round(col)),fy=Math.abs(row-Math.round(row)),moving=fx>0.004||fy>0.004;
  const rr=Math.min(N-1,Math.max(0,Math.round(row))),cc=Math.min(N-1,Math.max(0,Math.round(col))),sl=sand&&sand[rr]?sand[rr][cc]||0:0;
  let z=FLOOR+TH.sandH[Math.min(3,sl)]+0.02,rx=0,ry=0,rz=-rot,b=1;
  const up=el.classList.contains('up'),sel=el.classList.contains('sel'),hint=el.classList.contains('hint');
  // a swap arcs up over its neighbour; the charm you moved rises higher
  if(moving&&(up||fx>0.004))z+=(up?0.55:0.2)*Math.sin(Math.PI*Math.max(fx,up?fy:0));
  // lean into the direction of travel so the light slides across the facets
  rx+=-s.vy*2.2;ry+=s.vx*2.2;
  if(!moving&&!popping){z+=0.025*Math.sin(t*1.7+s.ph);rx+=0.07*Math.sin(t*1.1+s.ph);ry+=0.07*Math.cos(t*0.9+s.ph*1.3)}
  if(sel){z+=0.14+0.03*Math.sin(t*8);b=1.3}
  // a hint is just a glint: every so often a streak of light sweeps diagonally across the two charms
  const hc=(t*0.45)%1,he=hc/0.3,hOn=hint&&hc<0.3;
  const special=o.s>0&&o.s<5||o.s==6;
  if(special)b=Math.max(b,1.12+0.22*(0.5+0.5*Math.sin(t*4+s.ph)));
  if(popping)b=1+Math.max(0,sx-1)*3;
  // charged: it rises off the board, a size larger, and sways as if it could hardly hold still
  const lvl=popping?0:o.s==1||o.s==2?1:o.s==4?2:0;
  if(lvl&&!moving){z+=0.1+0.035*Math.sin(t*2.6+s.ph);rx+=0.1*Math.sin(t*2.1+s.ph);ry+=0.2*Math.sin(t*1.6+s.ph*1.7);if(!sel){sx*=lvl==2?1.06:1.08;sy*=lvl==2?1.06:1.08}b=1.05+0.12*Math.sin(t*9+s.ph)*Math.sin(t*2.3)}
  if(k=='orb')rz+=t*0.8;
  _c.copy(WHITE).multiplyScalar(b);
  const Y=y-oy,sz=(sx+sy)/2;
  add(k,x,Y,z,rx,ry,rz,sx,sy,sz,_c);
  {const im=inst[k],sa=im&&im.geometry.attributes.aSweep;if(sa)sa.setX(im.count-1,hint&&!popping&&hc<0.42?2+(-0.8+1.6*hc/0.42):0)}
  s.lx=x;s.ly=Y;s.lz=z;
  // wrapped: the binding breathes a little, as if something inside were moving. Once it is undone, its strips fly off
  if(o.lock){s.wr=true;const br=Math.sin(t*1.5+s.ph),tw=Math.pow(Math.max(0,Math.sin(t*0.7+s.ph*2)),40)*Math.sin(t*46)*0.05;add('wrap',x,Y,z-0.02,rx,ry,tw,1+0.012*br,1,(!setOn&&(TH.wrapDepth||{})[o.t]||1)*(1+0.02*br))}
  else if(s.wr){s.wr=false;unwrap(s)}
  // a hint is a bigger sparkle on each of the two charms, and a faint band of light slides over them
  if(hOn&&!popping){const d=(he-0.5)*0.9,L=2*Math.sqrt(Math.max(0.01,0.17-d*d)),k=Math.sin(Math.PI*he);
   const cid=Math.floor(t*0.45);if(he>0.35&&s.hsc!==cid&&sparks.length<70){s.hsc=cid;sparks.push({x:x+0.2,y:Y+0.22,z:z+0.55,life:0.85,max:0.85,r:Math.random()*3,big:2})}}
  // the charms a goal still needs sit on a soft glow of their own colour
  if(want&&want.has(o.t)&&o.s==0&&!popping){_c.set(TH.gemColors[o.t]).multiplyScalar(0.45);add('halo',x,Y,FLOOR+TH.sandH[Math.min(3,sl)]+0.012,0,0,0,0.56,0.56,1,_c)}
  // a mystery charm: a rainbow ring that wobbles round it, a shifting glow and the odd twinkle
  if(o.s==8&&!popping){_c.setHSL((t*0.3+s.ph)%1,1,0.55);add('halo',x,Y,FLOOR+0.17,0,0,t,1.0,1.0,1,_c);
   _c.setHSL((t*0.3+s.ph+0.5)%1,1,0.62);add('ring',x,Y,z+0.2,0.55*Math.sin(t*1.7+s.ph),0.55*Math.cos(t*1.3+s.ph),t*3,1.1,1.1,1,_c);
   if(Math.random()<dt*2.5&&sparks.length<70)sparks.push({x:x+(Math.random()-.5)*0.7,y:Y+(Math.random()-.5)*0.7,z:z+0.3,life:0.5,max:0.5,r:Math.random()*3})}
  if(lvl)charge(s,o,x,Y,z,sx,t,lvl);
  if(special&&!popping&&!lvl){const gc=TH.specialGlow[o.s]||0xffffff,p=1.1+0.5*Math.sin(t*4+s.ph);_c.set(gc).multiplyScalar(p);add('halo',x,Y,FLOOR+0.17,0,0,t*0.3,1,1,1,_c)}}
 // a charm that vanished before its pop finished still breaks apart
 for(const el of prevEls)if(!now.has(el)){const s=st.get(el),o=info.get(el);if(s&&o&&!s.gone&&el.classList.contains('popping')&&s.lx!=null){shatter(s,o);s.gone=true}}
 prevEls=now;
 // shards fly out toward the player, fall back onto the board, bounce and fade
 const sm=inst.shard;sm.count=0;
 for(let i=shards.length-1;i>=0;i--){const p=shards[i];p.life-=dt;if(p.life<=0){shards.splice(i,1);continue}
  p.vz-=(p.g||14)*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;if(p.z<FLOOR+0.05){p.z=FLOOR+0.05;p.vz*=-0.35;p.vx*=0.6;p.vy*=0.6}
  p.rx+=p.sx*dt;p.ry+=p.sy*dt;const k=Math.min(1,p.life/0.35)*p.size;_c.set(p.col);add(p.m||'shard',p.x,p.y,p.z,p.rx,p.ry,0,k,k,k,_c)}
 // little stars of light that wink on the charms now and then
 const sp=inst.spark;sp.count=0;
 if(tl.spark&&Math.random()<dt*14&&sparks.length<tl.spark){const list=opts.tiles().filter(o=>o&&o.t>=0);const o=list[Math.floor(Math.random()*list.length)];const s=o&&st.get(o.el);
  if(s&&s.lx!=null&&!s.gone)sparks.push({x:s.lx+(Math.random()-.5)*0.4,y:s.ly+(Math.random()-.2)*0.35,z:s.lz+0.38,life:0.55,max:0.55,r:Math.random()*3})}
 for(let i=sparks.length-1;i>=0;i--){const p=sparks[i];p.life-=dt;if(p.life<=0){sparks.splice(i,1);continue}const k=Math.sin(Math.PI*(1-p.life/p.max))*(p.big==2?0.66:p.big?0.34:0.32);add('spark',p.x,p.y,p.z,0,0,p.r+t,k,k,k)}
 for(const k in inst){const m=inst[k];m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;if(m.geometry.attributes.aSweep)m.geometry.attributes.aSweep.needsUpdate=true}}

/* an upgraded charm is alive with lightning. Level 1 (it clears a line): bolts jump about its surface, and an arrow at each
   side shows that it blows both ways. Level 2 (it blasts a square): more of them, and a burning ring right round it */
const _rq=new T.Quaternion(),_ax=new T.Vector3();
const BOLT={1:[0x58b8ff,0xffffff],2:[0xff8a1e,0xfff0c0,0xff4a08]};
function charge(s,o,x,y,z,k,t,lvl){const n=lvl==2?4:3,zc=z+0.2;if(!s.bolts)s.bolts=[];
 const C=(TH.charge||BOLT)[lvl];
 for(let i=0;i<n;i++){let b=s.bolts[i];
  // each bolt lives a moment, then strikes again somewhere else on the charm
  if(!b||t>b.end||t<b.at-1){const born=t+(b?Math.random()*0.07:Math.random()*0.25);b=s.bolts[i]={at:born,end:born+0.13+Math.random()*0.2,v:(Math.random()*4)|0,ax:Math.random()*6.283,ay:Math.random()*6.283,az:Math.random()*6.283,sp:(Math.random()-.5)*5}}
  if(t<b.at)continue;const u=(t-b.at)/(b.end-b.at),f=(u<.15?u/.15:1-Math.pow((u-.15)/.85,2))*(0.75+0.25*Math.random()),ry=b.ay+b.sp*(t-b.at);
  _c.setHex(C[0]).multiplyScalar(0.95*f);add('boltS'+b.v,x,y,zc,b.ax,ry,b.az,k,k,k,_c);_c.setHex(C[1]).multiplyScalar(1.5*f);add('bolt'+b.v,x,y,zc,b.ax,ry,b.az,k,k,k,_c)}
 if(lvl==1){const a=o.s==2?Math.PI/2:0,p=(t*0.9+s.ph)%1,f=Math.sin(Math.PI*p);for(const d of[0,Math.PI]){const q=a+d,r=0.33+0.1*p;_c.setHex(C[0]).lerp(_w.setHex(C[1]),.5).multiplyScalar(1.2*f);add('arrow',x+Math.cos(q)*r,y+Math.sin(q)*r,zc+0.2,0,0,q,1,1,1,_c)}}
 else{// it leans like a planet's ring, the lean going slowly round, so that it shows as a ring and never as a circle underneath
  const g=t*0.8+s.ph,rx=-0.92+0.14*Math.sin(g),ry=0.42*Math.cos(g),w=0.8+0.2*Math.sin(t*7+s.ph),zr=zc+0.1;
  _c.setHex(C[0]).lerp(_w.setHex(C[1]),.22).multiplyScalar(w);add('orbit',x,y,zr,rx,ry,0,1,1,1,_c);_c.setHex(C[2]||C[0]).multiplyScalar(0.42*w);add('orbitG',x,y,zr,rx,ry,0,1,1,1,_c);
  // and a spark that races round it
  _rq.setFromEuler(_e.set(rx,ry,0));for(const h of[0,Math.PI]){const a=t*4.2+s.ph+h;_ax.set(Math.cos(a)*.47,Math.sin(a)*.47,0).applyQuaternion(_rq);_c.setRGB(1,.9,.65);add('flare',x+_ax.x,y+_ax.y,zr+_ax.z,0,0,t*3,.24,.24,.24,_c)}}}
const _w=new T.Color();
function unwrap(s){if(!inst.strip||s.lx==null)return;const n=TIERS[tier].spark>10?9:6;for(let i=0;i<n;i++){const a=i/n*6.283+Math.random()*.5,v=1.3+Math.random()*1.5;
  shards.push({m:'strip',x:s.lx+Math.cos(a)*.16,y:s.ly+Math.sin(a)*.2,z:s.lz+.36,vx:Math.cos(a)*v,vy:Math.sin(a)*v,vz:2.6+Math.random()*2.6,g:6,rx:Math.random()*6,ry:Math.random()*6,sx:(Math.random()-.5)*9,sy:(Math.random()-.5)*9,life:1+Math.random()*.5,size:.8+Math.random()*.5,col:0xffffff})}}
function shatter(s,o){if(s.lx==null)return;const big=o.s>0&&o.s<5,n=Math.round(TIERS[tier].shards*(big?1.8:1)),col=colOf(o);
 for(let i=0;i<n;i++){const a=Math.random()*6.283,v=1.5+Math.random()*2.6;
  shards.push({x:s.lx+Math.cos(a)*0.12,y:s.ly+Math.sin(a)*0.12,z:s.lz+0.25,vx:Math.cos(a)*v,vy:Math.sin(a)*v,vz:3+Math.random()*4,
   rx:Math.random()*6,ry:Math.random()*6,sx:(Math.random()-.5)*20,sy:(Math.random()-.5)*20,life:0.7+Math.random()*0.45,size:0.7+Math.random()*0.7,col:i%4==0?0xffffff:col})}
 if(shards.length>400)shards.splice(0,shards.length-400);
 if(big)B3.flash(0.6,s.lx,s.ly)}

/* ---------- camera shake and a sweep of light for big moments ---------- */
B3.shake=function(big){shakeT=performance.now();shakeA=0.6+0.5*Math.min(2,big||0);kick()};
B3.flash=function(k=1,x,y){flashT=performance.now();flashL.userData.k=k;
 if(x==null){flashFrom.set(-N*0.7,N*0.6,1.6);flashTo.set(N*0.7,-N*0.6,1.6)}else{flashFrom.set(x,y,1.2);flashTo.set(x,y,1.2)}kick()};
function cameraFx(now){const e=(now-shakeT)/450;cam.position.set(0,0,P);cam.up.set(0,1,0);
 if(e<1){const a=shakeA*(1-e)*(1-e)*cw*0.06;cam.position.x+=(Math.random()-.5)*a;cam.position.y+=(Math.random()-.5)*a;cam.up.set((Math.random()-.5)*0.01*shakeA*(1-e),1,0)}
 cam.lookAt(0,0,0);
 const f=(now-flashT)/650;if(f<1){const p=flashFrom.clone().lerp(flashTo,f);p.applyMatrix4(boardG.matrixWorld);flashL.position.copy(p);flashL.intensity=Math.sin(Math.PI*f)*(flashL.userData.k||1)*cw*cw*60;flashL.distance=cw*7}
 else flashL.intensity=0}

/* ---------- the loop: runs only while the board is on screen; drops quality by itself if frames are slow ---------- */
// the board's own shadow on the world behind it: a rounded square that fades to nothing well before its edge
let _shade=null;function shadeTex(){if(_shade)return _shade;const n=128,c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d'),d=x.createImageData(n,n);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=Math.abs(i/(n-1)*2-1),b=Math.abs(j/(n-1)*2-1),r=Math.pow(a*a*a*a+b*b*b*b,.25),k=Math.max(0,Math.min(1,(.97-r)/.3));d.data[(j*n+i)*4+3]=255*k*k*(3-2*k)}
 x.putImageData(d,0,0);_shade=new T.CanvasTexture(c);return _shade}
function kick(){if(!raf&&B3.on)raf=requestAnimationFrame(frame)}
function frame(now){raf=0;if(!B3.on)return;
 // while the board is hidden (village open, tab in the background) do nothing but look again a few times a second
 if(document.hidden||!opts.active()||!W){lastT=0;if(!document.hidden)setTimeout(kick,250);if(!W)layout();return}
 const dt=lastT?Math.min(0.05,(now-lastT)/1000):0.016;
 const gap=lastT?now-lastT:0,w0=performance.now();if(lastT&&!QY){frameMs.push(gap);if(frameMs.length>=90){frameMs.sort((a,b)=>a-b);const med=frameMs[45];frameMs=[];if(med>24&&tier>0)setTier(tier-1)}}lastT=now;
 const sig=opts.signature?opts.signature():'';if(sig!==traySig){traySig=sig;buildTray()}
 if(TH.time)TH.time.value=now/1000;
 sync(now/1000,dt);cameraFx(now);R.render(scene,cam);if(QY&&gap)QY.frame(gap,performance.now()-w0);if(!raf)raf=requestAnimationFrame(frame)}
function setTier(n){const was=R.shadowMap.enabled;tier=n;const t=TIERS[n],on=t.shadow>0;
 // during play, shadows are switched off by leaving the shadow picture empty: rebuilding every material would freeze the game
 if(was&&!on){scene.traverse(o=>{if(o.isMesh&&o.userData.cs!=null)o.castShadow=false});R.shadowMap.autoUpdate=false;R.shadowMap.needsUpdate=true;layout();B3.tier=n;return}
 R.shadowMap.autoUpdate=true;R.shadowMap.enabled=on;key.castShadow=on;scene.traverse(o=>{if(o.isMesh&&o.userData.cs!=null)o.castShadow=on&&o.userData.cs});
 if(on){key.shadow.mapSize.set(t.shadow,t.shadow);key.shadow.bias=-0.0004;key.shadow.normalBias=0.02;if(key.shadow.map){key.shadow.map.dispose();key.shadow.map=null}}
 // turning shadows on or off means every material must be rebuilt
 if(was!==on)scene.traverse(o=>{if(o.material)[].concat(o.material).forEach(m=>m.needsUpdate=true)});
 layout();B3.tier=n}
B3.wake=kick;B3.debug=()=>({R,scene,cam});
B3.setTier=setTier;

/* ---------- where things are on screen: for taps, and for the game's own sparks and rings ---------- */
const _ray=new T.Raycaster(),_plane=new T.Plane(),_v=new T.Vector3(),_n=new T.Vector2();
// screen point -> [row, col] as fractions, or null when off the board
B3.pick=function(x,y){if(!B3.on||!W)return null;const r=canvas.getBoundingClientRect();
 _n.set((x-r.left)/r.width*2-1,-((y-r.top)/r.height*2-1));_ray.setFromCamera(_n,cam);
 _plane.setFromNormalAndCoplanarPoint(new T.Vector3(0,0,1).applyQuaternion(boardG.quaternion),new T.Vector3());
 if(!_ray.ray.intersectPlane(_plane,_v))return null;boardG.worldToLocal(_v);return[N/2-_v.y,_v.x+N/2]};
// [row, col] -> screen point at the top of a charm
B3.cellXY=function(r,c,h=0.25){const rect=canvas.getBoundingClientRect();_v.set(c+0.5-N/2,N/2-r-0.5,h);boardG.localToWorld(_v);_v.project(cam);
 return[rect.left+(_v.x+1)/2*rect.width,rect.top+(1-_v.y)/2*rect.height]};
})();
