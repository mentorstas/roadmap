// Роадмап QA: браузер хранит страницу и уже открытые файлы.
// 1) Страница: всегда берём свежую из сети, последнюю удачную храним. Сеть пропала или GitHub
//    временно отказал (429, 5xx) — показываем сохранённую копию.
// 2) Файлы уроков (a/*.bin?h=версия): у каждой версии свой адрес, поэтому файл, раз скачанный,
//    берём из хранилища мгновенно и без интернета. Вышла новая версия — адрес другой, скачаем заново,
//    старую копию удалим.
const PAGE = 'rm-page-v1';
const FILES = 'rm-files-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== PAGE && k !== FILES) await caches.delete(k);
  await self.clients.claim();
})()));

async function page(r) {
  const cache = await caches.open(PAGE);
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
}

async function file(r) {
  const cache = await caches.open(FILES);
  const hit = await cache.match(r);
  if (hit) return hit;
  const res = await fetch(r);
  if (res.ok) {
    const url = new URL(r.url);
    // старые версии того же файла больше не нужны
    for (const old of await cache.keys()) { const u = new URL(old.url); if (u.pathname === url.pathname && u.search !== url.search) cache.delete(old); }
    cache.put(r, res.clone());
  }
  return res;
}

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;                                  // запросы к таблице не трогаем
  if (r.mode === 'navigate') return e.respondWith(page(r));
  const u = new URL(r.url);
  if (u.origin === location.origin && /\/a\/[^/]+\.bin$/.test(u.pathname) && u.searchParams.has('h')) return e.respondWith(file(r));
});
