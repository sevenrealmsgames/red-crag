/* Drums of the Red Crag: the 3D look of the puzzle board.
   War charms in painted wood, hide, jade and bronze, on a table of rough timber. Everything here is theme art;
   the engine (engine/board3d.js) does the drawing and motion.

   Units: one board cell = 1. x runs right, y runs up the board, z comes up out of the board toward the player.
   Each builder gets `k`, the engine's kit: THREE, merge(), part(), canvasTex(), noiseTex(). */
(function(){
const THEME3D={
 name:'redcrag',
 // a low sun over red rock: a warm key light from the upper left, a pale sky fill, red bounce from the ground
 light:{key:0xffdcb0,keyI:2.7,keyDir:[-0.55,0.75,1.0],sky:0xd8dcec,ground:0x8a4a2a,hemiI:0.85,exposure:1.06,
  env:{top:0xf4ecdf,horizon:0xe8965a,bottom:0x24120a,sun:0xfff0d0,panels:0xffdcb0},flash:0xffd9a0},
 tilt:20,           // degrees the board leans away from the player
 sandH:[0,0.07,0.11,0.15],
 sandCol:[0,0xa8664c,0x80422c,0x5c2a1a],   // red dust, packed earth, baked clay
 gemColors:[0x5aa0ff,0xffd54a,0xff7ab8,0xffa347,0xff5a4a,0x5fe39a],
 specialGlow:{1:0xffe7c0,2:0xffe7c0,3:0xa8d8ff,4:0xff6a1a,6:0xffe58a},
 // a buried war chest seen through the dust: a soft dark shape with a faint bronze outline, its bands a little lighter
 buried:{color:0x1c0a04,opacity:0.8,edge:0xffc890,edgeI:0.55,draw(x,w,h,edge){x.save();const cw=w*.86,ch=Math.min(h*.8,cw*1.25),X=(w-cw)/2,Y=(h-ch)/2,lid=ch*.38,r=cw*.2;
  const body=()=>{x.beginPath();x.moveTo(X,Y+ch);x.lineTo(X,Y+lid*.8);x.quadraticCurveTo(X,Y,X+r*1.6,Y);x.lineTo(X+cw-r*1.6,Y);x.quadraticCurveTo(X+cw,Y,X+cw,Y+lid*.8);x.lineTo(X+cw,Y+ch);x.closePath()};
  x.fillStyle=x.strokeStyle='#fff';
  if(edge){x.shadowColor='#fff';x.shadowBlur=w*.05;x.lineWidth=w*.03;x.lineJoin='round';body();x.stroke();x.beginPath();x.moveTo(X,Y+lid);x.lineTo(X+cw,Y+lid);x.stroke();x.strokeRect(X+cw*.42,Y+lid-cw*.06,cw*.16,cw*.2);x.restore();return}
  x.shadowColor='#fff';x.shadowBlur=w*.06;body();x.fill();x.shadowBlur=0;x.globalCompositeOperation='destination-out';x.fillStyle='rgba(0,0,0,.42)';
  x.fillRect(X,Y+lid-w*.02,cw,w*.04);x.fillRect(X+cw*.16,Y,cw*.07,ch);x.fillRect(X+cw*.77,Y,cw*.07,ch);x.restore()}},

materials(k){const T=k.THREE;
  const gem=(c,o={})=>new T.MeshPhysicalMaterial(Object.assign({color:c,metalness:0.05,roughness:0.12,clearcoat:1,clearcoatRoughness:0.06,
   envMapIntensity:1.5,specularIntensity:1,ior:1.7,emissive:new T.Color(c).multiplyScalar(0.10)},o));
  const std=o=>new T.MeshStandardMaterial(o);
  const grain=(base,dark,light)=>k.canvasTex(128,128,(x,w,h)=>{x.fillStyle=base;x.fillRect(0,0,w,h);for(let i=0;i<46;i++){x.strokeStyle=i%3?dark:light;x.globalAlpha=.16+Math.random()*.3;x.lineWidth=1+Math.random()*2.4;const X=Math.random()*w;
    x.beginPath();x.moveTo(X,-4);x.bezierCurveTo(X+6-Math.random()*12,h*.3,X+6-Math.random()*12,h*.7,X,h+4);x.stroke()}x.globalAlpha=1},{repeatX:1,repeatY:1});
  const dust=k.noiseTex(128,[0xf0c8b0,0xd8a890,0xffe4d4],0.5),rock=k.noiseTex(128,[0xd8c4b4,0xb89c8a,0xeadccf],0.4),wood=grain('#c8905a','#5a3014','#f0c088'),bark=grain('#8a5c38','#3a1e0e','#b88458');
  // the drum's skin: pale hide with a painted ring and a hand-drawn sun
  const skin=k.canvasTex(128,128,(x,w)=>{x.fillStyle='#f4e2c0';x.fillRect(0,0,w,w);x.strokeStyle='#8a3a1c';x.lineWidth=7;x.beginPath();x.arc(w/2,w/2,w*.36,0,7);x.stroke();x.fillStyle='#b8421f';x.beginPath();x.arc(w/2,w/2,w*.13,0,7);x.fill();
    x.lineWidth=5;x.strokeStyle='#b8421f';for(let i=0;i<8;i++){const a=i*Math.PI/4;x.beginPath();x.moveTo(w/2+Math.cos(a)*w*.18,w/2+Math.sin(a)*w*.18);x.lineTo(w/2+Math.cos(a)*w*.27,w/2+Math.sin(a)*w*.27);x.stroke()}});
  // the tent's hide: stitched panels and a painted zigzag
  const tent=k.canvasTex(512,128,(x,w,h)=>{x.fillStyle='#fff';x.fillRect(0,0,w,h);for(let i=0;i<8;i++){x.fillStyle=i%2?'#f0d8bc':'#ffffff';x.fillRect(i*w/8,0,w/8,h)}
    x.strokeStyle='rgba(90,40,10,.6)';x.lineWidth=3;x.setLineDash([7,6]);for(let i=0;i<8;i++){x.beginPath();x.moveTo(i*w/8,0);x.lineTo(i*w/8,h);x.stroke()}x.setLineDash([]);
    x.strokeStyle='#7a2410';x.lineWidth=9;x.lineJoin='miter';x.beginPath();for(let i=0;i<=32;i++)x.lineTo(i*w/32,h*(i%2?.62:.8));x.stroke();x.fillStyle='#7a2410';x.fillRect(0,h*.88,w,5)});
  const shield=k.canvasTex(256,256,(x,w)=>{for(let i=0;i<8;i++){x.fillStyle=i%2?'#c01818':'#ff5a40';x.beginPath();x.moveTo(w/2,w/2);x.arc(w/2,w/2,w*.75,i*Math.PI/4,(i+1)*Math.PI/4+.01);x.fill()}
    x.strokeStyle='rgba(60,4,0,.45)';x.lineWidth=3;for(let i=1;i<7;i++){x.beginPath();x.moveTo(i*w/7,0);x.lineTo(i*w/7,w);x.stroke()}});
  const rope=k.canvasTex(64,64,(x,w,h)=>{x.fillStyle='#d8b07a';x.fillRect(0,0,w,h);x.strokeStyle='#7a4a22';x.lineWidth=7;for(let i=-1;i<5;i++){x.beginPath();x.moveTo(-6,i*18);x.lineTo(w+6,i*18+20);x.stroke()}},{repeatX:2,repeatY:9});
  // cracked black rock with lightning inside it
  const bolt=k.canvasTex(256,256,(x,w)=>{x.fillStyle='#000';x.fillRect(0,0,w,w);x.lineCap='round';for(const[lw,c]of[[9,'#1c5cff'],[4,'#8fe0ff'],[1.6,'#ffffff']]){let s=7;const R=()=>(s=(s*16807)%2147483647)/2147483647;x.strokeStyle=c;x.lineWidth=lw;
    for(let i=0;i<15;i++){let X=R()*w,Y=R()*w,a=R()*7;x.beginPath();x.moveTo(X,Y);for(let j=0;j<6;j++){a+=R()*1.6-.8;X+=Math.cos(a)*20;Y+=Math.sin(a)*20;x.lineTo(X,Y)}x.stroke()}}});
  return{
   blue:gem(0x2468e0,{roughness:.2}),skin:std({color:0xffffff,map:skin,roughness:.6}),rope:std({color:0xffffff,map:rope,roughness:.85}),cord:std({color:0xf2dcae,roughness:.7}),
   bronze:std({color:0xd98a3c,metalness:1,roughness:.24,envMapIntensity:1.5}),bronzeDk:std({color:0x8a4a1c,metalness:.9,roughness:.35,envMapIntensity:1.2}),
   // the horn is polished to a bright yellow so it can never be mistaken for the orange tent
   brass:std({color:0xffcb3c,metalness:1,roughness:.13,envMapIntensity:2,emissive:0x3a2600}),brassHi:std({color:0xfff0b0,metalness:1,roughness:.06,envMapIntensity:2.4}),hollow:std({color:0x3a1c06,metalness:.3,roughness:.7,side:T.DoubleSide}),
   pink:gem(0xff3f98,{roughness:.25}),pinkHi:gem(0xff8cc4,{roughness:.25}),pinkDeep:gem(0xc41f78,{roughness:.25}),leaf:gem(0x4a9a3a,{roughness:.45,clearcoat:.4}),leafDk:gem(0x2a6a2a,{roughness:.5,clearcoat:.3}),
   hide:new T.MeshPhysicalMaterial({color:0xff7a12,map:tent,roughness:.5,clearcoat:.5,clearcoatRoughness:.4,envMapIntensity:1.1,emissive:0x7a2800,emissiveIntensity:.6,flatShading:true}),
   glow:new T.MeshBasicMaterial({color:0xfff0a0}),dark:std({color:0x2a1006,roughness:.9}),pole:std({color:0x7a4a26,map:wood,roughness:.8}),
   red:new T.MeshPhysicalMaterial({color:0xff3a2c,map:shield,roughness:.3,clearcoat:.8,clearcoatRoughness:.2,envMapIntensity:1.2,emissive:0x400400}),ruby:gem(0xff2438),
   jade:gem(0x12c468,{roughness:.1,ior:1.6}),jadeHi:gem(0x8ff0b8,{roughness:.15}),
   storm:std({color:0x3a3c4c,roughness:.5,metalness:.2,flatShading:true,emissive:0xffffff,emissiveMap:bolt,emissiveIntensity:1.5,envMapIntensity:1.4}),spark:new T.MeshBasicMaterial({color:0xe8f8ff}),sparkEdge:new T.MeshBasicMaterial({color:0x4aa8ff}),
   rock:std({color:0xb0705a,map:rock,roughness:.95,flatShading:true,bumpMap:rock,bumpScale:2}),rockDk:std({color:0x74504a,map:rock,roughness:.95,flatShading:true,bumpMap:rock,bumpScale:2}),crack:std({color:0x2c1410,roughness:1}),
   iron:std({color:0x9aa0aa,metalness:1,roughness:.35,envMapIntensity:1.2}),
   log:std({color:0xe0a872,map:bark,roughness:.9,bumpMap:bark,bumpScale:3}),logOld:std({color:0xb09880,map:bark,roughness:.95,bumpMap:bark,bumpScale:3}),cutWood:std({color:0xf0cc98,map:wood,roughness:.85}),
   paintTeal:std({color:0x2a9a8a,roughness:.55}),paintRed:std({color:0xc8381c,roughness:.55}),bone:std({color:0xf6ead0,roughness:.5}),
   egg:std({color:0xffc83c,metalness:.9,roughness:.2,envMapIntensity:1.7,emissive:0x3a2400}),twig:std({color:0x8a5c34,roughness:.95}),
   dust:std({color:0xffffff,map:dust,roughness:1,bumpMap:dust,bumpScale:4}),
   // a soft shadow for charms that float
   shadow:new T.MeshBasicMaterial({color:0x000000,transparent:true,opacity:0.3,depthWrite:false})}},

 /* shapes made here: a tube that can taper and flare, and a way to tip several parts over together */
 tools(k){const T=k.THREE,P=k.part;
  const tube=(pts,rad,{n=30,ring=16,t0=0,t1=1,cap=0}={})=>{const C=new T.CatmullRomCurve3(pts.map(a=>new T.Vector3(...a))),F=C.computeFrenetFrames(200,false),p=[],q=[],u=[],ix=[];
   for(let i=0;i<=n;i++){const t=t0+(t1-t0)*i/n,c=C.getPointAt(t),f=Math.round(t*200),A=F.normals[f],B=F.binormals[f],r=rad(t);
    for(let j=0;j<=ring;j++){const a=j/ring*Math.PI*2,x=Math.cos(a),y=Math.sin(a),N=[A.x*x+B.x*y,A.y*x+B.y*y,A.z*x+B.z*y];p.push(c.x+N[0]*r,c.y+N[1]*r,c.z+N[2]*r);q.push(...N);u.push(j/ring,t)}}
   const m=ring+1;for(let i=0;i<n;i++)for(let j=0;j<ring;j++){const a=i*m+j;ix.push(a,a+1,a+m,a+1,a+m+1,a+m)}
   if(cap){const c=C.getPointAt(t1),d=C.getTangentAt(t1),o=p.length/3,b=n*m;p.push(c.x-d.x*cap,c.y-d.y*cap,c.z-d.z*cap);q.push(d.x,d.y,d.z);u.push(.5,.5);for(let j=0;j<ring;j++)ix.push(b+j,b+j+1,o)}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(q,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ix);return g};
  const group=(parts,rot=[0,0,0],pos=[0,0,0],s=1)=>{const M=new T.Matrix4().compose(new T.Vector3(...pos),new T.Quaternion().setFromEuler(new T.Euler(...rot)),new T.Vector3(s,s,s));
   return parts.map(o=>{const g=o.geo.clone(),m=new T.Matrix4().compose(new T.Vector3(...(o.pos||[0,0,0])),new T.Quaternion().setFromEuler(new T.Euler(...(o.rot||[0,0,0]))),new T.Vector3(...(o.scl||[1,1,1])));g.applyMatrix4(m).applyMatrix4(M);return P(g,o.m)})};
  const rod=(a,b,r0,r1=r0,sg=8)=>{const A=new T.Vector3(...a),d=new T.Vector3(...b).sub(A),g=new T.CylinderGeometry(r1,r0,d.length(),sg);g.translate(0,d.length()/2,0);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()));g.translate(A.x,A.y,A.z);return g};
  // a rough boulder: a ball pushed in and out, the same way wherever its faces meet
  const boulder=(r,rough,sq)=>{const g=new T.IcosahedronGeometry(r,3),a=g.attributes.position;for(let i=0;i<a.count;i++){const x=a.getX(i)/r,y=a.getY(i)/r,z=a.getZ(i)/r,f=1+rough*(Math.sin(x*5.1+y*2.3)+Math.sin(y*6.3+z*3.1+1)+Math.sin(z*5.7+x*4.2+2))/3;a.setXYZ(i,x*r*f*sq[0],y*r*f*sq[1],z*r*f*sq[2])}g.computeVertexNormals();return g};
  return{tube,group,rod,boulder}},

 /* the six charms, one merged model each, in the same order as NAMES */
 // more sets of charms, in the order blue, yellow, pink, orange, red, green (names: SETS in page/charms.js). The last is for monster battles
 sets:[null,(k,G)=>Charms3D.set(k,['mug','cheese','ham','carrot','apple','pear']),(k,G)=>Charms3D.set(k,['axe','helm','crystal','torch','banner','feather']),(k,G)=>Charms3D.set(k,['bolt','punch','bite','fireball','swipe','venom'])],
 gems(k,M){const T=k.THREE,P=k.part,{tube,group,rod}=this.tools(k),ball=(r,a=16,b=12)=>new T.SphereGeometry(r,a,b),PI=Math.PI;
  // the war drum, tipped toward the player: a blue shell laced with cord, bronze hoops, a painted skin and two beaters
  const shell=new T.LatheGeometry([[.235,-.21],[.275,-.12],[.295,0],[.3,.12],[.3,.2]].map(a=>new T.Vector2(...a)),32),n=11,lace=[];
  for(let i=0;i<n;i++){const a=i/n*PI*2,b=(i+.5)/n*PI*2,c=(i+1)/n*PI*2,at=(g,y,r)=>[Math.sin(g)*r,y,Math.cos(g)*r];lace.push(P(rod(at(a,.16,.315),at(b,-.16,.272),.013),1),P(rod(at(b,-.16,.272),at(c,.16,.315),.013),1))}
  const drum=k.merge(group([P(shell,0),...lace,P(new T.CylinderGeometry(.292,.292,.03,32),2,[0,.215,0]),P(new T.TorusGeometry(.302,.028,8,36),3,[0,.2,0],[PI/2,0,0]),P(new T.TorusGeometry(.25,.026,8,36),3,[0,-.2,0],[PI/2,0,0]),P(new T.CircleGeometry(.235,28),4,[0,-.21,0],[PI/2,0,0]),
    P(rod([-.25,.27,.17],[.13,.27,-.12],.018),4),P(ball(.055),3,[.15,.275,-.135]),P(rod([.25,.3,.17],[-.13,.3,-.12],.018),4),P(ball(.055),3,[-.15,.305,-.135])],[.86,0,0],[0,-.02,.3],1.12),
   [M.blue,M.cord,M.skin,M.bronze,M.pole]);
  // the war horn: one sweeping curve from the mouthpiece to a wide bell, with bright bands
  const hp=[[-.33,.36,.14],[-.36,.1,.18],[-.23,-.19,.22],[.04,-.27,.26],[.25,-.1,.3],[.3,.15,.36]],hr=t=>.032+.095*t*t+.085*Math.pow(t,10);
  const horn=k.merge([P(tube(hp,hr,{n:44,ring:20}),0),P(tube(hp,t=>hr(t)-.006,{t0:.97,t1:1,n:2,ring:20,cap:.16}),2),P(tube(hp,t=>hr(t)+.02,{t0:.3,t1:.35,n:4,ring:20}),1),P(tube(hp,t=>hr(t)+.022,{t0:.55,t1:.61,n:4,ring:20}),1),P(tube(hp,t=>hr(t)+.024,{t0:.79,t1:.86,n:4,ring:20}),1),
    P(tube(hp,t=>hr(1)+.016,{t0:.975,t1:1,n:2,ring:24}),1),P(ball(.055),1,[-.33,.375,.14]),P(new T.TorusGeometry(.04,.016,8,18),1,[-.33,.415,.14],[PI/2,0,0]),P(new T.CircleGeometry(.3,24),3,[.03,-.06,.02],[0,0,0],[1.15,1,1])],
   [M.brass,M.brassHi,M.hollow,M.shadow]);
  // the thistle: a spiny green bulb with a burst of pink on top
  const tuft=[],spine=[];for(let i=0;i<23;i++){const a=(i/22-.5)*2.15,l=.34+.05*Math.cos(i*2.4);tuft.push(P(new T.ConeGeometry(.034,l,6),i%3,[Math.sin(a)*(.12+l*.46),.04+Math.cos(a)*(.1+l*.46),.17+.035*(i%3)],[.1*(i%3),0,-a]))}
  for(let i=0;i<13;i++){const a=(i/12-.5)*1.5,l=.25;tuft.push(P(new T.ConeGeometry(.034,l,6),(i+1)%3,[Math.sin(a)*(.1+l*.45),.05+Math.cos(a)*(.08+l*.45),.3],[.35,0,-a]))}
  for(let r=0;r<3;r++)for(let i=0;i<7;i++){const a=(i/6-.5)*2.5+(r%2?.18:0),y=-.05-r*.085,q=.17-r*.022;spine.push(P(new T.ConeGeometry(.036,.1,5),r%2?4:3,[Math.sin(a)*q,y,.19+Math.cos(a)*q*.85],[.95,0,-a*.75]))}
  const thistle=k.merge([...tuft,P(ball(.175,20,14),3,[0,-.1,.19],[0,0,0],[1,.98,.9]),...spine,P(new T.TorusGeometry(.13,.03,8,24),4,[0,.02,.2],[PI/2,0,0]),P(rod([0,-.26,.15],[.02,-.46,.1],.035,.045),4),
    ...[-1,1].flatMap(s=>[P(ball(1,14,8),3,[s*.2,-.33,.1],[0,0,s*-.95],[.065,.2,.03]),...[0,1,2].map(i=>P(new T.ConeGeometry(.025,.09,4),4,[s*(.14+i*.075),-.335+i*.055,.11],[0,0,s*.35]))])],[M.pink,M.pinkHi,M.pinkDeep,M.leaf,M.leafDk]);
  // the campfire tent: an orange hide cone over crossed poles, with firelight in the doorway
  const cone=new T.ConeGeometry(.4,.62,12,1,true),poles=[.3,1.6,2.9,4.3,5.4].map(a=>P(rod([Math.sin(a)*.4,-.31,Math.cos(a)*.4],[-Math.sin(a)*.12,.47,-Math.cos(a)*.12],.022,.016),1));
  const door=new T.BufferGeometry();{const z=h=>.4*(1-(h+.31)/.62)+.012;door.setAttribute('position',new T.Float32BufferAttribute([-.13,-.31,z(-.31)-.01,.13,-.31,z(-.31)-.01,0,.08,z(.08)+.012],3));door.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,.5,1],2));door.computeVertexNormals()}
  const tent=k.merge(group([P(cone,0,[0,0,0],[0,PI/12,0]),...poles,P(door,3),P(door,4,[0,-.085,.03],[0,0,0],[.6,.72,1]),P(rod([-.135,-.31,.415],[0,.1,.16],.018),2),P(rod([.135,-.31,.415],[0,.1,.16],.018),2),P(new T.TorusGeometry(.075,.026,8,20),2,[0,.245,0],[PI/2,0,0]),P(new T.TorusGeometry(.4,.026,8,36),2,[0,-.31,0],[PI/2,0,0])],[.42,0,0],[0,-.04,.27],1.02),
   [M.hide,M.pole,M.bronze,M.dark,M.glow]);
  // the round shield: red boards in a bronze rim, studs, and a spike that points at the player
  const face=new T.LatheGeometry([[.001,.17],[.14,.16],[.28,.12],[.385,.06]].map(a=>new T.Vector2(...a)),40);face.rotateX(PI/2);{const a=face.attributes.position,u=face.attributes.uv;for(let i=0;i<a.count;i++)u.setXY(i,.5+a.getX(i)/.8,.5+a.getY(i)/.8)}
  const boss=new T.LatheGeometry([[.001,.4],[.018,.35],[.045,.25],[.1,.21],[.13,.17],[.135,.14]].map(a=>new T.Vector2(...a)),24);boss.rotateX(PI/2);for(const g of[face,boss]){const ix=g.index.array;if(g.attributes.normal.getZ(1)<0){for(let i=0;i<ix.length;i+=3){const t=ix[i];ix[i]=ix[i+1];ix[i+1]=t}g.computeVertexNormals()}}
  const shield=k.merge([P(face,0,[0,0,.05]),P(new T.TorusGeometry(.385,.042,10,44),1,[0,0,.1]),P(boss,2,[0,0,.05]),P(new T.TorusGeometry(.14,.018,8,28),1,[0,0,.2]),
    ...[0,1,2,3].map(i=>{const a=i*PI/2+PI/4;return P(new T.BoxGeometry(.05,.22,.025),1,[Math.sin(a)*.26,Math.cos(a)*.26,.175],[.22*Math.cos(a),-.22*Math.sin(a),-a])}),...Array.from({length:12},(_,i)=>{const a=i*PI/6;return P(ball(.024,10,8),2,[Math.sin(a)*.385,Math.cos(a)*.385,.14])})],[M.red,M.bronze,M.brassHi]);
  // the jade tusks: a pair curving up from a bronze clasp
  const tp=s=>[[s*.05,-.3,.16],[s*.24,-.24,.2],[s*.35,.02,.23],[s*.27,.27,.25],[s*.1,.45,.24]],tr=t=>.115*Math.pow(1-t,.62)+.004;
  const tusks=k.merge([...[-1,1].flatMap(s=>[P(tube(tp(s),tr,{n:34,ring:18}),0),P(tube(tp(s),t=>tr(t)+.016,{t0:.2,t1:.27,n:3,ring:18}),1),P(tube(tp(s),t=>tr(t)+.014,{t0:.5,t1:.54,n:3,ring:18}),1)]),
    P(ball(.135,20,14),1,[0,-.29,.2],[0,0,0],[1.15,.95,.9]),P(new T.OctahedronGeometry(.085,0),2,[0,-.29,.31],[0,0,0],[.85,1.15,.6]),P(new T.TorusGeometry(.09,.02,8,24),1,[0,-.29,.305])],[M.jade,M.bronze,M.ruby]);
  return[drum,horn,thistle,tent,shield,tusks]},

 // the thunder stone: cracked black rock with lightning inside, and a bright bolt on its face
 orb(k,M){const T=k.THREE,P=k.part,{boulder}=this.tools(k),s=new T.Shape();[[.05,.27],[-.15,-.02],[-.03,-.02],[-.08,-.27],[.15,.06],[.02,.06],[.11,.27]].forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();
  const b=d=>{const g=new T.ExtrudeGeometry(s,{depth:.02,bevelEnabled:d>0,bevelSize:d,bevelThickness:d,bevelSegments:1});return g};
  return k.merge([P(boulder(.36,.16,[1,1,.9]),0,[0,0,.28]),P(b(.028),2,[0,0,.56]),P(b(0),1,[0,0,.6])],[M.storm,M.spark,M.sparkEdge])},

 /* obstacles that sit in a slot instead of a charm */
 obstacles(k,M){const T=k.THREE,P=k.part,{tube,group,rod,boulder}=this.tools(k),PI=Math.PI,ball=(r,a=14,b=10)=>new T.SphereGeometry(r,a,b);
  const block=(w,h,r,bev)=>{const s=new T.Shape(),a=w/2;s.moveTo(-a+r,-a);s.lineTo(a-r,-a);s.quadraticCurveTo(a,-a,a,-a+r);s.lineTo(a,a-r);s.quadraticCurveTo(a,a,a-r,a);
   s.lineTo(-a+r,a);s.quadraticCurveTo(-a,a,-a,a-r);s.lineTo(-a,-a+r);s.quadraticCurveTo(-a,-a,-a+r,-a);
   return new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:true,bevelThickness:bev,bevelSize:bev,bevelSegments:2,curveSegments:4})};
  const R=[1.02,.98,.8],crack=[[-.2,.3],[-.05,.14],[-.12,.0],[.06,-.12],[.02,-.3]],zAt=(x,y)=>.13+.43*R[2]*Math.sqrt(Math.max(0,1-(x/.43)**2-(y/.43)**2)),cr=crack.slice(1).map(([x,y],i)=>P(rod([crack[i][0],crack[i][1],zAt(...crack[i])-.004],[x,y,zAt(x,y)-.004],.02,.02,5),1));
  const hoop=y=>{const f=Math.sqrt(1-(y/.42)**2);return[P(new T.TorusGeometry(.43,.04,6,40),1,[0,y,.13],[PI/2,0,0],[1.06*f,.86*f,1.2]),...[-.2,0,.2].map(x=>P(ball(.03,8,6),1,[x*f,y,.17+.43*.86*f*Math.sqrt(1-(x/.45)**2)]))]};
  const log=(x,h,m,lean=0)=>[P(new T.CylinderGeometry(.128,.135,h,9),m,[x,-.06,.17],[0,x*9,lean]),P(new T.ConeGeometry(.128,.17,9),2,[x-lean*(h/2+.08),-.06+h/2+.085,.17],[0,x*9,lean])];
  const beam=(y,z,r=0)=>P(new T.BoxGeometry(.86,.12,.07),m1(y),[0,y,z],[0,0,r]),m1=()=>2,tie=(x,y)=>P(new T.TorusGeometry(.085,.022,6,16),3,[x,y,.33],[0,PI/2,0]);
  const eye=(x,y,z,s=1)=>[P(ball(.05*s),3,[x,y,z]),P(ball(.024*s),5,[x,y,z+.04*s])];
  return{
   stone1:k.merge([P(boulder(.42,.13,R),0,[0,0,.13]),...cr],[M.rock,M.crack]),
   stone2:k.merge([P(boulder(.42,.1,R),0,[0,0,.13]),...hoop(.16),...hoop(-.16)],[M.rockDk,M.iron]),
   marble1:k.merge([...log(-.27,.62,1,.03),...log(0,.54,1),...log(.27,.6,1,-.05),beam(-.04,.32,.1),tie(-.27,-.07),tie(.27,-.01)],[M.log,M.logOld,M.cutWood,M.rope]),
   marble2:k.merge([...log(-.27,.64,0),...log(0,.68,0),...log(.27,.64,0),beam(.14,.32),beam(-.2,.32),...[-.33,.33].flatMap(x=>[.14,-.2].flatMap(y=>[P(new T.BoxGeometry(.2,.17,.05),4,[x,y,.35]),P(ball(.032,8,6),5,[x,y,.385])]))],[M.log,M.logOld,M.cutWood,M.rope,M.bronze,M.brassHi]),
   // a clan totem: a wolf's head over a bear's, with painted wings
   bust:k.merge([P(block(.56,.1,.06,.03),0),P(new T.CylinderGeometry(.19,.21,.8,12),0,[0,0,.3]),...[.0,-.4,.4].map(y=>P(new T.TorusGeometry(.2,.026,6,24),2,[0,y,.3],[PI/2,0,0])),
    ...[-1,1].flatMap(s=>[P(new T.ConeGeometry(.07,.17,4),1,[s*.13,.46,.34],[0,PI/4,-s*.25]),P(new T.BoxGeometry(.24,.13,.05),1,[s*.29,.2,.27],[0,0,s*.35]),P(new T.BoxGeometry(.19,.1,.05),4,[s*.27,.08,.26],[0,0,s*.2]),P(new T.BoxGeometry(.12,.035,.06),4,[s*.085,.3,.47],[0,0,s*-.35]),P(new T.BoxGeometry(.13,.04,.06),1,[s*.085,-.1,.47],[0,0,s*-.25]),...eye(s*.085,.235,.475),...eye(s*.085,-.165,.475),P(new T.ConeGeometry(.022,.07,6),3,[s*.06,-.335,.5],[PI,0,0])]),
    P(new T.BoxGeometry(.13,.16,.2),0,[0,.14,.5]),P(ball(.04),5,[0,.19,.6]),P(new T.BoxGeometry(.24,.05,.06),5,[0,-.3,.475]),P(new T.BoxGeometry(.1,.08,.1),1,[0,-.235,.49])],[M.cutWood,M.paintRed,M.bronze,M.bone,M.paintTeal,M.dark]),
   // a golden egg in a nest of twigs
   feather:k.merge([P(ball(1,26,20),0,[0,.05,.3],[0,0,0],[.225,.3,.225]),...Array.from({length:9},(_,i)=>P(new T.TorusGeometry(.3+.018*(i%4),.024,5,22),1,[0,-.13,.09+.02*i],[.16*Math.sin(i*2.1),.16*Math.cos(i*1.7),i*.8],[1.08,.76,1])),
    ...Array.from({length:11},(_,i)=>{const a=i*.571;return P(rod([Math.cos(a)*.3,-.13+Math.sin(a)*.22,.15],[Math.cos(a+.5)*.43,-.13+Math.sin(a+.5)*.31,.2+.03*(i%3)],.014,.006,5),1)}),...[[-.1,.14,.48],[.09,.05,.505],[-.03,-.06,.515],[.1,.21,.45]].map(p=>P(ball(.024,8,6),2,p,[0,0,0],[1,1,.5]))],[M.egg,M.twig,M.brassHi]),
   // rawhide ropes tied over a charm
   wrap:k.merge([P(tube([[-.45,-.35,.12],[-.2,-.15,.5],[.2,.15,.5],[.45,.35,.12]],()=>.05,{n:26,ring:9}),0),P(tube([[-.45,.35,.12],[-.2,.15,.53],[.2,-.15,.53],[.45,-.35,.12]],()=>.05,{n:26,ring:9}),0),
    P(new T.TorusGeometry(.085,.045,8,20),0,[0,0,.58]),P(tube([[.03,-.03,.6],[.12,-.16,.6],[.1,-.27,.56]],()=>.03,{n:8,ring:7}),0),P(tube([[-.03,-.03,.6],[-.1,-.17,.6],[-.15,-.24,.56]],()=>.03,{n:8,ring:7}),0)],[M.rope]),
   sand:k.merge([P(block(0.86,0.02,0.16,0.05),0,[0,0,0.05])],[M.dust])/* spans z 0..0.12; the engine stretches it to each depth */}},

 /* the tray: a table of red earth and dark hide, edged with timber that is bound in bronze, a warlord's head at each corner */
 tray(k){const T=k.THREE,earth=k.noiseTex(256,[0x7a4630,0x643622,0x8c563c,0x522a1a],0.45);earth.repeat.set(3,3);
  const frame=window.Sculpt3D?timberFrame(k):{},std=o=>new T.MeshStandardMaterial(o);
  return{slab:std({color:0xffffff,map:earth,roughness:.95,bumpMap:earth,bumpScale:3}),rim:std({color:0x8a5430,roughness:.8}),rimSide:std({color:0x6a3c20,roughness:.9}),
   ridge:std({color:0x74482a,roughness:.75}),stud:std({color:0xd98a3c,metalness:1,roughness:.28}),
   floorA:'#3c2519',floorB:'#4c3122',floorEdge:'#160a04',holeCol:'#a05a38',
   medal:std({color:0xb0602c,metalness:.8,roughness:.4}),medalRim:std({color:0xd98a3c,metalness:1,roughness:.25}),
   rimW:0.5,rimH:0.3,medalR:0.36,...frame}}
};
/* the timber frame: half-round logs with the bark worn smooth, carved signs, and bronze bands with rivets; a gleam travels
   over the bronze now and then. At each corner a warlord's head in a horned helmet looks straight at the player */
const time={value:0};THEME3D.time=time;let FRAME=null;
function gleam(m){m.onBeforeCompile=s=>{s.uniforms.uT=time;
  s.vertexShader='varying vec3 vB;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vB=(modelMatrix*vec4(position,1.)).xyz/length(modelMatrix[0].xyz);');
  s.fragmentShader='varying vec3 vB;uniform float uT;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   {float d=vB.x*.72+vB.y*.5,k=mod(d-uT*1.7,19.)-9.5;totalEmissiveRadiance+=diffuseColor.rgb*metalnessFactor*exp(-k*k*2.6)*.3;}`)};return m}
function timberFrame(k){if(FRAME)return FRAME;const T=k.THREE,W=1024,H=256,BAND=256;let seed=11;const R=()=>(seed=(seed*16807)%2147483647)/2147483647;
 const sheet=f=>{seed=11;const t=k.canvasTex(W,H,f);t.wrapS=T.RepeatWrapping;return t},bands=(x,f)=>{for(let X=BAND/2;X<W;X+=BAND)f(X-26,52)};
 // carved signs between the bands: a spear, a tusk, a paw, a peak
 const signs=(x,c,lw)=>{x.strokeStyle=x.fillStyle=c;x.lineWidth=lw;x.lineCap='round';x.lineJoin='round';for(let i=0;i<4;i++){const X=i*BAND+(i?0:0),Y=H/2;for(const o of[0,BAND*.0]){const c0=X+o;x.beginPath();
   if(i==0){x.moveTo(c0+8,Y);x.lineTo(c0+66,Y);x.moveTo(c0+50,Y-15);x.lineTo(c0+70,Y);x.lineTo(c0+50,Y+15)}
   else if(i==1){x.moveTo(c0-34,Y+16);x.quadraticCurveTo(c0-6,Y+20,c0+6,Y-20);x.moveTo(c0+34,Y+16);x.quadraticCurveTo(c0+10,Y+20,c0+6,Y-20)}
   else if(i==2){x.ellipse(c0,Y+8,14,11,0,0,7);for(const[a,b]of[[-20,-6],[-7,-18],[8,-18],[21,-6]]){x.moveTo(c0+a+4,Y+b);x.arc(c0+a,Y+b,4,0,7)}}
   else{x.moveTo(c0-40,Y+18);x.lineTo(c0-14,Y-18);x.lineTo(c0+4,Y+8);x.lineTo(c0+18,Y-8);x.lineTo(c0+40,Y+18)}x.stroke()}}};
 const map=sheet((x,w,h)=>{x.fillStyle='#8c5832';x.fillRect(0,0,w,h);for(let i=0;i<150;i++){x.strokeStyle=R()<.6?'#4c2812':'#b88052';x.globalAlpha=.12+R()*.3;x.lineWidth=1+R()*3;const Y=R()*h;x.beginPath();x.moveTo(0,Y);for(let a=0;a<=w;a+=64)x.lineTo(a,Y+(a%w?R()*8-4:0));x.stroke()}
   for(let i=0;i<5;i++){const X=R()*w,Y=h*(.25+R()*.5);x.globalAlpha=.5;x.strokeStyle='#3c1e0c';x.lineWidth=3;for(let r=4;r<16;r+=5){x.beginPath();x.ellipse(X,Y,r*1.5,r*.7,0,0,7);x.stroke()}}x.globalAlpha=1;signs(x,'#2c1206',13);signs(x,'#d0703a',5);
   bands(x,(X,b)=>{const g=x.createLinearGradient(X,0,X+b,0);g.addColorStop(0,'#a05c24');g.addColorStop(.2,'#f0a858');g.addColorStop(.8,'#d88a3c');g.addColorStop(1,'#8a4a1a');x.fillStyle=g;x.fillRect(X,0,b,h);x.fillStyle='#ffd89a';for(let y=h*.1;y<h;y+=h*.2){x.beginPath();x.arc(X+b/2,y,8,0,7);x.fill()}})});
 const data=f=>{const t=sheet(f);t.colorSpace=T.NoColorSpace;return t};
 const metal=data((x,w,h)=>{x.fillStyle='#00d800';x.fillRect(0,0,w,h);bands(x,(X,b)=>{x.fillStyle='#0050ff';x.fillRect(X,0,b,h)})});
 const bump=data((x,w,h)=>{x.fillStyle='#808080';x.fillRect(0,0,w,h);for(let i=0;i<120;i++){x.strokeStyle=R()<.5?'#606060':'#989898';x.lineWidth=1+R()*3;const Y=R()*h;x.beginPath();x.moveTo(0,Y);x.lineTo(w,Y);x.stroke()}signs(x,'#181818',11);
   bands(x,(X,b)=>{x.fillStyle='#d0d0d0';x.fillRect(X,0,b,h);x.fillStyle='#ffffff';for(let y=h*.1;y<h;y+=h*.2){x.beginPath();x.arc(X+b/2,y,8,0,7);x.fill()}})});
 const rim=gleam(new T.MeshStandardMaterial({color:0xffffff,map,metalness:1,metalnessMap:metal,roughness:1,roughnessMap:metal,bumpMap:bump,bumpScale:3,envMapIntensity:1.2}));
 // a half-round log seen end on, from the outer edge over the top to the inner edge
 const rimGeo=(len,w,d)=>{const pr=[],h=w/2,t=d/2;pr.push([h+.05,-t]);for(let i=0;i<=14;i++){const a=Math.PI*i/14;pr.push([Math.cos(a)*(h+.03),t-.17+Math.sin(a)*.2])}pr.push([-h,-t]);
  const p=[],u=[],ix=[],m=pr.length,L=len+.1;for(let i=0;i<2;i++)for(let j=0;j<m;j++){p.push((i-.5)*L,pr[j][0],pr[j][1]);u.push((i-.5)*L/4.5,j/(m-1));if(!i&&j<m-1){const a=j,b=a+m;ix.push(a,a+1,b,b,a+1,b+1)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();return g};
 const bronze=gleam(new T.MeshStandardMaterial({color:0xd98a3c,metalness:1,roughness:.3,envMapIntensity:1.3}));
 let head=null;const corner=()=>{if(head)return head;const S=window.Sculpt3D(T),L=S.limb,B=S.blob,C=S.lin,face=C(0xa8623c),faceDk=C(0x7a3f24),brz=C(0xe0964a),brzDk=C(0x9a5a24),beard=C(0x4a2412),beardHi=C(0x8a4a22),bone=C(0xf0e2c4);head=new T.Group();
  // a broad, stern face under a bronze helmet: heavy brow, strong nose, a great plaited beard
  const col=(x,y,z)=>{if(y>.17+.05*Math.abs(x)&&!(z<-.1&&y<.1))return Math.abs(x)<.035||y<.225?brzDk:brz;if(Math.abs(x)<.032&&z>.36&&y>-.02)return brz;
    if(y<-.1&&z>-.1&&!(Math.abs(x)<.085&&y>-.185&&z>.28))return Math.sin(y*46+Math.abs(x)*30)>.1?beardHi:beard;if(z<.04)return beard;return y<.02&&Math.abs(x)>.13?faceDk:face};
  const g=S.clay('warlord',{cell:.0185,ops:[B([0,0,.08],[.27,.31,.27],.03),B([0,.24,.02],[.31,.26,.31],.02),L([-.24,.175,.25],[.24,.175,.25],.045,.045,.02),L([0,.2,.33],[0,.46,.14],.035,.03,.02),L([0,.2,.345],[0,.0,.395],.03,.026,.02),
    L([.04,.105,.335],[.2,.135,.255],.035,.028,.03).both(),B([0,.0,.36],[.05,.05,.06],.03),B([.14,-.03,.27],[.08,.06,.07],.05).both(),L([.03,-.095,.365],[.2,-.2,.27],.045,.022,.03).both(),
    B([0,-.28,.2],[.25,.2,.17],.08),L([0,-.36,.24],[0,-.64,.27],.12,.05,.06),L([.13,-.34,.2],[.16,-.58,.22],.075,.04,.04).both(),B([0,-.17,.35],[.075,.03,.03],.015).dig()],
    disp:(x,y,z)=>y<-.12?Math.sin(y*46+Math.abs(x)*30)*.007:0,col});g.userData.keep=1;
  const skin=new T.MeshStandardMaterial({vertexColors:true,metalness:.45,roughness:.42,envMapIntensity:1.2,emissive:0x1c0a02});
  const add=(geo,mat,p=[0,0,0],r=[0,0,0],sc=[1,1,1])=>{geo.userData.keep=1;const m=new T.Mesh(geo,mat);m.position.set(...p);m.rotation.set(...r);m.scale.set(...sc);head.add(m);return m};add(g,skin);
  const ball=new T.SphereGeometry(1,14,10),white=new T.MeshStandardMaterial({color:0xfff4e0,roughness:.2}),ink=new T.MeshStandardMaterial({color:0x140806,roughness:.25}),horn=new T.MeshStandardMaterial({color:0xf2e4c6,roughness:.4,envMapIntensity:1.1});
  for(const s of[-1,1]){add(ball,white,[s*.1,.065,.325],[0,s*.35,0],[.042,.022,.026]);add(ball,ink,[s*.098,.064,.346],[0,s*.3,0],[.02,.021,.012]);
   add(THEME3D.tools(k).tube([[s*.25,.28,.05],[s*.5,.3,.08],[s*.63,.5,.1],[s*.56,.78,.12]],t=>.1*Math.pow(1-t,.7)+.003,{n:24,ring:14}),horn);add(new T.TorusGeometry(.1,.03,8,20),bronze,[s*.3,.285,.055],[0,Math.PI/2,0]);
   add(new T.TorusGeometry(.05,.016,8,16),bronze,[s*.158,-.5,.225],[Math.PI/2,0,0])}
  add(new T.TorusGeometry(.068,.02,8,18),bronze,[0,-.54,.262],[Math.PI/2,0,0]);add(ball,new T.MeshStandardMaterial({color:0xff3018,emissive:0x6a0c04,roughness:.1}),[0,.215,.36],[0,0,0],[.034,.034,.02]);
  const G=new T.Group(),blk=(w,d,z,m,b)=>{const sh=new T.Shape(),a=w/2-b;sh.moveTo(-a,-a);sh.lineTo(a,-a);sh.lineTo(a,a);sh.lineTo(-a,a);sh.closePath();const g=new T.ExtrudeGeometry(sh,{depth:d-2*b,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:3});g.userData.keep=1;const o=new T.Mesh(g,m);o.position.z=z+b;G.add(o);return o};
  blk(.68,.5,-.42,bronze,.035);blk(.55,.03,.075,new T.MeshStandardMaterial({color:0x5a1c0e,roughness:.6}),.008);head.scale.setScalar(.4);head.position.set(0,-.02,.13);G.add(head);G.userData.turn=0;head=G;return G};
 return FRAME={rim,rimGeo,corner,stud:bronze}}
window.THEME3D=THEME3D;
})();
