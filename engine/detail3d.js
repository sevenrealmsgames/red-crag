/* Match-three engine: surface detail for the 3D scenes.
   Builds tileable textures from noise (so nothing is copied and everything works offline) and teaches ordinary
   Three.js materials three tricks:
   · terrain(): four ground layers (packed in one RGBA texture) blended per vertex, with bumps, rock strata on steep
     slopes, wind shimmer over grass, drifting sand and cloud shadows sweeping across the land.
   · surface(): world-space detail (bricks, stone grain) for models, so any size of box gets the same texture scale.
   · water(): rippling reflections that flow downstream.
   The look of each texture (ripples, strata, pebbles…) comes from the theme pack, which calls the noise helpers here. */
(function(){
'use strict';
const T=window.THREE;if(!T)return;
const D={};window.Detail3D=D;
const time={value:0};D.time=time;

/* ---------- tileable noise: every field wraps round at its edges ---------- */
function hash(x,y,s){let h=(x*374761393+y*668265263+s*1442695041)|0;h=(h^(h>>>13))*1274126177|0;return((h^(h>>>16))>>>0)/4294967296}
// value noise on a grid of p cells that wraps
function vn(x,y,p,s){const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);
 const x0=((xi%p)+p)%p,y0=((yi%p)+p)%p,x1=(x0+1)%p,y1=(y0+1)%p;
 const a=hash(x0,y0,s),b=hash(x1,y0,s),c=hash(x0,y1,s),d=hash(x1,y1,s);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v}
// a size×size field of fractal noise, values about 0..1
D.fbm=function(size,cells,oct=4,seed=1,gain=0.5){const f=new Float32Array(size*size);let norm=0,amp=1;for(let o=0;o<oct;o++){norm+=amp;amp*=gain}
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){let a=1,p=cells,t=0;for(let o=0;o<oct;o++){t+=a*vn(x/size*p,y/size*p,p,seed+o*31);a*=gain;p*=2}f[y*size+x]=t/norm}return f};
// cells (Worley): distance to the nearest scattered point, 0 at the point, about 1 between points
D.cells=function(size,cells,seed=7){const f=new Float32Array(size*size),pts=[];
 for(let j=0;j<cells;j++)for(let i=0;i<cells;i++)pts.push([(i+hash(i,j,seed))/cells,(j+hash(i,j,seed+1))/cells]);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){const px=x/size,py=y/size,ci=Math.floor(px*cells),cj=Math.floor(py*cells);let m=9;
  for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){const ii=(ci+di+cells)%cells,jj=(cj+dj+cells)%cells,q=pts[jj*cells+ii];
   let dx=q[0]-px,dy=q[1]-py;dx-=Math.round(dx);dy-=Math.round(dy);const d=dx*dx+dy*dy;if(d<m)m=d}
  f[y*size+x]=Math.min(1,Math.sqrt(m)*cells)}return f};
// pack up to four 0..1 fields into an RGBA texture that repeats
D.pack=function(size,fields,o={}){const d=new Uint8Array(size*size*4);
 for(let i=0;i<size*size;i++)for(let c=0;c<4;c++){const f=fields[c];d[i*4+c]=f?Math.max(0,Math.min(255,Math.round((typeof f==='function'?f(i%size,Math.floor(i/size),i):f[i])*255))):(c==3?255:128)}
 const t=new T.DataTexture(d,size,size,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;
 t.generateMipmaps=true;t.anisotropy=o.aniso||4;if(o.srgb)t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;return t};
// a normal map from a height field (for water and other shiny things)
D.normalMap=function(size,h,strength=2){return D.pack(size,[
 (x,y)=>0.5-(h[y*size+(x+1)%size]-h[y*size+(x-1+size)%size])*strength*0.5+0,
 (x,y)=>0.5-(h[((y+1)%size)*size+x]-h[((y-1+size)%size)*size+x])*strength*0.5,
 ()=>1,()=>1])};

/* ---------- shared shader pieces ---------- */
const BUMP=`
vec3 d3Bump(vec3 sp,vec3 sn,float H,float s){vec3 sx=dFdx(sp),sy=dFdy(sp),r1=cross(sy,sn),r2=cross(sn,sx);float det=dot(sx,r1);
 vec2 dh=vec2(dFdx(H),dFdy(H))*s;vec3 g=sign(det)*(dh.x*r1+dh.y*r2);return normalize(abs(det)*sn-g);}`;
const WORLD_V=`
 vec4 d3wp=vec4(transformed,1.0);
 #ifdef USE_INSTANCING
 d3wp=instanceMatrix*d3wp;
 #endif
 d3wp=modelMatrix*d3wp;vD3Pos=d3wp.xyz;
 vec3 d3n=objectNormal;
 #ifdef USE_INSTANCING
 d3n=mat3(instanceMatrix)*d3n;
 #endif
 vD3Nrm=normalize(mat3(modelMatrix)*d3n);`;
// every patched material, so a slow device can switch them all to their lighter version at once
const all=[];let low=false;
D.setLow=function(on){if(on===low)return;low=on;all.forEach(m=>{m.defines=m.defines||{};if(on)m.defines.D3_LOW='';else delete m.defines.D3_LOW;m.needsUpdate=true})};
function patch(mat,key,fn){all.push(mat);if(low){mat.defines=mat.defines||{};mat.defines.D3_LOW=''}const prev=mat.onBeforeCompile;mat.onBeforeCompile=(sh,r)=>{if(prev)prev(sh,r);fn(sh)};
 const pk=mat.customProgramCacheKey?mat.customProgramCacheKey.bind(mat):()=>'';mat.customProgramCacheKey=()=>pk()+key;mat.needsUpdate=true;return mat}

/* ---------- terrain: four layers (r grass, g sand, b rock, a mud) chosen per vertex by a 'splat' attribute ---------- */
// o: {tex, cloud, scale:[fine,coarse], bump, clouds (0..1 how dark their shadows are), contrast:[lo vec4, hi vec4]}
D.terrain=function(mat,o){const u={d3Det:{value:o.tex},d3Cloud:{value:o.cloud||o.tex},d3Time:time,d3S:{value:new T.Vector2(...(o.scale||[0.11,0.017]))},
  d3Bmp:{value:o.bump!=null?o.bump:1},d3Cl:{value:o.clouds!=null?o.clouds:0.2},
  d3Lo:{value:new T.Vector4(...(o.lo||[0.62,0.8,0.5,0.58]))},d3Hi:{value:new T.Vector4(...(o.hi||[1.2,1.12,1.32,1.2]))}};
 mat.userData.d3=u;
 return patch(mat,'d3terrain',sh=>{Object.assign(sh.uniforms,u);
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 splat;varying vec4 vD3Sp;varying vec3 vD3Pos;varying vec3 vD3Nrm;')
   .replace('#include <project_vertex>','#include <project_vertex>\n'+WORLD_V+'\n vD3Sp=splat;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
uniform sampler2D d3Det,d3Cloud;uniform float d3Time,d3Bmp,d3Cl;uniform vec2 d3S;uniform vec4 d3Lo,d3Hi;varying vec4 vD3Sp;varying vec3 vD3Pos;varying vec3 vD3Nrm;
float d3H;vec4 d3W;${BUMP}`)
   .replace('#include <color_fragment>',`#include <color_fragment>
 {vec2 p=vD3Pos.xz;vec4 a=texture2D(d3Det,p*d3S.x),b=texture2D(d3Det,p*d3S.y+0.37);
  #ifdef D3_LOW
  vec4 s=a;float rk=a.b;
  #else
  vec4 s=texture2D(d3Det,(p+vec2(d3Time*0.35,d3Time*0.12))*d3S.x*0.8);
  vec3 n=abs(normalize(vD3Nrm));n=pow(n,vec3(4.0));n/=n.x+n.y+n.z;
  float rk=texture2D(d3Det,vD3Pos.zy*d3S.x*0.6).b*n.x+texture2D(d3Det,vD3Pos.xy*d3S.x*0.6).b*n.z+(a.a*0.5+a.r*0.5)*n.y;
  #endif
  vec4 h=vec4(a.r*0.5+b.r*0.5,s.g*0.65+b.r*0.35,rk*0.7+b.r*0.3,a.a*0.6+b.a*0.4);
  vec4 w=max(vD3Sp,vec4(0.0));w/=max(1e-3,dot(w,vec4(1.0)));
  vec4 hw=w*(h+0.35);hw=hw*hw*hw;hw/=max(1e-4,dot(hw,vec4(1.0)));d3W=hw;
  diffuseColor.rgb*=dot(hw,mix(d3Lo,d3Hi,h));
  float mac=texture2D(d3Cloud,p*0.0045+0.21).r,mac2=texture2D(d3Cloud,p*0.016+0.63).r;
  diffuseColor.rgb*=0.74+0.5*mac*(0.7+0.6*mac2);
  diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.08,1.0,0.8),hw.x*smoothstep(0.55,0.8,mac2));
  float wind=sin(dot(p,vec2(0.09,0.06))-d3Time*1.4+b.r*7.0)*0.5+0.5;
  diffuseColor.rgb*=1.0+hw.x*(wind-0.5)*0.16;
  d3H=dot(hw,h*vec4(0.7,0.45,1.6,1.0));}`)
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,0.5,d3W.w*0.6);')
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 #ifndef D3_LOW
 normal=d3Bump(-vViewPosition,normal,d3H,d3Bmp*(1.0-smoothstep(60.0,260.0,length(vViewPosition))));
 #endif`)
   .replace('#include <opaque_fragment>',`{float cl=texture2D(d3Cloud,vD3Pos.xz*0.0021+d3Time*vec2(0.0035,0.0014)).r;outgoingLight*=1.0-d3Cl*smoothstep(0.48,0.78,cl);}
#include <opaque_fragment>`)})};

/* ---------- surface detail for models: brightness and bumps from one channel of a texture, mapped in world space ---------- */
// o: {tex, ch:0..3, scale, amount (how much it darkens/lightens), bump}
D.surface=function(mat,o){const ch=['r','g','b','a'][o.ch||0],u={d3Det:{value:o.tex},d3Sc:{value:o.scale||0.25},d3Am:{value:o.amount!=null?o.amount:0.5},d3Bmp:{value:o.bump!=null?o.bump:1}};
 return patch(mat,'d3surf'+ch,sh=>{Object.assign(sh.uniforms,u);
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vD3Pos;varying vec3 vD3Nrm;')
   .replace('#include <project_vertex>','#include <project_vertex>\n'+WORLD_V);
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
uniform sampler2D d3Det;uniform float d3Sc,d3Am,d3Bmp;varying vec3 vD3Pos;varying vec3 vD3Nrm;float d3H;${BUMP}`)
   .replace('#include <color_fragment>',`#include <color_fragment>
 {vec3 n=abs(normalize(vD3Nrm));n=pow(n,vec3(4.0));n/=n.x+n.y+n.z;vec3 q=vD3Pos*d3Sc;
  d3H=texture2D(d3Det,q.zy).${ch}*n.x+texture2D(d3Det,q.xz).${ch}*n.y+texture2D(d3Det,q.xy).${ch}*n.z;
  diffuseColor.rgb*=1.0+(d3H-0.5)*d3Am;}`)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 #ifndef D3_LOW
 normal=d3Bump(-vViewPosition,normal,d3H,d3Bmp*(1.0-smoothstep(40.0,180.0,length(vViewPosition))));
 #endif`)})};

/* ---------- water: two ripple layers flowing at different speeds, mirrored sky, bright where the sun glints ---------- */
// o: {normal (normal map texture), scale, speed, deep, shallow (colours)}; the mesh needs an 'edge' attribute, 0 mid-stream and 1 at the banks
D.water=function(mat,o){const u={d3N:{value:o.normal},d3Time:time,d3Sc:{value:o.scale||0.06},d3Sp:{value:o.speed||1},
  d3Deep:{value:new T.Color(o.deep||0x1a5a96)},d3Shal:{value:new T.Color(o.shallow||0x3fa8d8)}};
 return patch(mat,'d3water',sh=>{Object.assign(sh.uniforms,u);
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float edge;varying vec3 vD3Pos;varying vec3 vD3Nrm;varying float vD3Edge;')
   .replace('#include <project_vertex>','#include <project_vertex>\n'+WORLD_V+'\n vD3Edge=edge;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
uniform sampler2D d3N;uniform float d3Time,d3Sc,d3Sp;uniform vec3 d3Deep,d3Shal;varying vec3 vD3Pos;varying vec3 vD3Nrm;varying float vD3Edge;`)
   .replace('#include <color_fragment>',`#include <color_fragment>
 diffuseColor.rgb=mix(d3Deep,d3Shal,smoothstep(0.35,1.0,vD3Edge));`)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 {vec2 p=vD3Pos.xz*d3Sc;vec3 n1=texture2D(d3N,p+vec2(0.0,d3Time*0.05*d3Sp)).xyz*2.0-1.0,n2=texture2D(d3N,p*1.9+vec2(d3Time*0.02,d3Time*0.09*d3Sp)).xyz*2.0-1.0;
  vec3 tn=normalize(vec3(n1.xy+n2.xy,1.6));vec3 wn=normalize(vec3(tn.x,tn.z,tn.y));normal=normalize((viewMatrix*vec4(wn,0.0)).xyz);}`)
   .replace('#include <opaque_fragment>',`{float foam=smoothstep(0.86,1.0,vD3Edge)*(0.55+0.45*sin(vD3Pos.z*0.7+d3Time*2.0));outgoingLight=mix(outgoingLight,vec3(0.95),foam*0.35);}
#include <opaque_fragment>`)})};

/* ---------- a soft, rumpled rock: an icosphere pushed in and out by noise ---------- */
D.rockGeo=function(r=1,detail=2,seed=1,squash=0.75){const g=new T.IcosahedronGeometry(r,detail),p=g.attributes.position,v=new T.Vector3();
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const n=v.clone().normalize();
  const k=1+0.28*Math.sin(n.x*3.1+seed)*Math.cos(n.z*2.7+seed*1.7)+0.16*Math.sin(n.y*7+n.x*5+seed*3)+0.07*Math.sin(n.z*13+seed);
  v.copy(n).multiplyScalar(r*k);v.y*=squash;if(v.y<-r*0.2)v.y=-r*0.2+(v.y+r*0.2)*0.3;p.setXYZ(i,v.x,v.y,v.z)}
 g.computeVertexNormals();return g};
})();
