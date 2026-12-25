const CACHE = 'recipes-6d662ed7';
const CORE = ['./', './index.html', './manifest.json', './icon-180.png', './icon-192.png', './icon-512.png', './icon.ico', './icon.svg'];
const FONT_CSS = 'https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,500;0,600;0,700;0,800;1,500;1,600&family=Manrope:wght@400;500;600;700;800&display=swap';
const CDN = [
  'https://cdn.jsdelivr.net/npm/lucide@1.96.0/dist/umd/lucide.min.js',
  'https://cdn.jsdelivr.net/npm/@formkit/auto-animate@0.11.0/index.min.js'
];
const CDN_HOSTS = /(^|\.)(jsdelivr\.net|googleapis\.com|gstatic\.com)$/;

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })));
    await Promise.allSettled(CDN.map(u => c.add(new Request(u, { mode: 'cors' }))));
    try {
      const resp = await fetch(FONT_CSS, { mode: 'cors' });
      if (resp && resp.ok) {
        const css = await resp.text();
        await c.put(FONT_CSS, new Response(css, { headers: { 'Content-Type': 'text/css; charset=utf-8' } }));
        const urls = Array.from(new Set(Array.from(css.matchAll(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/g)).map(m => m[1])));
        await Promise.allSettled(urls.map(u => c.add(new Request(u, { mode: 'cors' }))));
      }
    } catch (err) {}
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req, { cache: 'no-store' }).then(resp => {
      if (resp && resp.ok) {
        const copy = resp.clone();
        caches.open(CACHE).then(c => c.put('./index.html', copy));
      }
      return resp;
    }).catch(() => caches.match('./index.html').then(r => r || caches.match('./'))));
    return;
  }
  const url = new URL(req.url);
  if (url.origin === location.origin || CDN_HOSTS.test(url.hostname)) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(resp => {
      if (resp && resp.ok && (resp.type === 'basic' || resp.type === 'cors')) {
        const copy = resp.clone();
        caches.open(CACHE).then(c => c.put(req, copy));
      }
      return resp;
    })));
  }
});
