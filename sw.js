/* IBW Studio offline support */
var CACHE = 'ibw-offline-1';
self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(['./', 'https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation/selfie_segmentation.js']);
  }));
});
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || !/^https?:$/.test(url.protocol) || /lama_fp32/.test(url.pathname)) return;
  function fromNet() {
    return fetch(req).then(function (res) {
      if (res.status === 200 || res.type === 'opaque') { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }).catch(function () {}); }
      return res;
    });
  }
  if (url.origin === location.origin) {
    /* the app itself: newest version when online, saved copy when offline */
    e.respondWith(fromNet().catch(function () { return caches.match(req, { ignoreSearch: true }).then(function (r) { return r || caches.match('./'); }); }));
  } else {
    e.respondWith(caches.match(req).then(function (r) { return r || fromNet(); }));
  }
});
