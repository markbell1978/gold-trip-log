// Change VERSION with every release so phones pick up the new files.
const VERSION='gold-103';
const FILES=['./','index.html','local.js','speech.js','report.js','mrp.json','refs.json','cloud.js','privacy.html','guide.html','guide/back.jpg','guide/backup.jpg','guide/base.jpg','guide/cal.jpg','guide/contacts.jpg','guide/here.jpg','guide/hole.jpg','guide/holes.jpg','guide/home.jpg','guide/home2.jpg','guide/map.jpg','guide/pack.jpg','guide/photos.jpg','guide/pick.jpg','guide/refs.jpg','guide/refs2.jpg','guide/report.jpg','guide/report2.jpg','guide/send.jpg','guide/sos.jpg','guide/spot.jpg','guide/start.jpg','guide/trip.jpg','guide/voice.jpg','manifest.webmanifest','lib/leaflet.js','lib/leaflet.css','lib/leaflet.markercluster.js','lib/MarkerCluster.css','map/land.json','map/states.json','map/rivers.json','map/lakes.json','map/roads.json','map/towns.json','fonts/work-sans-latin-400-normal.woff2','fonts/work-sans-latin-500-normal.woff2','fonts/work-sans-latin-600-normal.woff2','fonts/zilla-slab-latin-700-normal.woff2','icons/prospector-180.png','icons/prospector-192.png','icons/prospector-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(VERSION).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('gold-')&&x!==VERSION).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
const photo=(id,range)=>new Promise(ok=>{const none=()=>ok(new Response('',{status:404})),r=indexedDB.open('gold-trip-log',1);r.onupgradeneeded=()=>{r.result.createObjectStore('docs');r.result.createObjectStore('blobs')};r.onerror=none;r.onsuccess=()=>{const d=r.result,q=d.transaction('blobs').objectStore('blobs').get(id);q.onerror=()=>{d.close();none()};q.onsuccess=()=>{d.close();const b=q.result;if(!b)return none();const n=b.buf.byteLength,m=/^bytes=(\d+)-(\d*)$/.exec(range||'');
  if(!m||+m[1]>=n)return ok(new Response(b.buf,{headers:{'Content-Type':b.type,'Accept-Ranges':'bytes'}}));
  const z=Math.min(m[2]?+m[2]:n-1,n-1);ok(new Response(b.buf.slice(+m[1],z+1),{status:206,headers:{'Content-Type':b.type,'Accept-Ranges':'bytes','Content-Range':`bytes ${m[1]}-${z}/${n}`}}))}}});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  const m=/\/_blob\/([\w.-]+)$/.exec(u.pathname);if(m)return e.respondWith(photo(m[1],e.request.headers.get('range')));
  // The speech files are big and never change, so they are fetched once and kept between updates
  if(/\/voice\/[\w.-]+$/.test(u.pathname))return e.respondWith(caches.open('voice-1').then(async c=>{const k=u.origin+u.pathname;let r=await c.match(k);if(r)return r;r=await fetch(k);if(r.ok)await c.put(k,r.clone()).catch(()=>{});return r}));
  e.respondWith(caches.open(VERSION).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)));
});
