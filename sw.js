/* Offline helper for Drums of the Red Crag (made by tools/make_pwa.py; do not edit by hand).
   Keeps a copy of every game file so the game opens and plays with no connection. Fonts from Google Fonts are
   kept too, the first time they load. A new version replaces the old copy the next time the game is opened online; other games' copies are left alone. */
const VERSION='61124d246884',CACHE='redcrag-'+VERSION,FONTS='redcrag-fonts';
const FILES=["./", "./Drums%20of%20the%20Red%20Crag.html", "./index.html", "./manifest.webmanifest", "./lib/three/three.bundle.js", "./engine/beasts3d.js", "./engine/board3d.js", "./engine/catview3d.js", "./engine/charms3d.js", "./engine/chest3d.js", "./engine/detail3d.js", "./engine/foeview3d.js", "./engine/fx.js", "./engine/map3d.js", "./engine/quality3d.js", "./engine/sculpt3d.js", "./engine/sfxbank.js", "./engine/village3d.js", "./engine/villagelife3d.js", "./engine/villagers3d.js", "./engine/snd/boom.mp3", "./engine/snd/burst.mp3", "./engine/snd/crackle.mp3", "./engine/snd/gong.mp3", "./engine/snd/harp.mp3", "./engine/snd/popper.mp3", "./engine/snd/rocket.mp3", "./engine/snd/rush.mp3", "./engine/snd/star.mp3", "./engine/snd/thunder.mp3", "./engine/snd/zap.mp3", "./themes/redcrag/board3d.js", "./themes/redcrag/cat3d.js", "./themes/redcrag/chest3d.js", "./themes/redcrag/dad.jpg", "./themes/redcrag/foes3d.js", "./themes/redcrag/map3d.js", "./themes/redcrag/village3d.js", "./icons/apple-touch-icon.png", "./icons/favicon-32.png", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/icon-maskable-512.png"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting()))});
// versions that could not start in Firefox (December 2026): a page still showing one is restarted with the new files
const STUCK=['redcrag-5e8484fa7632','redcrag-961d892a2e23','redcrag-908c6c2cdc62','redcrag-c965e7f26642'];
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('redcrag-')&&k!==CACHE&&k!==FONTS).map(k=>caches.delete(k))).then(()=>self.clients.claim()).then(()=>{
 if(/Firefox/.test(self.navigator.userAgent)&&ks.some(k=>STUCK.includes(k)))return self.clients.matchAll({type:'window'}).then(cs=>{cs.forEach(c=>c.navigate(c.url).catch(()=>{}))})})))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
 // fonts: use the kept copy, and refresh it in the background
 if(u.host==='fonts.googleapis.com'||u.host==='fonts.gstatic.com'){e.respondWith(caches.open(FONTS).then(c=>c.match(r).then(hit=>{
  const net=fetch(r).then(res=>{if(res&&(res.ok||res.type==='opaque'))c.put(r,res.clone());return res}).catch(()=>hit);return hit||net})))
  ;return}
 if(u.origin!==location.origin)return;
 // all the games share one web address, and so one store: if another game cleared this one's copies, each file is kept again as it is used
 // game files: the kept copy first (fast, and works offline), the network if it is not kept
 e.respondWith(caches.match(r,{ignoreSearch:true}).then(hit=>hit||fetch(r).then(res=>{if(res.ok&&res.type==='basic'&&FILES.some(f=>new URL(f,self.registration.scope).pathname===u.pathname)){const copy=res.clone();e.waitUntil(caches.open(CACHE).then(k=>k.put(u.origin+u.pathname,copy)))}return res}).catch(()=>r.mode==='navigate'?caches.match('./Drums%20of%20the%20Red%20Crag.html'):undefined)))});
