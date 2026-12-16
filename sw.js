// Service Worker: App offline verfügbar machen
const VERSION = 'reps-v22';
const SHELL = [
  './', 'index.html', 'css/app.css', 'manifest.webmanifest',
  'js/app.js', 'js/util.js', 'js/store.js', 'js/data.js', 'js/strength.js', 'js/body.js',
  'js/train.js', 'js/exlib.js', 'js/progress.js', 'js/food.js', 'js/notify.js', 'js/exdata.js', 'js/exfig.js',
  'data/exercises.json', 'vendor/zxing.min.js', 'vendor/motion.js', 'vendor/confetti.js', 'js/fx.js', 'js/onboarding.js', 'js/theme.js', 'js/game.js', 'js/rewards.js', 'js/meals.js', 'js/friends.js', 'js/privacy.js', 'js/templates.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png', 'img/body.jpg', 'fonts/archivo-wdth.woff2',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION && k !== 'reps-img').map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // Lebensmittel-API & Produktbilder: immer Netzwerk
  if (url.origin !== location.origin) {
    if (url.hostname === 'images.openfoodfacts.org') {
      e.respondWith(caches.open('reps-img').then(async (c) => (await c.match(e.request)) || fetch(e.request).then((r) => { if (r.ok || r.type === 'opaque') c.put(e.request, r.clone()); return r; })));
    }
    return;
  }
  // Übungsbilder: Cache zuerst (einmal geladen = offline da)
  if (url.pathname.includes('/img/ex/')) {
    e.respondWith(caches.open('reps-img').then(async (c) => {
      const hit = await c.match(e.request);
      if (hit) return hit;
      const r = await fetch(e.request);
      if (r.ok) c.put(e.request, r.clone());
      return r;
    }));
    return;
  }
  // App-Dateien: Cache zuerst, im Hintergrund aktualisieren
  e.respondWith(caches.open(VERSION).then(async (c) => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request, { cache: 'no-cache' }).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    const r = await net;
    return r || (e.request.mode === 'navigate' ? c.match('index.html') : Response.error());
  }));
});
