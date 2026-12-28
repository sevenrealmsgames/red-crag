/* Match-three engine: a live 3D portrait of the monster you are battling.
   One small renderer moves between the battle panel and the "blocks your path" card. The monster idles, flinches
   when it loses a life, taunts now and then, and topples over when beaten. The creatures come from THEME_FOES. */
(function(){
'use strict';
const T=window.THREE,TF=window.THEME_FOES;if(!T||!TF)return;
const F={};window.Foe3D=F;
let R=null,scene,cam,canvas,cur=null,curId='',raf=0,host=null,hitT=-9,downT=-9,tauntT=-9,flash=null,lamps=null,yaw0=-0.35,out=false,last=null;

// a lair's light: one hard, cool lamp from high up, its own colour creeping up from below, and a bright edge behind.
// The theme says the colours (THEME_FOES.mood); a creature without any gets plain warm light
F.lights=function(sc,id){const L={hemi:new T.HemisphereLight(0x8fa4d8,0x3a2a20,1.25),key:new T.DirectionalLight(0xfff0dc,3.9),under:new T.DirectionalLight(0xff8a5a,0.7),edge:new T.DirectionalLight(0xff8a5a,2.6)};
 L.key.position.set(3.2,6.5,4);L.under.position.set(-1.5,-2.5,3.5);L.edge.position.set(-4,3.5,-4);L.key.castShadow=true;L.key.shadow.mapSize.set(512,512);L.key.shadow.bias=-0.002;L.key.shadow.normalBias=0.03;
 const c=L.key.shadow.camera;c.left=-3.5;c.right=3.5;c.top=4;c.bottom=-4;sc.add(L.hemi,L.key,L.under,L.edge);L.set=id=>{const m=(TF.mood||{})[id]||{};L.under.color.set(m.under||0xff8a5a);L.edge.color.set(m.edge||0xff8a5a)};if(id)L.set(id);return L};
// where the camera stands: close and low, looking up at the creature's face, or framing all of it if the theme doesn't say
F.frame=function(cam,id,o){const v=(TF.view||{})[id];if(v){const a=Math.min(1,cam.aspect||1),d=v.r/Math.tan(cam.fov*Math.PI/360)/a;cam.position.set(v.at[0]+d*0.14,v.at[1]+d*(v.lift==null?-0.05:v.lift),v.at[2]+d*0.98);cam.lookAt(v.at[0],v.at[1],v.at[2]);return}
 const bb=new T.Box3().setFromObject(o),sz=bb.getSize(new T.Vector3()),c=bb.getCenter(new T.Vector3()),r=Math.max(sz.x,sz.y,sz.z*0.55)*0.6,d=r/Math.sin(cam.fov*Math.PI/360)*1.05;cam.position.set(c.x+d*0.3,c.y+d*0.32,c.z+d*0.9);cam.lookAt(c.x,c.y,c.z)};

function setup(){if(R)return!out;
 try{canvas=document.createElement('canvas');canvas.className='foe3d';canvas.setAttribute('aria-hidden','true');
  R=new T.WebGLRenderer({canvas,antialias:true,alpha:true})}catch(e){return false}
 // the drawn monster stands underneath and takes over; when the 3D comes back it carries on where the monster is shown now
 if(window.Quality3D)Quality3D.watch(canvas,{lost(){out=true},gone(){if(host)host.classList.remove('has3d');canvas.remove()},fresh(){out=false},
  back(){if(last&&last[0].isConnected){const d=downT;F.mount(...last);downT=d}}});
 R.outputColorSpace=T.SRGBColorSpace;R.toneMapping=T.ACESFilmicToneMapping;R.setPixelRatio(window.Quality3D?Quality3D.dpr(2):Math.min(2,devicePixelRatio||1));R.shadowMap.enabled=true;
 scene=new T.Scene();cam=new T.PerspectiveCamera(32,1,0.1,100);
 lamps=F.lights(scene);
 flash=new T.PointLight(0xff3020,0,12);flash.position.set(0,2,3);scene.add(flash);
 const floor=new T.Mesh(new T.CircleGeometry(3,32),new T.ShadowMaterial({opacity:0.35}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
 return true}

// show monster `id` inside element `el` (which keeps its picture as a fallback underneath)
F.mount=function(el,id){last=[el,id];if(!el||!TF||!setup())return false;const kit=window.Board3D&&window.Board3D.kit;if(!kit)return false;
 if(id!==curId){if(cur){scene.remove(cur);cur.traverse(m=>{if(m.geometry)m.geometry.dispose()})}cur=TF.build(id,kit);cur.traverse(m=>{if(m.isMesh){m.castShadow=true}});scene.add(cur);curId=id;lamps.set(id);F.frame(cam,id,cur)}
 const md=(TF.mood||{})[id];el.style.setProperty('--lair',md?md.dark:'transparent');
 hitT=downT=-9;yaw0=((TF.view||{})[id]||{}).yaw??-0.35;cur.rotation.set(0,yaw0,0);cur.position.set(0,0,0);cur.scale.setScalar(1);
 host=el;el.classList.add('has3d');el.appendChild(canvas);size();if(!raf)raf=requestAnimationFrame(frame);return true};
F.hit=function(){hitT=performance.now()/1000};
F.taunt=function(){tauntT=performance.now()/1000};
F.defeat=function(){downT=performance.now()/1000};
function size(){const w=host.clientWidth||120,h=host.clientHeight||w;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();if(cur)F.frame(cam,curId,cur)}

function frame(now){raf=0;if(!host||!host.isConnected||!canvas.isConnected){host=null;return}
 if(document.hidden){setTimeout(()=>{if(!raf)raf=requestAnimationFrame(frame)},300);return}
 const t=now/1000,h=t-hitT,d=t-downT,ta=t-tauntT;
 if(canvas.width!==Math.round((host.clientWidth||120)*R.getPixelRatio()))size();
 const mode=ta<1.6?'taunt':'idle';
 if(cur.userData.anim)cur.userData.anim(t,mode,0.25);
 // flinch: knocked back and flashed red
 const k=h<0.5?Math.sin(h/0.5*Math.PI):0;cur.position.z=-k*0.5;cur.rotation.z=k*0.25;flash.intensity=k*40;
 const g=ta>=0&&ta<1.6?Math.sin(Math.min(1,ta/1.6)*Math.PI):0;cur.position.z+=g*0.5;cur.position.x=g*Math.sin(t*41)*0.018;lamps.under.intensity=0.7+g*1.3+0.15*Math.sin(t*7)*Math.sin(t*3.1);
 // beaten: spins, topples and sinks
 if(d>=0&&d<3){const e=Math.min(1,d/1.2);cur.rotation.y=yaw0+e*Math.PI*2;cur.rotation.x=-e*1.3;cur.position.y=-e*0.4;cur.scale.setScalar(1-e*0.25)}
 else cur.rotation.y=yaw0+Math.sin(t*0.6)*0.25;
 R.render(scene,cam);raf=requestAnimationFrame(frame)}
})();
