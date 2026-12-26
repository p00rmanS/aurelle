// Network first, so updates show up; the cache is the offline fallback.
const CACHE = 'aurelle-32';
const FILES = ['./', 'index.html', 'styles.css?v=32', 'app.js?v=32', 'pay.js?v=32', 'dreams.js?v=32', 'demo.js?v=32', 'wallets.js?v=32', 'utang.js?v=32', 'calendar.js?v=32', 'notify.js?v=32', 'insights.js?v=32', 'intro.js?v=32', 'manifest.json', 'icon.svg', 'logos/bdo.png', 'logos/bpi.png', 'logos/cimb.png', 'logos/gcash.png', 'logos/gotyme.png', 'logos/grabpay.png', 'logos/landbank.png', 'logos/maribank.png', 'logos/maya.png', 'logos/metrobank.png', 'logos/paypal.png', 'logos/pnb.png', 'logos/rcbc.png', 'logos/securitybank.png', 'logos/shopeepay.png', 'logos/tonik.png', 'logos/unionbank.png', 'logos/uniondigital.png', 'logos/wise.png', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES))));
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('aurelle-') && k !== CACHE).map((k) => caches.delete(k))))));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.location.origin)) return;
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' })
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: e.request.mode === 'navigate' })),
  );
});

// Tapping a reminder opens the app.
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then((open) => (open[0] ? open[0].focus() : self.clients.openWindow('./'))));
});
