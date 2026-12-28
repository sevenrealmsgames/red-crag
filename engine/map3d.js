/* Match-three engine: the 3D journey map.
   One long landscape: a winding path of level markers over hills and valleys, a river it crosses on bridges,
   regions with their own ground, light and time of day, a gate at the end of each chapter, and a token that
   travels the path. The camera follows the path; swipe or scroll to travel, pinch or ctrl+scroll to zoom.
   The look (regions, scenery, models) comes from the theme pack in window.THEME_MAP. Buttons for levels, baskets
   and the like stay ordinary page elements that the engine pins to their 3D spots, so the game handles clicks. */
(function(){
'use strict';
const T=window.THREE,TM=window.THEME_MAP;
const M3={on:false};window.Map3D=M3;
if(!T||!TM)return;

/* ---------- small maths ---------- */
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
function hash(x,z){const h=Math.sin(x*127.1+z*311.7)*43758.5453;return h-Math.floor(h)}
function vnoise(x,z){const xi=Math.floor(x),zi=Math.floor(z),xf=x-xi,zf=z-zi,u=xf*xf*(3-2*xf),v=zf*zf*(3-2*zf);
 const a=hash(xi,zi),b=hash(xi+1,zi),c=hash(xi,zi+1),d=hash(xi+1,zi+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v}
const fbm=(x,z)=>(vnoise(x,z)*0.5+vnoise(x*2.1+3,z*2.1)*0.25+vnoise(x*4.3,z*4.3+7)*0.125)/0.875;
function rng(seed){let s=seed*9301+49297;return()=>{s=(s*16807)%2147483647;return s/2147483647}}

/* ---------- the journey's shape. u runs forward along the world (world z = -u) ---------- */
const NL=200,D=13,L0=24,PER=25,AREAS=8;
// the trail's swings (THEME_MAP.trail: sizes, lengths and offsets of a few overlapping waves); bigger swings make it wander
const TRL=(window.THEME_MAP&&THEME_MAP.trail)||{a:[34,16],p:[47,19],o:[0,1.3]};
const pathX=u=>{let x=0;for(let k=0;k<TRL.a.length;k++)x+=TRL.a[k]*Math.sin(u/TRL.p[k]+TRL.o[k]);return x};
const pathDX=u=>{let d=0;for(let k=0;k<TRL.a.length;k++)d+=TRL.a[k]/TRL.p[k]*Math.cos(u/TRL.p[k]+TRL.o[k]);return d};
// how far a point is from the trail: measured across it, and checked against the bends just before and after
// (looked up in a table of the trail every half step, which is much quicker than working it out each time)
const PXT0=-400,PXN=7200,PXT=new Float32Array(PXN),PDT=new Float32Array(PXN);for(let i=0;i<PXN;i++){const u=PXT0+i*0.5;PXT[i]=pathX(u);PDT[i]=1/Math.sqrt(1+pathDX(u)**2)}
const pxF=u=>{const f=(u-PXT0)*2,i=f|0;if(i<0||i>=PXN-1)return pathX(u);const t=f-i;return PXT[i]+(PXT[i+1]-PXT[i])*t};
function pathD(x,u){const f=(u-PXT0)*2,i=f|0;const inT=i>=0&&i<PXN-1;let d=Math.abs(x-(inT?pxF(u):pathX(u)))*(inT?PDT[i]:1/Math.sqrt(1+pathDX(u)**2));
 if(d<2)return d;for(let k=-20;k<=20;k+=4){if(!k)continue;const dx=x-pxF(u+k);const e=dx*dx+k*k;if(e<d*d)d=Math.sqrt(e)}return d}
const riverX=u=>85*Math.sin(u/300+0.7)-5;
// the path sampled finely, with distance travelled along it
const PS=[];{let L=0,pu=-60,px=pathX(-60);for(let u=-60;;u+=0.5){const x=pathX(u);if(PS.length)L+=Math.hypot(x-px,u-pu);PS.push({u,x,L});pu=u;px=x;if(L>L0+(NL+6)*D)break}}
function atL(L){let lo=0,hi=PS.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(PS[m].L<L)lo=m;else hi=m}const a=PS[lo],b=PS[hi],t=(L-a.L)/((b.L-a.L)||1);return{u:lerp(a.u,b.u,t),x:lerp(a.x,b.x,t)}}
const levelL=i=>L0+i*D;
const UB=[-80];for(let a=1;a<AREAS;a++)UB.push(atL(levelL(a*PER-0.5)).u);UB.push(atL(levelL(NL+4)).u+200);
const areaOfU=u=>{let a=0;while(a<AREAS-1&&u>UB[a+1])a++;return a};

/* ---------- regions blend into each other across chapter borders ---------- */
const REG=TM.regions,AR=TM.areaRegion,_c1=new T.Color(),_c2=new T.Color();
function regAt(u){const a=areaOfU(u),r0=REG[AR[a]];let r1=r0,t=0;
 if(a<AREAS-1){const b=UB[a+1];t=sstep(b-45,b+45,u);r1=REG[AR[a+1]]}
 if(a>0&&t===0){const b=UB[a];const t2=sstep(b-45,b+45,u);if(t2<1){return mixR(REG[AR[a-1]],r0,t2)}}
 return t>0?mixR(r0,r1,t):r0}
function mixR(a,b,t){if(a===b||t<=0)return a;if(t>=1)return b;const o={};for(const k of['base','hills','relief','dunes','mountains','riverW'])o[k]=lerp(a[k],b[k],t);o.a=a;o.b=b;o.t=t;return o}
const pathY=u=>{const r=regAt(u);return r.base+r.hills*(0.55*Math.sin(u/63)+0.4*Math.sin(u/29+2))};
const riverY=u=>{const r=regAt(u);return r.base-r.hills*0.95-3.5};
const riverW=u=>regAt(u).riverW;
function rawH(x,u){const r=regAt(u),dp=pathD(x,u);
 let h=r.base+r.relief*(fbm(x*0.03,u*0.03)*2-1);
 if(r.dunes)h+=r.dunes*Math.pow(Math.abs(Math.sin(x*0.045+u*0.018+2*vnoise(x*0.01,u*0.01))),2);
 h+=r.mountains*sstep(40,150,dp)*(0.45+0.9*fbm(x*0.015+5,u*0.015));
 const w=r.riverW/2,dr=Math.abs(x-riverX(u));h=lerp(riverY(u)+2.2,h,sstep(w,w+38,dr));return h}
const TV=window.THEME_VILLAGE;
// the village terrace: on the far bank of the river from the path, a little way along the journey
const VC=TV?(()=>{const u=atL(levelL(TV.level)).u,side=Math.sign(riverX(u)-pathX(u))||1,x=riverX(u)+side*(riverW(u)/2+TV.fromRiver);return{x,u,side,R:TV.radius,y:riverY(u)+TV.height}})():null;
function groundH(x,u){const dp=pathD(x,u),w=riverW(u)/2,dr=Math.abs(x-riverX(u));
 let h=lerp(pathY(u),rawH(x,u),sstep(6,20,dp));
 // only on the village's own bank, so the path on the far side keeps its ground
 if(VC&&(x-riverX(u))*VC.side>0){const dv=Math.hypot(x-VC.x,u-VC.u);if(dv<VC.R+40)h=lerp(VC.y,h,sstep(VC.R,VC.R+40,dv))}
 return lerp(riverY(u)-2.6,h,sstep(w-2,w+6,dr))}
M3.groundH=groundH;

/* ---------- renderer and scene ---------- */
let R,scene,cam,sun,hemi,sky,opts,tier=2,W=0,H=0,raf=0,lastT=0,KIT;
let want=0,terrain=[],built=-1,markers=null,caps=null,beam=null,token=null,overlayItems=[],front=0,unlocked=1,best=[];
let cs=0,csMax=24,zoom=1,lat=0,flying=0,tokenAt=0,hopping=false,areaShown=-1;
const instTypes={},boats=[],birds=[],clouds=[],sparks=[];let SURF=null,terrainMat=null,fogBank=null,waterMat=null,swayMats=[],timeU={value:0};
function pickTier(){const mob=/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent),cores=navigator.hardwareConcurrency||4,mem=navigator.deviceMemory||4;return mob&&(cores<=4||mem<=2)?0:mob||cores<=4?1:2}

M3.init=function(o){opts=o;KIT=window.Board3D&&window.Board3D.kit;if(!KIT)return false;
 try{R=new T.WebGLRenderer({canvas:o.canvas,antialias:true,powerPreference:'high-performance'})}catch(e){console.warn('3D map off:',e.message);return false}
 if(window.Quality3D)Quality3D.watch(o.canvas,{gone(){if(o.gone)o.gone()},fresh(){buildEnv();R.shadowMap.needsUpdate=true;kick()},back(){if(o.back)o.back()}});
 const QY=window.Quality3D;tier=QY?QY.tier:pickTier();R.outputColorSpace=T.SRGBColorSpace;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.05;
 R.shadowMap.enabled=tier>0;R.shadowMap.type=T.PCFShadowMap;R.shadowMap.autoUpdate=false;R.shadowMap.needsUpdate=true;
 scene=new T.Scene();scene.fog=new T.Fog(0xffffff,100,500);
 cam=new T.PerspectiveCamera(42,1,1,2400);
 hemi=new T.HemisphereLight(0xffffff,0x886644,0.9);scene.add(hemi);
 sun=new T.DirectionalLight(0xffffff,2.4);scene.add(sun,sun.target);
 {sun.castShadow=tier>0;const s=tier>1?2048:1024;sun.shadow.mapSize.set(s,s);const c=sun.shadow.camera;c.left=-110;c.right=110;c.top=110;c.bottom=-110;c.near=10;c.far=600;sun.shadow.bias=-0.0006;sun.shadow.normalBias=0.4}
 // surface textures from the theme (smaller on slow devices)
 const DT=window.Detail3D;KIT.D=DT||null;
 if(DT&&TM.surfaces){const t0=performance.now();SURF=TM.surfaces(DT,tier>1?512:256);KIT.surf=SURF;M3.texMs=Math.round(performance.now()-t0)}
 buildSky();buildEnv();buildWater();buildPath();buildMarkers();buildToken();buildLife();
 M3.on=true;new ResizeObserver(resize).observe(o.view);resize();input();
 if(QY)QY.on(applyTier);kick();return true};

/* behind another screen (the board): a little softer and fewer pictures a second, so that the game in front has the
   device to itself. o.busy() says when the front is doing something big; the backdrop then holds still on slower devices */
let back=null,frameN=0,backAt=0;
M3.setBehind=function(o){back=o||null;M3.behind=!!o;W=0;R.shadowMap.needsUpdate=true;resize();kick()};
M3.nudge=()=>{backAt=performance.now()};
function backWait(now){const moving=now-backAt<900,fps=moving?[24,30,60][tier]:[12,20,30][tier];if(tier<2&&!moving&&back.busy&&back.busy())return true;return now-lastT<1000/fps-5}
function resize(){W=opts.view.clientWidth;H=opts.view.clientHeight;if(!W||!H)return;R.setPixelRatio((window.Quality3D?Quality3D.dpr():Math.min(devicePixelRatio||1,tier>1?2:tier?1.5:1))*(back?[0.7,0.75,0.85][tier]:1));R.setSize(W,H,false);cam.aspect=W/H;
 cam.fov=W/H<0.8?52:42;cam.updateProjectionMatrix();kick()}

/* ---------- sky dome with a gradient that changes region by region ---------- */
function buildSky(){sky=new T.Mesh(new T.SphereGeometry(2000,32,16),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,
 uniforms:{top:{value:new T.Color()},hor:{value:new T.Color()}},
 vertexShader:'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'uniform vec3 top;uniform vec3 hor;varying vec3 vP;void main(){float k=pow(clamp(vP.y,0.,1.),.55);gl_FragColor=vec4(mix(hor,top,k),1.);\n#include <colorspace_fragment>\n}'}));
 sky.renderOrder=-1;scene.add(sky)}

function buildEnv(){if(scene.environment)scene.environment.dispose();const s=new T.Scene(),g=new T.SphereGeometry(10,24,12),col=[],c=new T.Color(),top=new T.Color(0x9cc8ff),hor=new T.Color(0xffe2b0),bot=new T.Color(0x6a5030),p=g.attributes.position;
 for(let i=0;i<p.count;i++){const y=p.getY(i)/10;if(y>0)c.copy(hor).lerp(top,Math.pow(y,0.6));else c.copy(hor).lerp(bot,Math.min(1,-y*3));col.push(c.r,c.g,c.b)}
 g.setAttribute('color',new T.Float32BufferAttribute(col,3));s.add(new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide})));
 const sunM=new T.Mesh(new T.SphereGeometry(1.2,10,8),new T.MeshBasicMaterial({color:new T.Color(0xfff0c8).multiplyScalar(5)}));sunM.position.set(-5,6,3);s.add(sunM);
 const pm=new T.PMREMGenerator(R);scene.environment=pm.fromScene(s,0.04).texture;pm.dispose()}

/* ---------- the river: one long ribbon of moving water ---------- */
function buildWater(){const pos=[],uv=[],idx=[];let n=0;
 const ed=[];for(let u=UB[0];u<=UB[AREAS];u+=3){const x=riverX(u),w=riverW(u)/2+3,y=riverY(u);pos.push(x-w,y,-u,x,y,-u,x+w,y,-u);uv.push(0,u/30,0.5,u/30,1,u/30);ed.push(1,0,1);if(n)idx.push(n*3-3,n*3-2,n*3,n*3-2,n*3+1,n*3,n*3-2,n*3-1,n*3+1,n*3-1,n*3+2,n*3+1);n++}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('edge',new T.Float32BufferAttribute(ed,1));g.setIndex(idx);g.computeVertexNormals();
 const tex=SURF?null:KIT.canvasTex(128,256,(x,w,h)=>{x.fillStyle='#2f86c9';x.fillRect(0,0,w,h);for(let i=0;i<60;i++){x.strokeStyle=`rgba(230,246,255,${0.08+Math.random()*0.25})`;x.lineWidth=1+Math.random()*2;
  const y=Math.random()*h,xx=Math.random()*w;x.beginPath();x.moveTo(xx-12,y);x.quadraticCurveTo(xx,y-4,xx+12,y);x.stroke()}},{repeatX:1,repeatY:1});
 waterMat=SURF?KIT.D.water(new T.MeshStandardMaterial({color:0xffffff,roughness:0.05,metalness:0.1,transparent:true,opacity:0.94,envMapIntensity:1.3}),{normal:SURF.water,scale:0.05,deep:TM.river.deep,shallow:TM.river.color})
  :new T.MeshStandardMaterial({color:0xffffff,map:tex,roughness:0.12,metalness:0.25,transparent:true,opacity:0.93});
 const m=new T.Mesh(g,waterMat);m.receiveShadow=true;scene.add(m)}

/* ---------- the path: a paved ribbon, with stone bridges where it crosses the river ---------- */
function buildPath(){const C=TM.path,pos=[],uv=[],idx=[];let n=0;const half=2.4;
 const tex=KIT.canvasTex(128,256,(x,w,h)=>{x.fillStyle=C.color;x.fillRect(0,0,w,h);x.strokeStyle='rgba(120,80,30,.35)';x.lineWidth=2;
  for(let r=0;r<8;r++){const y=r*h/8;x.beginPath();x.moveTo(0,y);x.lineTo(w,y);x.stroke();for(let c=0;c<3;c++){const xx=((c+(r%2)*0.5)/3)*w;x.beginPath();x.moveTo(xx,y);x.lineTo(xx,y+h/8);x.stroke()}}
  x.fillStyle=C.edge;x.fillRect(0,0,10,h);x.fillRect(w-10,0,10,h)},{repeatX:1,repeatY:1});
 const span=[];
 for(let L=0;L<=levelL(NL+3);L+=1.2){const p=atL(L),q=atL(L+0.6),dx=q.x-p.x,du=q.u-p.u,len=Math.hypot(dx,du)||1,nx=-du/len,nu=dx/len;
  const y=pathY(p.u)+0.18,w=riverW(p.u)/2,dr=Math.abs(p.x-riverX(p.u));
  pos.push(p.x+nx*half,y,-(p.u+nu*half),p.x-nx*half,y,-(p.u-nu*half));uv.push(0,L/8,1,L/8);if(n)idx.push(n*2-2,n*2-1,n*2,n*2-1,n*2+1,n*2);n++;
  if(dr<w+3)span.push({x:p.x,u:p.u,y,rot:Math.atan2(dx,-du)})}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
 const m=new T.Mesh(g,new T.MeshStandardMaterial({map:tex,roughness:0.85,polygonOffset:true,polygonOffsetFactor:-2}));m.receiveShadow=true;scene.add(m);
 // bridges: a deck with low walls every step of the crossing, and piers down into the water
 const md=TM.models(KIT);M3.models=md;
 const deck=inst(md.bridge,Math.max(1,span.length),true),pier=inst(md.pier,Math.max(1,Math.ceil(span.length/4)),true);
 span.forEach((s,i)=>{put(deck,i,s.x,s.y-0.45,-s.u,s.rot,1);if(i%4==0){const h=s.y-riverY(s.u)+2;put(pier,i/4,s.x,s.y-0.9-h/2,-s.u,s.rot,1,[1,h,1])}});
 deck.count=span.length;pier.count=Math.ceil(span.length/4)}

/* ---------- instancing helpers ---------- */
const _m=new T.Matrix4(),_q=new T.Quaternion(),_e=new T.Euler(),_v=new T.Vector3(),_s=new T.Vector3();
function inst(model,cap,shadow){const m=new T.InstancedMesh(model.geo,model.mats.length==1?model.mats[0]:model.mats,cap);m.userData.cs=!!shadow;m.castShadow=!!shadow&&tier>0;m.receiveShadow=true;m.count=0;scene.add(m);return m}
function put(m,i,x,y,z,ry,s=1,sv){_q.setFromEuler(_e.set(0,ry||0,0));m.setMatrixAt(i,_m.compose(_v.set(x,y,z),_q,sv?_s.set(sv[0]*s,sv[1]*s,sv[2]*s):_s.set(s,s,s)));m.instanceMatrix.needsUpdate=true}

/* ---------- level markers and the token ---------- */
function markerPos(i){const p=atL(levelL(i));return new T.Vector3(p.x,pathY(p.u)+0.1,-p.u)}
// how far to the side of a level stop to put something, so that it stands on dry ground and not on the trail
function sideFor(i,side){const q=markerPos(i),d=dirAt(i)+Math.PI/2;
 for(const pass of[0,1])for(const k of[1,-1,1.5,-1.5,2.2,-2.2,3,-3,4,-4]){const sd=side*k,x=q.x+Math.sin(d)*sd,u=-(q.z+Math.cos(d)*sd);
  if(Math.abs(x-riverX(u))>riverW(u)/2+4&&(pass||pathD(x,u)>Math.min(Math.abs(side)*0.75,6)))return sd}   // second try: any dry ground
 return side}
// a dry spot near a level stop, off the trail: to the side first, then all around it
function spotNear(i,side){const q=markerPos(i),d0=dirAt(i)+Math.PI/2,base=side<0?d0+Math.PI:d0,r0=Math.abs(side);
 for(const pass of[0,1])for(const rk of[1,1.5,2.2,3])for(const da of[0,0.5,-0.5,1,-1,Math.PI,Math.PI+0.5,Math.PI-0.5,1.57,-1.57]){const a=base+da,r=r0*rk,x=q.x+Math.sin(a)*r,z=q.z+Math.cos(a)*r,u=-z;
  if(Math.abs(x-riverX(u))>riverW(u)/2+4&&(pass||pathD(x,u)>Math.min(r0*0.75,6)))return[x,z]}
 return[q.x+Math.sin(base)*r0,q.z+Math.cos(base)*r0]}
M3.markerPos=markerPos;
function dirAt(i){const a=atL(levelL(i)-1),b=atL(levelL(i)+1);return Math.atan2(b.x-a.x,-(b.u-a.u))}
function buildMarkers(){const md=M3.models;markers=inst(md.markerBase,NL,true);caps=inst(md.markerCap,NL,true);
 caps.setColorAt(0,new T.Color());
 for(let i=0;i<NL;i++){const p=markerPos(i);put(markers,i,p.x,p.y,p.z,0);put(caps,i,p.x,p.y,p.z,0)}
 beam=new T.Mesh(new T.CylinderGeometry(1.3,1.6,14,24,1,true),new T.MeshBasicMaterial({color:TM.markers.glow,transparent:true,opacity:0.25,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,toneMapped:false}));
 scene.add(beam);
 // the village on its hill, and the gates between chapters
 const v=M3.villageSpot=VC?new T.Vector3(VC.x,VC.y,-VC.u):(()=>{const p=markerPos(3),side=riverX(-p.z)>p.x?1:-1,x=p.x+side*30,u=-p.z;return new T.Vector3(x,groundH(x,u)-1.5,p.z)})();
 if(!VC){const vil=inst(md.village,1,true);put(vil,0,v.x,v.y,v.z,0.3);vil.count=1}
 const fin=md[TM.finale||'finale'];if(fin){const L=levelL(NL+3),p=atL(L),q=atL(L-2),gt=inst(fin,1,true);put(gt,0,p.x,pathY(p.u)-0.5,-p.u,Math.atan2(p.x-q.x,-(p.u-q.u)),1);gt.count=1}
 const gate=inst(md.gate,AREAS,true);for(let a=0;a<AREAS;a++){const L=levelL(a*PER+PER-0.5),p=atL(L),y=pathY(p.u);const b=atL(L+1),q=atL(L-1);
  put(gate,a,p.x,y,-p.u,Math.atan2(b.x-q.x,-(b.u-q.u)),a==AREAS-1?2:1)}gate.count=AREAS}
function buildToken(){
 // a living companion if the theme has one (THEME_CAT), or else the plain carved piece
 if(window.THEME_CAT&&window.Sculpt3D&&KIT){token=THEME_CAT.build(KIT,{low:true});token.scale.setScalar(2.7);token.traverse(o=>{if(o.isMesh)o.castShadow=o.castShadow&&tier>0});scene.add(token);return}
 token=new T.Mesh(M3.models.token.geo,M3.models.token.mats);token.scale.setScalar(1.7);token.castShadow=tier>0;scene.add(token)}
// a living companion sits on the ground beside the marker, on the near side, where its level number can't hide it
function tokenSpot(i){const p=markerPos(i);if(!token.userData.anim){p.y+=2.4;return p}
 for(const[dx,dz]of[[-3.4,4.2],[3.4,4.2],[-4.6,1.5],[4.6,1.5],[0,5]]){const x=p.x+dx,z=p.z+dz,y=groundH(x,-z);if(y>riverY(-z)+0.35&&y>p.y-2.5)return new T.Vector3(x,y,z)}
 p.y+=2.4;return p}
function placeToken(i,lift=0,dir){const p=tokenSpot(Math.round(i));token.position.set(p.x,p.y+lift,p.z);if(!token.userData.anim||dir!=null)token.rotation.y=dir!=null?dir:dirAt(Math.round(i))+Math.PI}

/* ---------- terrain, built a chapter at a time as the player reaches it ---------- */
function buildArea(a){const r=rng(a*97+13),md=M3.models,u0=UB[a]-20,u1=UB[a+1]+20,step=tier?3:4,xs=-240,xe=240;
 const nx=Math.round((xe-xs)/step)+1,nu=Math.round((u1-u0)/step)+1,pos=new Float32Array(nx*nu*3),col=new Float32Array(nx*nu*3),spl=new Float32Array(nx*nu*4),idx=[];
 const c=new T.Color(),tmp=new T.Color();
 for(let j=0;j<nu;j++){const u=u0+j*step,rg=regAt(u),G=rg.a?null:rg.ground,py=pathY(u),ry=riverY(u),rx=riverX(u),w=rg.riverW/2,so=soilOf(rg);
  for(let i=0;i<nx;i++){const x=xs+i*step,h=groundH(x,u),k=(j*nx+i)*3;pos[k]=x;pos[k+1]=h;pos[k+2]=-u;
   const gc=G||blendGround(rg),dr=Math.abs(x-rx),sl=Math.abs(groundH(x+1.5,u)-groundH(x-1.5,u))/3+Math.abs(groundH(x,u+1.5)-groundH(x,u-1.5))/3;
   c.set(gc.mid);if(h-py>18)c.lerp(tmp.set(gc.high),sstep(18,45,h-py));if(sl>0.55)c.lerp(tmp.set(gc.rock),sstep(0.55,1.2,sl));
   if(h<ry+1.6)c.set(gc.bank);else if(dr<w+30)c.lerp(tmp.set(gc.low),1-sstep(w+4,w+30,dr));
   const n=0.92+0.16*vnoise(x*0.2,u*0.2);col[k]=c.r*n;col[k+1]=c.g*n;col[k+2]=c.b*n;
   // which ground layers show here: grass, sand, rock, mud
   const W=_w.set(so.grass,Math.max(0,1-so.grass-so.rocky),so.rocky,0);
   if(h-py>18)W.lerp(_w2.set(0,0.6,0.4,0),sstep(18,45,h-py));
   if(dr<w+30)W.lerp(_w2.set(so.lowGrass,1-so.lowGrass,0,0.12),1-sstep(w+4,w+30,dr));
   if(VC&&Math.hypot(x-VC.x,u-VC.u)<VC.R+10)W.lerp(_w2.set(0.3,0.7,0,0),0.8);
   if(sl>0.5)W.lerp(_w2.set(0,0,1,0),sstep(0.5,1.1,sl));
   if(h<ry+1.6)W.set(0.1,0.1,0,0.8);
   const q=(j*nx+i)*4;spl[q]=W.x;spl[q+1]=W.y;spl[q+2]=W.z;spl[q+3]=W.w}}
 for(let j=0;j<nu-1;j++)for(let i=0;i<nx-1;i++){const a0=j*nx+i;idx.push(a0,a0+1,a0+nx,a0+1,a0+nx+1,a0+nx)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('color',new T.BufferAttribute(col,3));g.setAttribute('splat',new T.BufferAttribute(spl,4));g.setIndex(idx);g.computeVertexNormals();
 const m=new T.Mesh(g,groundMat());m.receiveShadow=true;scene.add(m);terrain[a]=m;
 // what stands in this chapter
 const S=REG[AR[a]].scenery,vs=M3.villageSpot,list=[];
 const okAt=(x,u,minPath,ok2)=>{const dp=pathD(x,u),dr=Math.abs(x-riverX(u)),w=riverW(u)/2;if(dp<minPath||dr<w+2&&!ok2)return false;
  if(VC?((x-riverX(u))*VC.side>0&&Math.hypot(x-vs.x,-u-vs.z)<VC.R+12):Math.hypot(x-vs.x,-u-vs.z)<24)return false;return true};
 // how each kind of scenery is placed comes from the theme (THEME_MAP.placement); anything not listed goes anywhere
 const PL=TM.placement||{},kindOf=k=>PL[k]||'anywhere',TALL=TM.tall||{},SWAY=TM.sway||[];
 for(const k in S){const kind=kindOf(k);let n=S[k];if(tier==0&&kind!=='far')n=Math.ceil(n*0.5);
  for(let t=0;t<n*6&&n>0;t++){const u=lerp(UB[a],UB[a+1],r()),side=r()<0.5?-1:1;let x,ry=r()*6.28,s=0.8+r()*0.5,y;
   if(kind=='reeds'){x=riverX(u)+side*(riverW(u)/2+0.5+r()*4);if(pathD(x,u)<8)continue}
   else if(kind=='boat'){x=riverX(u)+(r()-0.5)*riverW(u)*0.4;boats.push({u,off:x-riverX(u),sp:side*(1.5+r()*1.5),ph:r()*6});n--;continue}
   else if(kind=='riverside'){x=r()<0.6?riverX(u)+side*(riverW(u)/2+4+r()*30):-200+r()*400;if(!okAt(x,u,9))continue}
   else if(kind=='far'){x=pathX(u)+side*(80+r()*90);if(!okAt(x,u,70))continue;s=0.7+r()*0.6;ry=0}
   else if(kind=='roadside'||kind=='roadsideNear'){x=pathX(u)+side*(kind=='roadsideNear'?8:12+r()*8);if(!okAt(x,u,7))continue;ry=side>0?-Math.PI/2:Math.PI/2;s=kind=='roadsideNear'?1.1:1}
   else if(kind=='lamp'){const i=Math.floor(r()*PER)+a*PER,p=markerPos(i);x=p.x+side*4.2;const uu=-p.z;y=pathY(uu);list.push([k,x,y,p.z,0,1]);n--;continue}
   else if(kind=='mist'){x=pathX(u)+side*(90+r()*80);y=groundH(x,u)+6+r()*10;list.push([k,x,y,-u,0,30+r()*30]);n--;continue}
   else if(kind=='offroad'){x=pathX(u)+side*(26+r()*30);if(!okAt(x,u,20))continue}
   else if(kind=='boulder'){x=pathX(u)+side*(16+r()*110);if(!okAt(x,u,14))continue;s=2.2+r()*3.5;y=groundH(x,u)-s*0.25;list.push([k,x,y,-u,ry,s]);n--;continue}
   else if(kind=='nearPath'){x=r()<0.55?pathX(u)+side*(3.6+r()*22):-200+r()*400;if(!okAt(x,u,3.4))continue;s=0.7+r()*0.7}
   else{x=-220+r()*440;if(!okAt(x,u,kind=='settlement'?12:8))continue}
   y=groundH(x,u);list.push([k,x,y,-u,ry,s]);n--}}
 for(const [k,x,y,z,ry,s] of list){if(kindOf(k)=='mist'){addMist(x,y,z,s);continue}
  // tall things in two parts (a trunk, and a crown that sways)
  const tl=TALL[k];if(tl){addInst(tl.base,x,y,z,ry,s);addInst(tl.top,x,y+tl.h*s,z,ry,s,true);continue}
  addInst(k,x,y,z,ry,s,SWAY.includes(k))}
 // scenery is added area by area, so each set's bounds must grow with it or the newer pieces get culled from view
 for(const k in instTypes){const m=instTypes[k].m;m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere();m.computeBoundingBox&&m.computeBoundingBox()}}
const _w=new T.Vector4(),_w2=new T.Vector4(),NOSOIL={grass:0.3,rocky:0.1,lowGrass:0.6};
function soilOf(rg){if(!rg.a)return rg.soil||NOSOIL;const A=rg.a.soil||NOSOIL,B=rg.b.soil||NOSOIL,o={};for(const k in A)o[k]=lerp(A[k],B[k],rg.t);return o}
function groundMat(){if(terrainMat)return terrainMat;terrainMat=new T.MeshStandardMaterial({vertexColors:true,roughness:0.95});
 if(SURF){const sh=TM.terrainShade||{};KIT.D.terrain(terrainMat,{tex:SURF.terrain,cloud:SURF.cloud,scale:sh.scale,lo:sh.lo,hi:sh.hi,bump:sh.bump,clouds:sh.clouds})}
 return terrainMat}
function blendGround(rg){const A=rg.a.ground,B=rg.b.ground,o={};for(const k in A)o[k]=_c1.set(A[k]).lerp(_c2.set(B[k]),rg.t).getHex();return o}
function addInst(k,x,y,z,ry,s,sway){const md=M3.models[k];if(!md)return;let t=instTypes[k];
 const small=(TM.small||[]).includes(k),cap=small?2600:600;
 if(!t){t=instTypes[k]={m:inst(md,cap,!(TM.noShadow||[]).includes(k)),n:0,cap};if(sway)makeSway(t.m);if(window.Quality3D&&small)t.m.visible=Quality3D.f().grass}
 if(t.n>=t.cap)return;put(t.m,t.n,x,y,z,ry,s);t.n++;t.m.count=t.n}
// tree crowns and grass move in the wind: a small change to the shader bends them by height and place
function makeSway(m){const ms=Array.isArray(m.material)?m.material:[m.material];ms.forEach(mt=>{if(mt.userData.sway)return;mt.userData.sway=1;const prev=mt.onBeforeCompile;const pk=mt.customProgramCacheKey.bind(mt);mt.customProgramCacheKey=()=>pk()+'sway';mt.onBeforeCompile=(sh,r)=>{if(prev)prev(sh,r);sh.uniforms.uTime=timeU;
 sh.vertexShader='uniform float uTime;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\nvec4 ip=instanceMatrix[3];\n#else\nvec4 ip=vec4(0.);\n#endif\nfloat sw=sin(uTime*1.4+ip.x*0.13+ip.z*0.09)*0.18+sin(uTime*2.3+ip.z*0.2)*0.06;transformed.x+=sw*(1.0+transformed.y*0.25)*max(0.,length(transformed.xz))*0.25;transformed.z+=sw*0.5*max(0.,length(transformed.xz))*0.2;')};mt.needsUpdate=true})}

/* ---------- life: clouds, mist, birds, boats, twinkles over finished levels ---------- */
let cloudTex,starTex;
function softTex(){return KIT.canvasTex(128,128,(x,w)=>{for(let i=0;i<9;i++){const cx=w*(0.25+Math.random()*0.5),cy=w*(0.35+Math.random()*0.3),r=w*(0.15+Math.random()*0.2),g=x.createRadialGradient(cx,cy,0,cx,cy,r);
 g.addColorStop(0,'rgba(255,255,255,.9)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,w,w)}})}
function buildLife(){cloudTex=softTex();starTex=KIT.canvasTex(64,64,(x,w)=>{const g=x.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);g.addColorStop(0,'#fff');g.addColorStop(.2,'rgba(255,240,180,.8)');g.addColorStop(1,'rgba(255,220,120,0)');x.fillStyle=g;x.fillRect(0,0,w,w)});
 for(let i=0;i<(tier?22:10);i++){const s=new T.Sprite(new T.SpriteMaterial({map:cloudTex,transparent:true,opacity:0.85,depthWrite:false}));const k=40+Math.random()*60;s.scale.set(k*1.8,k,1);
  s.userData={x:(Math.random()-0.5)*500,du:Math.random()*700-150,h:125+Math.random()*50,sp:2+Math.random()*3};scene.add(s);clouds.push(s)}
 const bm=M3.models.bird;const bi=inst(bm,12,false);bi.count=12;for(let i=0;i<12;i++)birds.push({r:20+Math.random()*30,ph:Math.random()*6.28,sp:0.25+Math.random()*0.2,h:18+Math.random()*12,o:(Math.random()-0.5)*40});birds.m=bi;
 const bo=inst(M3.models.boat,40,true);boats.m=bo;
 for(let i=0;i<8;i++){const s=new T.Sprite(new T.SpriteMaterial({map:starTex,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false}));s.visible=false;scene.add(s);sparks.push(s)}
 fogBank=new T.Group();for(let i=0;i<40;i++){const s=new T.Sprite(new T.SpriteMaterial({map:cloudTex,transparent:true,opacity:0.95,depthWrite:false,fog:false,color:0xf6f0e6}));
  const k=70+Math.random()*70;s.scale.set(k*1.6,k,1);s.position.set((Math.random()-0.5)*480,Math.random()*40-5,-Math.random()*120);fogBank.add(s)}scene.add(fogBank)}
function addMist(x,y,z,s){const m=new T.Sprite(new T.SpriteMaterial({map:cloudTex,transparent:true,opacity:0.35,depthWrite:false,color:0xd8dcff}));m.scale.set(s*2.2,s*0.7,1);m.position.set(x,y,z);m.userData.mist=1;scene.add(m)}

/* ---------- progress: which chapters exist, marker colours, the cloud bank over what is not reached yet ---------- */
M3.setProgress=function(p){unlocked=Math.max(1,Math.min(NL,p.unlocked));best=p.best||[];front=Math.floor((unlocked-1)/PER);
 const upto=Math.min(AREAS-1,front+1);if(built<0){built=0;buildArea(0)}want=upto;
 const C=TM.markers,cc=new T.Color(),last=Math.min(NL-1,(front+2)*PER-1);
 for(let i=0;i<NL;i++){const done=!!best[i],cur=i==unlocked-1,lock=i>=unlocked;
  cc.set(cur?C.glow:done?C.capDone:lock?C.capLocked:C.cap);caps.setColorAt(i,cc);markers.setColorAt(i,cc.set(lock?C.locked:C.stone))}
 markers.count=caps.count=last+1;caps.instanceColor.needsUpdate=true;markers.instanceColor.needsUpdate=true;
 const bp=atL(levelL(Math.min(NL,(front+2)*PER)-0.5));fogBank.position.set(bp.x,pathY(bp.u),-bp.u-40);fogBank.visible=front<AREAS-2;
 csMax=Math.min(NL-1,(front+1)*PER+PER-1);const cp=markerPos(unlocked-1);beam.position.set(cp.x,cp.y+7,cp.z);
 boats.m.count=Math.min(40,boats.length);kick()};

/* ---------- page elements pinned to 3D spots ---------- */
// items: {html, level, side, up} or {html, at:'village'} or {html, pos:[x,y,z]}
M3.setOverlay=function(items){const root=opts.overlay;root.textContent='';overlayItems=items.map(it=>{const w=document.createElement('div');w.className='jo';w.innerHTML=it.html;root.appendChild(w);
 let p;if(it.at&&it.at.startsWith('foe:')&&foeObjs[it.at.slice(4)])p=foeObjs[it.at.slice(4)].tag;else if(it.at&&it.at.startsWith('prop:')&&propObjs[it.at.slice(5)])p=propObjs[it.at.slice(5)].tag;else if(it.at=='village'){p=M3.villageSpot.clone();if(VC){p.x=riverX(VC.u)-VC.side*riverW(VC.u)*0.55;p.y=riverY(VC.u)}p.y+=it.up||12}else if(it.pos)p=new T.Vector3(...it.pos);else{const q=markerPos(it.level),d=dirAt(it.level)+Math.PI/2;
  p=q.clone();p.x+=Math.sin(d)*(it.side||0);p.z+=Math.cos(d)*(it.side||0);p.y+=it.up!=null?it.up:3.4;if(it.side)p.y=groundH(p.x,-p.z)+(it.up!=null?it.up:2)}
 return{el:w,p,foe:it.at&&it.at.startsWith('foe:')?it.at.slice(4):'',shown:true,z:-1,clear:it.clear||0,lvl:it.level!=null&&!it.side&&!it.clear,dx:0,dy:0}});kick()};
/* ---------- monsters: built by the theme (window.THEME_FOES), they patrol beside the path near their level ---------- */
// list: [{id, level, side}]; side is how far from the path, + or -
const foeObjs={};let foeWait=0;
// making a monster takes a moment, so they arrive one at a time and the map never freezes
M3.setFoes=function(list){const TF=window.THEME_FOES;if(!TF||!scene)return false;clearTimeout(foeWait);let made=0;const keep=new Set(list.map(f=>f.id));
 for(const id in foeObjs)if(!keep.has(id)){const F=foeObjs[id];scene.remove(F.o);scene.remove(F.ring);scene.remove(F.glow);delete foeObjs[id]}
 for(const f of list){let F=foeObjs[f.id];
  if(!F&&made){foeWait=setTimeout(()=>M3.setFoes(list),90);break}
  if(!F){made=1;const o=TF.build(f.id,KIT);o.traverse(m=>{if(m.isMesh){m.userData.cs=m.castShadow;m.castShadow=tier>0&&m.castShadow;m.receiveShadow=true}});o.scale.setScalar(TF.scale||1.3);scene.add(o);
   // a glowing ring on the ground under each monster, so it stands out from the scenery
   const ring=new T.Mesh(new T.RingGeometry(0.75,1.0,40),new T.MeshBasicMaterial({color:TF.ring||0xff5a3a,transparent:true,opacity:0.55,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending}));
   ring.rotation.x=-Math.PI/2;const glow=new T.Mesh(new T.CircleGeometry(1,32),new T.MeshBasicMaterial({map:ringTex(),color:TF.ring||0xff5a3a,transparent:true,opacity:0.5,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending}));glow.rotation.x=-Math.PI/2;
   scene.add(ring);scene.add(glow);
   F=foeObjs[f.id]={o,ring,glow,ph:Math.random()*6.28,tag:new T.Vector3(),pace:(TF.pace||{})[f.id]??1,last:0};overlayItems.forEach(q=>{if(q.foe===f.id)q.p=F.tag})}
  F.level=f.level;F.side=sideFor(f.level,f.side||7)}
 placeFoes(0,performance.now()/1000);kick();return true};
function placeFoes(dt,t){for(const id in foeObjs){const F=foeObjs[id],o=F.o,taunt=(t+F.ph)%11<1.6;
  // its own walking clock stands still while it roars, so it carries on from where it stopped (no jump)
  if(F.wp==null)F.wp=F.ph*5;F.go=(F.go??1)+((taunt?0:1)-(F.go??1))*Math.min(1,dt*3);if(F.pace)F.wp+=dt*0.22*F.pace*F.go;
  const sv=F.pace?Math.sin(F.wp):0,L=levelL(F.level)+sv*6,p=atL(L),q=atL(L+0.5),dx=q.x-p.x,du=q.u-p.u,len=Math.hypot(dx,du)||1,nx=-du/len,nu=dx/len;
  const x=p.x+nx*F.side,u=p.u+nu*F.side,y=groundH(x,u);F.y=F.y==null||Math.abs(y-F.y)>4?y:F.y+(y-F.y)*Math.min(1,dt*6);o.position.set(x,F.y,-u);
  const vel=F.pace?Math.cos(F.wp)*F.go:0,dir=Math.cos(F.wp)>=0?1:-1;
  // walking: face along the path; standing: face the camera's side of the path. It turns at an unhurried, even speed
  const ry=F.pace&&!taunt?Math.atan2(dx*dir,-du*dir):Math.atan2(cam.position.x-x,cam.position.z+u);
  let d=ry-o.rotation.y;d=Math.atan2(Math.sin(d),Math.cos(d));const turn=clamp(d*3,-1.7,1.7);o.rotation.y+=turn*dt;
  if(o.userData.anim)o.userData.anim(t,taunt?'taunt':'walk',F.pace?Math.min(1,Math.max(Math.abs(vel)*1.6,Math.abs(turn)*0.45)):0);
  const gy=o.position.y+0.12,rs=(o.userData.foot||1.6)*o.scale.x,pl=1+Math.sin(t*3+F.ph)*0.08+(taunt?0.25:0);
  F.ring.position.set(x,gy,-u);F.ring.scale.setScalar(rs*pl);F.ring.material.opacity=taunt?0.85:0.5;F.glow.position.set(x,gy-0.02,-u);F.glow.scale.setScalar(rs*1.25*pl);
  F.tag.set(x,o.position.y+(o.userData.top||2.5)*o.scale.y+0.8,-u)}}
let _ringTex=null;function ringTex(){return _ringTex||(_ringTex=KIT.canvasTex(128,128,(x,w)=>{const g=x.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);g.addColorStop(0,'rgba(255,255,255,.55)');g.addColorStop(.6,'rgba(255,255,255,.25)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,w,w)}))}

/* ---------- props: things on the map the player can tap, built by the theme (THEME_MAP.props[kind](kit, state)) ----------
   list: [{id, kind, level, side, state}]. A prop whose state is 'ready' bobs gently in a golden glow with sparkles;
   one that leaves the list pops up and fades away (collected). */
const propObjs={};let sparkTex=null;
M3.setProps=function(list){const TP=TM.props;if(!TP||!scene)return false;const keep=new Set(list.map(p=>p.id));
 for(const id in propObjs)if(!keep.has(id)&&!propObjs[id].going){propObjs[id].going=performance.now()/1000}
 for(const it of list){let P=propObjs[it.id];if(P&&(P.state!==it.state||P.going)){scene.remove(P.g);delete propObjs[it.id];P=null}
  if(!P&&TP[it.kind]){const o=TP[it.kind](KIT,it.state);o.traverse(m=>{if(m.isMesh){m.userData.cs=true;m.castShadow=tier>0;m.receiveShadow=true}});
   const g=new T.Group();g.add(o);o.scale.setScalar(TP.scale||1);
   if(it.state==='ready'){sparkTex=sparkTex||KIT.canvasTex(64,64,(x,w)=>{const gr=x.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);gr.addColorStop(0,'#fff');gr.addColorStop(.25,'rgba(255,225,140,.85)');gr.addColorStop(1,'rgba(255,200,80,0)');x.fillStyle=gr;x.fillRect(0,0,w,w)});
    const sm=()=>new T.SpriteMaterial({map:sparkTex,color:0xffd36a,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});
    const halo=new T.Sprite(sm());halo.scale.set(7,7,1);halo.position.y=1.6;halo.material.opacity=0.5;g.add(halo);g.userData.halo=halo;g.userData.sparks=[];
    for(let k=0;k<6;k++){const s=new T.Sprite(sm());s.scale.setScalar(0.6);g.add(s);g.userData.sparks.push(s)}}
   scene.add(g);P=propObjs[it.id]={g,o,state:it.state,ph:Math.random()*6.28,tag:new T.Vector3()}}
  if(!P)continue;P.level=it.level;const [x,z]=spotNear(it.level,it.side||7);P.base=new T.Vector3(x,groundH(x,-z),z);P.g.position.copy(P.base);
  P.g.rotation.y=Math.atan2(cam.position.x-x,cam.position.z-z)*0.5+(it.face||0)}
 placeProps(0,performance.now()/1000);kick();return true};
function placeProps(dt,t){for(const id in propObjs){const P=propObjs[id],g=P.g,ud=g.userData;
  if(P.going){const k=Math.min(1,(t-P.going)/0.45);g.position.y=P.base.y+k*4;g.scale.setScalar(1+k*0.6);g.traverse(m=>{if(m.material){m.material.transparent=true;m.material.opacity=1-k}});
   if(k>=1){scene.remove(g);delete propObjs[id]}continue}
  if(ud.halo){const b=Math.sin(t*2.2+P.ph);P.o.position.y=0.35+b*0.25;P.o.rotation.y=Math.sin(t*0.8+P.ph)*0.25;ud.halo.material.opacity=0.38+b*0.12;
   ud.sparks.forEach((s,k)=>{const a=t*1.3+k*1.047+P.ph,h=(t*0.6+k/6)%1;s.position.set(Math.cos(a)*2.2,0.6+h*4,Math.sin(a)*2.2);s.material.opacity=Math.sin(h*Math.PI);s.scale.setScalar(0.35+0.4*Math.sin(h*Math.PI))})}
  if(P.o.userData.anim)P.o.userData.anim(t,P.state);
  P.tag.set(g.position.x,g.position.y+(P.o.userData.top||2.5)*(TM.props.scale||1)+0.4,g.position.z)}}
M3.propIds=()=>Object.keys(propObjs);
M3.foeKinds=()=>Object.keys(foeObjs);

const _pv=new T.Vector3();
let edgeR=0,edgeN=0;   // how much of the right-hand edge the round buttons cover
function pinOverlay(){const far=Math.min(scene.fog.far*0.8,260*zoom);if(!edgeR||++edgeN>60){edgeN=0;const b=opts.view.parentElement&&opts.view.parentElement.querySelector('.vzoom'),r=b&&b.getBoundingClientRect();edgeR=r&&r.width?Math.max(1,W-(r.left-opts.view.getBoundingClientRect().left)+8):1;for(const o of overlayItems)if(o.clear)o.w=0}   // names are measured again: they are shorter from afar
 let any=false;for(const o of overlayItems){_pv.copy(o.p).project(cam);const d=o.p.distanceTo(cam.position);
 if(o.hw==null&&o.el.firstElementChild)o.hw=o.el.firstElementChild.offsetWidth/2||null;   // half the sign's width, measured once it is on screen
 // a label is hidden once it reaches the buttons; signs that can step aside (clear) do that instead
 const vis=_pv.z<1&&d<far&&Math.abs(_pv.x)<1.15&&_pv.y<1.1&&_pv.y>-1.2&&(o.clear||(_pv.x+1)/2*W+(o.hw||0)*clamp(110/d,0.55,1.15)<W-edgeR);if(vis!==o.shown){o.el.style.display=vis?'':'none';o.shown=vis}if(!vis)continue;
 const x=(_pv.x+1)/2*W,y=(1-_pv.y)/2*H,k=clamp(110/d,0.55,1.15);o.sx=x;o.sy=y;o.k=k;
  if(o.foe&&(k<0.85)!==!!o.far){o.far=!o.far;o.w=null;o.el.classList.toggle('far',o.far)}   // a monster far off: only 'Fight!', its name would be too small to read
  if(o.clear==='edge'){const z=10000-Math.round(d*10);if(z!==o.z){o.el.style.zIndex=z;o.z=z}}if(o.clear){any=true;continue}o.el.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${k.toFixed(3)})`;
 const z=10000-Math.round(d*10);if(z!==o.z){o.el.style.zIndex=z;o.z=z}}
 if(any)clearSigns()}
// labels with clear:'edge' are only pushed back inside the screen (and off the buttons down the right), so none is cut off.
// signs (items with clear:1) step out of the way, on screen, of the level stones, the companion and the buttons down the right:
// up first, then sideways. If nowhere is free they fade out. They keep a free spot while it stays free, so they don't jump about
function boxOf(o){const c=o.el.firstElementChild;if(!c)return null;if(!o.w){o.w=c.offsetWidth;o.h=c.offsetHeight}const w=o.w*o.k,h=o.h*o.k;return[o.sx-w/2,o.sy-h,o.sx+w/2,o.sy]}
const SIGN_TRIES=[[0,0],[0,-40],[0,-80],[0,-120],[-90,-30],[90,-30],[-150,-60],[150,-60],[0,50],[0,-170],[-90,40],[90,40]];
function clearSigns(){const busy=[];for(const o of overlayItems)if(o.shown&&o.lvl){const b=boxOf(o);if(b)busy.push(b)}
 if(token){_pv.copy(token.position).project(cam);if(_pv.z<1){const x=(_pv.x+1)/2*W,y=(1-_pv.y)/2*H;busy.push([x-34,y-60,x+34,y+10])}}
 const right=W-(edgeR>1?edgeR:84),hit=(a,m)=>busy.some(b=>a[0]<b[2]+m&&a[2]>b[0]-m&&a[1]<b[3]+m&&a[3]>b[1]-m)||a[2]>right||a[0]<4||a[1]<4;
 for(const o of overlayItems){if(!o.clear||!o.shown)continue;const b=boxOf(o);if(!b)continue;const at=(dx,dy)=>[b[0]+dx,b[1]+dy,b[2]+dx,b[3]+dy];
  if(o.clear==='edge'){const e=b[2]>right?right-b[2]:b[0]<12?12-b[0]:0;o.el.style.transform=`translate(${(o.sx+e).toFixed(1)}px,${o.sy.toFixed(1)}px) scale(${o.k.toFixed(3)})`;continue}
  let pick=!hit(at(o.dx,o.dy),2)?[o.dx,o.dy]:null;
  // pushed in from a screen edge or the buttons, if that is all that is wrong
  if(!pick){const e=b[2]>right?right-b[2]:b[0]<4?4-b[0]:0;for(const[dx,dy]of SIGN_TRIES)if(!hit(at(dx+e,dy),6)){pick=[dx+e,dy];break}}
  const show=!!pick;if(pick){o.dx=pick[0];o.dy=pick[1]}if(o.fade!==!show){o.el.style.opacity=show?'':'0';o.fade=!show}
  o.el.style.transform=`translate(${(o.sx+o.dx).toFixed(1)}px,${(o.sy+o.dy).toFixed(1)}px) scale(${o.k.toFixed(3)})`;if(o.z!==9e3){o.el.style.zIndex=9000;o.z=9e3}}}

/* ---------- camera: follows the path, rises and tilts with it ---------- */
const SMX=[];{for(let i=0;i<PS.length;i++){let s=0,n=0;for(let j=Math.max(0,i-80);j<Math.min(PS.length,i+80);j+=4){s+=PS[j].x;n++}SMX.push(s/n)}}
function smoothX(L){let lo=0,hi=PS.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(PS[m].L<L)lo=m;else hi=m}return SMX[lo]}
const _t=new T.Vector3(),_cp=new T.Vector3();
function placeCamera(){const L=levelL(cs),p=atL(L),py=pathY(p.u),ahead=atL(L+40),slope=clamp((pathY(ahead.u)-py)/40,-0.6,0.6);
 const cx=lerp(p.x,smoothX(L),0.3)+lat*25,dist=100*zoom,pitch=0.43+slope*0.35;
 _t.set(lerp(p.x,cx,0.5),py+2,-p.u-26*zoom);_cp.set(cx,py+2+dist*Math.sin(pitch),-p.u+dist*Math.cos(pitch));
 cam.position.copy(_cp);cam.lookAt(_t);sky.position.copy(cam.position);
 // light and air of the region in view
 const rg=regAt(p.u),A=rg.a||rg,B=rg.b||rg,t=rg.a?rg.t:0;
 const mix=(a,b)=>_c1.set(a).lerp(_c2.set(b),t);
 sky.material.uniforms.top.value.copy(mix(A.sky[0],B.sky[0]));sky.material.uniforms.hor.value.copy(mix(A.sky[1],B.sky[1]));
 scene.fog.color.copy(mix(A.fog[0],B.fog[0]));scene.fog.near=lerp(A.fog[1],B.fog[1],t)*zoom;scene.fog.far=lerp(A.fog[2],B.fog[2],t)*Math.max(1,zoom);
 sun.color.copy(mix(A.sun[0],B.sun[0]));sun.intensity=lerp(A.sun[1],B.sun[1],t);hemi.color.copy(mix(A.hemi[0],B.hemi[0]));hemi.groundColor.copy(mix(A.hemi[1],B.hemi[1]));hemi.intensity=lerp(A.hemi[2],B.hemi[2],t);
 const sd=A.sun[2].map((v,i)=>lerp(v,B.sun[2][i],t));sun.target.position.copy(_t);sun.position.set(_t.x+sd[0]*200,_t.y+sd[1]*200,_t.z+sd[2]*200);
 const a=clamp(areaOfU(p.u+30),0,AREAS-1);if(a!==areaShown){areaShown=a;opts.onArea&&opts.onArea(a,REG[AR[a]])}}
M3.areaInView=()=>areaShown;
M3.ctx=()=>({T,R,scene,cam,sun,hemi,sky,KIT,tier,timeU,groundH,riverX,riverY,riverW,VC,inst,put,kick,opts,placeCamera,target:_t,setOverlayPin:pinOverlay});
/* ---------- quality: follow the shared setting (engine/quality3d.js) ---------- */
function applyTier(n,QY){const f=QY.f(),was=R.shadowMap.enabled;tier=n;
 R.shadowMap.enabled=f.shadows;sun.castShadow=f.shadows;if(f.shadows){sun.shadow.mapSize.set(f.shadowSize,f.shadowSize);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}}
 R.shadowMap.needsUpdate=true; // shadows are only drawn when asked; without this, changing level mid-game gave hundreds of drawing errors
 scene.traverse(o=>{if(o.isMesh&&o.userData.cs!=null)o.castShadow=f.shadows&&o.userData.cs});
 if(was!==f.shadows)scene.traverse(o=>{if(o.material)[].concat(o.material).forEach(m=>m.needsUpdate=true)});
 for(const k of TM.small||[])if(instTypes[k])instTypes[k].m.visible=f.grass;
 clouds.forEach((c,i)=>c.visible=i<f.clouds);sparks.forEach(s=>{if(!f.grass)s.visible=false});
 if(KIT&&KIT.D)KIT.D.setLow(f.lightGround);
 W=0;resize();if(M3.village&&M3.village.quality)M3.village.quality(f);kick()}
M3.debug=()=>({R,scene,cam,sun,tier,clouds,fogBank,setTier:n=>{tier=n;resize()}});
M3.regionName=a=>REG[AR[a]].name;M3.regionTime=a=>REG[AR[a]].time;

function easeTo(target,ms,zTarget,latT){cancelAnimationFrame(flying);const s0=cs,z0=zoom,z1=zTarget||zoom,l0=lat,l1=latT==null?lat:latT;target=clamp(target,0,csMax);
 if(!ms){cs=target;zoom=z1;lat=l1;kick();return Promise.resolve()}
 return new Promise(res=>{const t0=performance.now(),f=t=>{const k=Math.min(1,(t-t0)/ms),e=k<0.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;cs=lerp(s0,target,e);zoom=lerp(z0,z1,e);lat=lerp(l0,l1,e);kick();if(k<1)flying=requestAnimationFrame(f);else{flying=0;res()}};flying=requestAnimationFrame(f)})}
// bring level i into the middle of the view
function latFor(i){const s=clamp(i-2,0,csMax),L=levelL(s),p=atL(L),base=lerp(p.x,smoothX(L),0.3);return clamp((markerPos(i).x-base)/25*0.85,-1,1)}
M3.flyTo=(i,ms=1200)=>easeTo(i-2,ms,null,latFor(i));
M3.zoomBy=k=>{zoom=clamp(zoom/k,0.55,1.8);kick()};
M3.token=i=>{tokenAt=i;placeToken(i)};
// hop from marker to marker along the path, up and down the hills
M3.hop=async function(from,to,onStep){hopping=true;for(let i=from;i<to;i++){const a=tokenSpot(i),b=tokenSpot(i+1),dir=token.userData.anim?Math.atan2(b.x-a.x,b.z-a.z):dirAt(i)+Math.PI,t0=performance.now(),ms=460;
  easeTo(i+1-2,ms,null,latFor(i+1));
  await new Promise(res=>{const f=t=>{const k=Math.min(1,(t-t0)/ms);token.position.lerpVectors(a,b,k);token.position.y+=Math.sin(Math.PI*k)*4;if(token.userData.anim){const cd=Math.atan2(cam.position.x-token.position.x,cam.position.z-token.position.z)-dir;let d=dir+Math.atan2(Math.sin(cd),Math.cos(cd))*0.5-token.rotation.y;token.rotation.y+=Math.atan2(Math.sin(d),Math.cos(d))*0.3}else token.rotation.y=dir;kick();if(k<1)requestAnimationFrame(f);else res()};requestAnimationFrame(f)});
  tokenAt=i+1;onStep&&onStep(i+1)}hopping=false;placeToken(to)};
// a stroll from one stop to the next: she steps onto the trail, follows its bends, and sits down at the new number
let walking=false,stride=0,hurry=false;M3.hurry=()=>{hurry=true};
let run=0,fright=0;
/* o.zip: something makes her jump: she shoots straight up with her fur on end, then bolts for the next stop, kicking up
   dust (o.dust(x, y, size) in screen points), and skids to a halt. o.on('fright' | 'bolt' | 'skid') is for the sounds */
M3.walk=async function(from,to,o={}){if(!token.userData.anim)return M3.hop(from,to);hopping=walking=true;hurry=false;run=0;fright=0;stride=0;
 const say=w=>o.on&&o.on(w),screen=p=>{const v=p.clone().project(cam),r=opts.view.getBoundingClientRect();return[r.left+(v.x+1)/2*r.width,r.top+(1-v.y)/2*r.height]},puff=n=>{if(o.dust){const[x,y]=screen(token.position);o.dust(x,y,n)}},
  span=(ms,fn)=>new Promise(res=>{const t0=performance.now(),f=t=>{const k=clamp((t-t0)/ms,0,1);fn(k);kick();if(k<1)requestAnimationFrame(f);else res()};requestAnimationFrame(f)});
 if(o.zip){const y=token.position.y;say('fright');await span(520,k=>{fright=Math.min(1,k*7);token.position.y=y+Math.sin(Math.PI*Math.min(1,k*1.25))*3.6});puff(10);await span(130,()=>{})}
 const ground=(x,u)=>pathD(x,u)<3.4?pathY(u)+0.12:Math.max(groundH(x,u),riverY(u)+0.3);
 for(let i=from;i<to;i++){const A=tokenSpot(i),B=tokenSpot(i+1),l0=levelL(i),l1=levelL(i+1),p0=atL(l0),p1=atL(l1),n=40,pts=[];
  for(let j=0;j<=n;j++){const k=j/n,p=atL(lerp(l0,l1,k)),q=Math.cos(Math.PI*k),o0=Math.max(0,q)**2,o1=Math.max(0,-q)**2,x=p.x+(A.x-p0.x)*o0+(B.x-p1.x)*o1,u=p.u+(-A.z-p0.u)*o0+(-B.z-p1.u)*o1-3.1*(1-o0-o1);pts.push(new T.Vector3(x,ground(x,u),-u))}
  pts[0].copy(A);pts[n].copy(B);const at=[0];for(let j=1;j<=n;j++)at.push(at[j-1]+pts[j].distanceTo(pts[j-1]));const len=at[n],ms=o.zip?clamp(len*34,420,950):Math.max(1700,len*135);easeTo(i+1-2,o.zip?ms+450:ms,null,latFor(i+1));if(o.zip){say('bolt');fright=0;run=1}let pf=0;
  await new Promise(res=>{let d=0,t1=performance.now();const t0=t1,f=t=>{const dt=Math.min(0.05,(t-t1)/1000);t1=t;const ease=o.zip?Math.min(1,0.4+(t-t0)/110):Math.min(1,0.35+(t-t0)/450,0.3+(len-d)/5);d=Math.min(len,d+dt*len/ms*1120*ease*(hurry?5:1));
    let j=1;while(j<n&&at[j]<d)j++;const k=(d-at[j-1])/(at[j]-at[j-1]||1),q=pts[Math.min(n,j+2)];token.position.lerpVectors(pts[j-1],pts[j],k);stride=d/(o.zip?7.5:3.5);if(o.zip&&t-pf>45){pf=t;puff(5)}
    const dx=q.x-token.position.x,dz=q.z-token.position.z;if(dx*dx+dz*dz>0.05){let a=Math.atan2(dx,dz)-token.rotation.y;token.rotation.y+=Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*(o.zip?16:7))}
    kick();if(d<len-0.01)requestAnimationFrame(f);else res()};requestAnimationFrame(f)});tokenAt=i+1}
 if(o.zip){run=0;say('skid');puff(16);const p=token.position.clone(),a=token.rotation.y;await span(420,k=>{const s=Math.sin(Math.PI*k);fright=s*.35;token.position.set(p.x+Math.sin(a)*s*1.5,p.y,p.z+Math.cos(a)*s*1.5);if(k<.5&&Math.random()<.3)puff(4)});fright=0}
 hopping=walking=false;placeToken(to)};
M3.catTop=()=>{const v=token.position.clone();v.y+=9.5;v.project(cam);const r=opts.view.getBoundingClientRect();return[(v.x+1)/2*r.width,(1-v.y)/2*r.height]};
M3.toScreen=function(i){const p=markerPos(i);p.y+=2.4;p.project(cam);const r=opts.view.getBoundingClientRect();return[r.left+(p.x+1)/2*r.width,r.top+(1-p.y)/2*r.height]};

/* ---------- boats the player can pick up: lift one off the river, carry it, and let it drop back with a splash.
   It never leaves the river: carried towards land, it stops at the bank. opts.onBoat('lift' | 'splash') is for the sounds ---------- */
let held=null,drops=[],rings=[],ghost=null;const inRiver=(x,z)=>{const u=clamp(-z,UB[0]+6,UB[built+1]-6),w=riverW(u)/2-3;return[clamp(x,riverX(u)-w,riverX(u)+w),-u]},_bq=new T.Quaternion(),_be=new T.Euler(0,0,0,'YXZ'),_ray=new T.Raycaster(),_pl=new T.Plane(),_hit=new T.Vector3(),_one=new T.Vector3(1,1,1);
const boatPut=(i,b)=>{if(b.mesh){b.mesh.position.set(b.x,b.y,b.z);b.mesh.rotation.set(b.rx||0,b.ry,b.rz||0,'YXZ');return}boats.m.setMatrixAt(i,_m.compose(_v.set(b.x,b.y,b.z),_bq.setFromEuler(_be.set(b.rx||0,b.ry,b.rz||0)),_one));boats.m.instanceMatrix.needsUpdate=true};
const aim=(x,y,h)=>{const r=opts.view.getBoundingClientRect();_ray.setFromCamera(new T.Vector2((x-r.left)/r.width*2-1,1-(y-r.top)/r.height*2),cam);_pl.set(new T.Vector3(0,1,0),-h);return _ray.ray.intersectPlane(_pl,_hit)};
/* the boatyard: boats laid up on trestles beside the village. A broken one is mended with three taps; a sound one can be
   carried to the river and dropped in, and sails off with the others. Let go over land, and it goes back on its trestles */
const yard=[];
// plots: where the village's buildings stand, [[x, z], ...]; the yard keeps clear of them
M3.buildYard=function(plots){const md=M3.models;if(yard.length||!VC||!md.boatDock||!md.boatWorn)return;
 const free=[];for(let du=-84;du<=84;du+=3)for(const off of[6.2,7.4]){const u=VC.u+du,x=riverX(u)+VC.side*(riverW(u)/2+off),y=groundH(x,u);if(y<riverY(u)+1.2||Math.abs(groundH(x,u+4)-groundH(x,u-4))>1.6)continue;
  const d=Math.min(...plots.map(([a,c])=>Math.hypot(a-x,c+u)));if(d>17.5)free.push({du,off,s:Math.abs(du)+off*2})}
 free.sort((a,b)=>a.s-b.s);const take=[];for(const f of free)if(take.length<3&&take.every(q=>Math.abs(q.du-f.du)>17))take.push(f);
 const mk=m=>{const o=new T.Mesh(m.geo,m.mats);o.userData.cs=true;o.castShadow=tier>0;o.receiveShadow=true;scene.add(o);return o};
 take.forEach(({du,off},i)=>{const kind=['worn','dock','worn'][i],turn=[.3,-.22,.15][i],u=VC.u+du,x=riverX(u)+VC.side*(riverW(u)/2+off),y=groundH(x,u),ry=Math.atan2(riverX(u+1)-riverX(u),-1)+turn,c=mk(md.cradle),b={yard:true,hits:kind==='worn'?3:0,x,y:y+0.75,z:-u,ry,rx:0,rz:0,spot:[x,y+0.75,-u,ry]};
  c.position.set(x,y,-u);c.rotation.y=ry;b.worn=mk(md.boatWorn);b.sound=mk(md.boatDock);b.mesh=kind==='worn'?b.worn:b.sound;b.worn.visible=kind==='worn';b.sound.visible=kind!=='worn';boatPut(0,b);yard.push(b)})};
// where they are and what they need, so that the page can put a little sign over each
M3.yard=()=>yard.filter(b=>!b.gone).map(b=>({pos:[b.spot[0],b.spot[1]+4.6,b.spot[2]],mend:b.hits}));
function knock(b){b.hits--;b.shake=1;water(b.x,b.y+1,b.z,9,0,0xc99a5c);if(b.hits<=0){b.worn.visible=false;b.sound.visible=true;b.mesh=b.sound;water(b.x,b.y+1.4,b.z,26,0,0xffe08a);opts.onBoat&&opts.onBoat('mended')}else opts.onBoat&&opts.onBoat('knock');kick()}
function boatUnder(x,y){const r=opts.view.getBoundingClientRect();let best=null,bd=1;const all=yard.filter(b=>!b.gone).concat(boats.slice(0,40));for(const b of all){if(b.x==null||b.st==='fall'||b.st==='back'||b.st==='sunk')continue;_pv.set(b.x,b.y+3,b.z);const far=_pv.distanceTo(cam.position);if(far>330)continue;_pv.project(cam);if(_pv.z>1)continue;
  const size=Math.max(24,r.height*5.2/(far*2*Math.tan(cam.fov*Math.PI/360))),d=Math.hypot(r.left+(_pv.x+1)/2*r.width-x,(r.top+(1-_pv.y)/2*r.height-y)*0.85)/size;if(d<bd){bd=d;best=b}}return best}
// take hold of the boat at a point of the screen, if there is one; from then on it follows that finger or the mouse
M3.grab=function(x,y,id){if(held||!boats.m||hopping)return false;const b=boatUnder(x,y);if(!b)return false;if(b.yard&&b.hits>0){knock(b);return true}held={b,id,px:x,py:y};b.st='held';b.vx=b.vz=0;if(!b.yard)water(b.x,riverY(-b.z),b.z,12,0.6);opts.onBoat&&opts.onBoat('lift');M3.nudge();kick();return true};
M3.holding=()=>!!held;
function letGo(){if(!held)return;const b=held.b;held=null;if(ghost)ghost.visible=false;const c=inRiver(b.x,b.z);if(b.yard&&Math.hypot(c[0]-b.x,c[1]-b.z)>2){b.st='back';b.k=0;b.from=[b.x,b.y,b.z,b.ry]}else{b.x=c[0];b.z=c[1];b.st='fall';b.vy=0}kick()}
function boatMove(b,i,dt,t){
 if(b.st==='held'){const h=riverY(-b.z)+6.5,p=aim(held.px,held.py,h+2.5);if(p){const k=1-Math.pow(0.0005,dt),ox=b.x,oz=b.z,far=Math.hypot(p.x-cam.position.x,p.z-cam.position.z);if(far<420){const[tx,tz]=b.yard?[p.x,p.z]:inRiver(p.x,p.z);b.x+=(tx-b.x)*k;b.z+=(tz-b.z)*k;if(!b.yard){const c=inRiver(b.x,b.z);b.x=c[0];b.z=c[1]}}
   b.vx+=((b.x-ox)/dt-b.vx)*Math.min(1,dt*9);b.vz+=((b.z-oz)/dt-b.vz)*Math.min(1,dt*9)}
  const w=inRiver(b.x,b.z),dry=Math.hypot(w[0]-b.x,w[1]-b.z)>2;b.y+=((dry?Math.max(h,groundH(b.x,-b.z)+5.5):h)-b.y)*Math.min(1,dt*7);
  // it swings behind the hand, and rocks a little as it hangs
  const c=Math.cos(b.ry),s=Math.sin(b.ry),side=b.vx*c-b.vz*s,fwd=b.vx*s+b.vz*c;b.rz=clamp(side*0.014,-0.55,0.55)+Math.sin(t*3.1)*0.05;b.rx=clamp(-fwd*0.012,-0.5,0.5)+Math.sin(t*2.3+1)*0.04;
  if(!b.yard&&Math.random()<dt*9)water(b.x+(Math.random()-0.5)*3,b.y,b.z+(Math.random()-0.5)*5,1,0);
  if(!ghost){ghost=new T.Mesh(new T.RingGeometry(0.72,1,40).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0xbfefff,transparent:true,opacity:0.6,depthWrite:false,toneMapped:false}));ghost.renderOrder=5;scene.add(ghost)}
  ghost.visible=!dry;ghost.position.set(b.x,riverY(-b.z)+0.3,b.z);ghost.scale.setScalar(3.6+Math.sin(t*5)*0.25);boatPut(i,b);M3.nudge();return}
 if(b.st==='fall'){const y0=riverY(-b.z)+0.1;b.vy-=42*dt;b.y+=b.vy*dt;b.rz*=1-Math.min(1,dt*5);b.rx*=1-Math.min(1,dt*5);M3.nudge();if(b.y<=y0){land(b,y0);if(b.gone)return}if(b.st==='sunk')return;boatPut(i,b);return}
 if(b.st==='back'){b.k=Math.min(1,b.k+dt/0.8);const k=b.k,e=k*k*(3-2*k),q=b.spot[3]-b.from[3];b.x=lerp(b.from[0],b.spot[0],e);b.z=lerp(b.from[2],b.spot[2],e);b.y=lerp(b.from[1],b.spot[1],k*k)+Math.sin(Math.PI*k)*3;b.rx*=0.9;b.rz*=0.9;if(k>=1){b.st='';b.rx=b.rz=0;b.shake=0.6;b.x=b.spot[0];b.y=b.spot[1];b.z=b.spot[2];opts.onBoat&&opts.onBoat('knock')}boatPut(i,b);M3.nudge()}}
function yardMove(dt,t){for(const b of yard){if(b.gone)continue;if(b.st){boatMove(b,0,dt,t);continue}if(b.shake>0){b.shake=Math.max(0,b.shake-dt*2.2);b.rz=Math.sin(t*38)*b.shake*0.09;b.y=b.spot[1]+Math.abs(Math.sin(t*19))*b.shake*0.12;boatPut(0,b);M3.nudge()}}}
function land(b,y0){const u=-b.z;
 if(b.yard){// launched: from now on it is a boat like the others, sail up and a man at the oar
  b.gone=true;b.sound.visible=b.worn.visible=false;const n={u,ph:Math.random()*6,sp:(Math.random()<0.5?-1:1)*2.2,ry:b.ry,home:u,extra:true};if(boats.length<40)boats.push(n);else boats[39]=n;boats.m.count=Math.min(40,boats.length);n.x=b.x;n.z=b.z;b.y=y0;water(b.x,y0+2,b.z,20,0,0xffe08a);land(n,y0);opts.onBoat&&opts.onBoat('launched');return}
 b.y=y0;b.st='';b.u=u;if(b.home!=null)b.home=u;b.off=clamp(b.x-riverX(u),-riverW(u)/2+2,riverW(u)/2-2);b.dunk=1;
 // right on top of another boat?
 const hit=boats.slice(0,40).find(o=>o!==b&&!o.st&&o.x!=null&&Math.hypot(o.x-b.x,(o.z-b.z)*.8)<5.6);if(hit&&!pieces.some(q=>q.l>0)){b.ry=b.ry||0;hit.ry=hit.ry||0;wreck(b,hit);return}
 water(b.x,y0,b.z,46,1);opts.onBoat&&opts.onBoat('splash')}
// drops thrown up from a point on the water, and rings that spread from it
function water(x,y,z,n,ring,col){if(!drops.length){const tx=KIT.canvasTex(32,32,(c,w)=>{const g=c.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);g.addColorStop(0,'#fff');g.addColorStop(.5,'rgba(220,244,255,.9)');g.addColorStop(1,'rgba(190,230,255,0)');c.fillStyle=g;c.fillRect(0,0,w,w)});
   for(let i=0;i<70;i++){const s=new T.Sprite(new T.SpriteMaterial({map:tx,transparent:true,depthWrite:false,toneMapped:false}));s.visible=false;scene.add(s);drops.push({s,l:0})}
   const rt=KIT.canvasTex(128,128,(c,w)=>{const g=c.createRadialGradient(w/2,w/2,w*.3,w/2,w/2,w/2);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.62,'rgba(255,255,255,.95)');g.addColorStop(.8,'rgba(255,255,255,.35)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,w,w)});
   for(let i=0;i<6;i++){const m=new T.Mesh(new T.PlaneGeometry(2,2).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:rt,transparent:true,depthWrite:false,toneMapped:false}));m.visible=false;scene.add(m);rings.push({m,l:0})}}
 for(let i=0;i<n;i++){const d=drops.find(q=>q.l<=0);if(!d)break;const a=Math.random()*6.283,big=n>20,r=big?1.4+Math.random()*1.6:Math.random(),v=big?3+Math.random()*7:Math.random()*2;d.s.position.set(x+Math.cos(a)*r,y+0.2,z+Math.sin(a)*r*1.5);d.vx=Math.cos(a)*v;d.vz=Math.sin(a)*v;d.vy=big?7+Math.random()*11:n>1?3+Math.random()*4:0;d.l=d.max=n>1?1.3:0.9;d.k=big?0.35+Math.random()*0.75:0.3+Math.random()*0.25;d.f=y-0.1;d.s.material.color.setHex(col||0xffffff);d.s.visible=true}
 if(ring)for(let i=0;i<(ring>0.9?3:1);i++){const q=rings.find(q=>q.l<=0);if(!q)break;q.l=q.max=1.5+i*0.3;q.w=i*0.16;q.k=(5+i*2.5)*ring;q.m.position.set(x,y+0.14+i*0.02,z);q.m.visible=false}}
function waterMove(dt){for(const d of drops){if(d.l<=0)continue;d.l-=dt;d.vy-=26*dt;const p=d.s.position;p.x+=d.vx*dt;p.y+=d.vy*dt;p.z+=d.vz*dt;if(d.l<=0||(d.vy<0&&p.y<d.f&&d.max>1)){d.l=0;d.s.visible=false;continue}d.s.scale.setScalar(d.k);d.s.material.opacity=Math.min(1,d.l*3)}
 for(const q of rings){if(q.l<=0)continue;if(q.w>0){q.w-=dt;continue}q.l-=dt;const k=1-q.l/q.max;q.m.visible=q.l>0;q.m.scale.setScalar(1.5+q.k*(1-(1-k)*(1-k)));q.m.material.opacity=Math.max(0,(1-k)*0.8)}}

/* ---------- shipwreck: a boat dropped onto another breaks them both in two. The halves tip up and go down in a ring of
   bubbles, planks and jars are left floating, and the sailors swim ashore. After a while each boat is back: one that came
   from the yard stands there again, broken, waiting to be mended; the others sail in from up or down the river ---------- */
let halves=null;const pieces=[],flotsam=[],crew=[];
function halfBoats(){if(halves)return halves;const g=boats.m.geometry,P=g.attributes.position.array,N=g.attributes.normal.array,U=g.attributes.uv.array;
 halves=[1,-1].map(side=>{const p=[],n=[],u=[],G=new T.BufferGeometry();for(const gr of g.groups){const start=p.length/3;
   for(let i=gr.start;i<gr.start+gr.count;i+=3){const cx=(P[i*3]+P[i*3+3]+P[i*3+6])/3,cy=(P[i*3+1]+P[i*3+4]+P[i*3+7])/3,cz=(P[i*3+2]+P[i*3+5]+P[i*3+8])/3;
    // the wake stays behind, and the sailor has already jumped
    if(cz<-5.2||gr.materialIndex===2||(cz<-2.4&&cz>-3.5&&cy>1&&cy<2.8&&Math.abs(cx-.1)<.55&&[4,5,8].includes(gr.materialIndex)))continue;
    // a ragged break, not a clean cut
    if((cz+Math.sin(cx*9+cy*7)*.45>0?1:-1)!==side)continue;for(let k=i*3;k<i*3+9;k++){p.push(P[k]-(k%3===2?side*2:0));n.push(N[k])}for(let k=i*2;k<i*2+6;k++)u.push(U[k])}
   const c=p.length/3-start;if(c)G.addGroup(start,c,gr.materialIndex)}
  G.setAttribute('position',new T.Float32BufferAttribute(p,3));G.setAttribute('normal',new T.Float32BufferAttribute(n,3));G.setAttribute('uv',new T.Float32BufferAttribute(u,2));return G});
 const M=boats.m.material,mk=(geo,mat)=>{const o=new T.Mesh(geo,mat);o.visible=false;o.userData.cs=true;o.castShadow=tier>0;scene.add(o);return o};
 for(let i=0;i<4;i++)pieces.push({o:mk(halves[i%2],M),side:i%2?-1:1,l:0});
 const plank=new T.BoxGeometry(.34,.12,2.3),jar=new T.SphereGeometry(.34,10,8),cask=new T.CylinderGeometry(.34,.34,.8,10),rope=new T.TorusGeometry(.42,.09,6,14);
 for(const geo of[plank,plank,plank,plank,plank,jar,jar,cask,rope,plank])flotsam.push({o:mk(geo,geo===plank?M[0]:geo===rope?M[3]:M[7]),l:0,flat:geo===cask||geo===rope});
 for(let i=0;i<2;i++){const c=new T.Group(),add=(geo,m,x,y,z,s)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.scale.set(...s);c.add(o);return o};const b=new T.SphereGeometry(1,12,9);add(b,M[8],0,.42,.05,[.27,.29,.27]);add(b,M[4],0,.62,0,[.3,.18,.3]);add(b,M[4],0,.02,-.1,[.4,.26,.5]);
  crew.push({o:c,arm:[-1,1].map(s=>add(b,M[8],s*.45,.2,.3,[.1,.1,.34])),l:0});c.visible=false;c.scale.setScalar(1.5);scene.add(c)}
 return halves}
function wreck(a,b){halfBoats();const two=[a,b];let i=0;
 two.forEach((v,k)=>{for(const side of[1,-1]){const q=pieces[i++];q.l=q.max=5.2;q.push=k?-3.1:3.1;q.x=v.x;q.z=v.z;q.y=riverY(-v.z)+0.1;q.ry=v.ry+(k?.25:-.2);q.roll=(Math.random()-.5)*1.1;q.late=k*.12;q.o.visible=true}
  const c=crew[k],u=-v.z,s=Math.sign(v.x-riverX(u))||(k?1:-1);c.l=14;c.x=v.x+(k?1.6:-1.6);c.z=v.z+(k?2:-2);c.s=s;c.wait=.9+k*.35;c.o.visible=false;
  v.st='sunk';v.gone4=10+k*3.5;v.dunk=0;boatHide(v);water(v.x,q0(v),v.z,k?22:40,1);water(v.x,q0(v)+1,v.z,9,0,0xa86a34)});
 for(const f of flotsam){const an=Math.random()*6.283;f.l=9+Math.random()*4;f.x=(a.x+b.x)/2+Math.cos(an)*1.4;f.z=(a.z+b.z)/2+Math.sin(an)*2;f.vx=Math.cos(an)*(2.5+Math.random()*3.5);f.vz=Math.sin(an)*(2.5+Math.random()*3.5);f.y=q0(a)+1;f.vy=9+Math.random()*7;f.o.scale.setScalar(1.35);f.a=an;f.sp=(Math.random()-.5)*5;f.o.visible=true}
 opts.onBoat&&opts.onBoat('crash');M3.nudge()}
const q0=v=>riverY(-v.z)+0.1,boatHide=v=>{const i=boats.indexOf(v);if(i>=0&&i<40){boats.m.setMatrixAt(i,_m.compose(_v.set(v.x,-400,v.z),_q.identity(),_s.set(.001,.001,.001)));boats.m.instanceMatrix.needsUpdate=true}};
function wreckMove(dt,t){let live=false;
 for(const q of pieces){if(q.l<=0)continue;live=true;q.l-=dt;const e=Math.max(0,q.max-q.l-q.late),k=clamp(e/q.max,0,1),open=1-Math.exp(-e*2.1),c=Math.cos(q.ry),s=Math.sin(q.ry),d=q.side*(2+open*2.5),w=q.push*open;
  // it lurches up, hangs a moment, then goes down with the broken end first
  q.o.position.set(q.x+s*d+c*w,q.y+Math.sin(Math.min(1,e*1.6)*Math.PI)*1.9-Math.pow(Math.max(0,e-1.2),2)*.9,q.z+c*d-s*w);q.o.rotation.set(-q.side*open*(.42+k*1.1),q.ry+q.roll*open*.5,q.roll*open,'YXZ');
  if(e>.6&&e<4.6&&Math.random()<dt*9)water(q.x+s*d+c*w+(Math.random()-.5)*2,q.y,q.z+c*d-s*w+(Math.random()-.5)*2,2,Math.random()<.16?.5:0);if(q.l<=0||q.o.position.y<q.y-13){q.l=0;q.o.visible=false}}
 for(const f of flotsam){if(f.l<=0)continue;f.l-=dt;const top=riverY(-f.z)+0.12;f.x+=f.vx*dt;f.z+=f.vz*dt;const r=inRiver(f.x,f.z);f.x=r[0];f.z=r[1];f.vx*=1-dt*.9;f.vz*=1-dt*.9;f.z-=dt*.35;if(f.y>top||f.vy>0){f.vy-=22*dt;f.y+=f.vy*dt;f.a+=f.sp*dt;if(f.y<top){f.y=top;f.vy=0;f.vx*=.5;f.vz*=.5;water(f.x,top,f.z,3,.35)}}else f.y=top+Math.sin(t*2.2+f.a)*.07-(f.l<1.2?(1.2-f.l)*1.1:0);
  const air=f.y>top+.3;f.o.position.set(f.x,f.y,f.z);f.o.rotation.set(air?f.a*2:(f.flat?1.57:0)+Math.sin(t*1.9+f.a)*.12,f.a,air?f.a*1.5:Math.sin(t*1.6+f.a)*.12);if(f.l<=0)f.o.visible=false}
 for(const c of crew){if(c.l<=0)continue;if(c.wait>0){c.wait-=dt;if(c.wait<=0){c.o.visible=true;water(c.x,riverY(-c.z)+.1,c.z,8,.4)}continue}
  c.l-=dt;live=true;const u=-c.z,bank=riverX(u)+c.s*(riverW(u)/2-.6);c.x+=Math.sign(bank-c.x)*dt*2.6;c.z-=dt*.5;c.o.position.set(c.x,riverY(u)-.05+Math.sin(t*5)*.09,c.z);c.o.rotation.set(0,c.s>0?Math.PI/2:-Math.PI/2,Math.sin(t*5)*.12);
  c.arm.forEach((a,i)=>{const w=t*7+i*Math.PI;a.position.set((i?1:-1)*.42,.16+Math.max(0,Math.sin(w))*.5,.3+Math.cos(w)*.35)});if(Math.random()<dt*5)water(c.x,riverY(u)+.1,c.z,1,Math.random()<.3?.3:0);
  if(Math.abs(bank-c.x)<.5||c.l<=0){c.l=0;c.o.visible=false;water(c.x,riverY(u)+.1,c.z,5,.3)}}
 if(live)M3.nudge();
 // and back again
 for(const v of boats.filter(v=>v.st==='sunk')){v.gone4-=dt;if(v.gone4>0)continue;const y=v.extra&&yard.find(b=>b.gone);
  if(y){boats.splice(boats.indexOf(v),1);boats.m.count=Math.min(40,boats.length);stand(y)}else sailIn(v)}}
// a stand in the yard gets a wreck to mend
function stand(b){b.gone=false;b.st='';b.hits=3;b.x=b.spot[0];b.y=b.spot[1];b.z=b.spot[2];b.ry=b.spot[3];b.rx=b.rz=0;b.worn.visible=true;b.sound.visible=false;b.mesh=b.worn;boatPut(0,b);water(b.x,b.y+1,b.z,16,0,0xffe08a);opts.onBoat&&opts.onBoat('salvaged')}
function sailIn(v){const h=v.home!=null?v.home:-v.z;v.u=clamp(h+(Math.random()<.5?-1:1)*95,UB[0]+6,UB[built+1]-6);v.sp=Math.abs(v.sp)*(h>v.u?1:-1);v.off=0;v.ry=null;v.st=''}

/* ---------- touch, mouse and keys ---------- */
let dragged=false;M3.dragged=()=>dragged;
function input(){const v=opts.view,pts=new Map();let last=null,vel=0,velx=0,glide=0,moved=0,pinch=0;
 v.addEventListener('pointerdown',e=>{if(e.target.closest('.vtop,.vbar,.vzoom,.vrace'))return;if(!pts.size&&!e.button&&!e.target.closest('button')&&M3.grab(e.clientX,e.clientY,e.pointerId)){v.style.cursor='grabbing';return}cancelAnimationFrame(glide);cancelAnimationFrame(flying);pts.set(e.pointerId,{x:e.clientX,y:e.clientY});last={x:e.clientX,y:e.clientY,t:performance.now()};moved=0;vel=0;velx=0;
  if(pts.size==2){const[a,b]=[...pts.values()];pinch=Math.hypot(a.x-b.x,a.y-b.y)}});
 addEventListener('pointermove',e=>{if(held&&e.pointerId===held.id){held.px=e.clientX;held.py=e.clientY;if(M3.vin)M3.vin.drag(0,0);kick();return}if(!pts.has(e.pointerId)||!opts.active())return;pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pts.size==2){const[a,b]=[...pts.values()],d=Math.hypot(a.x-b.x,a.y-b.y);if(pinch){if(M3.vin)M3.vin.zoom(d/pinch);else M3.zoomBy(d/pinch)}pinch=d;moved=99;return}
  const dx=e.clientX-last.x,dy=e.clientY-last.y,t=performance.now();moved+=Math.abs(dx)+Math.abs(dy);
  if(moved>8&&M3.vin){M3.vin.drag(dx,dy);last={x:e.clientX,y:e.clientY,t};return}
  if(moved>8){const k=9/H*zoom;cs=clamp(cs+dy*k,0,csMax);lat=clamp(lat-dx/W*1.2,-1,1);const dt=Math.max(8,t-last.t);vel=dy*k/dt;velx=-dx/W*1.2/dt;kick()}last={x:e.clientX,y:e.clientY,t}});
 addEventListener('touchmove',e=>{if(held)e.preventDefault()},{passive:false});
 const up=e=>{if(held&&e.pointerId===held.id){v.style.cursor='';dragged=true;setTimeout(()=>dragged=false,60);letGo();return}if(!pts.has(e.pointerId))return;pts.delete(e.pointerId);pinch=0;if(M3.vin&&moved<=8&&e.target===opts.canvas&&M3.vin.tap)M3.vin.tap(e.clientX,e.clientY);if(M3.vin){if(moved>8){dragged=true;setTimeout(()=>dragged=false,60)}return}if(moved>8){dragged=true;setTimeout(()=>dragged=false,60)}
  if(pts.size==0&&moved>8&&Math.abs(vel)>0.0008){let v1=vel*16,vx=velx*16;const f=()=>{v1*=0.93;vx*=0.9;cs=clamp(cs+v1,0,csMax);lat=clamp(lat+vx,-1,1);kick();if(Math.abs(v1)>0.002)glide=requestAnimationFrame(f)};glide=requestAnimationFrame(f)}};
 addEventListener('pointerup',up);addEventListener('pointercancel',up);
 v.addEventListener('click',e=>{if(dragged){e.stopPropagation();e.preventDefault()}},true);
 v.addEventListener('wheel',e=>{if(e.target.closest('.vrace'))return;e.preventDefault();if(M3.vin){M3.vin.zoom(Math.exp(-e.deltaY*(e.ctrlKey?0.01:0.0015)));if(e.deltaX)M3.vin.drag(-e.deltaX,0);return}cancelAnimationFrame(flying);if(e.ctrlKey)M3.zoomBy(Math.exp(-e.deltaY*0.01));else{cs=clamp(cs-e.deltaY*0.012/zoom,0,csMax);lat=clamp(lat+e.deltaX*0.002,-1,1);kick()}},{passive:false});
 addEventListener('keydown',e=>{if(back||!opts.active()||(opts.keys&&!opts.keys()))return;if(M3.vin){const r={ArrowLeft:[40,0],ArrowRight:[-40,0],ArrowUp:[0,30],ArrowDown:[0,-30]}[e.key];if(r){e.preventDefault();M3.vin.drag(...r)}else if(e.key=='+'||e.key=='=')M3.vin.zoom(1.2);else if(e.key=='-')M3.vin.zoom(0.83);return}const k={ArrowUp:1,ArrowDown:-1,PageUp:6,PageDown:-6}[e.key];
  if(k){e.preventDefault();easeTo(cs+k,250)}else if(e.key=='ArrowLeft'){lat=clamp(lat-0.2,-1,1);kick()}else if(e.key=='ArrowRight'){lat=clamp(lat+0.2,-1,1);kick()}
  else if(e.key=='+'||e.key=='=')M3.zoomBy(1.2);else if(e.key=='-')M3.zoomBy(0.83)})}

/* ---------- the loop ---------- */
function kick(){if(!raf&&M3.on)raf=requestAnimationFrame(frame)}
M3.wake=kick;
function frame(now){raf=0;if(document.hidden||!opts.active()){lastT=0;if(!document.hidden)setTimeout(kick,300);return}
 if(back&&lastT&&backWait(now)){raf=requestAnimationFrame(frame);return}
 // shadows are almost half the drawing: they are drawn every third picture, every fifth behind the board, and every one while
 // the companion walks or a boat is carried, since what moves fast must keep its shadow
 if(++frameN%(back?5:hopping||held?1:3)==0)R.shadowMap.needsUpdate=true;
 if(!W)resize();if(built<want){built++;buildArea(built)}const gap=lastT?now-lastT:0,w0=performance.now(),dt=lastT?Math.min(back?0.1:0.05,gap/1000):0.016;lastT=now;const t=now/1000;timeU.value=t;
 if(M3.override)M3.override(dt,t);else placeCamera();
 if(M3.onFrame)M3.onFrame(dt,t);
 if(!back){placeFoes(dt,t);placeProps(dt,t)}
 if(!hopping&&!back){placeToken(tokenAt);
  // she turns to face you and gets on with being a cat; a carved piece just bobs
  if(token.userData.anim){const d=Math.atan2(cam.position.x-token.position.x,cam.position.z-token.position.z)+0.25-token.rotation.y;token.rotation.y+=Math.atan2(Math.sin(d),Math.cos(d))*Math.min(1,dt*5)}else token.position.y+=Math.abs(Math.sin(t*2.2))*0.35}
 if(token.userData.anim&&!back)token.userData.anim(t,{hop:hopping&&!walking?1:0,walk:walking,run,fright,step:stride,look:walking?Math.sin(Math.atan2(cam.position.x-token.position.x,cam.position.z-token.position.z)-token.rotation.y):0,ph:5})
 beam.material.opacity=0.18+0.12*Math.sin(t*3);beam.scale.set(1+0.05*Math.sin(t*3),1,1+0.05*Math.sin(t*3));
 if(waterMat&&waterMat.map)waterMat.map.offset.y-=dt*0.08;if(KIT.D)KIT.D.time.value=t;
 const tp=_t;
 for(const c of clouds){const d=c.userData;d.x+=d.sp*dt;if(d.x>260)d.x=-260;let u=-tp.z+d.du;c.position.set(tp.x+d.x,pathY(-tp.z)+d.h,-u);}
 birds.forEach((b,i)=>{const a=t*b.sp+b.ph;put(birds.m,i,tp.x+b.o+Math.cos(a)*b.r,tp.y+b.h,tp.z-30+Math.sin(a)*b.r,-a,1,[0.6+0.4*Math.abs(Math.sin(t*9+i)),1,1])});
 waterMove(dt);yardMove(dt,t);wreckMove(dt,t);
 boats.forEach((b,i)=>{if(i>=40)return;if(b.st){if(b.st!=='sunk')boatMove(b,i,dt,t);return}
  // three of them belong to the village: they sail up and down past it, so there is always one to pick up
  if(VC&&i<3&&b.home==null){b.home=VC.u+[-30,8,42][i];b.u=b.home;b.off=[-0.22,0.2,0][i]*riverW(b.u)}if(b.home!=null&&Math.abs(b.u-b.home)>38)b.sp=Math.abs(b.sp)*(b.u>b.home?-1:1);
  b.u+=b.sp*dt;if(b.u>UB[built+1])b.u=UB[0];if(b.u<UB[0])b.u=UB[built+1];const x=riverX(b.u)+b.off,dx=riverX(b.u+1)-riverX(b.u);
  // after a splash it bobs and rocks for a while
  const k=b.dunk||0;if(k)b.dunk=Math.max(0,k-dt*0.45);b.x=x;b.z=-b.u;b.y=riverY(b.u)+0.1+Math.sin(t*1.5+b.ph)*0.15-Math.abs(Math.sin(t*6))*k*k*0.9;{const a=Math.atan2(dx,-1)+(b.sp<0?Math.PI:0);if(b.ry==null)b.ry=a;const q=a-b.ry;b.ry+=Math.atan2(Math.sin(q),Math.cos(q))*Math.min(1,dt*1.1)}b.rz=Math.sin(t*5.2)*k*0.3;b.rx=Math.sin(t*6.1+1)*k*0.16;boatPut(i,b)});
 // twinkles over finished markers near the view
 for(const s of sparks){if(s.visible){s.userData.l-=dt;const k=Math.sin(Math.PI*clamp(s.userData.l/0.7,0,1))*3;s.scale.set(k,k,1);if(s.userData.l<=0)s.visible=false}
  else if(Math.random()<dt*1.5){const i=Math.round(cs+2+(Math.random()-0.5)*14);if(i>=0&&i<unlocked-1&&best[i]){const p=markerPos(i);s.position.set(p.x+(Math.random()-0.5)*2,p.y+3+Math.random(),p.z);s.userData.l=0.7;s.visible=true}}}
 if(!back)pinOverlay();R.render(scene,cam);if(gap&&!back&&window.Quality3D)Quality3D.frame(gap,performance.now()-w0);if(!raf)raf=requestAnimationFrame(frame)}
})();
