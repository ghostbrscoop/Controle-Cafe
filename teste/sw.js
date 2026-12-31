/* com internet abre sempre a versão publicada; sem internet, ou se demorar, abre a cópia guardada */
const CACHE='cafe-'+new URL(self.registration.scope).pathname;
const ARQUIVOS=['./','index.html','nuvem.js','manifest.webmanifest','icone-180.png','icone-512.png','fontes/fraunces.woff2','fontes/figtree.woff2'];
const ESPERA=4000;
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ARQUIVOS.map(a=>new Request(a,{cache:'reload'})))))});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  const rede=fetch(e.request.url,{cache:'no-cache'}).then(async r=>{
    if(r.ok)await (await caches.open(CACHE)).put(e.request,r.clone());
    return r;
  });
  e.waitUntil(rede.catch(()=>{}));
  e.respondWith((async()=>{
    const guardado=await (await caches.open(CACHE)).match(e.request,{ignoreSearch:true});
    if(!guardado)return rede;
    const demorou=new Promise(ok=>setTimeout(ok,ESPERA,guardado));
    return Promise.race([rede.then(r=>r.ok?r:guardado,()=>guardado),demorou]);
  })());
});
