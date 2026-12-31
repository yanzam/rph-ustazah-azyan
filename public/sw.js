const CACHE = 'rph-azyan-v5';
const KONFIG = 'rph-noti';
const SHELL = ['./', './ikon-192.png', './apple-touch-icon.png', './logo-rph.webp', './manifest.webmanifest'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL.map(url => new Request(url, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(Promise.all([
    caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('rph-azyan-') && key !== CACHE).map(key => caches.delete(key)))),
    self.clients.claim(),
  ]));
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  if (new URL(event.request.url).pathname.endsWith('/noti-konfig')) return;
  if (!event.request.url.startsWith(self.registration.scope)) return;
  const request = event.request.mode === 'navigate' ? new Request(event.request, { cache: 'no-store' }) : event.request;
  event.respondWith(fetch(request).catch(() => caches.match(event.request)));
});

// Push tanpa muatan: ambil mesej sebenar daripada backend menggunakan rahsia langganan peranti ini.
async function ambilMesej() {
  try {
    const simpan = await (await caches.open(KONFIG)).match('./noti-konfig');
    if (!simpan) return [];
    const k = await simpan.json();
    const res = await fetch(k.api, { method: 'POST', body: JSON.stringify({ action: 'noti.ambil', id: k.id, rahsia: k.rahsia }) });
    const data = await res.json();
    return Array.isArray(data.mesej) ? data.mesej : [];
  } catch (error) {
    return [];
  }
}

self.addEventListener('push', event => {
  event.waitUntil((async () => {
    let mesej = [];
    try { if (event.data) mesej = [event.data.json()]; } catch (error) { mesej = []; }
    if (!mesej.length) mesej = await ambilMesej();
    if (!mesej.length) mesej = [{ tajuk: 'RPH Ustazah Azyan', isi: 'Ada peringatan baharu. Buka aplikasi untuk melihat.', tag: 'umum' }];
    await Promise.all(mesej.map(m => self.registration.showNotification(m.tajuk, {
      body: m.isi, tag: m.tag || 'rph', icon: './ikon-192.png', badge: './ikon-192.png', data: { url: './' },
    })));
  })());
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil((async () => {
    const senarai = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const ada = senarai.find(c => 'focus' in c);
    if (ada) return ada.focus();
    return self.clients.openWindow('./');
  })());
});
