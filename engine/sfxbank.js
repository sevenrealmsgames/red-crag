/* Match-three engine: the big sounds (thunder, fireworks, fire, harp, gong), made by the game itself, nothing recorded.
   Each one is built once, out of sight, from many layers with a real sense of space around it, and kept as a finished
   sound. Playing it later costs almost nothing, so a slow phone does not stutter in the middle of an explosion.
   SfxBank.load() fetches them all, finished; SfxBank.play(ctx, output, name, {vol, rate, pan, when}) returns false
   until that sound is ready, so the game can fall back to a simpler one. */
(function(){
'use strict';
const B={};window.SfxBank=B;const SR=44100,bufs={},last={};let live=0,started=false;const HOME=(document.currentScript&&document.currentScript.src||'engine/sfxbank.js').replace(/sfxbank\.js.*$/,'snd/');
const rnd=Math.random,rr=(a,b)=>a+(b-a)*rnd();

/* ---------- building blocks ---------- */
function fill(c,secs,fn){const n=Math.ceil(secs*SR),b=c.createBuffer(1,n,SR),d=b.getChannelData(0);fn(d,n);return b}
let white=null;const noiseOf=c=>white||(white=fill(c,3,(d,n)=>{for(let i=0;i<n;i++)d[i]=rnd()*2-1}));
// a stereo space: thousands of tiny echoes that die away and lose their brightness
function space(c,secs,dull,out){const n=Math.ceil(secs*SR),b=c.createBuffer(2,n,SR);for(let k=0;k<2;k++){const d=b.getChannelData(k);let y=0;for(let i=0;i<n;i++){const t=i/n,a=Math.max(.02,(1-t)*dull);y+=((rnd()*2-1)-y)*a;d[i]=y*Math.pow(1-t,2.6)*(i<SR*.012?i/(SR*.012):1)}}
 const v=c.createConvolver(),g=c.createGain();v.buffer=b;v.connect(g).connect(out);return[v,g]}
function pan(c,p,to){if(!p||!c.createStereoPanner)return to;const s=c.createStereoPanner();s.pan.value=p;s.connect(to);return s}
// the shape of a sound: up quickly, then down
function env(c,t,a,d,v,to){const g=c.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d);g.connect(to);return g}
function air(c,to,{t=0,a=.003,d=.5,v=.5,type='lowpass',f0=2000,f1=200,q=.7,p=0}){const n=c.createBufferSource(),f=c.createBiquadFilter();n.buffer=noiseOf(c);n.loop=true;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+a+d);n.connect(f).connect(env(c,t,a,d,v,pan(c,p,to)));n.start(t,rnd()*1.5);n.stop(t+a+d+.02)}
function tone(c,to,{t=0,a=.004,d=.5,v=.5,f0=100,f1=0,type='sine',p=0}){const o=c.createOscillator();o.type=type;o.frequency.setValueAtTime(f0,t);if(f1)o.frequency.exponentialRampToValueAtTime(f1,t+a+d*.8);o.connect(env(c,t,a,d,v,pan(c,p,to)));o.start(t);o.stop(t+a+d+.02)}
function sample(c,to,buf,{t=0,v=1,p=0,rate=1}){const s=c.createBufferSource(),g=c.createGain();s.buffer=buf;s.playbackRate.value=rate;g.gain.value=v;s.connect(g).connect(pan(c,p,to));s.start(t)}
// warmth and weight: gently overdriven, like a loudspeaker pushed hard
function drive(c,k,to){const w=c.createWaveShaper(),x=new Float32Array(1025);for(let i=0;i<1025;i++)x[i]=Math.tanh((i/512-1)*k);w.curve=x;w.connect(to);return w}
// a plucked string (a short burst of noise, smoothed again and again as it travels round the string)
function pluck(c,f,secs,bright=.55){return fill(c,secs,(d,n)=>{const N=SR/f,M=Math.floor(N),q=new Float32Array(M+1);let y=0;for(let i=0;i<=M;i++){y+=((rnd()*2-1)-y)*bright;q[i]=y}let k=0,pr=0;const damp=Math.pow(.001,1/(f*secs*.9)),fr=N-M;for(let i=0;i<n;i++){const a=q[k],b=q[(k+1)%(M+1)],s=a+(b-a)*(1-fr);const o=damp*(.5*s+.5*pr);pr=s;q[k]=o;k=(k+1)%(M+1);d[i]=o*Math.min(1,(n-i)/2000)}})}
const bell=(c,to,f,t,d,v,p=0)=>[[1,1],[2.01,.45],[2.76,.3],[5.4,.16]].forEach(([m,a],i)=>tone(c,to,{t,a:.002,d:d/(1+i*.75),v:v*a,f0:f*m,p}));

/* ---------- the sounds ---------- */
const MAKE={
 // a firework high overhead: the crack, the thump in the chest, the roar, and its echo off the far bank
 burst:[2.8,(c,o)=>{const[sp,g]=space(c,2.2,.5,o);g.gain.value=.9;const bus=c.createGain();bus.connect(o);bus.connect(sp);const hot=drive(c,1.3,bus);
  air(c,hot,{a:.006,d:.09,v:.35,type:'bandpass',f0:1800,f1:700});tone(c,hot,{a:.002,d:.55,v:1,f0:128,f1:34});air(c,hot,{a:.004,d:.42,v:.8,f0:2600,f1:110});air(c,bus,{a:.02,d:1.2,v:.22,f0:700,f1:70});
  for(const[t,v,p]of[[.17,.28,-.6],[.31,.17,.6],[.52,.09,-.2]]){air(c,sp,{t,d:.3,v,f0:900,f1:90,p});tone(c,sp,{t,d:.3,v:v*.8,f0:80,f1:34,p})}}],
 // what is left after a firework: a soft, glassy shimmer falling away
 crackle:[1.7,(c,o)=>{const[sp,g]=space(c,1.2,.8,o);g.gain.value=.6;const bus=c.createGain();bus.connect(o);bus.connect(sp);for(let i=0;i<16;i++)tone(c,bus,{t:.05+i*.07+rnd()*.04,a:.008,d:rr(.25,.5),v:.2*(1-i/20),f0:[2349,2794,3136,3520,4186][i%5],p:rr(-.6,.6)});air(c,bus,{a:.2,d:1,v:.05,type:'highpass',f0:5000,f1:3000})}],
 // a rocket leaving: a thud, then rushing sparks and a thin whistle that climbs and fades
 rocket:[1,(c,o)=>{const[sp,g]=space(c,.9,.6,o);g.gain.value=.4;const bus=c.createGain();bus.connect(o);bus.connect(sp);tone(c,bus,{d:.16,v:.7,f0:150,f1:48});air(c,bus,{d:.09,v:.5,f0:1800,f1:300});
  const f=c.createGain(),l=c.createOscillator(),lg=c.createGain();f.gain.value=.65;l.frequency.value=5;l.type='sine';lg.gain.value=.12;l.connect(lg).connect(f.gain);l.start();f.connect(bus);air(c,f,{a:.12,d:.62,v:.6,type:'bandpass',f0:700,f1:2600,q:1.1});air(c,f,{a:.05,d:.6,v:.25,type:'highpass',f0:4000,f1:6000});tone(c,bus,{t:.08,a:.2,d:.45,v:.05,f0:900,f1:2300})}],
 // thunder close by: a tearing crack, the blow, then it rolls away through the hills
 thunder:[3.6,(c,o)=>{const[sp,g]=space(c,2.8,.35,o);g.gain.value=1;const bus=c.createGain();bus.connect(o);bus.connect(sp);const hot=drive(c,1.4,bus);
  air(c,hot,{a:.012,d:.16,v:.4,type:'bandpass',f0:1900,f1:600,q:.6});air(c,hot,{t:.07,a:.004,d:.5,v:.9,f0:4200,f1:130});tone(c,hot,{t:.06,a:.004,d:.7,v:.9,f0:88,f1:29});
  const roll=fill(c,3.3,(d,n)=>{let y=0,e=0,k=1,w=0;for(let i=0;i<n;i++){if(w--<=0){k=rr(.15,1);w=rr(.06,.3)*SR}e+=(k-e)*.00012;y+=((rnd()*2-1)-y)*.018;d[i]=y*9*e*Math.pow(1-i/n,1.5)}});sample(c,bus,roll,{t:.16,v:.95,p:-.2});sample(c,sp,roll,{t:.3,v:.5,p:.45,rate:.83})}],
 // a spark of magic: a quick bright glide with a breath of air under it
 zap:[.8,(c,o)=>{const[sp,g]=space(c,.7,.8,o);g.gain.value=.45;const bus=c.createGain();bus.connect(o);bus.connect(sp);tone(c,bus,{a:.006,d:.3,v:.5,f0:1568,f1:392});tone(c,bus,{a:.006,d:.24,v:.25,f0:2349,f1:587,p:.3});tone(c,bus,{t:.05,a:.01,d:.3,v:.3,f0:784,f1:294,p:-.3});air(c,bus,{a:.03,d:.25,v:.22,type:'bandpass',f0:2600,f1:700,q:.8})}],
 // a party popper: the pop, its hollow tube, then a soft breath of falling streamers
 popper:[1.6,(c,o)=>{const[sp,g]=space(c,.8,.75,o);g.gain.value=.4;const bus=c.createGain();bus.connect(o);bus.connect(sp);air(c,bus,{a:.005,d:.07,v:.5,type:'bandpass',f0:1700,f1:700,q:.8});tone(c,bus,{d:.1,v:.9,f0:340,f1:85});air(c,bus,{d:.14,v:.45,f0:1500,f1:200});
  air(c,bus,{t:.08,a:.15,d:1,v:.12,type:'bandpass',f0:3200,f1:1500,q:.6,p:-.3})}],
 // fire blooming outward: deep and round, and smooth (snaps of burning powder sounded like a broken loudspeaker)
 boom:[2.4,(c,o)=>{const[sp,g]=space(c,1.9,.4,o);g.gain.value=.7;const bus=c.createGain();bus.connect(o);bus.connect(sp);const hot=drive(c,1.4,bus);tone(c,hot,{a:.003,d:.75,v:1,f0:105,f1:27});tone(c,hot,{a:.002,d:.12,v:.5,f0:260,f1:70});air(c,hot,{a:.012,d:.5,v:.6,f0:1500,f1:80});air(c,bus,{t:.05,a:.09,d:.9,v:.28,type:'bandpass',f0:900,f1:160,q:.6})}],
 gong:[3.2,(c,o)=>{const[sp,g]=space(c,2,.6,o);g.gain.value=.45;const bus=c.createGain();bus.connect(o);bus.connect(sp);[[1,1,2.8],[1.48,.6,2.3],[1.93,.5,2],[2.4,.42,1.7],[2.94,.36,1.4],[3.62,.3,1.1],[4.41,.24,.9],[5.33,.18,.7],[6.2,.13,.5]].forEach(([m,v,d],i)=>{for(const s of[-1,1])tone(c,bus,{a:.004+i*.012,d,v:v*.3,f0:146.8*m*(1+s*.0035),p:s*.35})});air(c,bus,{d:.06,v:.3,type:'bandpass',f0:1800,f1:700})}],
 // a run up the strings of a harp, each one really plucked, left to ring
 harp:[2.6,(c,o)=>{const[sp,g]=space(c,1.8,.75,o);g.gain.value=.5;const bus=c.createGain();bus.connect(o);bus.connect(sp);[293.7,370,392,440,587.3,740,784,880,1174.7,1480].forEach((f,i)=>sample(c,bus,pluck(c,f,1.9-i*.08),{t:i*.036,v:.75+.03*i,p:-.6+i*.13}));bell(c,bus,1760,.4,1.5,.07,.3);bell(c,bus,2349,.47,1.3,.045,-.3)}],
 // air torn aside by something very fast
 rush:[1,(c,o)=>{const[sp,g]=space(c,.9,.7,o);g.gain.value=.4;const bus=c.createGain();bus.connect(o);bus.connect(sp);air(c,bus,{a:.13,d:.5,v:.8,type:'bandpass',f0:420,f1:5200,q:.9,p:-.5});air(c,bus,{a:.13,d:.5,v:.8,type:'bandpass',f0:380,f1:4600,q:.9,p:.5});tone(c,bus,{d:.3,v:.6,f0:120,f1:42})}],
 // the star stone: a warm chord that opens up, with bells scattering out of it
 star:[3.6,(c,o)=>{const[sp,g]=space(c,2.6,.8,o);g.gain.value=.75;const bus=c.createGain();bus.connect(o);bus.connect(sp);const f=c.createBiquadFilter();f.type='lowpass';f.Q.value=.8;f.frequency.setValueAtTime(400,0);f.frequency.exponentialRampToValueAtTime(5200,.6);f.frequency.exponentialRampToValueAtTime(700,2.4);f.connect(bus);
  [146.8,220,293.7,370,440,587.3].forEach((h,i)=>{for(const s of[-1,0,1])tone(c,f,{t:i*.02,a:.22,d:1.9,v:.1,f0:h*(1+s*.004),type:'sawtooth',p:s*.6})});tone(c,bus,{a:.01,d:1.1,v:.55,f0:73.4,f1:49});[1174.7,1480,1760,2349,2960,2349,3520,1760].forEach((h,i)=>bell(c,bus,h,.1+i*.085+rnd()*.02,1.2,.13,i%2?.55:-.55));air(c,bus,{a:.35,d:.9,v:.16,type:'highpass',f0:3000,f1:9000})}]};

async function make(name){const[secs,build]=MAKE[name],C=window.OfflineAudioContext||window.webkitOfflineAudioContext,c=new C(2,Math.ceil(secs*SR),SR),out=c.createGain();out.connect(c.destination);build(c,out);
 const b=await new Promise((ok,no)=>{c.oncomplete=e=>ok(e.renderedBuffer);const p=c.startRendering();if(p&&p.then)p.then(ok,no)});
 // the same strength for every sound, and a soft end so none of them clicks
 let pk=.001;for(let k=0;k<2;k++){const d=b.getChannelData(k);for(let i=0;i<d.length;i++){const v=Math.abs(d[i]);if(v>pk)pk=v}}
 for(let k=0;k<2;k++){const d=b.getChannelData(k),n=d.length,e=4000;for(let i=0;i<n;i++)d[i]*=.9/pk*Math.min(1,(n-i)/e)}
 bufs[name]=b}
// the finished files in engine/snd (made from the recipes above by tools/make_sounds.py), at the loudspeaker's own rate so
// nothing has to be converted while the game plays. Where files cannot be fetched (the page opened straight from a folder)
// the sounds are built here instead
const NAMES=['boom','harp','rush','burst','popper','zap','thunder','gong','star','rocket','crackle'];
async function file(n,rate){const r=await fetch(HOME+n+'.mp3');if(!r.ok)throw new Error(r.status);const d=await r.arrayBuffer(),C=window.OfflineAudioContext||window.webkitOfflineAudioContext,c=new C(2,1,rate);
 bufs[n]=await new Promise((ok,no)=>{const p=c.decodeAudioData(d,ok,no);if(p&&p.then)p.then(ok,no)})}
B.load=async function(rate){if(started||!(window.OfflineAudioContext||window.webkitOfflineAudioContext))return;started=true;
 for(const n of NAMES){try{await file(n,rate||48000)}catch(e){try{await make(n);await new Promise(r=>setTimeout(r,30))}catch(e){console.warn('sound',n,e.message)}}}};
B.make=make;
B.ready=n=>!!bufs[n];B.names=()=>Object.keys(MAKE);B.buffer=n=>bufs[n];
B.play=function(ctx,out,name,{vol=1,rate=1,pan:p=0,when=0}={}){const b=bufs[name];if(!b)return false;
 // never a wall of noise: the same sound twice in an instant is one sound, and only so many ring at a time
 const t=ctx.currentTime+when;if(last[name]!=null&&Math.abs(t-last[name])<.045&&ctx===B._c)return true;if(live>=16)return true;last[name]=t;B._c=ctx;
 const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=b;s.playbackRate.value=rate;g.gain.value=vol;s.connect(g);let e=g;if(p&&ctx.createStereoPanner){e=ctx.createStereoPanner();e.pan.value=Math.max(-.8,Math.min(.8,p));g.connect(e)}e.connect(out);live++;s.onended=()=>{live--;s.disconnect();g.disconnect();if(e!==g)e.disconnect()};s.start(t+.02);return true};
})();
