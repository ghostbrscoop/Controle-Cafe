/* abre do que está guardado e busca a versão nova por trás: ela aparece na próxima abertura */
const CACHE='cafe-'+new URL(self.registration.scope).pathname;
const ARQUIVOS=['./','index.html','nuvem.js','manifest.webmanifest','icone-180.png','icone-512.png','fontes/fraunces.woff2','fontes/figtree.woff2'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ARQUIVOS)))});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(caches.open(CACHE).then(async c=>{
    const guardado=await c.match(e.request,{ignoreSearch:true});
    const novo=fetch(e.request.url,{cache:'no-cache'}).then(r=>{if(r.ok)c.put(e.request,r.clone());return r});
    if(!guardado)return novo;
    e.waitUntil(novo.catch(()=>{}));
    return guardado;
  }));
});
