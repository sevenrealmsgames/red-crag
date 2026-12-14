/* Drums of the Red Crag: the war chests in 3D. A heavy plank chest with iron bands and studs, a rounded lid on a hinge, a
   bronze lock and short horns, and inside a glow and a heap of coins. Three kinds: wood, bronze, and the monsters' chest.
   The engine (engine/chest3d.js) shows them in cards, rocks them while they wait, and swings the lid open.
   Units: the chest is 1.6 wide, 1.0 deep, about 1.35 tall with the lid shut; front faces +z, standing on y = 0. */
(function(){
const THEME_CHEST={
 colours:{
  wood:{body:0x8a4a24,grain:'#5a2c12',band:0x5a5658,trim:0xe09a4a,inside:0xffca7a,metal:0.6},
  gold:{body:0xe8984a,grain:'#a85a20',band:0x9a2416,trim:0xffe0a8,inside:0xffe8b0,metal:0.85},
  monster:{body:0x43201a,grain:'#200c0a',band:0x2a2624,trim:0xff7a2a,inside:0xffa050,metal:0.4}},
 build(kind,k){const T=k.THREE,C=this.colours[kind]||this.colours.wood,M=(c,o={})=>new T.MeshStandardMaterial(Object.assign({color:c,roughness:0.6},o));
  const planks=k.canvasTex(256,128,(x,w,h)=>{x.fillStyle='#ffffff';x.fillRect(0,0,w,h);x.strokeStyle=C.grain;x.globalAlpha=0.55;x.lineWidth=3;
   for(let i=1;i<4;i++){x.beginPath();x.moveTo(0,i*h/4);x.lineTo(w,i*h/4);x.stroke()}x.globalAlpha=0.25;x.lineWidth=1;
   for(let i=0;i<40;i++){const y=Math.random()*h;x.beginPath();x.moveTo(Math.random()*w,y);x.bezierCurveTo(w*0.3,y+3,w*0.6,y-3,Math.random()*w,y+1);x.stroke()}});
  const wood=M(C.body,{map:planks,metalness:kind=='gold'?0.6:0.05,roughness:kind=='gold'?0.3:0.75}),band=M(C.band,{metalness:C.metal,roughness:0.35}),
   trim=M(C.trim,{metalness:kind=='monster'?0:0.9,roughness:0.25,emissive:kind=='monster'?C.trim:0x000000,emissiveIntensity:kind=='monster'?0.8:0}),
   dark=M(0x1a0e06),glow=M(kind=='monster'?0x8a3410:0xb8741a,{emissive:kind=='monster'?0xc84a10:0xc87a10,emissiveIntensity:0,roughness:0.5}),coin=M(0xffc63a,{metalness:0.9,roughness:0.25,emissive:0x664400,emissiveIntensity:0.3});
  const box=(w,h,d)=>new T.BoxGeometry(w,h,d),mesh=(g,m,p,r=[0,0,0],s=[1,1,1])=>{const o=new T.Mesh(g,m);o.position.set(...p);o.rotation.set(...r);o.scale.set(...s);return o};
  const g=new T.Group();
  // the body: planks, a metal skirt, two bands and gold corners
  g.add(mesh(box(1.6,0.85,1),wood,[0,0.45,0]),mesh(box(1.68,0.1,1.08),band,[0,0.05,0]),mesh(box(1.66,0.07,1.06),band,[0,0.86,0]));
  for(const x of[-0.52,0.52])g.add(mesh(box(0.13,0.87,1.04),band,[x,0.45,0]));
  for(const x of[-0.8,0.8])for(const z of[-0.5,0.5])g.add(mesh(box(0.1,0.18,0.1),trim,[x,0.14,z]),mesh(box(0.1,0.14,0.1),trim,[x,0.8,z]));
  g.add(mesh(box(0.3,0.32,0.05),trim,[0,0.62,0.52]),mesh(box(0.06,0.12,0.02),dark,[0,0.6,0.55]),mesh(new T.CylinderGeometry(0.035,0.035,0.02,10),dark,[0,0.67,0.55],[Math.PI/2,0,0]));
  // inside: a warm glow and a heap of coins, hidden until the lid opens
  g.add(mesh(box(1.4,0.02,0.82),glow,[0,0.895,0]));
  for(let i=0;i<42;i++){const a=i*2.4,r=Math.sqrt(i/42);g.add(mesh(new T.CylinderGeometry(0.1,0.1,0.032,16),coin,[Math.cos(a)*r*0.6,0.91+(1-r)*0.13+(i%3)*0.012,Math.sin(a)*r*0.32],[0.32*Math.sin(i*1.7),0,0.32*Math.cos(i*2.3)]))}
  // the lid: a half barrel on a hinge along the back edge, with bands and a hasp
  const lid=new T.Group();lid.position.set(0,0.89,-0.5);g.add(lid);
  const dome=new T.CylinderGeometry(0.5,0.5,1.6,24,1,false,0,Math.PI);dome.rotateZ(Math.PI/2);
  lid.add(mesh(dome,wood,[0,0,0.5]),mesh(dome,M(kind=='monster'?0x200e0c:0x5a2414,{side:T.BackSide,roughness:0.9}),[0,0,0.5],[0,0,0],[0.985,0.97,0.97]));
  for(const x of[-0.52,0.52]){const t=new T.TorusGeometry(0.51,0.05,8,20,Math.PI);t.rotateY(Math.PI/2);lid.add(mesh(t,band,[x,0,0.5]))}
  const rimT=new T.TorusGeometry(0.505,0.035,6,20,Math.PI);rimT.rotateY(Math.PI/2);lid.add(mesh(rimT,trim,[-0.79,0,0.5]),mesh(rimT,trim,[0.79,0,0.5]));
  lid.add(mesh(box(1.66,0.06,0.07),band,[0,0.02,1.0]),mesh(box(0.2,0.24,0.06),trim,[0,-0.06,1.03]));
  if(kind=='gold'){const jm=[0xff3a20,0x2aa090,0xffb030];[-0.3,0,0.3].forEach((x,i)=>lid.add(mesh(new T.OctahedronGeometry(0.075,0),M(jm[i],{roughness:0.1,metalness:0.1,emissive:jm[i],emissiveIntensity:0.25}),[x,0.43,0.78])))}
  if(kind=='monster'){for(const s of[-1,1]){lid.add(mesh(new T.ConeGeometry(0.1,0.42,8),M(0xf2e8d0),[s*0.62,0.42,0.45],[0,0,-s*0.5]));g.add(mesh(new T.SphereGeometry(0.07,10,8),trim,[s*0.3,0.6,0.52]))}
   for(const x of[-0.52,0.52])for(let i=0;i<3;i++){const a=0.4+i*1.15;lid.add(mesh(new T.ConeGeometry(0.04,0.14,6),M(0xd8d0c0),[x,Math.sin(a)*0.56,0.5+Math.cos(a)*0.56],[a-Math.PI/2,0,0]))}}
  // rows of studs on the bands, and a short pair of horns on the wooden and bronze chests
  const stud=new T.SphereGeometry(0.028,8,6);for(const x of[-0.52,0.52]){for(const y of[0.18,0.42,0.66])g.add(mesh(stud,trim,[x,y,0.53]));for(let i=1;i<5;i++){const a=i*0.62;lid.add(mesh(stud,trim,[x,Math.sin(a)*0.565,0.5+Math.cos(a)*0.565]))}}
  if(kind!='monster')for(const s of[-1,1])lid.add(mesh(new T.ConeGeometry(0.075,0.34,9),M(0xf0e2c4,{roughness:0.45}),[s*0.2,0.5,0.86],[0.75,0,-s*0.75]));
  // light that behaves like light: a soft bloom at the mouth, faint shafts that melt away at their edges and as they rise,
  // and specks of gold dust drifting up through them. It swells as the lid opens, then holds steady.
  const col=new T.Color(C.inside),add={transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false};
  const soft=k.canvasTex(128,128,(x,w)=>{const q=x.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);q.addColorStop(0,'rgba(255,255,255,1)');q.addColorStop(.18,'rgba(255,255,255,.62)');q.addColorStop(.45,'rgba(255,255,255,.2)');q.addColorStop(.75,'rgba(255,255,255,.04)');q.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=q;x.fillRect(0,0,w,w)});
  const bloom=new T.Sprite(new T.SpriteMaterial(Object.assign({map:soft,color:col,opacity:0},add)));bloom.position.set(0,1.05,0.1);
  const core=new T.Sprite(new T.SpriteMaterial(Object.assign({map:soft,color:0xfffbe8,opacity:0},add)));core.position.set(0,0.98,0.1);
  const U={uK:{value:0},uT:{value:0},uC:{value:col}};
  const shaft=new T.ShaderMaterial(Object.assign({uniforms:U,side:T.DoubleSide,
   vertexShader:'varying vec2 vU;varying vec3 vN,vP;void main(){vU=uv;vN=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);vP=-p.xyz;gl_Position=projectionMatrix*p;}',
   fragmentShader:'uniform float uK,uT;uniform vec3 uC;varying vec2 vU;varying vec3 vN,vP;void main(){float a=vU.x*6.2832;'
    +'float edge=pow(abs(dot(normalize(vN),normalize(vP))),2.4);float rise=pow(1.-vU.y,1.7)*smoothstep(0.,.08,vU.y);'
    +'float s=.5+.28*sin(a*5.+uT*.35)+.22*sin(a*9.-uT*.5+1.7);gl_FragColor=vec4(mix(uC,vec3(1.,.98,.9),.35*(1.-vU.y)),uK*edge*rise*s*.5);}'},add));
  const rays=new T.Group();rays.add(mesh(new T.CylinderGeometry(1.15,0.5,1.5,40,1,true),shaft,[0,1.65,0]),mesh(new T.CylinderGeometry(0.7,0.3,1.25,32,1,true),shaft,[0,1.52,0]));
  const N=26,seed=[...Array(N)].map(()=>[Math.random(),Math.random()*6.28,Math.random(),0.1+Math.random()*0.16]),dp=new Float32Array(N*3),dc=new Float32Array(N*3);
  const dg=new T.BufferGeometry();dg.setAttribute('position',new T.BufferAttribute(dp,3));dg.setAttribute('color',new T.BufferAttribute(dc,3));
  const dust=new T.Points(dg,new T.PointsMaterial(Object.assign({map:soft,size:0.15,vertexColors:true},add)));dust.frustumCulled=false;
  g.add(rays,bloom,core,dust);
  const shine=(on,t)=>{const f=1+0.03*Math.sin(t*2.3)+0.02*Math.sin(t*5.1+1);U.uK.value=on;U.uT.value=t;rays.visible=bloom.visible=core.visible=dust.visible=on>0.01;
   bloom.material.opacity=on*0.6*f;bloom.scale.set(2.5*(0.5+0.5*on),1.9*(0.5+0.5*on),1);core.material.opacity=on*0.6*f;core.scale.set(1.5,0.6,1);
   for(let i=0;i<N;i++){const[a,b,r,v]=seed[i],h=(a+t*v)%1,w=(0.15+r*0.45)*(0.8+h*0.7),l=on*Math.sin(Math.PI*h)*(0.6+0.4*Math.sin(t*3+b));
    dp[i*3]=Math.cos(b+t*0.25)*w*1.2;dp[i*3+1]=0.95+h*1.15;dp[i*3+2]=Math.sin(b+t*0.25)*w*0.7;dc[i*3]=col.r*l;dc[i*3+1]=col.g*l;dc[i*3+2]=col.b*l}
   dg.attributes.position.needsUpdate=dg.attributes.color.needsUpdate=true};
  return{g,lid,glow,shine}}
};
window.THEME_CHEST=THEME_CHEST;
})();
