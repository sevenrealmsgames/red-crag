/* Drums of the Red Crag: the 3D journey map's look: grassland, red badlands, the giants' valley, the high crags and the
   warlord's seat. Regions (landscape, light, time of day), what grows and stands in each, and the models: thorn trees,
   flat-topped mesas, standing stones, a giant's bones, caves, rafts, timber gates, and the Warlord's Gate with its behemoth.
   The engine (engine/map3d.js) lays out the path, terrain and camera.
   Units are metres-ish: a level marker is about 2 wide, levels sit 13 apart along the path. */
(function(){
const R=(o)=>o;
const hashish=(a,b)=>{const h=Math.sin(a*127.1+b*311.7)*43758.5453;return h-Math.floor(h)};
const THEME_MAP={
 // which region each chapter of 25 levels belongs to
 areaRegion:[0,0,1,2,2,3,3,4],
 regions:[
  R({name:'The Grasslands',time:'Morning',sky:[0x86b4e8,0xffe2b8],fog:[0xf0d4ac,180,754],sun:[0xffecc4,2.4,[-0.6,0.5,0.35]],hemi:[0xd8e4ff,0x8a5a30,0.9],
   soil:{grass:0.75,rocky:0.12,lowGrass:1},ground:{low:0x8f9a44,mid:0xbfa656,high:0xc48a56,rock:0xa05a3a,bank:0x6f7c34},base:2,hills:8,relief:6,dunes:0,mountains:16,riverW:30,
   scenery:{thorn:90,reeds:160,hut:26,rock:50,bush:80,field:14,raft:5,grass:460,boulder:16,mesa:2}}),
  R({name:'The Badlands',time:'Noon',sky:[0x5f9fe0,0xffe4c4],fog:[0xf2c49c,210,812],sun:[0xfff2dc,2.8,[0.2,0.85,0.3]],hemi:[0xdce8ff,0xb0603a,0.85],
   soil:{grass:0,rocky:0.3,lowGrass:0.25},ground:{low:0xb5653c,mid:0xc87a4e,high:0xdb9a6c,rock:0x964628,bank:0x8a8044},base:10,hills:9,relief:4,dunes:3,mountains:26,riverW:24,
   scenery:{thorn:24,reeds:40,hut:6,rock:120,mesa:7,stone:6,raft:3,scrub:100,boulder:34}}),
  R({name:"Giants' Valley",time:'Golden afternoon',sky:[0x7aa0dc,0xffbe82],fog:[0xf0b480,180,725],sun:[0xffc27a,2.6,[0.7,0.45,0.2]],hemi:[0xe0d0ff,0x9a5028,0.8],
   soil:{grass:0.05,rocky:0.4,lowGrass:0.35},ground:{low:0xa8623c,mid:0xba784c,high:0x9c5634,rock:0x823e26,bank:0x7a7a3c},base:18,hills:9,relief:7,dunes:0,mountains:44,riverW:20,
   scenery:{thorn:14,reeds:24,rock:130,stone:9,bones:7,cave:10,raft:2,scrub:70,boulder:46,mesa:3}}),
  R({name:'The High Crags',time:'Moonlit night',sky:[0x070b22,0x3a2c54],fog:[0x2c2440,120,560],sun:[0xc0c8ff,1.7,[-0.4,0.7,-0.3]],hemi:[0x6e74b4,0x3a2430,0.8],
   soil:{grass:0.12,rocky:0.65,lowGrass:0.4},ground:{low:0x5c4c50,mid:0x6e5a5e,high:0x9c8c98,rock:0x4c3a3c,bank:0x46503c},base:36,hills:13,relief:9,dunes:0,mountains:90,riverW:18,
   scenery:{crag:170,shrine:4,thorn:8,mist:26,brazier:26,grass:140,scree:66}}),
  R({name:"The Warlord's Seat",time:'Sunset',sky:[0x4a4a9a,0xff8a4a],fog:[0xe4824e,180,754],sun:[0xff9650,2.7,[0.8,0.3,-0.2]],hemi:[0xffb898,0x6a2c1c,0.85],
   soil:{grass:0.05,rocky:0.25,lowGrass:0.5},ground:{low:0xa8583a,mid:0xba6c46,high:0xcc845c,rock:0x7c3824,bank:0x76763a},base:27,hills:6,relief:3,dunes:0,mountains:36,riverW:24,
   scenery:{thorn:26,stone:8,cyclops:12,rock:50,brazier:34,raft:3,grass:120,scrub:60,boulder:20,mesa:3}})],
 // how each kind of scenery is placed along the journey (kinds the engine knows: riverside, reeds, boat, far, roadside,
 // roadsideNear, lamp, mist, offroad, boulder, nearPath, settlement, anywhere)
 placement:{thorn:'riverside',reeds:'reeds',raft:'boat',mesa:'far',stone:'roadside',bones:'roadside',cyclops:'roadsideNear',brazier:'lamp',mist:'mist',
  cave:'offroad',shrine:'offroad',boulder:'boulder',scree:'boulder',grass:'nearPath',scrub:'nearPath',hut:'settlement',field:'settlement'},
 tall:{thorn:{base:'thornTrunk',top:'thornCrown',h:6}},   // drawn in two parts; the top sways
 sway:['grass','scrub'],noShadow:['reeds','field','grass','scrub'],small:['grass','scrub','bush'],   // small: hidden on the smoothest setting
 finale:'warlordsGate',                                 // the landmark at the journey's end
 river:{color:0x3f8f92,deep:0x1c4c54},                  // a cold mountain river, green-blue against the red land
 path:{color:'#d0a078',edge:'#7a4428',stone:'#a8744e'},
 // the trail's shape: three overlapping swings (sizes a, lengths p, offsets o), so the level stops wander across the land
 trail:{a:[47,23.7,14],p:[64.8,25,9.1],o:[3.33,5.27,5.06]},
 markers:{stone:0xb48463,locked:0x7c6c64,cap:0xe89a4c,capDone:0xf6b25c,capLocked:0x8e8078,glow:0xffdca0},

 // ground and surface textures, all made from noise. S is the size in pixels (smaller on slow devices).
 // terrain channels: r grass, g sand, b rock, a mud. walls channels: r logs, g rough stone, b hide and daub, a wood grain.
 surfaces(D,S){const TAU=Math.PI*2,cl=v=>Math.max(0,Math.min(1,v)),ss=(a,b,x)=>{const t=cl((x-a)/(b-a));return t*t*(3-2*t)};
  const big=D.fbm(S,6,5,11),mid=D.fbm(S,24,4,23),fine=D.fbm(S,96,2,29),cel=D.cells(S,28,5),cel2=D.cells(S,9,13),warp=D.fbm(S,4,3,37);
  const at=(f,x,y)=>f[y*S+x];
  const terrain=D.pack(S,[
   // grass: clumps of darker and lighter blades
   (x,y,i)=>cl(0.5+0.75*(fine[i]-0.5)+0.6*(mid[i]-0.5)+0.35*(big[i]-0.5)),
   // sand: wind ripples bending round the dunes, with grain
   (x,y,i)=>{const r=0.5+0.5*Math.sin(TAU*18*y/S+TAU*3*x/S+9*warp[i]+3*big[i]);return cl(0.25+0.45*Math.pow(r,1.6)+0.3*(fine[i]-0.5)+0.25*(mid[i]-0.5))},
   // rock: layered strata, cracks between blocks, and grain
   (x,y,i)=>{const st=0.5+0.5*Math.sin(TAU*7*y/S+5*warp[i]+2*mid[i]),crack=ss(0.62,0.9,cel2[i]);return cl(0.18+0.42*st+0.35*big[i]+0.2*(fine[i]-0.5)-0.35*crack)},
   // mud: wet silt with pebbles
   (x,y,i)=>cl(0.3+0.55*(1-ss(0,0.55,cel[i]))+0.25*(mid[i]-0.5)+0.15*(fine[i]-0.5))]);
  const cloud=D.pack(Math.min(S,256),[D.fbm(Math.min(S,256),4,5,71),null,null,null]);
  const W=Math.min(S,256),wf=D.fbm(W,32,3,41),wb=D.fbm(W,8,4,43);
  const walls=D.pack(W,[
   // logs: round courses with bark grain and a dark line where they meet
   (x,y,i)=>{const rows=8,by=(y/W*rows)%1,row=Math.floor(y/W*rows),q=Math.sin(Math.PI*by);return q<0.22?0.1:cl(0.22+0.5*q+0.35*(wf[i]-0.5)+0.16*Math.sin(TAU*(x/W*2+row*0.37)+6*wb[i]))},
   // cut stone: big blocks
   (x,y,i)=>{const rows=4,row=Math.floor(y/W*rows),bx=((x/W*3+(row%2)*0.5)%1),by=(y/W*rows)%1,j=Math.min(bx,1-bx)*3<0.04||Math.min(by,1-by)*rows<0.05;
    return j?0.2:cl(0.6+0.35*(wf[i]-0.5)+0.3*(wb[i]-0.5))},
   // plaster: smooth with soft patches
   (x,y,i)=>cl(0.55+0.35*(wb[i]-0.5)+0.12*(wf[i]-0.5)),
   // wood grain along x
   (x,y,i)=>cl(0.5+0.35*Math.sin(TAU*24*y/W+6*wb[i])+0.15*(wf[i]-0.5))]);
  const water=D.normalMap(Math.min(S,256),D.fbm(Math.min(S,256),12,4,53),2.4);
  return{terrain,cloud,walls,water}},
 // how each terrain layer is shaded: brightness at the low and high points of its texture (grass, sand, rock, mud)
 terrainShade:{lo:[0.6,0.82,0.48,0.55],hi:[1.22,1.1,1.35,1.2],bump:1.1,clouds:0.22,scale:[0.11,0.017]},

 models(k){const T=k.THREE,P=k.part,M=(c,o={})=>new T.MeshStandardMaterial(Object.assign({color:c,roughness:0.8},o));
  const stoneTex=k.noiseTex(128,[0xd0a88c,0xb08468,0xe4c4ac],0.4);
  const mat={stone:M(0xd0b4a0,{map:stoneTex}),dark:M(0x24100a),bronze:M(0xd98a3c,{metalness:0.9,roughness:0.3}),wood:M(0x7c4a28),cut:M(0xd8a870),hide:M(0xc8965e,{side:T.DoubleSide,roughness:0.95}),thatch:M(0xb08a4a,{roughness:1}),
   bone:M(0xd2bb90,{map:stoneTex,roughness:0.75}),reed:M(0xa89a4a,{side:T.DoubleSide}),red:M(0xb03018,{side:T.DoubleSide}),teal:M(0x2a8a7a),field:M(0x9a9a44),wheat:M(0xd8b050),iron:M(0x8a8f9a,{metalness:0.7,roughness:0.4}),
   lamp:new T.MeshBasicMaterial({color:0xffb04a,toneMapped:false}),hot:new T.MeshBasicMaterial({color:0xffe89a,toneMapped:false}),grey:M(0x7c7670),eye:new T.MeshBasicMaterial({color:0xffc040,toneMapped:false}),beast:M(0x8a5a44,{roughness:0.85}),plate:M(0x5a3a30,{roughness:0.7}),skin:M(0x8aa848)};
  const box=(w,h,d)=>new T.BoxGeometry(w,h,d),D=k.D,SF=k.surf;
  // pieces made here: a rod between two points, a sharpened log, and clay (engine/sculpt3d.js) for anything alive or carved
  const rod=(a,b,r0,m,r1=r0,sg=7)=>{const A=new T.Vector3(...a),d=new T.Vector3(...b).sub(A),g=new T.CylinderGeometry(r1,r0,d.length(),sg);g.translate(0,d.length()/2,0);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()));g.translate(A.x,A.y,A.z);return P(g,m)};
  const stake=(x,z,h,r,m,m2,lean=0,y=0)=>[P(new T.CylinderGeometry(r*.92,r,h,7),m,[x,y+h/2,z],[lean,x*3,0]),P(new T.ConeGeometry(r*.92,r*2.6,7),m2,[x,y+h+r*1.25,z+Math.sin(lean)*(h/2+r)],[lean,x*3,0])];
  const SC=window.Sculpt3D?window.Sculpt3D(T):null,L=SC&&SC.limb,B=SC&&SC.blob,nz=SC&&SC.noise,blank=()=>[1,1,1],lumps=(q,a)=>(x,y,z)=>(nz(x*q,y*q,z*q)-.5)*a;
  const clay=(key,o,dflt)=>{if(!SC)return dflt();const g=SC.clay('map-'+key,Object.assign({col:blank},o));for(const n of['color','aG'])g.deleteAttribute&&g.getAttribute(n)&&g.deleteAttribute(n);return g},ballG=()=>new T.SphereGeometry(1,10,8);
  // a flat-topped mesa: steep banded cliffs over a skirt of fallen rock, wrinkled all the way round
  const mesaGeo=(()=>{const g=new T.LatheGeometry([[33,-3],[29,2],[23,6],[20.5,8],[20,14],[21,14.8],[18.6,16],[18,23],[19,24],[17.4,26],[15,27],[0,27.6]].map(a=>new T.Vector2(...a)),44),p=g.attributes.position;
   for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(z,x),f=1+.13*Math.sin(a*3+1)+.07*Math.sin(a*7+y*.05)+.035*Math.sin(a*17+y*.12);p.setX(i,x*f);p.setZ(i,z*f*.82)}g.computeVertexNormals();return g})();
  // grass blades for tufts, cut out of a transparent picture
  const bladeTex=k.canvasTex(128,128,(x,w,h)=>{x.clearRect(0,0,w,h);for(let i=0;i<34;i++){const bx=6+Math.random()*(w-12),lean=(Math.random()-0.5)*40,ht=h*(0.45+Math.random()*0.55),g=120+Math.random()*80;
   x.strokeStyle=`rgb(${90+g/2},${g},${48})`;x.lineWidth=2+Math.random()*2;x.beginPath();x.moveTo(bx,h);x.quadraticCurveTo(bx+lean*0.3,h-ht*0.6,bx+lean,h-ht);x.stroke()}},{repeatX:1,repeatY:1});
  bladeTex.wrapS=bladeTex.wrapT=T.ClampToEdgeWrapping;
  const grassMat=M(0xd8c878,{map:bladeTex,alphaTest:0.4,side:T.DoubleSide,roughness:0.8});
  const dryMat=M(0xd8a868,{map:bladeTex,alphaTest:0.4,side:T.DoubleSide,roughness:0.9});
  // rocks: rumpled stone with strata, mapped in world space so big and small rocks match
  const rockMat=D?D.surface(M(0xb0623e,{roughness:0.92}),{tex:SF.terrain,ch:2,scale:0.13,amount:0.8,bump:1.1}):mat.stone;
  const leafMat=D?D.surface(M(0x808a38,{roughness:0.85}),{tex:SF.terrain,ch:0,scale:1.6,amount:0.9,bump:2}):mat.field;
  const scrubMat=D?D.surface(M(0x98803e,{roughness:0.9}),{tex:SF.terrain,ch:0,scale:1.6,amount:0.8,bump:2}):mat.field;
  const rockG=(r,seed,sq,det=1)=>D?D.rockGeo(r,det,seed,sq):new T.DodecahedronGeometry(r,0);
  const tuft=(n,w,h)=>Array.from({length:n},(_,i)=>{const g=new T.PlaneGeometry(w,h);g.translate(0,h/2,0);return P(g,0,[Math.sin(i*2.2)*0.25,0,Math.cos(i*2.2)*0.25],[0,i*Math.PI/n,0])});
  const skull=clay('skull',{cell:.075,ops:SC?[B([0,.75,-.1],[.95,.85,.95],.2),B([0,.15,.65],[.6,.4,.5],.2),B([.38,.72,.75],[.3,.27,.4],.08).dig().both(),B([0,.38,1.05],[.13,.2,.3],.05).dig(),L([.1,1.02,.75],[.7,1.0,.4],.15,.13,.12).both(),B([0,-.12,.9],[.42,.1,.4],.05).dig()]:[],disp:SC&&lumps(3,.1)},ballG);
  const slateMat=D?D.surface(M(0x6c5c68,{roughness:0.92}),{tex:SF.terrain,ch:2,scale:0.13,amount:0.8,bump:1.1}):mat.grey;
  const skullAt=(at,rot,q,m,dk)=>{const e=new T.Euler(...rot),w=v=>new T.Vector3(...v).multiplyScalar(q).applyEuler(e).add(new T.Vector3(...at)).toArray(),o=[P(skull,m,at,rot,[q,q,q])];
   for(const x of[-1,1])o.push(P(new T.SphereGeometry(.25*q,9,7),dk,w([x*.4,.72,.66]),rot));o.push(P(new T.ConeGeometry(.13*q,.28*q,3),dk,w([0,.42,1.03]),rot));
   for(let i=0;i<6;i++){const x=(i-2.5)*.15;o.push(P(new T.ConeGeometry(.08*q,.3*q,5),m,w([x,-.16,1.0-Math.abs(i-2.5)*.05]),[rot[0]+Math.PI,-rot[1],rot[2]]))}return o};
  return{
   // thorn tree: a twisted trunk and a flat, spreading crown, separate so the crown can sway in the wind
   thornTrunk:k.merge([rod([0,-.3,0],[.35,2.1,.1],.36,0,.27),rod([.35,2.1,.1],[-.1,4,.05],.27,0,.17),rod([.3,2.2,.1],[1.7,4.6,.7],.17,0,.07),rod([.05,3.2,0],[-1.6,5.1,-.5],.16,0,.06),rod([-.1,3.9,.05],[.3,5.8,-1],.14,0,.05),rod([-.1,3.9,.05],[-.3,5.7,.9],.13,0,.05)],[mat.wood]),
   thornCrown:k.merge([P(rockG(1.5,1.7,.5),0,[.1,-.2,0],[0,0,0],[1.5,.42,1.3]),P(rockG(1.2,4.4,.5),0,[1.9,-1.0,.8],[0,1,0],[1.35,.4,1.2]),P(rockG(1.2,7.1,.5),0,[-1.8,-.6,-.6],[0,2,0],[1.4,.4,1.25]),P(rockG(1,9.3,.5),0,[.4,-.1,-1.7],[0,.4,0],[1.35,.4,1.1]),P(rockG(1,2.9,.5),0,[-.5,-.3,1.5],[0,.9,0],[1.35,.4,1.1])],[leafMat]),
   reeds:k.merge([...Array.from({length:7},(_,i)=>P(new T.CylinderGeometry(0.03,0.06,2+i%3*0.6,4),0,[Math.sin(i*2.4)*0.5,1+i%3*0.3,Math.cos(i*2.4)*0.5],[Math.sin(i)*0.15,0,Math.cos(i)*0.15])),
    ...Array.from({length:3},(_,i)=>P(new T.SphereGeometry(0.1,6,4),1,[Math.sin(i*2.1)*0.5,2.4+i*0.2,Math.cos(i*2.1)*0.5],[0,0,0],[1,2.5,1]))],[mat.reed,mat.wood]),
   rock:k.merge([P(rockG(1.5,1.3,0.7),0,[0,0.55,0],[0,0.5,0],[1.3,1,1]),P(rockG(0.85,4.1,0.8),0,[1.4,0.25,0.5]),P(rockG(0.45,7.7,0.9),0,[-1.3,0.15,0.8])],[rockMat]),
   crag:k.merge([P(rockG(1.5,1.3,0.9),0,[0,0.75,0],[0,0.5,0.1],[1.1,1.4,.9]),P(rockG(0.85,4.1,0.9),0,[1.3,0.35,0.5],[0,0,-.2],[.9,1.3,.9]),P(rockG(0.45,7.7,0.9),0,[-1.3,0.15,0.8])],[slateMat]),
   scree:k.merge([P(rockG(1.5,6.1,0.85,2),0,[0,0.6,0],[0,0.3,0],[1,1.15,1])],[slateMat]),
   bush:k.merge([P(rockG(0.95,2.2,0.85),0,[0,0.75,0]),P(rockG(0.7,5.5,0.9),0,[0.8,0.55,0.25]),P(rockG(0.55,9.1,0.9),0,[-0.6,0.5,-0.4])],[leafMat]),
   grass:k.merge(tuft(4,1.6,1.1),[grassMat]),
   scrub:k.merge([...tuft(3,1.2,0.8),P(rockG(0.5,3.3,0.7),1,[0,0.3,0])],[dryMat,scrubMat]),
   field:k.merge([P(box(9,0.3,6),0,[0,0.1,0]),...[-3,-1,1,3].map(z=>P(box(9,0.4,0.6),1,[0,0.3,z*0.7])),...[-4.6,-1.5,1.6,4.7].flatMap(x=>stake(x,3.3,.9,.12,2,3))],[mat.field,mat.wheat,mat.wood,mat.cut]),
   // a round hut of hides and poles, thatched, with a smoke hole and a pair of tusks at the door
   hut:k.merge([P(new T.CylinderGeometry(2.1,2.4,2.2,12),0,[0,1.1,0]),P(new T.ConeGeometry(3,2.8,12),1,[0,3.5,0]),P(new T.TorusGeometry(2.2,.12,5,18),2,[0,2.15,0],[Math.PI/2,0,0]),P(box(1.2,1.7,.3),3,[0,.85,2.3]),...[0,1.57,3.14,4.71].map(a=>rod([Math.sin(a)*.9,3.4,Math.cos(a)*.9],[-Math.sin(a)*.4,5.6,-Math.cos(a)*.4],.08,2)),
    ...[-1,1].flatMap(q=>[rod([q*.9,0,2.5],[q*1.15,1.3,2.7],.17,4,.12),rod([q*1.15,1.3,2.7],[q*.5,2.3,2.8],.12,4,.02)]),P(new T.CylinderGeometry(2.44,2.46,.35,12,1,true),5,[0,1,0])],[mat.hide,mat.thatch,mat.wood,mat.dark,mat.bone,mat.red]),
   mesa:k.merge([P(mesaGeo,0,[0,0,0]),P(rockG(6,3.1,.8,2),0,[22,1,10]),P(rockG(4.5,8.1,.8,2),0,[-23,1,8])],[rockMat]),
   // a leaning standing stone, painted with a spiral, with a smaller one beside it
   stone:k.merge([P(rockG(2.2,5.2,.9,2),0,[0,3.6,0],[.06,.4,.07],[.72,2.5,.5]),P(rockG(1.4,2.2,.9),0,[2.6,1.1,.6],[0,1,-.2],[.75,1.6,.6]),...[.95,.6,.28].map(q=>P(new T.TorusGeometry(q,.1,5,20,5.4),1,[.1,4.9,1.13],[-.02,0,q*3])),P(box(.26,1.5,.12),1,[.1,2.6,1.2]),P(rockG(.6,1.1,.8),0,[-1.9,.25,1.2])],[rockMat,mat.red]),
   // a giant's bones, half sunk in the ground: skull, spine, ribs, and a hand reaching up
   bones:k.merge([...skullAt([0,1.0,4.4],[-.12,.4,.08],2.1,0,2),...[0,1,2,3,4].flatMap(i=>{const z=.6-i*1.45,q=2.7-Math.abs(i-1.2)*.3;return[P(new T.TorusGeometry(q,.3-.02*i,7,18,3.3),0,[0,.2,z],[.34-i*.05,0,-.08],[1,1.15,1]),P(rockG(.5,i+2.2,.8),0,[0,.2+q*1.08,z-q*.36],[0,0,0],[1,.8,1.5])]}),
    rod([0,3.2,1.2],[0,2.4,-6],.2,0,.14),rod([4.3,-.2,1.2],[4.7,2.3,2.2],.32,0,.24),...[-.6,-.2,.2,.6].flatMap((o,i)=>[rod([4.7+o*.6,2.4,2.2],[4.8+o*1.6,3.5+(i%3)*.2,2.5],.15,0,.11),rod([4.8+o*1.6,3.5+(i%3)*.2,2.5],[4.8+o*1.7,4.1+(i%3)*.2,3.1],.11,0,.05)]),P(rockG(1.2,3.3,.7),1,[-2.6,.1,3.4]),P(rockG(.9,6.3,.7),1,[2.6,.1,-4])],[mat.bone,rockMat,mat.dark]),
   // a carved head of the one-eyed giants, on a block
   cyclops:k.merge([P(box(3.4,.9,3.4),1,[0,.45,0]),P(clay('cyc',{cell:.09,ops:SC?[B([0,1.1,0],[1.05,1.25,1],.25),B([0,.35,.35],[.85,.5,.75],.25),L([-.7,1.65,.65],[.7,1.65,.65],.24,.24,.15),B([0,.72,1.0],[.24,.2,.22],.1),B([0,1.2,.85],[.52,.36,.4],.08).dig(),B([0,.28,1.0],[.5,.1,.35],.06).dig(),L([.95,1.1,0],[1.25,1.3,-.1],.28,.12,.1).both()]:[],disp:SC&&lumps(2.5,.14)},ballG),0,[0,1.1,0]),P(new T.SphereGeometry(.42,14,10),2,[0,2.28,.72]),P(new T.SphereGeometry(.16,10,8),3,[0,2.28,1.1]),rod([.45,3.2,.1],[.75,4.6,.6],.26,4,.03)],[mat.grey,mat.stone,mat.bronze,mat.dark,mat.bone]),
   // a cave in a rocky outcrop: a dark mouth framed with tusks, a skull over it, a fire on each side
   cave:k.merge([P(rockG(5,2.7,0.9,2),0,[0,2.6,-2.2],[0,0.4,0],[1.35,1.05,0.8]),P(new T.SphereGeometry(1,14,10),1,[0,1.4,1.5],[0,0,0],[1.8,2.4,.9]),...[-1,1].flatMap(q=>[rod([q*2.1,0,2.1],[q*2.5,2.2,2.3],.34,2,.26),rod([q*2.5,2.2,2.3],[q*1.2,4.2,2.2],.26,2,.04),rod([q*3.6,0,3],[q*3.6,2.3,3],.1,3),P(new T.ConeGeometry(.3,.9,7),4,[q*3.6,2.75,3]),P(new T.ConeGeometry(.16,.5,6),5,[q*3.6,2.65,3.05])]),...skullAt([0,4.4,1.9],[.15,0,0],.8,2,1)],[rockMat,mat.dark,mat.bone,mat.wood,mat.lamp,mat.hot]),
   boulder:k.merge([P(rockG(1.5,6.1,0.75,2),0,[0,0.6,0],[0,0.3,0])],[rockMat]),
   // the shaman's shrine: a ring of stones, an arch of giant tusks, and a fire bowl
   shrine:k.merge([...Array.from({length:8},(_,i)=>P(rockG(.7,i+1.3,.9),0,[Math.sin(i*.785)*3.6,.45,Math.cos(i*.785)*3.6],[0,i,0],[.8,1.3,.8])),...[-1,1].flatMap(q=>[rod([q*2.4,0,-.6],[q*2.9,2.8,-.6],.42,1,.32),rod([q*2.9,2.8,-.6],[q*1.9,5,-.6],.32,1,.18),rod([q*1.9,5,-.6],[q*.2,6,-.6],.18,1,.03)]),P(skull,1,[0,5.6,-.7],[.2,0,0],[.6,.6,.6]),P(new T.CylinderGeometry(1.1,.6,.7,12),2,[0,1.4,.2]),P(new T.CylinderGeometry(.5,.7,1.1,8),0,[0,.55,.2]),P(new T.ConeGeometry(.7,1.5,8),3,[0,2.3,.2]),P(new T.ConeGeometry(.4,.9,7),4,[.05,2.1,.3]),rod([0,4.9,-.5],[0,3.7,-.5],.04,5),P(box(.7,.9,.05),5,[0,3.5,-.5])],[slateMat,mat.bone,mat.bronze,mat.lamp,mat.hot,mat.red]),
   // an iron fire basket on three legs
   brazier:k.merge([...[0,2.09,4.19].map(a=>rod([Math.sin(a)*.65,0,Math.cos(a)*.65],[-Math.sin(a)*.1,2.6,-Math.cos(a)*.1],.07,0)),P(new T.CylinderGeometry(.52,.3,.55,9),0,[0,2.75,0]),P(new T.ConeGeometry(.42,1.05,8),1,[0,3.5,0]),P(new T.ConeGeometry(.24,.65,7),2,[.04,3.35,.06])],[mat.iron,mat.lamp,mat.hot]),
   // a log raft under a painted hide sail, with an orc at the steering oar, barrels and sacks, and a wake behind
   // (the front points to +z). 'boatDock' has its sail rolled up; 'boatWorn' is grey, with logs missing
   ...(()=>{const raftOf=mode=>{const worn=mode==='worn',lw=M(worn?0x9a8f84:0x9a6436,{roughness:.95}),end=M(worn?0xb0a698:0xe0b078),rope=M(0xc8a468);
    const sailTex=k.canvasTex(256,256,(x,w)=>{x.fillStyle='#d8b07c';x.fillRect(0,0,w,w);for(let i=0;i<70;i++){x.fillStyle=i%2?'rgba(120,70,30,.12)':'rgba(255,230,190,.16)';x.beginPath();x.ellipse(Math.random()*w,Math.random()*w,14+Math.random()*26,8+Math.random()*16,0,0,7);x.fill()}x.strokeStyle='rgba(80,40,16,.6)';x.setLineDash([9,7]);x.lineWidth=3;for(const q of[85,170]){x.beginPath();x.moveTo(q,0);x.lineTo(q,w);x.stroke()}x.setLineDash([]);
      x.strokeStyle='#a82a14';x.lineWidth=16;x.lineCap='round';for(const q of[-1,1]){x.beginPath();x.moveTo(128+q*12,190);x.quadraticCurveTo(128+q*84,150,128+q*52,64);x.stroke()}x.fillStyle='#a82a14';x.beginPath();x.arc(128,186,24,0,7);x.fill()});
    const cloth=M(0xffffff,{map:sailTex,side:T.DoubleSide,roughness:.95,emissive:0x201408}),foam=k.canvasTex(64,128,(x,w,h)=>{const id=x.createImageData(w,h);for(let j=0;j<h;j++)for(let i=0;i<w;i++){const t=j/h,c=Math.abs(i/w*2-1),e=Math.exp(-Math.pow((c-(.2+t*.65))/.16,2))+.35*Math.exp(-c*c*9),n=.65+.35*Math.sin(i*1.7+j*.9)*Math.sin(j*.7);id.data.set([255,240,228,255*Math.min(1,e*n*(1-t)*(1-t))],(j*w+i)*4)}x.putImageData(id,0,0)}),spray=new T.MeshBasicMaterial({map:foam,transparent:true,opacity:.6,depthWrite:false});
    const wake=new T.PlaneGeometry(4.6,9,1,1);wake.rotateX(-Math.PI/2);const wp=wake.attributes.uv;for(let i=0;i<wp.count;i++)wp.setY(i,wake.attributes.position.getZ(i)>0?1:0);
    const sail=new T.PlaneGeometry(4.2,3.6,10,6);{const p=sail.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i)/2.1,y=p.getY(i)/1.8;p.setZ(i,(1-x*x)*(1-y*y*.6)*.85)}sail.computeVertexNormals()}
    const logs=[-1.35,-.9,-.45,0,.45,.9,1.35].flatMap((x,i)=>{if(worn&&(i===1||i===5))return[];const l=7.4+((i*37)%5)*.22-(worn&&i===3?2.6:0);return[P(new T.CylinderGeometry(.27,.29,l,9),0,[x,.42+(i%2)*.04,(worn&&i===3?1.2:0)],[Math.PI/2,i,0]),...[-1,1].map(q=>P(new T.CylinderGeometry(.22,.22,.03,9),3,[x,.42+(i%2)*.04,(worn&&i===3?1.2:0)+q*l/2],[Math.PI/2,0,0]))]});
    const barrel=(x,z)=>[P(new T.CylinderGeometry(.3,.3,.8,10),0,[x,1.18,z]),P(new T.CylinderGeometry(.345,.345,.34,10),0,[x,1.18,z]),...[.95,1.42].map(y=>P(new T.CylinderGeometry(.335,.335,.07,10),4,[x,y,z]))];
    return k.merge([...logs,...[-2.6,0,2.6].map(z=>rod([-1.7,.75,z],[1.7,.75,z],.13,0)),...[-2.6,0,2.6].flatMap(z=>[-1.35,-.45,.45,1.35].map(x=>P(new T.TorusGeometry(.17,.045,5,10),5,[x,.75,z],[0,Math.PI/2,0]))),
     rod([0,.7,.7],[0,5.6,.7],.13,0,.09),rod([-2.3,5.1,.75],[2.3,5.1,.75],.09,0),P(skull,6,[0,5.75,.7],[0,0,0],[.28,.28,.28]),rod([0,5.5,.7],[1.35,.8,-2.6],.025,5),rod([0,5.5,.7],[-1.35,.8,-2.6],.025,5),
     ...(mode==='sail'?[P(sail,1,[0,3.3,.8]),rod([-2.1,1.5,.85],[2.1,1.5,.85],.06,0),P(wake,2,[0,.16,-6.4]),
       rod([.3,1.9,-2.7],[.7,-.2,-4.6],.06,0),P(box(.07,.8,.45),0,[.68,-.05,-4.4],[-.6,0,0]),
       P(new T.CylinderGeometry(.2,.32,.95,9),8,[0,1.25,-2.7]),P(new T.SphereGeometry(.25,12,9),7,[0,1.98,-2.65]),...[-1,1].map(q=>P(new T.ConeGeometry(.08,.34,5),7,[q*.28,2.04,-2.7],[0,0,q*-1.3])),P(new T.SphereGeometry(.26,12,8,0,6.2832,0,1.5),4,[0,2.03,-2.68]),...[-1,1].map(q=>P(new T.ConeGeometry(.06,.3,6),6,[q*.22,2.3,-2.68],[0,0,q*-.5])),rod([.15,1.6,-2.7],[.35,1.75,-2.55],.07,7),
       ...barrel(-.8,2.2),...barrel(-.1,2.5),P(box(.75,.6,.75),3,[.85,1.1,1.9],[0,.3,0]),P(new T.SphereGeometry(.36,9,7),5,[.9,1.05,-1.2],[0,0,0],[1,.85,1]),P(new T.SphereGeometry(.32,9,7),5,[-.9,1.02,-1.1],[0,0,0],[1,.85,1])]
      :[P(new T.CylinderGeometry(worn?.13:.2,worn?.13:.2,3.9,8),1,[0,4.9,.95],[0,0,Math.PI/2]),...(worn?[P(box(1.5,.09,.3),3,[-.7,.78,1.3],[0,.5,.06]),P(box(1.2,.09,.28),3,[.8,.78,-1.3],[0,-.4,0])]:[])])],
     [lw,cloth,spray,end,mat.iron,rope,mat.bone,mat.skin,mat.red])};
    return{boat:raftOf('sail'),boatDock:raftOf('dock'),boatWorn:raftOf('worn')}})(),
   // trestles that hold a boat up on land
   cradle:k.merge([...[-1.9,1.7].flatMap(z=>[P(box(3.4,.22,.3),0,[0,.18,z]),P(box(.2,1.5,.26),0,[-1.25,.8,z],[0,0,.32]),P(box(.2,1.5,.26),0,[1.25,.8,z],[0,0,-.32])]),P(box(.16,.16,4.4),0,[0,.34,-.1]),...[[2.6,.2,1.2,.3],[2.9,.2,.6,.1],[2.75,.42,.9,.22]].map(([x,y,z,r])=>P(box(.3,.18,2.6),1,[x,y,z],[0,r,0])),P(new T.CylinderGeometry(.35,.35,.6,10),1,[-2.7,.3,1.4])],[mat.wood,mat.cut]),
   // the gate at the end of each chapter: two towers of sharpened logs, a beam hung with banners, a horned skull over the road
   gate:k.merge([...[-1,1].flatMap(q=>[...Array.from({length:9},(_,i)=>{const a=i*.698;return stake(q*7.6+Math.sin(a)*1.75,Math.cos(a)*1.75,9.6+(i%3)*.7,.62,0,1)}).flat(),...[2.4,6.8].map(y=>P(new T.TorusGeometry(2.35,.2,5,20),2,[q*7.6,y,0],[Math.PI/2,0,0])),P(box(1.5,3.6,.1),3,[q*7.6,6,2.5]),P(new T.ConeGeometry(.75,.9,3),3,[q*7.6,3.8,2.5],[Math.PI,0,0],[1,1,.08]),rod([q*7.6,9,2.3],[q*7.6,10.6,2.9],.1,0),P(new T.ConeGeometry(.4,1.1,7),5,[q*7.6,11.1,3])]),
    rod([-9.5,9.6,0],[9.5,9.6,0],.6,0),rod([-8,11,0],[8,11,0],.4,0),...skullAt([0,9.3,.5],[.1,0,0],1.3,4,6),...[-1,1].flatMap(q=>[rod([q*1,10.9,.4],[q*3,11.3,.5],.36,4,.24),rod([q*3,11.3,.5],[q*3.5,13.2,.7],.24,4,.03)])],[mat.wood,mat.cut,mat.bronze,mat.red,mat.bone,mat.lamp,mat.dark]),
   bridge:k.merge([...[-.33,0,.33].map(z=>rod([-3.5,.1,z],[3.5,.1,z],.17,0)),rod([-3.2,.2,0],[-3.2,1.5,0],.14,0),rod([3.2,.2,0],[3.2,1.5,0],.14,0),P(box(.09,.09,1),1,[-3.2,1.3,0]),P(box(.09,.09,1),1,[3.2,1.3,0])],[mat.wood,mat.hide]),
   pier:k.merge([P(rockG(1.6,4.2,.7),0,[0,-.2,0],[0,0,0],[1.5,.7,.75])],[rockMat]),
   // a level marker: stone pedestal with a round cap that shows locked, done or current
   markerBase:k.merge([P(new T.CylinderGeometry(1.6,1.9,0.7,20),0,[0,0.35,0]),P(new T.CylinderGeometry(1.15,1.35,1.3,16),0,[0,1.3,0])],[mat.stone]),
   markerCap:k.merge([P(new T.CylinderGeometry(1.45,1.3,0.45,24),0,[0,2.15,0])],[new T.MeshStandardMaterial({color:0xffffff,metalness:0.6,roughness:0.28,envMapIntensity:1.4})]),
   // the player's token where 3D animals are too much: a small wolf's head on a bronze base
   token:k.merge([P(new T.CylinderGeometry(.7,.85,.4,14),1,[0,.2,0]),P(new T.SphereGeometry(.7,14,10),0,[0,1.1,0],[0,0,0],[1,1,1]),P(new T.ConeGeometry(.36,.9,8),0,[0,1,.75],[Math.PI/2,0,0]),...[-1,1].flatMap(q=>[P(new T.ConeGeometry(.24,.6,4),0,[q*.38,1.8,-.05],[0,0,q*-.15]),P(new T.SphereGeometry(.1,8,6),2,[q*.26,1.3,.58])])],[mat.grey,mat.bronze,mat.eye]),
   // the Warlord's Gate at the journey's end: a stockade between two great towers under the red crag, with a tame behemoth beside it
   warlordsGate:(m=>{m.geo.rotateY(Math.PI);return m})(k.merge([...[-1,1].flatMap(q=>[...Array.from({length:12},(_,i)=>{const a=i*.5236;return stake(q*17+Math.sin(a)*5,Math.cos(a)*5,20+(i%3)*1.3,1.4,0,1)}).flat(),...[5,11,17].map(y=>P(new T.TorusGeometry(6.2,.45,6,26),2,[q*17,y,0],[Math.PI/2,0,0])),P(new T.CylinderGeometry(5.6,5.6,1,14),0,[q*17,21,0]),P(new T.ConeGeometry(6.6,6,12),6,[q*17,27.4,0]),...[0,1.57,3.14,4.71].map(a=>rod([q*17+Math.sin(a+.8)*4.6,21,Math.cos(a+.8)*4.6],[q*17+Math.sin(a+.8)*4.6,25,Math.cos(a+.8)*4.6],.35,0)),
      P(box(4,9,.2),3,[q*17,12.5,6.8]),P(new T.ConeGeometry(2,2.6,3),3,[q*17,6.7,6.8],[Math.PI,0,0],[1,1,.1]),P(skull,4,[q*17,15.5,6.9],[0,0,0],[1.1,1.1,.6]),
      ...Array.from({length:7},(_,i)=>stake(q*(25+i*2.7),-1-i*.6,12-(i%2),1.3,0,1)).flat(),rod([q*9,0,9],[q*9,5,9],.4,7),P(new T.CylinderGeometry(1.5,.9,1.4,10),7,[q*9,5.4,9]),P(new T.ConeGeometry(1.2,3.2,9),8,[q*9,7.6,9]),P(new T.ConeGeometry(.7,2,8),9,[q*9+.1,7.1,9.2])]),
    rod([-13,15,0],[13,15,0],1.3,0),rod([-13,18,0],[13,18,0],1,0),P(box(17,14,1.2),0,[0,7,-1]),P(box(6.8,10.5,1.6),5,[0,5.2,-.8]),...[-5,5].map(x=>P(box(.6,14,1.8),2,[x*1.3,7,-.8])),...skullAt([0,15.2,1.6],[.1,0,0],2.5,4,5),...[-1,1].flatMap(q=>[rod([q*2.2,18.4,1],[q*6,19.4,1.3],.8,4,.55),rod([q*6,19.4,1.3],[q*7.4,23.6,1.8],.55,4,.05)]),
    // the longhall and the crag behind it
    P(box(18,9,34),0,[0,4.5,-28]),P(new T.CylinderGeometry(12.5,12.5,36,3,1),6,[0,12,-28],[Math.PI/2,Math.PI/2,0],[1,1,.8]),P(rockG(22,3.7,1,2),10,[2,12,-72],[0,.6,0],[1.5,2.2,.8]),P(rockG(12,8.2,1,2),10,[-28,6,-62],[0,1.6,0],[1,1.9,.9]),P(rockG(11,5.2,1,2),10,[32,5,-60],[0,.2,0],[1,1.6,.9]),
    // the behemoth: a mountain of muscle with a plated back, boar's tusks and swept horns
    ...(()=>{const at=(g,m)=>P(g,m,[55,0,-2],[0,-.5,0],[3.3,3.3,3.3]);if(!SC)return[];return[at(clay('beh',{cell:.1,ops:[B([0,1.75,-.5],[1.05,.95,1.5],.3),B([0,2.05,.6],[1.15,1.05,1],.3),L([0,2.1,1.2],[0,1.85,2.1],.75,.55,.2),B([0,1.7,2.4],[.5,.5,.6],.15),L([0,1.6,2.6],[0,1.4,3.05],.4,.3,.12),L([.8,1.9,.8],[.95,.35,.95],.52,.34,.15).both(),B([.97,.18,1.08],[.42,.22,.5],.1).both(),L([.75,1.4,-1.35],[.82,.35,-1.45],.48,.32,.15).both(),B([.84,.18,-1.35],[.38,.22,.46],.1).both(),L([0,1.9,-1.9],[0,1,-2.7],.2,.08,.1),L([.35,2.1,2.35],[.75,2.2,2.1],.12,.06,.06).both(),L([.1,2.02,2.75],[.42,2.05,2.5],.12,.1,.06).both()],disp:lumps(2.2,.12)},ballG),11),
      at(clay('behp',{cell:.1,ops:[...[-1.5,-.7,.1,.9].map((z,i)=>B([0,2.35+.28*Math.sin(i*.9+.5),z],[.82-.08*i,.5,.5],.04)),B([0,2.2,2.2],[.42,.18,.4],.05)],disp:lumps(4,.06)},ballG),12),
      at(SC.spikes('map-behs',[...[-1.6,-1,-.4,.2,.8].map((z,i)=>({p:[0,2.75+.25*Math.sin(i*.8+.4),z],d:[0,1,-.35],l:.55,r:.15,c0:0xffffff})),...[-1,1].flatMap(q=>[{p:[q*.42,2.05,2.45],d:[q*1,.25,.1],l:1.15,r:.17,b:[q*-.35,.55,.5],c0:0xffffff},{p:[q*.26,1.32,2.95],d:[q*.6,.2,.9],l:.75,r:.11,b:[0,.7,-.2],c0:0xffffff}])]),4),...[-1,1].map(q=>{const g=new T.SphereGeometry(.075,8,6);g.translate(q*.33,1.92,2.83);return at(g,9)})]})()],
    [mat.wood,mat.cut,mat.bronze,mat.red,mat.bone,mat.dark,mat.thatch,mat.iron,mat.lamp,mat.hot,rockMat,mat.beast,mat.plate])),   // turned round: the engine points it along the road, and it should face whoever arrives
   bird:k.merge([P(new T.ConeGeometry(0.15,0.9,3),0,[0,0,0],[Math.PI/2,0,0]),P(box(2.2,0.04,0.5),0,[0,0,0])],[mat.dark]),
   // the fortress from afar: a stockade on a mound, round huts, the longhall and a watch tower
   village:k.merge([P(new T.CylinderGeometry(14,18,3,14),3,[0,1.5,0]),...Array.from({length:26},(_,i)=>{const a=i*.2417;return Math.abs(Math.cos(a)-1)<.04?[]:stake(Math.sin(a)*13.2,Math.cos(a)*13.2,4+(i%3)*.4,.75,0,1,0,2.6)}).flat(),...[[-7,-4],[7,-5],[-7,5],[7.5,4]].flatMap(([x,z])=>[P(new T.CylinderGeometry(2,2.2,2.4,10),2,[x,4.2,z]),P(new T.ConeGeometry(3,3,10),4,[x,6.8,z])]),
    P(box(5.6,4,10),0,[0,5,-1]),P(new T.CylinderGeometry(4,4,11,3,1),4,[0,8,-1],[Math.PI/2,Math.PI/2,0],[1,1,.8]),...[-1,1].map(q=>rod([0,9.6,q*5.5],[0,12,q*6.4],.2,5,.05)),...[[-1,-1],[1,-1],[-1,1],[1,1]].map(([a,b])=>rod([10+a*1.2,3,-9+b*1.2],[10+a*.9,12,-9+b*.9],.22,0)),P(box(3.4,.4,3.4),0,[10,12,-9]),P(new T.ConeGeometry(2.8,2.6,4),4,[10,15.4,-9],[0,Math.PI/4,0]),P(box(.1,2.4,1.6),6,[0,13,5.4])],[mat.wood,mat.cut,mat.hide,rockMat,mat.thatch,mat.bone,mat.red])}},
 // things on the map the player taps (engine/map3d.js M3.setProps): a sack of supplies, and a bronze warlord at each area's end
 props:{scale:2.0,
  basket(k,state){const T=k.THREE,g=new T.Group(),M=(c,o={})=>new T.MeshStandardMaterial(Object.assign({color:c,roughness:0.8},o)),add=(geo,m,p=[0,0,0],r=[0,0,0],s=[1,1,1])=>{const o=new T.Mesh(geo,m);o.position.set(...p);o.rotation.set(...r);o.scale.set(...s);g.add(o);return o};
   const burlap=k.canvasTex(128,128,(x,w)=>{x.fillStyle='#c09a64';x.fillRect(0,0,w,w);for(let i=0;i<w;i+=4){x.fillStyle=i%8?'rgba(80,50,20,.22)':'rgba(255,230,180,.2)';x.fillRect(i,0,2,w);x.fillRect(0,i,w,2)}x.fillStyle='#a8301a';x.fillRect(0,50,w,10)},{repeatX:3,repeatY:1}),cloth=M(0xffffff,{map:burlap,side:T.DoubleSide,roughness:1}),rope=M(0x7a4a22),ready=state==='ready';
   const pts=(ready?[[0,0],[1,.02],[1.3,.4],[1.28,.95],[1.02,1.4],[1.22,1.62],[1.34,1.58]]:[[0,0],[1,.02],[1.3,.4],[1.26,.95],[.8,1.5],[.3,1.78],[.26,1.9],[.52,2.25],[.4,2.3]]).map(([a,b])=>new T.Vector2(a,b));
   const body=new T.LatheGeometry(pts,26),p=body.attributes.position;for(let i=0;i<p.count;i++){const a=Math.atan2(p.getZ(i),p.getX(i)),f=1+.05*Math.sin(a*5+p.getY(i)*3)+.03*Math.sin(a*9);p.setX(i,p.getX(i)*f);p.setZ(i,p.getZ(i)*f)}body.computeVertexNormals();add(body,cloth);
   add(new T.TorusGeometry(ready?1.06:.3,.08,7,26),rope,[0,ready?1.4:1.84,0],[Math.PI/2,0,0]);
   if(ready){// stuffed full: bread, apples, a ham on the bone, turnips and a horn cup
    const c=[[0xc02a1c,.3],[0xd8953e,.36],[0xe8e0d0,.27],[0x9a2a1a,.28],[0xb8702e,.34],[0xc02a1c,.27],[0xd8c8e0,.25]];for(let i=0;i<7;i++){const a=i*.9,q=i<6?.62:0;add(new T.SphereGeometry(c[i][1],12,9),M(c[i][0],{roughness:.5}),[Math.cos(a)*q,1.62+(i%2)*.1+(i===6?.3:0),Math.sin(a)*q],[0,a,0],[1,.85,c[i][0]===0xd8953e||c[i][0]===0xb8702e?1.4:1])}
    add(new T.SphereGeometry(.42,14,10),M(0xa84a26,{roughness:.4}),[.1,2.15,.1],[0,0,.5],[1,1.25,.9]);add(new T.CylinderGeometry(.08,.08,.7,8),M(0xf4ead4),[-.25,2.72,.1],[0,0,.5]);for(const q of[-1,1])add(new T.SphereGeometry(.12,8,6),M(0xf4ead4),[-.42+q*.07,3.02,.1+q*.06])}
   g.userData.top=ready?3:2.4;return g},
  statue(k,state){const T=k.THREE,g=new T.Group(),won=state==='claimed',S=window.Sculpt3D&&window.Sculpt3D(T),stone=new T.MeshStandardMaterial({color:0x9a8074,roughness:.95}),skin=won?new T.MeshStandardMaterial({color:0xe0913e,metalness:.95,roughness:.26}):new T.MeshStandardMaterial({color:0xb8a698,roughness:.9}),bone=won?new T.MeshStandardMaterial({color:0xfff0d0,roughness:.35}):skin;
   const add=(geo,m,x,y,z,s=1,rx=0,ry=0,rz=0)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.scale.setScalar(s);o.rotation.set(rx,ry,rz);g.add(o);return o};
   add(new T.BoxGeometry(2.6,.9,2.2),stone,0,.45,0);add(new T.BoxGeometry(2.9,.25,2.5),stone,0,.95,0);
   // the warlord, standing with both hands on a great axe
   if(S){const L=S.limb,B=S.blob,q=S.clay('map-lord',{cell:.05,ops:[B([0,1.25,0],[.52,.5,.36],.1),B([0,.75,0],[.42,.42,.32],.1),L([.3,1.5,0],[.6,1.42,.05],.2,.2,.08).both(),L([.62,1.4,.05],[.56,.95,.3],.16,.13,.05).both(),L([.56,.95,.3],[.1,1.0,.52],.12,.1,.05).both(),L([.22,.5,.02],[.26,.0,.06],.2,.17,.06).both(),B([.26,-.04,.14],[.17,.1,.26],.05).both(),B([0,1.95,.04],[.25,.29,.26],.05),B([0,1.68,.2],[.2,.26,.12],.06),B([0,2.1,.02],[.29,.2,.3],.02),L([0,1.95,.28],[0,2.25,.22],.035,.03,.02),B([.11,1.94,.27],[.07,.05,.06],.02).dig().both(),L([-.5,1.2,-.25],[-.45,.1,-.4],.2,.28,.1),L([.5,1.2,-.25],[.45,.1,-.4],.2,.28,.1),L([0,1.2,-.3],[0,.1,-.45],.25,.3,.12)],col:()=>[1,1,1]}).clone();q.deleteAttribute('color');add(q,skin,0,1.18,0,1.12);
    const h=S.spikes('map-lordh',[-1,1].map(s=>({p:[s*.24,2.14,.02],d:[s*1,.25,0],l:.6,r:.1,b:[s*-.3,.9,0],c0:0xffffff})),{seg:9,rings:7}).clone();h.deleteAttribute('color');add(h,bone,0,1.18,0,1.12)}
   add(new T.CylinderGeometry(.06,.06,2.7,8),skin,0,2.3,.62);for(const s of[-1,1]){const b=new T.CylinderGeometry(.62,.62,.07,16,1,false,-.75,1.5);add(b,skin,s*.02,1.42,.62,1,Math.PI/2,s>0?Math.PI/2:-Math.PI/2,0)}
   g.userData.top=4.4;return g}},
};
window.THEME_MAP=THEME_MAP;
})();
