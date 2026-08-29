/* ترايكاتر أنمي — Service Worker (تخزين مؤقت للواجهة والبيانات) */
var CACHE = 'traikatr-v1';
var SHELL = ['./', './index.html', './app.js', './styles.css', './manifest.webmanifest', './icon.svg'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }).catch(function () {}));
  self.skipWaiting();
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.map(function (k) { return k === CACHE ? null : caches.delete(k); }));
  }));
  self.clients.claim();
});
self.addEventListener('fetch', function (e) {
  var url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (url.hostname.indexOf('myanimelist') > -1) {           // صور: من الشبكة أولاً
    e.respondWith(fetch(e.request).catch(function () { return caches.match(e.request); }));
    return;
  }
  if (url.hostname.indexOf('jikan') > -1) return;            // بيانات حيّة: لا تخزين
  e.respondWith(
    caches.match(e.request).then(function (hit) {
      if (hit) {
        fetch(e.request).then(function (r) {
          if (r && r.ok) caches.open(CACHE).then(function (c) { c.put(e.request, r.clone()); });
        }).catch(function () {});
        return hit;
      }
      return fetch(e.request).then(function (r) {
        if (r && r.ok && (url.pathname.indexOf('/syn/') > -1 || url.pathname.indexOf('data.json') > -1)) {
          var cp = r.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, cp); });
        }
        return r;
      }).catch(function () { return caches.match('./index.html'); });
    })
  );
});
