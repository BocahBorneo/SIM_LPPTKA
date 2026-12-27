const V = 'sim-lpptka-v1.12.15';
const ASSET = [
  './', './index.html', './manifest.json',
  './assets/icon-192.png', './assets/icon-512.png',
  './css/app.css',
  './js/config.js', './js/muat.js', './js/api.js', './js/data.js', './js/sesi.js',
  './js/grafik.js', './js/shell.js', './js/router.js', './js/komponen.js', './js/pwa.js',
  './js/halaman/login.js', './js/halaman/dashboard.js', './js/halaman/master.js',
  './js/halaman/impor.js', './js/halaman/akademik.js', './js/halaman/keuangan.js',
  './js/halaman/munaqosah.js', './js/halaman/kelengkapan-unit.js', './js/halaman/kalender-kegiatan.js',
  './js/halaman/keaktifan-unit.js', './js/halaman/syahadah.js', './js/halaman/pembinaan.js', './js/halaman/event.js',
  './js/halaman/laporan-pengaturan.js', './js/halaman/supabase-pengaturan.js', './js/halaman/modul.js',
  './js/halaman/verifikasi-dokumen.js', './js/halaman/verifikasi.js',
  './js/halaman/kartu.js', './js/halaman/presensi-kegiatan.js', './js/halaman/asisten.js',
  './js/halaman/beranda.js', './js/halaman/ai-penyedia.js', './js/ai-setup.js', './js/ocr.js',
  './js/vendor/xlsx.mini.min.js', './js/vendor/qrcode.min.js', './js/vendor/jsQR.min.js',
  './js/app.js'
];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(V).then(function (c) {
    return Promise.all(ASSET.map(function (u) { return c.add(u).catch(function () {}); }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== V; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (u.origin.includes('script.google.com') || u.origin.includes('accounts.google.com')) return;
  if (e.request.method !== 'GET') return;
  var asetApp = u.pathname.indexOf('/js/') >= 0 || u.pathname.indexOf('/css/') >= 0;
  if (asetApp) {
    e.respondWith(
      fetch(e.request).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(V).then(function (c) { c.put(e.request, copy); });
        }
        return res;
      }).catch(function () {
        return caches.match(e.request).then(function (cached) {
          return cached || caches.match('./index.html');
        });
      })
    );
    return;
  }
  e.respondWith(
    caches.match(e.request).then(function (cached) {
      if (cached) return cached;
      return fetch(e.request).then(function (res) {
        return res;
      }).catch(function () {
        return caches.match('./index.html');
      });
    })
  );
});