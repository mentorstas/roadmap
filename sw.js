// Роадмап QA: запасная копия страницы.
// Страницу всегда берём из сети (свежая версия), а последнюю удачную копию храним.
// Если сеть пропала или GitHub временно отказал (429, 5xx) — показываем сохранённую копию.
const CACHE = 'rm-page-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || r.mode !== 'navigate') return;   // файлы уроков и запросы к таблице не трогаем
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const key = new URL('./', self.registration.scope).href;
    try {
      const res = await fetch(r);
      if (res.ok) { cache.put(key, res.clone()); return res; }
      if (res.status === 429 || res.status >= 500) return (await cache.match(key)) || res;
      return res;
    } catch (err) {
      const hit = await cache.match(key);
      if (hit) return hit;
      throw err;
    }
  })());
});
