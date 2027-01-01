// Minimal service worker: lets the app install and start fast.
// It never stores anything from Supabase or other sites, so data is always live.
const CACHE = 'shell-v4';
self.addEventListener('install', (e) => { self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  // Network first so a new version is picked up straight away; cache is the fallback.
  e.respondWith(
    fetch(req, { cache: 'no-store' }).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req).then((r) => r || caches.match((url.pathname.match(/^\/(crew|workshop|clock)\//) || ['./'])[0]))),
  );
});

// Phone alerts
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data.json(); } catch { /* plain text */ }
  e.waitUntil(self.registration.showNotification(d.title || 'Company App', {
    body: d.body || '',
    icon: './icon-192.png',
    badge: './icon-192.png',
    tag: d.id || undefined,
    data: { link: d.link || '/' },
  }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL('./#' + (e.notification.data?.link || '/'), self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    for (const c of list) {
      if ('focus' in c) { if (c.navigate) c.navigate(url).catch(() => {}); return c.focus(); }
    }
    return self.clients.openWindow(url);
  }));
});
