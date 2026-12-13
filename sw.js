const namespace = 'haiti-adventure-';
const cacheName = namespace+'32755704589558';
const paths = [
  "./",
  "./assets/audio/reward.wav",
  "./assets/characters/visto/animations/celebrate.png",
  "./assets/characters/visto/animations/east-1.png",
  "./assets/characters/visto/animations/east-2.png",
  "./assets/characters/visto/animations/north-1.png",
  "./assets/characters/visto/animations/north-2.png",
  "./assets/characters/visto/animations/south-1.png",
  "./assets/characters/visto/animations/south-2.png",
  "./assets/characters/visto/animations/west-1.png",
  "./assets/characters/visto/animations/west-2.png",
  "./assets/characters/visto/portraits/celebration.png",
  "./assets/characters/visto/portraits/happy.png",
  "./assets/characters/visto/portraits/neutral.png",
  "./assets/characters/visto/portraits/surprised.png",
  "./assets/characters/visto/portraits/thinking.png",
  "./assets/characters/visto/sprites/full.png",
  "./assets/characters/visto/sprites/idle.png",
  "./assets/environments/world-01/savanna.jpg",
  "./assets/environments/world-01/trail.png",
  "./assets/environments/world-02/trail.png",
  "./assets/environments/world-03/trail.png",
  "./assets/environments/world-04/trail.png",
  "./assets/environments/world-05/trail.png",
  "./assets/fonts/dm-sans.woff2",
  "./assets/fonts/press-start.ttf",
  "./assets/fonts/space-mono.ttf",
  "./assets/icons/app-180.png",
  "./assets/icons/app-192.png",
  "./assets/icons/app-32.png",
  "./assets/icons/app-512.png",
  "./assets/icons/arrow.png",
  "./assets/icons/book.png",
  "./assets/icons/boots.png",
  "./assets/icons/cards.png",
  "./assets/icons/chat.png",
  "./assets/icons/check.png",
  "./assets/icons/chest.png",
  "./assets/icons/clock.png",
  "./assets/icons/compass.png",
  "./assets/icons/flag.png",
  "./assets/icons/flame.png",
  "./assets/icons/home.png",
  "./assets/icons/lock.png",
  "./assets/icons/map.png",
  "./assets/icons/music.png",
  "./assets/icons/person.png",
  "./assets/icons/scroll.png",
  "./assets/icons/spark.png",
  "./assets/icons/star.png",
  "./assets/icons/trophy.png",
  "./assets/items/boots.png",
  "./assets/items/chest.png",
  "./assets/items/flag.png",
  "./assets/items/star.png",
  "./assets/items/trophy.png",
  "./data/curriculum/excerpts.js",
  "./data/curriculum/hai-ti.pdf",
  "./data/curriculum/index.js",
  "./data/exercises/index.js",
  "./data/media/additions.js",
  "./data/media/index.js",
  "./data/media/music.js",
  "./data/media/stories.js",
  "./data/quests/index.js",
  "./data/vocabulary/index.js",
  "./index.html",
  "./manifest.json",
  "./src/app.js",
  "./src/immersion-progress.js",
  "./src/immersion-views.js",
  "./src/immersion.js",
  "./src/recordings.js",
  "./src/state.js",
  "./src/views.js",
  "./styles.css"
];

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
