const CACHE='llantas-2.1.1';
const FILES=['./','index.html','app.js','catalogo.json','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png','vendor/tesseract.min.js','vendor/worker.min.js','vendor/core/tesseract-core-lstm.wasm.js','vendor/core/tesseract-core-simd-lstm.wasm.js','vendor/lang/eng.traineddata.gz','vendor/xlsx.full.min.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
const put=(req,res)=>{if(res&&res.ok){const cp=res.clone();caches.open(CACHE).then(c=>c.put(req,cp))}return res};
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  const fresh=e.request.mode==='navigate'||/\/(index\.html|app\.js)?$/.test(u.pathname);
  if(fresh){ // con señal: siempre la versión más nueva; sin señal o señal lenta: la guardada
    e.respondWith(new Promise(ok=>{let done=false;const cached=()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('index.html'));
      const t=setTimeout(()=>{if(!done){done=true;cached().then(ok)}},3000);
      fetch(e.request,{cache:'no-store'}).then(res=>{put(e.request,res);if(!done&&res.ok){done=true;clearTimeout(t);ok(res)}else if(!done){done=true;clearTimeout(t);cached().then(r=>ok(r||res))}}).catch(()=>{if(!done){done=true;clearTimeout(t);cached().then(ok)}})}));
    return}
  e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request).then(res=>put(e.request,res))))});
