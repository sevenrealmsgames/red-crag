/* Match-three engine: 3D treasure chests in the cards. One small renderer draws every chest on screen in turn and
   copies each picture into the chest's own little canvas. A waiting chest turns slowly and rattles now and then;
   when opened, the lid swings up with a bounce and light pours out. The chests themselves come from THEME_CHEST.
   Without WebGL the flat pictures stay. */
(function(){
'use strict';
const T=window.THREE,TC=window.THEME_CHEST;if(!T||!TC)return;
const C={};window.Chest3D=C;
let R=null,scene,cam,cv,light,raf=0,items=[],out=false;const models={};

function setup(){if(R)return!out;
 try{cv=document.createElement('canvas');R=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true,preserveDrawingBuffer:true})}catch(e){return false}
 // without 3D the drawn chests, which wait underneath, show again
 if(window.Quality3D)Quality3D.watch(cv,{lost(){out=true},gone(){for(const i of items){i.c.remove();i.el.classList.remove('has3d')}},fresh(){out=false},
  back(){for(const i of items)if(i.el.isConnected)C.mount(i.el,i.kind,i.open||i.openT||i.el.classList.contains('opened')?'open':null)}});
 R.outputColorSpace=T.SRGBColorSpace;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.1;R.setPixelRatio(1);
 scene=new T.Scene();cam=new T.PerspectiveCamera(30,1.15,0.1,50);cam.position.set(1.6,2.5,4.6);cam.lookAt(0,0.8,-0.15);
 scene.add(new T.HemisphereLight(0xfff2dc,0x3a2a1a,1.5));
 const key=new T.DirectionalLight(0xffe8c0,2.6);key.position.set(2.5,4,3);scene.add(key);
 const rim=new T.DirectionalLight(0x9ab8ff,1.4);rim.position.set(-3,2.5,-3);scene.add(rim);
 light=new T.PointLight(0xffd27a,0,5);light.position.set(0,1.3,0.2);scene.add(light);
 return true}
function model(kind){if(!models[kind]){const m=TC.build(kind,window.Board3D.kit);scene.add(m.g);models[kind]=m}return models[kind]}

// show a 3D chest in element el; state: null (waiting), 'opening' (swing open now) or 'open'
C.mount=function(el,kind,state){if(!el||!window.Board3D||!Board3D.kit||!setup())return false;
 let it=items.find(i=>i.el===el);
 if(!it){const c=document.createElement('canvas');c.className='chest3d';c.setAttribute('aria-hidden','true');it={el,c,kind,open:0,openT:0,ph:Math.random()*6};items.push(it)}
 if(it.c.parentNode!==el)el.insertBefore(it.c,el.firstChild);el.classList.add('has3d');it.kind=kind;
 if(state==='opening'){it.openT=performance.now()/1000;it.open=0}else if(state==='open'){it.open=1;it.openT=0}
 if(!raf)raf=requestAnimationFrame(frame);return true};
// every chest button in a card (they carry data-k with their kind)
C.scan=function(root){if(root)root.querySelectorAll('.chests button[data-k]').forEach(b=>C.mount(b,b.dataset.k,b.classList.contains('opened')?'open':null))};

const back=e=>{const c=1.6;return 1+(c+1)*Math.pow(e-1,3)+c*Math.pow(e-1,2)};
function frame(now){raf=0;const t=now/1000;items=items.filter(i=>i.el.isConnected&&(out||i.c.isConnected));if(!items.length||out&&!items.some(i=>i.c.isConnected))return;
 if(out){raf=requestAnimationFrame(frame);return} // each chest keeps its last picture for the moment
 if(document.hidden){setTimeout(()=>{if(!raf)raf=requestAnimationFrame(frame)},300);return}
 for(const it of items){const w=it.c.clientWidth||120,h=it.c.clientHeight||96,d=Math.min(2,devicePixelRatio||1),W=Math.round(w*d),H=Math.round(h*d);
  if(it.c.width!==W||it.c.height!==H){it.c.width=W;it.c.height=H}
  R.setSize(W,H,false);cam.aspect=w/h;cam.updateProjectionMatrix();
  for(const k in models)models[k].g.visible=false;const m=model(it.kind);m.g.visible=true;
  let a=it.open;if(it.openT){const e=Math.min(1,(t-it.openT)/0.7);a=back(e);if(e>=1){it.open=1;it.openT=0}}
  // a waiting chest turns slowly and every so often rattles as if something inside wants out
  const rattle=a>0?0:Math.sin(t*22+it.ph)*Math.max(0,Math.sin(t*1.4+it.ph)-0.6)*2.5;
  m.lid.rotation.x=-a*1.95-Math.max(0,rattle)*0.1;
  m.g.rotation.set(0,-0.45+Math.sin(t*0.6+it.ph)*0.3,rattle*0.04);m.g.position.y=Math.abs(rattle)*0.03;
  const k=Math.min(1,Math.max(0,a));m.glow.emissiveIntensity=k*0.7;light.intensity=k*4;if(m.shine)m.shine(k,t);
  R.render(scene,cam);const x=it.c.getContext('2d');x.clearRect(0,0,W,H);x.drawImage(cv,0,0,W,H)}
 raf=requestAnimationFrame(frame)}
})();
