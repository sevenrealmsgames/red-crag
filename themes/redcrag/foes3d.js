/* Drums of the Red Crag: the monsters in 3D, sculpted with engine/sculpt3d.js. A goblin on a wolf, an ogre, a cyclops and
   a storm roc: smooth, muscled parts on pivots, with teeth, horns, fur and feathers added, and an animation for each that
   says how the parts move while it prowls, waits, roars or is beaten.
   Size: about 3 to 4 units, facing +z, standing on y = 0. All original designs. */
(function(){
let S=null;
const rnd=(i,k=0)=>{const v=Math.sin(i*127.1+k*311.7)*43758.5453;return v-Math.floor(v)},rr=(a,b,i,k)=>a+(b-a)*rnd(i,k);
const THEME_FOES={
 build(id,k){const T=k.THREE;if(!S)S=window.Sculpt3D(T);
  const mesh=(g,m,p=[0,0,0],r=[0,0,0],s=1)=>{const o=new T.Mesh(g,m);o.position.set(...p);o.rotation.set(...r);if(s.length)o.scale.set(...s);else o.scale.setScalar(s);o.castShadow=true;return o};
  const piv=(p=[0,0,0],par)=>{const g=new T.Group();g.position.set(...p);if(par)par.add(g);return g};
  const L=S.limb,B=S.blob,C=S.lin,mix=S.mix,nz=S.noise;
  const root=new T.Group(),P={};root.userData.top=2.8;
  const light=c=>new T.MeshBasicMaterial({color:c,toneMapped:false});
  const gold=S.hide({kind:'bone',sc:9,bump:.012,amt:.55,rough:.36,metal:.55,env:1.1,rim:0x5a3a10});
  const goldCol=(x,y,z,nx,ny,nzz,s)=>mix(C(0x301608),C(0xd0803a),s*(.55+.45*nz(x*7,y*7,z*7)));
  // a soft halo of light round an eye or a flame
  const halo=k.foeHalo||(k.foeHalo=k.canvasTex(64,64,(x,w)=>{const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.18,'rgba(255,255,255,.55)');g.addColorStop(.45,'rgba(255,255,255,.14)');g.addColorStop(1,'rgba(255,255,255,0)');x.clearRect(0,0,w,w);x.fillStyle=g;x.fillRect(0,0,w,w)}));
  const flare=(par,p,size,col,op=.8)=>{const s=new T.Sprite(new T.SpriteMaterial({map:halo,color:col,transparent:true,opacity:op,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}));s.position.set(...p);s.scale.setScalar(size);par.add(s);return s};
  P.eyes=[];
  // steady movement: steps add up as it walks, so the legs slow down and stop with the body instead of racing when the
  // speed changes; a roar swells and fades instead of switching on and off
  const mv={last:null,w:0,step:0,roar:0,wag:0},move=(t,m,w,rate)=>{const dt=mv.last==null?0:Math.max(0,Math.min(.1,t-mv.last));mv.last=t;mv.w+=(w-mv.w)*Math.min(1,dt*3.5);mv.step+=dt*rate*mv.w;mv.roar+=((m==='taunt'?1:0)-mv.roar)*Math.min(1,dt*6);mv.wag+=dt*(1+mv.roar*1.6);return mv};
  // a burning eye sunk in its socket: a slit of darkness, and light that spills out
  const eye=(par,x,y,z,r,col,hot,slit=true)=>{for(const s of[-1,1]){const e=piv([s*x,y,z],par);e.rotation.set(0,s*.25,s*.5);e.scale.set(1.35,.72,1);e.add(mesh(new T.SphereGeometry(r,16,12),light(col)),mesh(new T.SphereGeometry(r*.66,14,10),light(hot),[0,0,r*.42]));if(slit)e.add(mesh(new T.SphereGeometry(r*.5,10,8),light(0x080000),[0,0,r*.9],[0,0,s*-.5],[.3,1.5,.6]));P.eyes.push(flare(par,[s*x*1.02,y,z+r*1.5],r*9,col))}};
  // motes that rise off a monster: embers, flies, ghost-light
  const motes=(n,col,size,box,rise)=>{const g=new T.BufferGeometry(),p=new Float32Array(n*3),m=new T.PointsMaterial({map:halo,color:col,size,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});g.setAttribute('position',new T.BufferAttribute(p,3));g.boundingBox=new T.Box3(new T.Vector3(-.2,.5,-.2),new T.Vector3(.2,.9,.2)); // faded motes are parked far away: keep them out of the camera's measurements
   const o=new T.Points(g,m);o.frustumCulled=false;root.add(o);
   return t=>{m.size=size*root.getWorldScale(_w).x;for(let i=0;i<n;i++){const u=(t*rr(.25,.6,i,1)*rise+rnd(i,2))%1,a=rnd(i,3)*6.283+t*rr(-.7,.7,i,4);p[i*3]=Math.cos(a)*box[0]*rr(.35,1,i,5);p[i*3+1]=box[1]+u*box[3];p[i*3+2]=Math.sin(a)*box[2]*rr(.35,1,i,6);if(u>.92)p[i*3+1]=-99}g.attributes.position.needsUpdate=true}},_w=new T.Vector3();

  /* ================= Skrag the Wolf Rider: a wiry goblin with a spear, on a huge scarred mountain wolf ================= */
  if(id==='skrag'){
   const coat=S.hide({kind:'fur',sc:34,bump:.03,amt:.55,rim:0x34343a,rough:.92}),horn=S.hide({kind:'bone',sc:22,bump:.008,amt:.3,rough:.42,rim:0x40200a}),tuft=S.hide({kind:'fur',sc:20,bump:.02,amt:.4,rim:0x3c3c44,rough:.92});
   const dark=C(0x2a2a30),grey=C(0x77757a),skin=C(0xc4bcae),fur=(x,y,z,nx,ny,nzz,s)=>mix(mix(dark,grey,nz(x*5,y*5,z*5)*.8),skin,Math.max(0,-ny)*.55);
   const b=piv([0,1.4,0],root);P.body=b;
   const rib=(x,y,z)=>{const m=Math.max(0,Math.min(1,(Math.abs(x)-.12)*7))*Math.max(0,Math.min(1,(z+.12)*6))*Math.max(0,Math.min(1,(.95-z)*6))*Math.max(0,Math.min(1,(.46-y)*5))*Math.max(0,Math.min(1,(y+.42)*6));return m*(.5+.5*Math.sin(z*27+y*4.5))};
   b.add(mesh(S.clay('sk-body',{cell:.036,ops:[B([0,.08,.45],[.38,.54,.62],.14),L([0,.14,.1],[0,.2,-.62],.25,.17,.16),B([0,.1,-.82],[.27,.31,.34],.12),L([0,.58,.8],[0,.42,-.1],.1,.075,.1),L([0,.42,-.1],[0,.4,-.9],.075,.08,.08),L([.2,.62,.62],[.35,.06,.74],.15,.21,.1).both(),B([.27,-.04,-.84],[.17,.37,.29],.09).both(),L([0,.36,.8],[0,.46,1.14],.32,.25,.14),L([.1,.52,-.75],[.3,.2,-.9],.09,.12,.07).both()],
    disp:(x,y,z)=>rib(x,y,z)*.012+(nz(x*9,y*9,z*9)-.5)*.022,col:(x,y,z,nx,ny,nzz,s)=>{const r=rib(x,y,z),c=mix(fur(x,y,z,nx,ny,nzz,s),C(0x8a6a52),0);return c}}),coat));
   const n=piv([0,.44,1.06],b);P.neck=n;n.add(mesh(S.clay('sk-neck',{cell:.036,ops:[L([0,-.08,-.16],[0,.1,.36],.28,.19,.08),L([.12,-.1,.02],[.07,-.02,.36],.1,.08,.06).both()],disp:(x,y,z)=>(nz(x*9,y*9,z*9)-.5)*.03,col:fur}),coat));
   const h=piv([0,.14,.4],n);P.head=h;h.scale.setScalar(1.3);
   // the skull shows through: heavy brows, sunken eyes, hollow cheeks and a wrinkled, snarling muzzle
   h.add(mesh(S.clay('sk-head',{cell:.0195,ops:[B([0,.1,-.02],[.235,.215,.3],.05),L([0,.04,.2],[0,-.035,.8],.155,.085,.09),L([0,.145,.16],[0,.04,.78],.07,.045,.07),B([0,.0,.89],[.07,.055,.055],.03),L([.045,.175,.33],[.23,.3,.1],.055,.06,.05).both(),L([.22,.0,.2],[.13,-.05,.52],.07,.045,.06).both(),B([.12,.115,.315],[.085,.052,.085],.03).dig().both(),B([.235,-.09,.42],[.08,.085,.16],.06).dig().both(),B([0,-.2,.55],[.085,.1,.4],.05).dig(),B([.034,.005,.945],[.018,.016,.03],.012).dig().both()],
    disp:(x,y,z)=>(z>.35&&z<.8&&Math.abs(x)>.04&&y>-.08?Math.sin(z*62+Math.abs(x)*34)*.0075*Math.min(1,(z-.35)*8):0)+(nz(x*17,y*17,z*17)-.5)*.012,
    col:(x,y,z,nx,ny,nzz,s)=>{let c=fur(x,y,z,nx,ny,nzz,s);const bone=Math.max(0,Math.min(1,(nz(x*7+3,y*7,z*7)-.5)*16))*(z>.12?1:.15);if(y<.07&&z>.1)c=mix(c,C(0xd8d0c0),.55);if(Math.abs(x-.1-(y-.1)*.5)<.018&&z>.15&&y>.02)c=C(0xd08a7a);if(z>.84)c=C(0x0c0808);if(y<-.07&&z>.15)c=mix(c,C(0x5a1410),.8);const d=Math.hypot(Math.abs(x)-.12,y-.115,(z-.33)*.7);return[c[0],c[1],c[2],0]}}),coat));
   eye(h,.118,.112,.3,.036,0xffa018,0xfff0a0);
   const tooth=(x,y,z,l,dn,i)=>({p:[x,y,z],d:[x*.5,dn,.18],l,r:.014+l*.085,b:[0,0,-.12*dn],c0:0x7a5a34,c1:0xf4e6c4}),up=[],low=[];
   for(const s of[-1,1]){up.push(tooth(s*.07,-.045,.76,.25,-1,1),tooth(s*.028,-.07,.84,.075,-1,2));for(let i=0;i<6;i++)up.push(tooth(s*(.088+i*.008),-.05,.67-i*.07,rr(.07,.13,i,s+2),-1,i));low.push(tooth(s*.052,.015,.62,.19,1,3),tooth(s*.02,.02,.67,.06,1,4));for(let i=0;i<5;i++)low.push(tooth(s*(.066+i*.009),.01,.53-i*.07,rr(.06,.11,i,s+5),1,i))}
   h.add(mesh(S.spikes('sk-up',up),horn));
   const jaw=piv([0,-.1,.1],h);P.jaw=jaw;jaw.add(mesh(S.clay('sk-jaw',{cell:.0195,ops:[L([0,-.05,.1],[0,-.045,.64],.085,.052,.05),L([.15,.03,-.04],[.07,-.05,.32],.06,.05,.05).both(),B([0,.04,.36],[.05,.05,.34],.04).dig()],disp:(x,y,z)=>(nz(x*15,y*15,z*15)-.5)*.014,col:(x,y,z,nx,ny,nzz,s)=>ny>.2?C(0x4a0f0c):fur(x,y,z,nx,ny,nzz,s)}),coat),mesh(S.spikes('sk-low',low),horn),
    mesh(S.clay('sk-tongue',{cell:.018,ops:[L([0,.0,.1],[0,.035,.4],.05,.045,.04),L([0,.035,.4],[.015,-.03,.66],.044,.028,.04),L([0,.06,.1],[0,.085,.45],.012,.008,.02).dig()],col:()=>C(0x9a1c1c)}),S.hide({kind:'bone',sc:40,bump:.004,amt:.2,rough:.25})));
   // ropes of drool between the fangs
   P.drool=[-1,1].map((s,i)=>{const o=mesh(new T.ConeGeometry(.008,.26,5),new T.MeshStandardMaterial({color:0xffe8c8,transparent:true,opacity:.5,roughness:.05}),[s*.066,-.2,.75],[Math.PI,0,0]);h.add(o);return o});
   // tall, torn ears laid half back
   for(const s of[-1,1]){const e=mesh(S.sheet('sk-ear',12,8,(u,v)=>{const tear=(u>.4&&u<.5&&v>.35?.5:1)*(u>.66&&u<.74&&v<-.4?.55:1),w=.15*Math.pow(Math.sin(Math.PI*Math.min(1,u*.86+.17)),.8)*(1-u*.35)*tear;return{p:[v*w,u*.74,-.02-v*v*w*-.9+u*u*-.2],c:mix(mix(C(0x3a383c),C(0x9a6a5c),Math.max(0,1-Math.abs(v)*1.5)*.8),C(0x0c0808),u*u)}}),S.hide({kind:'fur',sc:30,bump:.015,amt:.4,rim:0x4a5468,side:T.DoubleSide}),[s*.15,.24,-.08],[-.2,s*.35,s*-.34],[1.15,.62,1]);h.add(e)}
   // the mane: hundreds of stiff, dark spikes of fur down the neck and back
   const hair=(key,N,at)=>{const l=[];for(let i=0;i<N;i++)l.push(at(i));return S.spikes(key,l,{seg:4,rings:3})},DK=0x3a383c,TIP=0xc8c2b8;
   b.add(mesh(hair('sk-mane',190,i=>{const t=rnd(i,1),z=1.1-t*1.95,a=(rnd(i,2)-.5)*2*(1.15-t*.6),R=z>.2?.3:.2,y=.36+(z>.2?.16:.12);return{p:[Math.sin(a)*R,y+Math.cos(a)*R*.55-.06,z],d:[Math.sin(a)*.9,.85,-.75],l:rr(.26,.5,i,3)*(1.15-t*.45),r:rr(.03,.055,i,4),b:[0,-.28,-.45],c0:DK,c1:TIP,flat:.5}}),tuft));
   n.add(mesh(hair('sk-ruff',170,i=>{const a=(rnd(i,1)-.5)*4.6,z=rr(-.16,.3,i,2),R=.22-z*.1;return{p:[Math.sin(a)*R,.02+z*.3+Math.cos(a)*R,z],d:[Math.sin(a),Math.cos(a)*.9,-.8],l:rr(.26,.5,i,3),r:rr(.032,.055,i,4),b:[0,-.25,-.4],c0:DK,c1:TIP,flat:.5}}),tuft));
   h.add(mesh(hair('sk-brow',34,i=>{const a=(rnd(i,1)-.5)*2.6;return{p:[Math.sin(a)*.2,.12+Math.cos(a)*.16,rr(-.2,.04,i,2)],d:[Math.sin(a)*.8,.6,-1],l:rr(.14,.3,i,3),r:.022,b:[0,.1,-.2],c0:DK,c1:TIP,flat:.5}}),tuft));
   // long, wasted legs with hooked claws
   const claws=(key,z,y)=>S.spikes(key,[-1,0,1].map(i=>({p:[i*.075,y,z+(i?0:.03)],d:[i*.25,-.12,1],l:.2,r:.032,b:[0,-.55,0],c0:0x1a1210,c1:0xcdb48a})),{seg:6,rings:5}),toes=(y,z)=>[-1,0,1].map(i=>L([i*.05,y+.05,z],[i*.075,y,z+.19+(i?0:.03)],.052,.04,.03));
   const fore=S.clay('sk-fore',{cell:.03,ops:[L([0,.02,0],[.02,-.5,-.14],.15,.095,.08),L([.02,-.5,-.14],[0,-1.08,.04],.1,.056,.05),B([.02,-.5,-.18],[.07,.08,.08],.05),L([0,-1.08,.04],[0,-1.3,.12],.06,.075,.05),...toes(-1.34,.12)],disp:(x,y,z)=>(nz(x*10,y*10,z*10)-.5)*.02,col:fur}),
    hind=S.clay('sk-hind',{cell:.03,ops:[L([0,.05,0],[0,-.42,.22],.2,.115,.09),L([0,-.42,.22],[0,-.86,-.2],.105,.052,.06),B([0,-.87,-.23],[.05,.07,.06],.04),L([0,-.86,-.2],[0,-1.3,.02],.052,.062,.05),...toes(-1.34,.02)],disp:(x,y,z)=>(nz(x*10,y*10,z*10)-.5)*.02,col:fur});
   P.legs=[];for(const[x,z,f]of[[-.31,.72,1],[.31,.72,1],[-.25,-.84,0],[.25,-.84,0]]){const l=piv([x,-.02,z],b);l.add(mesh(f?fore:hind,coat),mesh(f?claws('sk-cf',.28,-1.34):claws('sk-ch',.18,-1.34),horn));P.legs.push(l);if(f){l.add(mesh(S.clay('sk-cuff',{cell:.022,ops:[L([0,-.86,-.02],[0,-1.0,.02],.1,.105,.02),L([0,-.8,-.04],[0,-1.06,.04],.07,.062,.02).dig()],disp:(x,y,z)=>(nz(x*14,y*14,z*14)-.5)*.018,col:goldCol}),gold))}}
   // a whip of a tail, all vertebrae and hackles
   P.tail=[];let par=b,at=[0,.3,-1.08];for(let i=0;i<5;i++){const t=piv(at,par);const r=.085-i*.013;t.add(mesh(S.clay('sk-t'+i,{cell:.022,ops:[L([0,0,.04],[0,0,-.3],r,r*.78,.03),B([0,r*.6,-.13],[r*.5,r*.8,.06],.03)],col:fur}),coat),mesh(hair('sk-th'+i,12,q=>({p:[rr(-.04,.04,q,i),.03,-q*.026],d:[rr(-.7,.7,q,i+9),1,-1.2],l:rr(.12,.26,q,i+4)*(1+(i==4)*.6),r:.02,b:[0,-.2,-.4],c0:DK,c1:TIP,flat:.5})),tuft));P.tail.push(t);par=t;at=[0,0,-.28]}
   // a broken collar of spiked gold with a cracked red stone
   n.add(mesh(S.clay('sk-collar',{cell:.026,ops:[L([0,-.01,-.1],[0,.03,.04],.33,.31,.02),L([0,-.06,-.3],[0,.1,.2],.275,.255,.02).dig(),B([.27,.2,-.02],[.1,.12,.2],.02).dig()],disp:(x,y,z)=>(nz(x*12,y*12,z*12)-.5)*.03,col:goldCol}),gold),mesh(S.spikes('sk-cs',[...Array(9)].map((_,i)=>{const a=-2.2+i*.55;return{p:[Math.sin(a)*.3,-Math.cos(a)*.3+.01,-.02],d:[Math.sin(a),-Math.cos(a),.1],l:.17,r:.035,c0:0x6a4616,c1:0xf0c060}})),gold));
   n.add(mesh(new T.OctahedronGeometry(.06,0),new T.MeshStandardMaterial({color:0xd8e0ea,roughness:.3}),[0,-.3,.04]));
   
   b.add(mesh(hair('sk-coat',430,i=>{const z=1.0-rnd(i,1)*1.95,a=(rnd(i,2)-.5)*4.7,q=z>.15?.4:z>-.5?.27:.3,y=.1+(z>.15?0:.04);return{p:[Math.sin(a)*q,y+Math.cos(a)*q*1.22,z],d:[Math.sin(a)*.75,Math.cos(a)*.3-.55,-1],l:rr(.2,.36,i,3),r:rr(.04,.065,i,4),b:[0,-.35,-.1],c0:Math.cos(a)<-.3?0x8a8278:0x4a484c,c1:Math.cos(a)<-.2?0xe0d8c8:0x9a968e,flat:.45}}),tuft));
   // ---------- Skrag: a scrawny green goblin in a leather jerkin, knees up, one hand on the reins and a spear in the other ----------
   const G=piv([0,.6,-.12],b),gs=S.hide({kind:'bone',sc:16,bump:.012,amt:.3,rough:.62,rim:0x2c4010}),green=C(0x86b23c),gdark=C(0x3c5a1a),leather=C(0x6a3a1e),ldark=C(0x2e160a),gcol=(x,y,z)=>mix(green,gdark,nz(x*8,y*8,z*8)*.75),lcol=(x,y,z)=>mix(leather,ldark,nz(x*7,y*9,z*7));G.scale.setScalar(1.12);
   G.add(mesh(S.clay('sg-body',{cell:.022,ops:[B([0,.3,-.02],[.2,.29,.17],.07),B([0,.06,-.02],[.23,.15,.2],.07),L([0,.5,.0],[0,.68,.1],.1,.07,.05),L([.1,.52,.0],[.27,.5,.02],.1,.085,.05).both(),
     L([.18,.06,.06],[.44,.0,.3],.1,.08,.06).both(),L([.44,.0,.3],[.47,-.38,.14],.07,.05,.05).both(),B([.48,-.43,.23],[.065,.05,.14],.04).both()],
     col:(x,y,z)=>Math.abs(x)>.36&&y<-.2?lcol(x,y,z):Math.abs(x)>.3||y>.56?gcol(x,y,z):y<.17&&y>.1?mix(C(0xc87a34),C(0x5a2a10),nz(x*9,y*9,z*9)*.6):y<.1?mix(C(0x4a3a30),C(0x241812),nz(x*8,y*8,z*8)):Math.abs(x)<.025&&z>.05?C(0xe0b070):lcol(x,y,z)}),gs));
   // shoulder plates of beaten bronze, with spikes
   for(const s of[-1,1]){G.add(mesh(S.clay('sg-pad',{cell:.02,ops:[B([0,0,0],[.14,.1,.14],.03),B([0,-.07,0],[.13,.08,.13],.02).dig()],col:goldCol}),gold,[s*.28,.56,.02],[0,0,s*-.5]),mesh(S.spikes('sg-ps'+s,[-1,0,1].map(i=>({p:[s*.28+s*Math.abs(i)*-.02,.62,.02+i*.08],d:[s*.7,1,i*.3],l:.16,r:.03,c0:0x7a4418,c1:0xf6d09a}))),gold))}
   // the hand on the reins, and the reins themselves
   G.add(mesh(S.clay('sg-rein',{cell:.02,ops:[L([.28,.5,.04],[.4,.26,.2],.06,.05,.04),L([.4,.26,.2],[.14,.2,.46],.05,.042,.04),B([.1,.2,.5],[.065,.055,.06],.03)],col:(x,y,z)=>z>.3&&z<.4?lcol(x,y,z):gcol(x,y,z)}),gs));
   for(const s of[-1,1])G.add(mesh(S.tube('sg-st'+s,[[.1,.2,.5],[s*.16,.12,.8],[s*.2,.1,1.2],[s*.17,.14,1.5]],()=>.014,18,6,()=>C(0x4a2410)),gs));
   const sp=piv([-.28,.52,.02],G);P.sp=sp;sp.add(mesh(S.clay('sg-arm',{cell:.02,ops:[L([0,0,0],[-.24,-.02,.08],.065,.055,.04),L([-.24,-.02,.08],[-.28,.3,.2],.052,.045,.04),B([-.28,.36,.22],[.065,.065,.06],.03)],col:(x,y,z)=>y>.15&&y<.26?lcol(x,y,z):gcol(x,y,z)}),gs));
   const spear=piv([-.28,.36,.22],sp);spear.rotation.set(1.05,0,.12);spear.add(mesh(new T.CylinderGeometry(.022,.026,2.3,8),new T.MeshStandardMaterial({color:0x7a4a26,roughness:.8})),mesh(S.clay('sg-tip',{cell:.02,ops:[L([0,0,0],[0,.36,0],.09,.006,.02)],col:(x,y,z)=>mix(C(0xd8dee8),C(0x6a7280),Math.abs(x)*9)}),S.hide({kind:'bone',sc:20,bump:.006,amt:.3,rough:.3,metal:.8,env:1.2}),[0,1.14,0],[0,0,0],[1,1,.3]),mesh(S.spikes('sg-fe',[0,1,2,3,4].map(i=>({p:[0,1.04-i*.03,0],d:[Math.sin(i*2.5),-.9,Math.cos(i*2.5)],l:.26,r:.03,flat:.3,c0:0xd8301c,c1:0x7a1408}))),gs));
   // his head: long ears, a long nose, a wide grin, and a dented bronze cap with a spike on it
   const gh=piv([0,.7,.12],G);P.gh=gh;gh.scale.setScalar(1.25);
   gh.add(mesh(S.clay('sg-head',{cell:.0165,ops:[B([0,.19,.0],[.2,.19,.2],.04),B([0,.09,.1],[.15,.1,.13],.06),L([.02,.215,.17],[.165,.27,.1],.038,.028,.03).both(),L([0,.2,.17],[0,.1,.44],.04,.026,.03),B([0,.095,.45],[.04,.035,.04],.03),B([.12,.11,.13],[.055,.045,.055],.04).both(),B([.085,.175,.2],[.05,.036,.05],.018).dig().both(),B([0,.035,.2],[.125,.03,.11],.02).dig()],disp:(x,y,z)=>(nz(x*18,y*18,z*18)-.5)*.01,
     col:(x,y,z)=>y>.275+z*.12?goldCol(x,y,z,0,0,0,1):Math.abs(y-.035)<.028&&z>.17?C(0x3a0c08):Math.hypot(Math.abs(x)-.1,y-.06)<.02&&z>.1?C(0x50701e):gcol(x,y,z)}),gs),mesh(S.clay('sg-rim',{cell:.018,ops:[L([-.15,.3,.1],[.15,.3,.1],.03,.03,.02),L([.15,.3,.1],[.19,.27,-.08],.03,.03,.02).both()],col:goldCol}),gold),mesh(S.spikes('sg-cap',[{p:[0,.36,0],d:[0,1,-.1],l:.2,r:.045,c0:0x8a4a1c,c1:0xffe0b0}]),gold));
   eye(gh,.083,.175,.175,.026,0xffd818,0xffffc0);for(const e of P.eyes.slice(-2))e.scale.setScalar(.12);
   gh.add(mesh(S.spikes('sg-teeth',[...Array(9)].flatMap((_,i)=>{const x=(i-4)*.025;return[{p:[x,.06,.235-Math.abs(x)*.4],d:[0,-1,.1],l:.034+.016*(i%2),r:.011,c0:0xe8d8a0,c1:0xfff4d0},...(i%2?[{p:[x,.012,.225-Math.abs(x)*.4],d:[0,1,.1],l:.04,r:.011,c0:0xe8d8a0,c1:0xfff4d0}]:[])]})),gs));
   for(const s of[-1,1]){const e=piv([s*.17,.19,-.01],gh);e.add(mesh(S.sheet('sg-ear'+s,14,8,(u,v)=>{const wd=.085*Math.pow(Math.sin(Math.PI*Math.min(1,.16+u*.84)),.75)*(u>.5&&u<.6&&v>.4?.6:1);return{p:[s*u*.46,u*.2+v*wd,-u*.12+v*v*.035],c:mix(mix(gdark,C(0xb86a5a),Math.max(0,1-Math.abs(v)*1.6)*.6),green,Math.abs(v)*.8)}}),S.hide({kind:'bone',sc:14,bump:.01,amt:.3,rough:.65,rim:0x2c4010,side:T.DoubleSide})));e.userData.s=s;(P.ge=P.ge||[]).push(e);if(s>0)e.add(mesh(new T.TorusGeometry(.04,.009,6,16),new T.MeshStandardMaterial({color:0xe89a4a,metalness:.35,roughness:.3}),[.16,.0,-.02]))}
   // a saddle blanket and girths
   b.add(mesh(S.clay('sg-sad',{cell:.032,ops:[L([0,.22,.2],[0,.26,-.42],.335,.3,.05),L([0,-.1,.2],[0,-.08,-.42],.34,.3,.02).dig()],col:(x,y,z)=>Math.abs(z+.12)>.24?C(0xe0a050):Math.sin(z*40)*Math.sin(y*30)>.55?C(0xe8c888):mix(C(0x8a2416),C(0x4a1008),nz(x*6,y*6,z*6))}),S.hide({kind:'wrap',sc:30,bump:.008,amt:.25,rough:.95})));
   P.gob=(t,s,w,roar)=>{G.position.y=.6+Math.abs(s)*.05*w;G.rotation.x=.1+Math.sin(t*1.9)*.03-roar*.1;gh.rotation.set(.1+Math.sin(t*1.6)*.05-roar*.15,Math.sin(t*.8+1)*.35*(1-roar),Math.sin(t*1.1)*.08+roar*Math.sin(t*16)*.06);sp.rotation.x=Math.sin(t*1.3)*.08-roar*(.5+.15*Math.sin(t*14));P.ge.forEach((e,i)=>e.rotation.z=e.userData.s*(.1*Math.sin(t*2.3+i*2)+roar*.25))};

   root.userData.top=3.9;root.userData.anim=(t,m,w0)=>{S.tick(t);move(t,m,w0,8);const w=mv.w,roar=mv.roar,s=Math.sin(mv.step);P.legs.forEach((l,i)=>l.rotation.x=(i==0||i==3?s:-s)*.5*w+(i<2?.06:-.04));
    b.position.y=1.4+Math.abs(s)*.07*w+Math.sin(t*1.9)*.018-roar*.06;b.rotation.x=.05-roar*.12;P.tail.forEach((q,i)=>{q.rotation.x=.34-i*.1+Math.sin(t*2.2-i*.6)*.1;q.rotation.y=Math.sin(mv.wag*2.6-i*.7)*.2});
    P.neck.rotation.x=.3+Math.sin(t*1.3)*.05-roar*.36;P.head.rotation.x=.02-roar*.02+Math.sin(t*1.9)*.03;P.head.rotation.y=Math.sin(t*.7)*.28*(1-roar);P.head.rotation.z=Math.sin(t*.9)*.07+roar*Math.sin(t*9)*.025;
    P.jaw.rotation.x=.42+Math.sin(t*1.9)*.05+roar*(.42+.07*Math.sin(t*27));P.drool.forEach((d,i)=>{d.scale.y=.6+.5*Math.abs(Math.sin(t*.8+i*2))});const fl=.75+.25*Math.sin(t*7)*Math.sin(t*3.1);P.eyes.forEach(e=>e.material.opacity=fl);P.gob(t,s,w,roar)}}


  /* ================= two giants share a frame: broad body, thick limbs on pivots, a head with a jaw that drops ================= */
  else if(id==='gorm'||id==='brakka'){const O=id==='gorm',K=O?'og-':'cy-';
   // Gorm: warm, warty, well-fed hide. Brakka: rock-hard skin, cracked, with heat in the cracks
   const hide=O?S.hide({kind:'bone',sc:9,bump:.025,amt:.4,rough:.72,rim:0x5a3418}):S.hide({kind:'bone',sc:8,bump:.05,amt:.6,glow:0xe04408,rim:0x4a1c0c,rough:.8}),horn=S.hide({kind:'bone',sc:20,bump:.01,amt:.35,rough:.45,rim:0x40200a}),fur=S.hide({kind:'fur',sc:18,bump:.02,amt:.5,rough:.95,rim:0x3a2414}),cloth=S.hide({kind:'wrap',sc:22,bump:.012,amt:.35,rough:.95}),ringM=new T.MeshStandardMaterial({color:0xd08a44,metalness:.35,roughness:.35});
   const c0=O?C(0xc08a58):C(0x8e6a62),c1=O?C(0x6a4026):C(0x40282a),pale=O?C(0xe0b888):C(0xb08a7c),leather=C(0x5a3018),ldark=C(0x241008);
   const sk=(x,y,z,nx=0,ny=0)=>{const g=nz(x*4,y*4,z*4);let c=mix(c0,c1,Math.min(1,g*g*1.5+Math.max(0,-ny)*.2));if(O&&nz(x*15+5,y*15,z*15)>.83)c=mix(c,C(0x8a4a34),.7);if(!O){const v=Math.abs(nz(x*5+2,y*5,z*5)-.5);return[c[0],c[1],c[2],v<.02?.5:0]}return c},lc=(x,y,z)=>mix(leather,ldark,nz(x*7,y*7,z*7));
   const b=piv([0,1.15,0],root);P.body=b;
   const strap=(x,y)=>Math.abs(y-(1.02+x*(O?.75:-.8)))<.075;
   b.add(mesh(S.clay(K+'body',{cell:.04,ops:O?[B([0,.5,.1],[.62,.56,.54],.14),B([0,1.08,.0],[.58,.4,.4],.16),L([.3,1.28,-.02],[.66,1.22,-.02],.25,.25,.12).both(),B([0,.08,0],[.5,.28,.4],.12),B([0,1.35,-.16],[.42,.26,.28],.12),B([.24,1.06,.34],[.24,.17,.13],.1).both(),B([0,.4,.66],[.05,.05,.07],.03).dig()]
      :[B([0,.48,.02],[.44,.42,.34],.12),B([0,1.08,.02],[.62,.42,.4],.14),L([.32,1.3,-.02],[.72,1.24,-.02],.25,.26,.12).both(),B([0,.08,0],[.42,.26,.34],.12),B([0,1.36,-.14],[.44,.26,.28],.12),B([.25,1.08,.35],[.27,.2,.13],.06).both(),B([.1,.62,.3],[.1,.08,.08],.04).both(),B([.1,.42,.3],[.09,.08,.08],.04).both()],
     disp:(x,y,z)=>(nz(x*6,y*6,z*6)-.5)*(O?.03:.06),col:(x,y,z,nx,ny)=>y<.16?lc(x,y,z):y<.27?mix(C(0x8a4a1c),ldark,nz(x*9,y*9,z*9)*.8):strap(x,y)&&z>-.5?(Math.abs(strap?y-(1.02+x*(O?.75:-.8)):1)>.058?C(0xc07a3c):lc(x,y,z)):O&&z>.3&&y<.95&&y>.3&&Math.abs(x)<.45?mix(sk(x,y,z,nx,ny),pale,.45):sk(x,y,z,nx,ny)}),hide));
   // a fur kilt, and a belt buckle: a boar's skull for Gorm, a bronze sun for Brakka
   b.add(mesh(S.spikes(K+'kilt',[...Array(150)].map((_,i)=>{const a=rnd(i,1)*6.283,ro=rnd(i,2)*.22,q=O?.5:.42;return{p:[Math.sin(a)*q,.2-ro,Math.cos(a)*(q-.06)],d:[Math.sin(a)*.5,-1,Math.cos(a)*.5],l:rr(.3,.5,i,3),r:rr(.04,.07,i,4),flat:.4,c0:O?0x3a2416:0x2a1c1c,c1:O?0x8a6040:0x6a4a3c}}),{seg:4,rings:3}),fur));
   b.add(mesh(S.clay(K+'buck',{cell:.02,ops:O?[B([0,0,0],[.13,.14,.08],.04),B([0,-.12,.03],[.07,.08,.06],.04),B([.05,.02,.07],[.035,.035,.04],.01).dig().both()]:[B([0,0,0],[.15,.15,.05],.03),B([0,0,.05],[.07,.07,.04],.02)],col:O?(x,y,z)=>mix(C(0xf0e2c4),C(0x8a6a44),nz(x*14,y*14,z*14)*.7):goldCol}),O?horn:gold,[0,.2,O?.5:.4]));
   if(O)b.add(mesh(S.spikes('og-bt',[-1,1].map(s=>({p:[s*.06,.1,.56],d:[s*.8,.5,.5],l:.15,r:.025,b:[0,.5,0],c0:0xf0e2c4,c1:0xfff4dc}))),horn));
   // shoulder armour: a bearskin for Gorm, a spiked bronze plate for Brakka
   if(O)b.add(mesh(S.spikes('og-cape',[...Array(230)].map((_,i)=>{const a=(rnd(i,1)-.5)*3.5+Math.PI,t=rnd(i,2),q=.46+t*.12;return{p:[Math.sin(a)*q*1.45,1.54-t*.36,-.08+Math.cos(a)*q*.75],d:[Math.sin(a)*.8,-.75,Math.cos(a)*.8],l:rr(.26,.46,i,3),r:rr(.04,.075,i,4),flat:.45,c0:0x2a1a12,c1:0x7a5236}}),{seg:4,rings:3}),fur));
   else b.add(mesh(S.clay('cy-pad',{cell:.026,ops:[B([0,0,0],[.33,.25,.33],.04),B([0,-.14,0],[.32,.24,.32],.03).dig()],disp:(x,y,z)=>(nz(x*10,y*10,z*10)-.5)*.02,col:goldCol}),gold,[.76,1.3,0],[0,0,-.35]),mesh(S.spikes('cy-ps',[[0,.25,0],[.16,.2,.1],[.14,.2,-.14],[-.12,.22,.14],[-.1,.22,-.14]].map(p=>({p:[.78+p[0],1.28+p[1],p[2]],d:[p[0]*2+.3,1,p[2]*2],l:.26,r:.05,c0:0x7a4418,c1:0xffdcaa}))),gold));
   // legs like tree stumps
   P.legs=[];const leg=S.clay(K+'leg',{cell:.036,ops:[L([0,.02,0],[0,-.48,.05],O?.26:.23,.19,.08),L([0,-.48,.05],[0,-.96,0],.2,.16,.06),B([0,-1.04,.14],[.2,.11,.3],.06),...[-.12,0,.12].map(x=>B([x,-1.07,.42],[.07,.07,.08],.03))],disp:(x,y,z)=>(nz(x*8,y*8,z*8)-.5)*.03,col:(x,y,z,nx,ny)=>y<-.6&&y>-.86&&!O?lc(x,y,z):sk(x,y,z,nx,ny)}),nails=S.spikes(K+'tn',[-.12,0,.12].map(x=>({p:[x,-1.05,.46],d:[x*.6,-.15,1],l:.1,r:.045,flat:.6,c0:0x6a4a2c,c1:0x2a1a10})));
   for(const s of[-1,1]){const l=piv([s*.29,-.02,0],b);l.rotation.y=s*.16;l.add(mesh(leg,hide),mesh(nails,horn));P.legs.push(l)}
   // arms: big fists, bound wrists
   P.arms=[];const arm=S.clay(K+'arm',{cell:.034,ops:[L([0,.02,0],[.1,-.46,.02],.22,.17,.08),B([.04,-.2,.06],[.18,.2,.17],.06),L([.1,-.46,.02],[.04,-.92,.26],.19,.14,.06),B([.02,-1.04,.36],[.17,.17,.15],.06),...[-.1,-.033,.033,.1].map(x=>L([.02+x,-1.05,.48],[.02+x,-1.15,.42],.048,.045,.02)),L([-.12,-.98,.4],[-.06,-1.04,.53],.05,.045,.03)],disp:(x,y,z)=>(nz(x*8,y*8,z*8)-.5)*.03,col:(x,y,z,nx,ny)=>y<-.66&&y>-.86?(O?lc(x,y,z):goldCol(x,y,z,0,0,0,1)):sk(x,y,z,nx,ny)});
   for(const s of[-1,1]){const a=piv([s*(O?.74:.8),1.22,0],b),q=piv([0,0,0],a);q.scale.x=s;q.add(mesh(arm,hide));P.arms.push(a);a.userData.s=s}
   if(O){// his club: a young tree, roots and all, with an iron band
    const cl=piv([.03,-1.04,.42],P.arms[1]);P.club=cl;cl.rotation.set(-.35,0,-.42);const wood=S.hide({kind:'fur',sc:9,bump:.05,amt:.5,rough:.95,rim:0x3a2010});
    cl.add(mesh(S.clay('og-club',{cell:.036,ops:[L([0,-.35,0],[0,.5,0],.075,.1,.04),L([0,.5,0],[.03,1.5,0],.1,.25,.06),B([.03,1.6,0],[.28,.26,.28],.1),L([.1,1.2,.05],[.4,1.5,.15],.08,.04,.06),L([-.08,1.0,0],[-.34,1.22,-.1],.07,.035,.06),L([0,1.6,.1],[.05,1.86,.36],.1,.05,.06)],disp:(x,y,z)=>Math.sin(Math.atan2(x,z)*7+y*3)*.015+(nz(x*9,y*5,z*9)-.5)*.04,col:(x,y,z)=>mix(C(0x8a5a34),C(0x2e1a0e),nz(x*11,y*3,z*11))}),wood),mesh(new T.TorusGeometry(.215,.04,8,26),new T.MeshStandardMaterial({color:0x8a8f9c,metalness:.4,roughness:.45}),[.02,1.22,0],[Math.PI/2,0,0]),mesh(S.spikes('og-cs',[...Array(8)].map((_,i)=>{const a=i*.785;return{p:[Math.sin(a)*.21,1.22,Math.cos(a)*.21],d:[Math.sin(a),.1,Math.cos(a)],l:.17,r:.04,c0:0x6a6e78,c1:0xe8ecf4}})),gold))}
   // ---- the head ----
   const h=piv([0,O?1.46:1.48,.24],b);P.head=h;h.scale.setScalar(O?1.16:1.2);
   const lip=(x,y,z)=>C(0x5a2016);
   h.add(mesh(S.clay(K+'head',{cell:.023,ops:O?[B([0,.26,-.02],[.29,.3,.29],.05),B([0,.12,.13],[.26,.12,.19],.07),L([-.17,.31,.235],[.17,.31,.235],.068,.068,.04),B([0,.19,.33],[.095,.075,.085],.04),B([.07,.175,.33],[.045,.04,.045],.03).both(),B([.2,.16,.17],[.09,.08,.09],.05).both(),L([.27,.23,-.02],[.45,.34,-.08],.075,.02,.04).both(),B([.115,.235,.29],[.065,.042,.07],.02).dig().both(),B([.035,.16,.41],[.018,.018,.03],.01).dig().both(),B([0,.0,.16],[.2,.06,.22],.03).dig()]
      :[B([0,.27,-.03],[.31,.34,.31],.05),B([0,.08,.13],[.23,.1,.17],.07),L([-.2,.4,.2],[.2,.4,.2],.075,.075,.05),B([0,.1,.3],[.06,.045,.05],.03),B([.2,.12,.15],[.08,.09,.09],.05).both(),L([.28,.2,-.03],[.4,.26,-.1],.07,.03,.04).both(),B([0,.265,.27],[.2,.155,.16],.03).dig(),B([0,-.02,.16],[.19,.055,.22],.03).dig()],
     disp:(x,y,z)=>(nz(x*11,y*11,z*11)-.5)*.022,col:(x,y,z,nx,ny)=>{const c=sk(x,y,z,nx,ny);if(y<.045&&y>-.1&&z>.05)return lip();if(O&&Math.hypot(x,y-.18)<.1&&z>.3)return mix(c,C(0xc06a50),.55);return c}}),hide));
   const jaw=piv([0,.05,.02],h);P.jaw=jaw;
   jaw.add(mesh(S.clay(K+'jaw',{cell:.022,ops:[B([0,-.09,.14],[O?.27:.24,O?.12:.11,.21],.06),B([0,-.12,.3],[.12,.08,.07],.05),L([.24,.02,-.02],[.2,-.08,.15],.07,.08,.06).both(),B([0,.02,.17],[.17,.06,.16],.03).dig()],disp:(x,y,z)=>(nz(x*11,y*11,z*11)-.5)*.02,col:(x,y,z,nx,ny)=>ny>.4&&y>-.05?lip():sk(x,y,z,nx,ny)}),hide));
   const tt=(x,y,z,l,dn,rd)=>({p:[x,y,z],d:[x*.5,dn,.25],l,r:rd,b:[0,0,-.15],c0:0xc8a870,c1:0xfff2d4});
   if(O)jaw.add(mesh(S.spikes('og-lt',[-1,1].flatMap(s=>[{p:[s*.15,-.02,.28],d:[s*.35,1,.35],l:.3,r:.045,b:[s*-.1,0,-.25],c0:0xc8a870,c1:0xfff2d4},tt(s*.08,-.03,.315,.08,1,.026),tt(s*.03,-.03,.325,.06,1,.024)]),{seg:8,rings:6}),horn));
   else{const u=[],l=[];for(let i=-4;i<=4;i++){const a=i*.24,x=Math.sin(a)*.19,z=.11+Math.cos(a)*.17;u.push(tt(x,.06,z,.07+.05*Math.abs(Math.sin(i*2)),-1,.024));l.push(tt(x*.95,-.01,z-.01,.07+.05*Math.abs(Math.cos(i*2)),1,.024))}h.add(mesh(S.spikes('cy-ut',u),horn));jaw.add(mesh(S.spikes('cy-lt',l),horn))}
   if(O){eye(h,.112,.235,.268,.03,0xffa83a,0xfff4c0,false);for(const e of P.eyes)e.scale.setScalar(.14);
    for(const s of[-1,1])h.add(mesh(new T.SphereGeometry(.014,8,6),light(0x140804),[s*.112,.235,.305]));
    // a topknot tied with a bone, and bristly brows
    h.add(mesh(S.spikes('og-hair',[...Array(70)].map((_,i)=>{const a=rnd(i,1)*6.283,q=rnd(i,2);return{p:[Math.sin(a)*.06,.56,-.08+Math.cos(a)*.06],d:[Math.sin(a)*(.25+q*.6),1.1-q*.9,Math.cos(a)*(.25+q*.5)-.5],l:rr(.25,.46,i,3),r:.026,b:[0,-.7,-.2],flat:.5,c0:0x1c100a,c1:0x5a3018}}).concat([...Array(26)].map((_,i)=>{const s=i%2?1:-1,x=.04+rnd(i,5)*.15;return{p:[s*x,.345,.285],d:[s*.6,.7,.7],l:rr(.06,.12,i,6),r:.014,c0:0x1c100a,c1:0x4a2814}})),{seg:4,rings:3}),fur),mesh(S.clay('og-bone',{cell:.02,ops:[L([-.17,.58,-.08],[.17,.6,-.08],.024,.024,.02),...[-1,1].flatMap(s=>[B([s*.18,.61,-.08],[.035,.03,.03],.02),B([s*.18,.565,-.08],[.035,.03,.03],.02)])],col:()=>C(0xf0e4cc)}),horn),mesh(new T.TorusGeometry(.045,.012,6,18),ringM,[0,.135,.395],[.2,0,0]));}
   else{// the one great eye: it looks about by itself, and blinks
    const tex=k.oneEye||(k.oneEye=k.canvasTex(256,256,(x,w)=>{x.fillStyle='#f2dcb4';x.fillRect(0,0,w,w);x.strokeStyle='rgba(190,40,20,.5)';for(let i=0;i<26;i++){const a=i/26*6.283;x.lineWidth=1+rnd(i)*2;x.beginPath();x.moveTo(128+Math.cos(a)*126,128+Math.sin(a)*126);x.quadraticCurveTo(128+Math.cos(a+.2)*90,128+Math.sin(a+.2)*90,128+Math.cos(a)*72,128+Math.sin(a)*72);x.stroke()}
     const g=x.createRadialGradient(128,128,10,128,128,60);g.addColorStop(0,'#fff0a0');g.addColorStop(.45,'#ff9a18');g.addColorStop(.85,'#c03a08');g.addColorStop(1,'#4a0e02');x.fillStyle=g;x.beginPath();x.arc(128,128,60,0,7);x.fill();x.strokeStyle='rgba(90,20,0,.55)';x.lineWidth=2;for(let i=0;i<40;i++){const a=i*.157;x.beginPath();x.moveTo(128+Math.cos(a)*26,128+Math.sin(a)*26);x.lineTo(128+Math.cos(a)*56,128+Math.sin(a)*56);x.stroke()}x.fillStyle='#0c0200';x.beginPath();x.arc(128,128,24,0,7);x.fill();x.fillStyle='#fff';x.beginPath();x.arc(106,104,11,0,7);x.fill()}));
    const g=new T.SphereGeometry(.172,30,22),p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,.5+p.getX(i)/.35,.5+p.getY(i)/.35);
    const ball=piv([0,.265,.165],h);P.ball=ball;ball.add(mesh(g,new T.MeshStandardMaterial({map:tex,roughness:.12,emissive:0xffffff,emissiveMap:tex,emissiveIntensity:.45})));P.eyes.push(flare(h,[0,.265,.38],.75,0xff6a18,.3));
    const lid=piv([0,.265,.165],h);P.lid=lid;lid.add(mesh(new T.SphereGeometry(.186,26,14,0,6.2832,0,1.45),new T.MeshStandardMaterial({color:0x7a5048,roughness:.75})));const low=mesh(new T.SphereGeometry(.184,26,14,0,6.2832,0,1.0),new T.MeshStandardMaterial({color:0x6a443e,roughness:.8}),[0,.265,.165],[3.0,0,0]);h.add(low);
    // one horn, and one broken stump; a torn ear with a bronze ring
    h.add(mesh(S.spikes('cy-hn',[{p:[.15,.56,.02],d:[.5,1,.1],l:.5,r:.085,b:[-.15,0,.5],c0:0x5a4030,c1:0xf6e6c4}],{seg:10,rings:9}),horn),mesh(S.clay('cy-st',{cell:.02,ops:[L([-.15,.54,.02],[-.2,.66,.03],.085,.07,.03)],disp:(x,y,z)=>(nz(x*30,y*30,z*30)-.5)*.04,col:(x,y,z)=>mix(C(0xc8b088),C(0x5a4030),nz(x*12,y*12,z*12))}),horn),mesh(new T.TorusGeometry(.055,.014,6,18),ringM,[.37,.17,-.06],[0,.6,0]))}
   const em=O?null:motes(20,0xff7a28,.06,[.8,.6,.7,2.6],.7);root.userData.top=O?3.6:3.75;
   root.userData.anim=(t,m,w0)=>{S.tick(t);if(em)em(t);move(t,m,w0,3.4);const w=mv.w,roar=mv.roar,s=Math.sin(mv.step);P.legs[0].rotation.x=s*.42*w;P.legs[1].rotation.x=-s*.42*w;b.position.y=1.15+Math.abs(Math.cos(mv.step))*.05*w+Math.sin(t*1.7)*.012;b.rotation.z=s*.055*w+Math.sin(t*.8)*.015;b.rotation.x=.05+Math.sin(t*1.7)*.015-roar*.08;
    h.rotation.x=.02+Math.sin(t*1.2)*.04-roar*.14;h.rotation.y=Math.sin(t*.6)*.22*(1-roar);h.rotation.z=Math.sin(t*.9)*.05+roar*Math.sin(t*11)*.03;jaw.rotation.x=(O?.03:.14)+Math.max(0,Math.sin(t*1.4))*.05+roar*(.42+.05*Math.sin(t*24));
    P.arms.forEach((a,i)=>{const q=a.userData.s;a.rotation.x=(i?1:-1)*s*.32*w+Math.sin(t*1.3+i*2)*.05-roar*(O&&i?.9:.55);a.rotation.z=q*(.13+.03*Math.sin(t*1.5+i)+roar*.28)});
    if(P.club)P.club.rotation.z=-.42+Math.sin(t*1.1)*.04+roar*Math.sin(t*9)*.1;
    if(P.ball){const lx=Math.sin(t*.9)*.35+Math.sin(t*2.3)*.12,ly=Math.sin(t*1.3+1)*.16;P.ball.rotation.set(-ly*(1-roar),lx*(1-roar),0);const bl=Math.max(0,1-Math.abs(((t*.37)%1)-.5)*24);P.lid.rotation.x=-.34+Math.sin(t*1.1)*.04+bl*.85-roar*.2;P.eyes[0].material.opacity=(.26+.08*Math.sin(t*5)+roar*.25)*(1-bl)}}}

  /* ================= Old Skree, the Storm Roc: a mountain-sized bird with thunder in her wings, on a nest of stolen golden eggs ================= */
  else{
   const down=S.hide({kind:'fur',sc:16,bump:.025,amt:.45,rough:.85,rim:0x3a5a9a,glow:0x5ab4ff}),horn=S.hide({kind:'bone',sc:16,bump:.014,amt:.35,rough:.4,rim:0x6a3a08}),vane=S.hide({kind:'fur',sc:26,bump:.01,amt:.3,rough:.7,rim:0x3a5a9a,side:T.DoubleSide}),twig=S.hide({kind:'fur',sc:12,bump:.03,amt:.5,rough:.95});
   const slate=C(0x3c4260),night=C(0x171a2c),pale=C(0x98a4c4),fcol=(x,y,z,nx=0,ny=0)=>mix(mix(slate,night,nz(x*5,y*5,z*5)),pale,z>.1&&y<.5?.3*nz(x*9,y*14,z*9):0);
   const b=piv([0,1.28,-.1],root);P.body=b;
   b.add(mesh(S.clay('rc-body',{cell:.04,ops:[B([0,.22,-.08],[.48,.56,.52],.14),B([0,.42,.2],[.36,.42,.34],.14),L([0,.6,.12],[0,1.12,.3],.33,.2,.12),L([0,.05,-.4],[0,-.02,-.95],.28,.1,.14),L([.24,-.12,.04],[.28,-.46,.08],.2,.13,.1).both()],col:fcol}),down));
   // feathers laid like tiles over her breast, neck and back
   const list=[];for(let i=0;i<420;i++){const t=rnd(i,1),a=rnd(i,2)*6.283,y=-.2+t*1.35,q=y<.7?.46-.16*Math.max(0,y-.3)-.2*Math.max(0,-y):.3-(y-.7)*.26,cz=y<.5?-.02:.02+(y-.5)*.46;const sn=Math.sin(a),cs=Math.cos(a);list.push({p:[sn*q,y,cz+cs*q*.95],d:[sn*.55,-1,cs*.55],l:rr(.2,.34,i,3),r:rr(.05,.08,i,4),flat:.3,pow:.5,b:[0,-.1,0],c0:0x20243a,c1:cs>.2?0x98a6ca:0x5a6690})}
   b.add(mesh(S.spikes('rc-tiles',list,{seg:5,rings:4}),down));
   const quill=(key,L0,W,ca,cb,bend=.12)=>S.sheet(key,18,6,(u,v)=>{const nt=(Math.sin(u*31)>.86&&Math.abs(v)>.5)?.72:1,wd=W*Math.pow(Math.sin(Math.PI*Math.min(1,.1+u*.9)),.6)*nt,c=mix(mix(ca,cb,u*u),night,Math.abs(v)<.09?.8:Math.max(0,Math.sin(u*14))*.22);return{p:[v*wd,u*L0,-v*v*.03-u*u*bend],c,g:Math.abs(v)<.14?u*.5:0}});
   // wings: an arm of bone and down, three rows of quills that fan out; the far quills carry the storm
   P.wings=[];P.bolts=[];for(const s of[-1,1]){const wg=piv([s*.4,.68,.02],b),q=piv([0,0,0],wg);q.scale.x=s;wg.userData.s=s;
    q.add(mesh(S.clay('rc-arm',{cell:.036,ops:[L([0,0,0],[.5,.36,-.06],.16,.12,.08),L([.5,.36,-.06],[1.06,.62,.02],.115,.07,.06)],col:fcol}),down));
    const row=(n,len,wd,k0,k1,z,nm)=>{for(let i=0;i<n;i++){const u=i/(n-1),o=u<.5?[u*1,u*.72,-.06]:[.5+(u-.5)*1.12,.36+(u-.5)*.52,-.06+(u-.5)*.16],f=mesh(quill('rc-'+nm+i,len*(.72+.4*Math.sin(u*2.2+.4)),wd,slate,i>n*.55?C(0x8fc8ff):C(0x6a78a8)),vane,[o[0],o[1],o[2]+z],[-.12,0,-(k0+(k1-k0)*u)]);q.add(f)}};
    row(11,1.12,.12,2.75,.95,-.05,'p');row(9,.72,.12,2.7,1.05,.02,'s');row(8,.42,.11,2.65,1.2,.08,'t');
    // lightning that jumps along the wing
    for(let i=0;i<3;i++){const pts=[];for(let j=0;j<7;j++)pts.push([.3+j*.2+rr(-.05,.05,j,i+s),.3+j*.1-i*.22+(j%2?.09:-.09)+rr(-.06,.06,j,i+7),.14]);const o=mesh(S.tube('rc-bolt'+s+i,pts,u=>.013*(1-u*.6),24,5,()=>C(0xffffff)),light(i?0x9ad8ff:0xe8f8ff));o.castShadow=false;q.add(o);P.bolts.push(o)}
    P.wings.push(wg)}
   // tail: a fan
   P.tail=piv([0,.0,-.9],b);for(let i=0;i<7;i++){const a=(i-3)*.2;P.tail.add(mesh(quill('rc-tl'+i,.95-.05*Math.abs(i-3),.13,slate,C(0x6a78a8),-.1),vane,[a*.25,-.01*Math.abs(i-3),0],[-1.75,0,-a]))}
   // legs: scaled shanks and hooked talons, gripping the nest
   const scale=S.hide({kind:'scale',sc:26,bump:.02,amt:.5,rough:.55,rim:0x5a3408}),shank=S.clay('rc-leg',{cell:.026,ops:[L([0,0,0],[0,-.52,.06],.075,.06,.04),...[[-.2,.24],[0,.3],[.2,.24],[0,-.2]].map(([x,z])=>L([0,-.52,.06],[x,-.6,.06+z],.06,.045,.03))],col:(x,y,z)=>mix(C(0xe0a040),C(0x7a4410),nz(x*12,y*12,z*12))}),tal=S.spikes('rc-tal',[[-.2,.24],[0,.3],[.2,.24],[0,-.2]].map(([x,z])=>({p:[x,-.59,.06+z],d:[x,.1,z],l:.2,r:.045,b:[0,-.9,0],c0:0x3a2a20,c1:0x0c0808})),{seg:7,rings:6});
   for(const s of[-1,1]){const l=piv([s*.28,-.46,.1],b);l.add(mesh(shank,scale),mesh(tal,horn))}
   // head: flat-crowned, scowling, with a great hooked beak and a crest that crackles
   const h=piv([0,1.2,.36],b);P.head=h;h.scale.setScalar(1.75);
   h.add(mesh(S.clay('rc-head',{cell:.02,ops:[B([0,.1,.0],[.19,.18,.23],.05),L([0,-.14,-.12],[0,.05,-.03],.19,.17,.07),L([.02,.165,.24],[.2,.25,.0],.055,.035,.02).both(),B([.11,.115,.14],[.055,.045,.06],.02).dig().both()],disp:(x,y,z)=>(nz(x*16,y*16,z*16)-.5)*.014,col:(x,y,z)=>{const d=Math.hypot(Math.abs(x)-.12,y-.115,(z-.14)*.7);return d<.1?C(0x0e0f1a):fcol(x,y+2,0)}}),down));
   h.add(mesh(S.clay('rc-beak',{cell:.016,ops:[L([0,.07,.12],[0,.09,.42],.105,.07,.04),L([0,.09,.42],[0,.0,.6],.07,.042,.04),L([0,.0,.6],[0,-.19,.58],.042,.006,.03),B([0,-.06,.3],[.08,.06,.2],.03).dig(),B([.05,.11,.27],[.02,.014,.03],.01).dig().both()],col:(x,y,z)=>mix(C(0xd89030),C(0x1c1210),Math.min(1,Math.max(0,z-.32)*4.5+nz(x*14,y*14,z*9)*.3))}),horn));
   const jaw=piv([0,-.02,.1],h);P.jaw=jaw;jaw.add(mesh(S.clay('rc-jaw',{cell:.016,ops:[L([0,.0,.02],[0,-.01,.36],.085,.03,.04),B([0,.05,.16],[.05,.045,.16],.02).dig()],col:(x,y,z,nx,ny)=>ny>.4?C(0x8a2418):mix(C(0xd88a2c),C(0x5a3008),nz(x*14,y*14,z*9)*.6)}),horn),mesh(S.clay('rc-tng',{cell:.014,ops:[L([0,.02,.04],[0,.03,.2],.03,.014,.02)],col:()=>C(0xc03a30)}),horn));
   eye(h,.118,.118,.155,.033,0x58c8ff,0xffffff);
   for(const e of P.eyes)e.scale.setScalar(.26);
   P.crest=[];for(let i=0;i<9;i++){const a=(i-4)*.17,f=mesh(quill('rc-cr'+i,.46-.035*Math.abs(i-4),.055,C(0x4a5a90),C(0xc0e8ff),.16),vane,[a*.28,.24-.02*Math.abs(i-4),-.06],[-.75-.05*Math.abs(i-4),0,-a]);f.userData.x=f.rotation.x;h.add(f);P.crest.push(f)}
   // the nest, and what she stole
   const nest=[];for(let i=0;i<64;i++){const a=rnd(i,1)*6.283,q=rr(.95,1.3,i,2),y=rr(.06,.5,i,3)*(q>1.1?1:.75),d=a+1.57+rr(-.45,.45,i,4),l=rr(.4,.7,i,5);nest.push(L([Math.sin(a)*q-Math.sin(d)*l*.5,y,Math.cos(a)*q-Math.cos(d)*l*.5],[Math.sin(a)*q+Math.sin(d)*l*.5,y+rr(-.08,.14,i,6),Math.cos(a)*q+Math.cos(d)*l*.5],.04,.022,.01))}
   root.add(mesh(S.clay('rc-nest',{cell:.034,ops:[B([0,.1,0],[1.1,.14,1.1],.05),...nest],col:(x,y,z)=>mix(C(0x9a6c42),C(0x2e1c10),nz(x*6,y*9,z*6)*(1.2-y))}),twig));
   P.eggs=[];const egg=new T.MeshStandardMaterial({color:0xffc440,metalness:.85,roughness:.22,emissive:0x6a3c00,envMapIntensity:1.3});[[-.62,.62],[0,.86],[.62,.62]].forEach(([x,z],i)=>{const e=mesh(new T.SphereGeometry(.2,22,16),egg,[x,.42,z],[.15,0,x*-.35],[1,1.35,1]);root.add(e);P.eggs.push(e);flare(root,[x,.52,z+.1],.8,0xffb030,.2)});
   const em=motes(26,0x7ac8ff,.07,[1.3,.4,1.1,2.8],.8);root.userData.top=4.1;P.core=flare(b,[0,.9,-.5],3.4,0x3a7aff,.16);
   root.userData.anim=(t,m,w0)=>{S.tick(t);em(t);move(t,m,w0,1);const roar=mv.roar,br=Math.sin(t*1.5);b.position.y=1.28+br*.02+roar*.06;b.rotation.x=.04+Math.sin(t*.9)*.03-roar*.1;b.rotation.z=Math.sin(t*.7)*.03;
    P.wings.forEach((g,i)=>{const s=g.userData.s;g.rotation.z=s*(-.18+Math.sin(t*1.5)*.07+roar*(.35+.22*Math.sin(t*10)));g.rotation.y=s*(.28-roar*.2+Math.sin(t*1.1)*.05)});
    const sn=Math.floor(t*1.7)%3,peck=Math.sin(t*.8);h.rotation.set(.06+Math.sin(t*1.5)*.04-roar*.22,[-.3,.12,.34][sn]*(1-roar)*.8,[.12,0,-.14][sn]*(1-roar)+roar*Math.sin(t*13)*.04);h.rotation.y+=peck*.04;
    jaw.rotation.x=.06+Math.max(0,Math.sin(t*2.1))*.1+roar*(.5+.06*Math.sin(t*26));P.crest.forEach((f,i)=>f.rotation.x=f.userData.x+Math.sin(t*2+i*.6)*.05+roar*.55);P.tail.rotation.x=Math.sin(t*1.3)*.06;
    P.bolts.forEach((o,i)=>{const q=Math.sin(t*(7+i*1.7)+i*4.1)*Math.sin(t*(2.3+i*.4)+i);o.visible=q>(roar>.3?-.1:.62)});const fl=.75+.25*Math.sin(t*6)*Math.sin(t*2.7);P.eyes.forEach(e=>e.material.opacity=fl);P.core.material.opacity=.12+.08*Math.sin(t*3)*Math.sin(t*7.7)+roar*.25}}
  return root},
 // how fast each walks (1 = normal), and whether it patrols or stays put
 pace:{skrag:1.6,gorm:.6,brakka:.7,skree:0},
 scale:3.6,
 ring:0xff5a1a,         // the glow under each monster on the map
 // the battle portrait: the point it watches, and how much it takes in (the face and claws, close and from below)
 view:{skrag:{at:[0,2.3,1.0],r:1.72,lift:.05,yaw:-.3},gorm:{at:[0,2.72,.3],r:1.3},brakka:{at:[0,2.78,.3],r:1.3},skree:{at:[0,2.5,.2],r:1.7}},
 // the light in its lair: the colour that creeps up from below, the cold edge behind it, and the dark it stands in
 mood:{skrag:{under:0xffa040,edge:0xb0d0ff,dark:'#2a2412'},gorm:{under:0xff8a3a,edge:0xffd09a,dark:'#3a2010'},brakka:{under:0xe0602a,edge:0xffa070,dark:'#3a1208'},skree:{under:0x3a8aff,edge:0xa8e0ff,dark:'#0c1a3c'}}
};
window.THEME_FOES=THEME_FOES;
})();
