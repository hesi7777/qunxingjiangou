// 每个版本使用独立缓存，下载完毕后才清除旧版本。
const name = "cloud-builder4-" + VERSION;
const paths = new Set(FILES.map(f=>new URL(f,self.registration.scope).href));
self.addEventListener("install",event=>event.waitUntil((async()=>{
  const cache=await caches.open(name);
  const queue=[...paths];
  await Promise.all(Array.from({length:4},async()=>{
    while(queue.length) {
      const path=queue.shift(), res=await fetch(path,{cache:"reload"});
      if(!res.ok)throw Error(path);
      if(path.endsWith(".json"))await res.clone().json();
      await cache.put(path,res);
    }
  }));
  await self.skipWaiting();
})()));
self.addEventListener("activate",event=>event.waitUntil((async()=>{
  for(const key of await caches.keys()) if(key!==name&&key.startsWith("cloud-builder4-"))await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener("fetch",event=>{
  if(event.request.method!=="GET")return;
  const url=new URL(event.request.url);
  url.search="";url.hash="";
  if(url.href===self.registration.scope)url.pathname+="index.html";
  if(!paths.has(url.href))return;
  event.respondWith((async()=>{
    const cache=await caches.open(name);
    return await cache.match(url.href)||fetch(event.request);
  })());
});
