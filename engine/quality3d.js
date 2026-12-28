/* Match-three engine: one quality setting for every 3D screen (board, journey, village, monster portraits).
   Picks a starting level from the device, watches how long frames really take, and steps down by itself if play
   gets slow: first a little sharpness, then shadows, grass and effects, then a lighter ground shader. What it learns is remembered for next time. The player can also choose Auto, Smooth or Detailed.
   Levels: 2 detailed, 1 balanced, 0 smooth. */
(function(){
'use strict';
const Q={tier:2,mode:'auto',lowRes:false,ready:false};window.Quality3D=Q;
let key='q3d.',subs=[],ms=[],work=[],cool=0,picked=2;

// a guess from what the device tells us: phone or tablet, processor cores, memory, graphics chip
function guess(){const ua=navigator.userAgent||'',mob=/Android|iPhone|iPad|iPod|Mobile|Silk/i.test(ua)||(navigator.maxTouchPoints>1&&/Mac/.test(ua)),
  cores=navigator.hardwareConcurrency||4,told=navigator.deviceMemory,mem=told||(mob?3:8);let gpu='';
 try{const c=document.createElement('canvas'),gl=c.getContext('webgl2')||c.getContext('webgl'),x=gl&&gl.getExtension('WEBGL_debug_renderer_info');
  gpu=x?String(gl.getParameter(x.UNMASKED_RENDERER_WEBGL)):'';const lose=gl&&gl.getExtension('WEBGL_lose_context');if(lose)lose.loseContext()}catch(e){}
 Q.gpu=gpu;
 const weak=/Mali-[24T]|Mali-G(31|51|52|57|68)|Adreno \(TM\) [1-5]\d\d|Adreno [1-5]\d\d|PowerVR|SGX|Intel\(R\) HD Graphics [2-5]|GMA|llvmpipe|SwiftShader|Software/i.test(gpu);
 const strong=/Apple M\d|Apple GPU|RTX|GTX|Radeon RX|Radeon Pro|Adreno \(TM\) [678]\d\d|Adreno [678]\d\d|Mali-G[679]\d\d|Mali-G[789]\d\b|Immortalis/i.test(gpu);
 if(weak)return 0;
 // iPhones and iPads never say how much memory they have; that must not count against them
 if(mob)return strong&&(!told||mem>=4)?1:(mem<=3||cores<=4?0:1);
 if(cores<=2||mem<=2)return 0;if(cores<=4&&!strong)return 1;return 2}

Q.start=function(storePrefix){if(Q.ready)return Q;key=(storePrefix||'')+'q3d.';Q.ready=true;picked=guess();
 const ld=k=>{try{return localStorage.getItem(key+k)}catch(e){return null}};
 Q.mode=ld('mode')||'auto';let L=null;try{L=JSON.parse(ld('level')||'null')}catch(e){}
 // a slow moment is forgotten after two days: the phone may only have been hot, or busy with something else
 if(!L||!(Date.now()-L.at<1728e5))L={tier:2,low:false};
 Q.tier=Q.mode==='high'?2:Q.mode==='low'?0:Math.min(picked,L.tier);
 Q.lowRes=Q.mode==='auto'&&!!L.low&&L.tier<=picked;cool=performance.now()+6000;return Q};
function learn(){save('level',JSON.stringify({tier:Q.tier,low:Q.lowRes,at:Date.now()}))}
function save(k,v){try{localStorage.setItem(key+k,String(v))}catch(e){}}

// screens call this to hear about changes; fn(tier, Q) is also called once straight away
Q.on=function(fn){subs.push(fn);fn(Q.tier,Q);return()=>{subs=subs.filter(f=>f!==fn)}};
function tell(){ms=[];work=[];subs.forEach(f=>{try{f(Q.tier,Q)}catch(e){console.warn(e)}})}
Q.set=function(t,why){t=Math.max(0,Math.min(2,t));if(t===Q.tier)return;Q.tier=t;Q.why=why||'';tell()};

// the player's choice: 'auto', 'low' (smooth) or 'high' (detailed)
Q.setMode=function(m){Q.mode=m;save('mode',m);if(m==='high'){Q.lowRes=false;Q.set(2,'chosen');tell()}else if(m==='low'){Q.lowRes=false;Q.set(0,'chosen');tell()}
 else{Q.lowRes=false;Q.tier=picked;learn();tell()}};
Q.label=()=>({auto:'Auto',low:'Smooth',high:'Detailed'})[Q.mode];

/* how sharp to draw a picture of w x h points. What costs time is the number of dots, so each level has a budget of
   dots: a phone's small board can always be drawn sharply, and only large screens are held back. (no size: the whole
   screen, which is used by the landscapes; they do more work for each dot, so they get a smaller budget) */
Q.dpr=function(max,w,h){const t=Q.tier,cap=[1,1.5,2][t],dev=window.devicePixelRatio||1,own=Math.min(dev,max||cap,cap)*(Q.lowRes?0.75:1),
  dots=[1.1e6,1.9e6,3.4e6][t]*(Q.lowRes?0.7:1)*(w?1:0.7);return Math.max(own,Math.min(dev,3,Math.sqrt(dots/((w||innerWidth||1)*(h||innerHeight||1)))))};
/* the browser can take a 3D picture away at any moment: the graphics chip was needed elsewhere, or its driver stumbled. Every
   3D picture of the game is watched here. For a quarter of a second nothing happens: it may come straight back. Then o.gone() puts the
   drawn picture in its place, and when the browser gives the 3D back, however late, o.fresh() repaints what was lost with it and
   o.back() carries on in 3D. A picture that is taken away three times within three minutes stays drawn: better than one that
   flickers. While it is away it is hidden, because browsers show an empty or a white square there */
Q.watch=function(cv,o){let t=0,away=false,when=[];const tell=()=>dispatchEvent(new Event('drawn3d'));
 cv.addEventListener('webglcontextlost',e=>{e.preventDefault();cv.style.visibility='hidden';if(!document.hidden)when.push(Date.now());if(o.lost)o.lost();
  clearTimeout(t);t=setTimeout(()=>{if(!away){away=true;o.gone();tell()}},250)});
 cv.addEventListener('webglcontextrestored',()=>{clearTimeout(t);when=when.filter(x=>Date.now()-x<18e4);if(away&&when.length>2)return;
  cv.style.visibility='';if(o.fresh)o.fresh();if(away){away=false;o.back();tell()}})};

// what each level allows
Q.f=function(){const t=Q.tier;return{shadows:t>0,shadowSize:t>1?2048:1024,grass:t>0,scenery:[0.5,0.8,1][t],people:[24,50,96][t],
 effects:[0.4,0.7,1][t],clouds:[8,14,22][t],lightGround:t===0,texSize:t>1?512:256}};

/* every 3D screen reports each frame: the gap since the last frame, and how long its own work took (ms).
   A steady 30 frames a second with little work is a phone saving battery, not a slow one, so it is left alone. */
Q.frame=function(gap,w){if(Q.mode!=='auto'||!(gap>0)||gap>250||document.hidden||performance.now()<cool)return;ms.push(gap);work.push(w||0);if(ms.length<90)return;
 const a=ms.slice().sort((x,y)=>x-y),b=work.slice().sort((x,y)=>x-y),med=a[45],p10=a[9],p90=a[80],wk=b[45];ms=[];work=[];
 const capped30=p10>30&&p90<37&&wk<12;if(capped30||med<=24)return;
 // first a little less sharp (instant), then simpler drawing; each step is given time to show its effect
 cool=performance.now()+4000;
 if(!Q.lowRes&&(Q.tier>0||med>30)){Q.lowRes=true;Q.why='slow frames ('+med.toFixed(0)+' ms)'}
 else if(Q.tier>0){Q.tier--;Q.lowRes=false;Q.why='still slow ('+med.toFixed(0)+' ms)'}else return;
 learn();tell()};
})();
