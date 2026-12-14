/* Match-three engine: a sculptor for creatures. Instead of sticking balls and cones together, a theme describes a body
   as lumps of clay (tapered limbs and ellipsoids) that melt into each other, with hollows scooped out of them, and
   gets one smooth skin back, shaded in its creases. It also makes teeth, claws, horns, spines and fur, and a living
   material with fur, scales, bandages or bone worked into it, light smouldering in the cracks, and a rim of light.
     const S = Sculpt3D(THREE)
     S.clay(key, {cell, ops, disp, col})  -> geometry      S.spikes(key, list) -> geometry
     S.hide({kind, ...}) -> material                       S.tick(t) keeps the smouldering alive
   Finished shapes are kept by key, so the map and the battle share them. */
(function(){
'use strict';
window.Sculpt3D=function(T){
 const S={},KEEP={},V3=T.Vector3,rnd=Math.random,clamp=(v,a,b)=>v<a?a:v>b?b:v;S.uT={value:0};S.tick=t=>{S.uT.value=t};
 const cc={},lin=c=>cc[c]||(cc[c]=new T.Color(c).toArray());S.lin=lin;S.mix=(a,b,k)=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k];
 // soft noise for lumps and stains
 const hash=(x,y,z)=>{let n=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(z,1274126177)|0;n=Math.imul(n^n>>>13,1103515245);return((n^n>>>16)>>>0)/4294967295};
 S.noise=function(x,y,z){const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);let u=x-i,v=y-j,w=z-k;u=u*u*(3-2*u);v=v*v*(3-2*v);w=w*w*(3-2*w);const L=(a,b,t)=>a+(b-a)*t;
  return L(L(L(hash(i,j,k),hash(i+1,j,k),u),L(hash(i,j+1,k),hash(i+1,j+1,k),u),v),L(L(hash(i,j,k+1),hash(i+1,j,k+1),u),L(hash(i,j+1,k+1),hash(i+1,j+1,k+1),u),v),w)};

 /* ---------- lumps of clay ----------
    limb(a, b, ra, rb, k): a tapered limb from a to b      blob(c, r, k): an ellipsoid
    add .both() for the same on the other side (x mirrored), .dig() to scoop it out; k is how softly it melts in */
 const op=o=>{o.both=()=>{o.m=1;return o};o.dig=()=>{o.s=1;return o};return o};
 S.limb=(a,b,ra,rb,k=.06)=>op({c:1,a,d:[b[0]-a[0],b[1]-a[1],b[2]-a[2]],b,ra,rb,k});
 S.blob=(c,r,k=.06)=>op({a:c,r,k});
 function field(ops,disp){for(const o of ops)if(o.c)o.dd=o.d[0]**2+o.d[1]**2+o.d[2]**2||1e-6;
  return(x0,y,z)=>{let d=1e3;for(let i=0;i<ops.length;i++){const o=ops[i],x=o.m&&x0<0?-x0:x0,X=x-o.a[0],Y=y-o.a[1],Z=z-o.a[2];let q;
    if(o.c){let h=(X*o.d[0]+Y*o.d[1]+Z*o.d[2])/o.dd;h=h<0?0:h>1?1:h;const u=X-o.d[0]*h,v=Y-o.d[1]*h,w=Z-o.d[2]*h;q=Math.sqrt(u*u+v*v+w*w)-(o.ra+(o.rb-o.ra)*h)}
    else{const r=o.r,u=X/r[0],v=Y/r[1],w=Z/r[2],k0=Math.sqrt(u*u+v*v+w*w),a=u/r[0],b=v/r[1],c=w/r[2],k1=Math.sqrt(a*a+b*b+c*c);q=k1<1e-5?-Math.min(r[0],r[1],r[2]):k0*(k0-1)/k1}
    const k=o.k;if(o.s){q=-q;const h=k-Math.abs(d-q);d=(d>q?d:q)+(h>0?h*h/(4*k):0)}else{const h=k-Math.abs(d-q);d=(d<q?d:q)-(h>0?h*h/(4*k):0)}}
   return disp?d+disp(x0,y,z,d):d}}
 function bounds(ops){const lo=[9,9,9],hi=[-9,-9,-9],put=(p,r)=>{for(let i=0;i<3;i++){const R=r.length?r[i]:r;lo[i]=Math.min(lo[i],p[i]-R);hi[i]=Math.max(hi[i],p[i]+R)}};
  for(const o of ops)if(!o.s){const P=o.c?[[o.a,o.ra],[o.b,o.rb]]:[[o.a,o.r]];for(const[p,r]of P){put(p,r);if(o.m)put([-p[0],p[1],p[2]],r)}}return[lo,hi]}
 const DET=()=>window.Quality3D&&Quality3D.tier===0?1.45:1;
 /* the skin: the clay's surface is found on a fine grid (only near the surface, so it is quick), one point per cell.
    col(x,y,z, nx,ny,nz, shade) returns [r,g,b, glow]; shade is 1 in the open and falls toward 0 in deep creases */
 S.clay=function(key,{cell=.03,ops,disp,col,pad=.06}){if(KEEP[key])return KEEP[key];cell*=DET();
  const f=field(ops,disp),[lo,hi]=bounds(ops),n=[0,1,2].map(i=>{lo[i]-=pad;return Math.ceil((hi[i]+pad-lo[i])/cell/4)*4}),[nx,ny,nz]=n,sx=nx+1,sxy=sx*(ny+1),val=new Float32Array(sxy*(nz+1)),has=new Uint8Array(val.length),vid=new Int32Array(nx*ny*nz).fill(-1);
  const pos=[],cells=[],reach=cell*2*1.75*1.5+pad;
  for(let K=0;K<nz;K+=4)for(let J=0;J<ny;J+=4)for(let I=0;I<nx;I+=4){if(Math.abs(f(lo[0]+(I+2)*cell,lo[1]+(J+2)*cell,lo[2]+(K+2)*cell))>reach)continue;
   for(let k=K;k<=K+4;k++)for(let j=J;j<=J+4;j++)for(let i=I;i<=I+4;i++){const q=i+j*sx+k*sxy;if(!has[q]){has[q]=1;val[q]=f(lo[0]+i*cell,lo[1]+j*cell,lo[2]+k*cell)}}
   for(let k=K;k<K+4;k++)for(let j=J;j<J+4;j++)for(let i=I;i<I+4;i++){const q=i+j*sx+k*sxy,v=[val[q],val[q+1],val[q+sx],val[q+sx+1],val[q+sxy],val[q+sxy+1],val[q+sxy+sx],val[q+sxy+sx+1]];let m=0;for(let b=0;b<8;b++)if(v[b]<0)m|=1<<b;if(!m||m===255)continue;
    let x=0,y=0,z=0,c=0;for(let b=0;b<8;b++)for(let a=0;a<3;a++){const e=b|1<<a;if(e===b||(v[b]<0)===(v[e]<0))continue;const t=v[b]/(v[b]-v[e]);x+=(b&1)+(a===0?t:0);y+=(b>>1&1)+(a===1?t:0);z+=(b>>2&1)+(a===2?t:0);c++}
    vid[i+j*nx+k*nx*ny]=pos.length/3;pos.push(lo[0]+(i+x/c)*cell,lo[1]+(j+y/c)*cell,lo[2]+(k+z/c)*cell);cells.push(i,j,k)}}
  const N=pos.length/3,nor=new Float32Array(N*3),color=new Float32Array(N*3),glow=new Float32Array(N),e=cell*.6;
  for(let i=0;i<N;i++){const x=pos[i*3],y=pos[i*3+1],z=pos[i*3+2],a=f(x+e,y-e,z-e),b=f(x-e,y-e,z+e),c=f(x-e,y+e,z-e),d=f(x+e,y+e,z+e);let u=a-b-c+d,v=-a-b+c+d,w=-a+b-c+d;const L=Math.hypot(u,v,w)||1;u/=L;v/=L;w/=L;nor[i*3]=u;nor[i*3+1]=v;nor[i*3+2]=w;
   const sh=clamp(1-Math.max(0,.07-f(x+u*.07,y+v*.07,z+w*.07))*8-Math.max(0,.16-f(x+u*.16,y+v*.16,z+w*.16))*3.2,0,1),C=col(x,y,z,u,v,w,sh),k=.16+.84*sh;color[i*3]=C[0]*k;color[i*3+1]=C[1]*k;color[i*3+2]=C[2]*k;glow[i]=C[3]||0}
  const idx=[],quad=(a,b,c,d)=>{if(a<0||b<0||c<0||d<0)return;const p=a*3,q=b*3,r=c*3,ux=pos[q]-pos[p],uy=pos[q+1]-pos[p+1],uz=pos[q+2]-pos[p+2],vx=pos[r]-pos[p],vy=pos[r+1]-pos[p+1],vz=pos[r+2]-pos[p+2];
   if((uy*vz-uz*vy)*nor[p]+(uz*vx-ux*vz)*nor[p+1]+(ux*vy-uy*vx)*nor[p+2]>0)idx.push(a,b,c,a,c,d);else idx.push(a,c,b,a,d,c)};
  const at=(i,j,k)=>i<0||j<0||k<0?-1:vid[i+j*nx+k*nx*ny];
  for(let c=0;c<cells.length;c+=3){const i=cells[c],j=cells[c+1],k=cells[c+2],q=i+j*sx+k*sxy,s=val[q]<0;
   if(s!==val[q+1]<0)quad(at(i,j,k),at(i,j-1,k),at(i,j-1,k-1),at(i,j,k-1));if(s!==val[q+sx]<0)quad(at(i,j,k),at(i-1,j,k),at(i-1,j,k-1),at(i,j,k-1));if(s!==val[q+sxy]<0)quad(at(i,j,k),at(i-1,j,k),at(i-1,j-1,k),at(i,j-1,k))}
  return KEEP[key]=geo(new Float32Array(pos),nor,color,glow,idx)};
 function geo(p,n,c,g,idx){const G=new T.BufferGeometry();G.setAttribute('position',new T.BufferAttribute(p,3));G.setAttribute('normal',new T.BufferAttribute(n,3));G.setAttribute('color',new T.BufferAttribute(c,3));G.setAttribute('aG',new T.BufferAttribute(g,1));G.setIndex(idx);G.computeBoundingSphere();return G}

 /* ---------- teeth, claws, horns, spines and tufts of fur, all in one piece ----------
    each: {p: root, d: direction, l: length, r: radius, b: bend (added toward the tip), c0, c1: colours from root to tip,
           flat: squash one way (1 = round), side: which way it stays wide, g: glow at the tip, pow: how blunt} */
 S.spikes=function(key,list,{seg=6,rings=4}={}){if(KEEP[key])return KEEP[key];const p=[],n=[],c=[],g=[],ix=[],d=new V3(),u=new V3(),w=new V3(),q=new V3(),m=new V3(),pr=new V3();
  for(const s of list){d.set(...s.d).normalize();u.set(...(s.side||(Math.abs(d.y)>.8?[1,0,0]:[0,1,0])));w.crossVectors(d,u).normalize();u.crossVectors(w,d).normalize();const b=s.b||[0,0,0],c0=lin(s.c0),c1=lin(s.c1||s.c0),fl=s.flat||1,base=p.length/3,pw=s.pow||.85;
   for(let i=0;i<=rings;i++){const t=i/rings,r=i===rings?.0004:s.r*Math.pow(1-t,pw);q.set(s.p[0]+d.x*s.l*t+b[0]*s.l*t*t,s.p[1]+d.y*s.l*t+b[1]*s.l*t*t,s.p[2]+d.z*s.l*t+b[2]*s.l*t*t);
    for(let j=0;j<seg;j++){const a=j/seg*Math.PI*2,x=Math.cos(a),y=Math.sin(a)*fl;m.copy(u).multiplyScalar(x).addScaledVector(w,y);p.push(q.x+m.x*r,q.y+m.y*r,q.z+m.z*r);pr.copy(u).multiplyScalar(x*fl).addScaledVector(w,y/fl).normalize().addScaledVector(d,.25).normalize();n.push(pr.x,pr.y,pr.z);const k=Math.pow(t,.8);c.push(c0[0]+(c1[0]-c0[0])*k,c0[1]+(c1[1]-c0[1])*k,c0[2]+(c1[2]-c0[2])*k);g.push((s.g||0)*t)}}
   // which way round the faces go depends on the frame; (u, w, d) is left-handed here
   for(let i=0;i<rings;i++)for(let j=0;j<seg;j++){const a=base+i*seg+j,b2=base+i*seg+(j+1)%seg,e=a+seg,f=b2+seg;ix.push(a,e,b2,b2,e,f)}}
  return KEEP[key]=geo(new Float32Array(p),new Float32Array(n),new Float32Array(c),new Float32Array(g),ix)};

 /* ---------- a sheet bent to any shape: ears, hoods, rags, feathers. fn(u 0..1, v -1..1) -> {p, c, g} ---------- */
 S.sheet=function(key,nu,nv,fn){if(KEEP[key])return KEEP[key];const p=[],c=[],g=[],ix=[];for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const o=fn(i/nu,j/nv*2-1);p.push(...o.p);c.push(...o.c);g.push(o.g||0);if(i<nu&&j<nv){const a=i*(nv+1)+j,b=a+nv+1;ix.push(a,b,a+1,a+1,b,b+1)}}
  const G=geo(new Float32Array(p),new Float32Array(p.length),new Float32Array(c),new Float32Array(g),ix);G.computeVertexNormals();return KEEP[key]=G};
 S.tube=function(key,pts,rad,segs,ring,col){if(KEEP[key])return KEEP[key];const C=new T.CatmullRomCurve3(pts.map(a=>new V3(...a))),fr=C.computeFrenetFrames(segs,false),p=[],n=[],c=[],g=[],ix=[],up=new V3(0,1,0),A=new V3(),B=new V3();
  for(let i=0;i<=segs;i++){const t=i/segs,P=C.getPointAt(t),tg=fr.tangents[i],r=rad(t);A.crossVectors(up,tg);if(A.lengthSq()<.02)A.set(1,0,0);A.normalize();B.crossVectors(tg,A).normalize();for(let j=0;j<ring;j++){const a=j/ring*Math.PI*2,x=Math.cos(a),y=Math.sin(a),nx=A.x*x+B.x*y,ny=A.y*x+B.y*y,nz=A.z*x+B.z*y;p.push(P.x+nx*r,P.y+ny*r,P.z+nz*r);n.push(nx,ny,nz);const q=col(t,y,x);c.push(q[0],q[1],q[2]);g.push(q[3]||0);if(i<segs){const a0=i*ring+j,b0=i*ring+(j+1)%ring;ix.push(a0,b0,a0+ring,b0,b0+ring,a0+ring)}}}
  return KEEP[key]=geo(new Float32Array(p),new Float32Array(n),new Float32Array(c),new Float32Array(g),ix)};

 /* ---------- the living material ---------- */
 const GLSL=`varying vec3 vOP;varying float vG;varying float vMS;uniform float uT;uniform vec3 uGl;uniform vec3 uRim;uniform vec4 uK;
float h31(vec3 p){p=fract(p*.3183099+vec3(.11,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n31(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
#if KIND==1
vec2 vor(vec3 p){vec3 i=floor(p-.5),f=p-i;float a=9.,b=9.;for(int x=0;x<=1;x++)for(int y=0;y<=1;y++)for(int z=0;z<=1;z++){vec3 g=vec3(x,y,z),o=.28+.44*vec3(h31(i+g),h31(i+g+31.7),h31(i+g+71.3));vec3 r=g+o-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(vec2(a,b));}
#endif
float skinH(vec3 p){
#if KIND==0
 return .62*n31(p*vec3(1.,.28,.45)*uK.x)+.38*n31(p*vec3(2.3,.6,1.)*uK.x+7.);
#elif KIND==1
 vec2 v=vor(p*uK.x);return clamp((v.y-v.x)*1.9,0.,1.)*(1.-v.x*.35);
#elif KIND==2
 float b=p.y*uK.x+.8*sin(p.x*2.6+p.z*1.7+p.y*.7)+1.1*n31(p*2.6);float f=fract(b);return smoothstep(0.,.16,f)*(1.-.42*f)+.16*n31(p*vec3(38.,130.,38.))-.1;
#else
 return .55*n31(p*uK.x)+.3*n31(p*uK.x*2.7+3.)+.15*n31(p*uK.x*6.+9.);
#endif
}
`;
 S.hide=function({kind='fur',sc=20,bump=.02,amt=.6,glow=0x000000,rim=0x000000,rough=.8,metal=0,side=T.FrontSide,env=.35}={}){const K={fur:0,scale:1,wrap:2,bone:3}[kind],m=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:rough,metalness:metal,side});m.envMapIntensity=env;
  const u={uT:S.uT,uGl:{value:new T.Color(glow)},uRim:{value:new T.Color(rim)},uK:{value:new T.Vector4(sc,bump,amt,0)}};
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,u);sh.vertexShader='attribute float aG;varying vec3 vOP;varying float vG;varying float vMS;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvOP=position;vG=aG;vMS=length(modelMatrix[0].xyz);');
   sh.fragmentShader='#define KIND '+K+'\n#define FINE '+['1.6','1.','1.2','2.2'][K]+'\n'+GLSL+sh.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 vec3 oX=dFdx(vOP),oY=dFdy(vOP);float far=1.-smoothstep(.22,.8,max(length(oX),length(oY))*uK.x*FINE);float sH=mix(.5,skinH(vOP),max(far,.25));{vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition);vec3 r1=cross(b,normal),r2=cross(normal,a);float det=dot(a,r1);vec2 g=vec2(0.);if(far>.01){float s0=skinH(vOP);g=clamp(vec2(skinH(vOP+oX)-s0,skinH(vOP+oY)-s0),-.5,.5)*uK.y*vMS*far;}normal=normalize(abs(det)*normal-sign(det)*(g.x*r1+g.y*r2));}
 diffuseColor.rgb*=mix(1.-uK.z,1.+uK.z*.35,clamp(sH,0.,1.));`)
    .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
 {float fr=1.-abs(dot(normalize(normal),normalize(vViewPosition)));totalEmissiveRadiance+=uRim*pow(fr,3.);
  float vein=1.-smoothstep(0.,.085,abs(n31(vOP*6.5)-.5));float beat=.7+.3*sin(uT*2.1+vOP.z*2.5+vOP.y*3.);totalEmissiveRadiance+=uGl*beat*(vG*vein*1.3+vG*vG*.9)*(.45+.55*(1.-clamp(sH,0.,1.)));}`)};
  // the surface height is worked out where normals are; the colour needs it earlier, so that part runs after the base colour is set
  m.customProgramCacheKey=()=>'hide'+K;return m};
 S.drop=k=>{for(const q in KEEP)if(!k||q.startsWith(k)){KEEP[q].dispose();delete KEEP[q]}};
 S.has=k=>!!KEEP[k];return S};
})();
