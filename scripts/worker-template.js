const namespace = 'haiti-adventure-';
const cacheName = namespace+'%%VERSION%%';
const paths = %%APP_FILES%%;

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(paths)));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(namespace) && key!==cacheName).map(key=>caches.delete(key)));
    await self.clients.claim();
  })());
});

function partial(response, range, data) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(range);
  const size = data.byteLength;
  const start = match?.[1] ? Number(match[1]) : Math.max(0,size-Number(match?.[2]));
  const end = match?.[1]&&match[2] ? Math.min(Number(match[2]),size-1) : size-1;
  if (!match || !Number.isSafeInteger(start) || start>=size || end<start) {
    return new Response(null,{status:416,headers:{'Content-Range':`bytes */${size}`}});
  }
  return new Response(data.slice(start,end+1),{status:206,headers:{
    'Content-Type':response.headers.get('Content-Type')??'application/octet-stream',
    'Content-Range':`bytes ${start}-${end}/${size}`,
    'Content-Length':String(end-start+1),
    'Accept-Ranges':'bytes',
  }});
}
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method!=='GET'||!request.url.startsWith(self.registration.scope)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    if (request.mode==='navigate' && new URL(request.url).pathname===new URL(self.registration.scope).pathname) {
      return (await cache.match('./index.html')) ?? fetch(request);
    }
    const cached = await cache.match(request,{ignoreSearch:true});
    const range = request.headers.get('Range');
    if (cached && range) return partial(cached,range,await cached.arrayBuffer());
    return cached ?? fetch(request);
  })());
});
