// Service worker Leave Management System.
// - Halaman (index.html) selalu diambil dari internet dulu (tanpa cache browser) supaya versi terbaru langsung terpakai;
//   kalau sinyal hilang, versi tersimpan yang ditampilkan.
// - Data dari server (Apps Script) TIDAK disimpan di sini.
const CACHE = 'leave-mgmt-v3';
const SHELL = ['./', './index.html', './manifest.webmanifest', './nuanu-icon-192.png', './nuanu-icon-512.png', './nuanu-maskable-512.png', './apple-touch-icon.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }).catch(function () {}));
  self.skipWaiting();
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }));
  self.clients.claim();
});

self.addEventListener('fetch', function (e) {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // API Google & font: langsung ke internet
  e.respondWith(
    // no-cache: selalu tanya GitHub apakah ada versi baru (cepat, hanya unduh ulang jika berubah)
    (req.mode === 'navigate' ? fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }) : fetch(req, { cache: 'no-cache' })).then(function (res) {
      if (res.ok && url.search.indexOf('v=') === -1) {
        const copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); });
      }
      return res;
    }).catch(function () {
      return caches.match(req).then(function (hit) { return hit || caches.match('./index.html'); });
    })
  );
});
