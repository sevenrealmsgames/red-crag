/* Match-three engine: the player's companion (window.THEME_CAT) alive on the title screen, in the cards and beside the
   board. One small renderer draws her once for each place on screen and copies the picture there. Tap her and she
   purrs. Without WebGL the flat drawing stays. */
(function(){
'use strict';
const T=window.THREE,TC=window.THEME_CAT;if(!T||!TC)return;
const C={};window.Cat3D=C;
let R=null,cv,scene,cam,cat,raf=0,items=[],lastT=0,out=false;
const calm=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)');

function setup(){if(R)return!out;
 try{cv=document.createElement('canvas');R=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true,preserveDrawingBuffer:true})}catch(e){return false}
 if(window.Quality3D)Quality3D.watch(cv,{lost(){out=true},gone(){for(const i of items){i.c.style.display='none';i.el.classList.remove('cat3')}},fresh(){out=false},
  back(){for(const i of items){i.c.style.display='';i.el.classList.add('cat3')}}});
 R.outputColorSpace=T.SRGBColorSpace;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.15;R.setPixelRatio(1);
 scene=new T.Scene();cam=new T.PerspectiveCamera(26,1,0.1,60);
 scene.add(new T.HemisphereLight(0xfff4e0,0x5a5078,2.1));
 const key=new T.DirectionalLight(0xffe9c8,3.2);key.position.set(2.5,4.5,5);scene.add(key);
 const rim=new T.DirectionalLight(0x9ab0ff,3);rim.position.set(-3.5,3,-3);scene.add(rim);
 const rim2=new T.DirectionalLight(0xffc27a,2.4);rim2.position.set(3.5,2.5,-3.5);scene.add(rim2);
 cat=TC.build(window.Board3D.kit);scene.add(cat);return true}

// el is a .cat element; act (optional) asks for something at once, such as 'wave' or 'purr'
C.mount=function(el,act){if(!el||!window.Board3D||!Board3D.kit||!setup())return false;
 let it=items.find(i=>i.el===el);
 if(!it){const c=document.createElement('canvas');c.className='cat3d';c.setAttribute('aria-hidden','true');it={el,c};items.push(it);el.classList.add('cat3');el.appendChild(c);el.addEventListener('click',()=>C.ask('purr'))}
 if(act)C.ask(act);if(!raf){lastT=0;raf=requestAnimationFrame(frame)}return true};
C.scan=function(root,act){if(root)root.querySelectorAll('.cat').forEach(e=>C.mount(e,act))};
C.ask=function(a){if(cat)cat.userData.ask(a)};
C.act=()=>cat&&cat.userData.act();

function frame(now){raf=0;items=items.filter(i=>i.el.isConnected);if(!items.length)return;
 if(document.hidden){setTimeout(()=>{if(!raf)raf=requestAnimationFrame(frame)},300);return}
 // 30 pictures a second are plenty for her, and kind to a phone's battery
 if(now-lastT<30||out){raf=requestAnimationFrame(frame);return}lastT=now;
 const t=now/1000;let posed=false;
 for(const it of items){const w=it.c.clientWidth,h=it.c.clientHeight;if(!w||!h||it.el.closest('.catpal:not(.on)'))continue;
  const d=Math.min(window.Quality3D&&Quality3D.tier===0?1.5:2.5,devicePixelRatio||1),W=Math.round(w*d),H=Math.round(h*d);if(it.c.width!==W||it.c.height!==H){it.c.width=W;it.c.height=H}
  if(!posed){posed=true;cat.userData.anim(t,calm&&calm.matches?{act:'look'}:{});cat.rotation.y=-0.16+Math.sin(t*0.5)*0.12}
  R.setSize(W,H,false);const a=w/h,tall=TC.height+0.75,dist=tall/2/Math.tan(cam.fov*Math.PI/360)/Math.min(1,a/0.86);cam.aspect=a;cam.position.set(0,1.75,dist);cam.lookAt(0,TC.height/2+0.12,0);cam.updateProjectionMatrix();
  R.render(scene,cam);const x=it.c.getContext('2d');x.clearRect(0,0,W,H);x.drawImage(cv,0,0,W,H)}
 raf=requestAnimationFrame(frame)}
})();
