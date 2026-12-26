/* IBW Studio offline support */
var CACHE = 'ibw-offline-2';
self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(['./', 'https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation/selfie_segmentation.js'].map(function (u) { return c.add(u).catch(function () {}); }));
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
    /* open the saved copy at once, then refresh it quietly for next time */
    var saved = caches.open(CACHE).then(function (c) {
      return c.match(req, { ignoreSearch: true }).then(function (r) { return r || (req.mode === 'navigate' ? c.match('./') : r); });
    });
    var net = fromNet();
    e.waitUntil(net.catch(function () {}));
    e.respondWith(saved.then(function (r) { return r || net.catch(function () { return caches.match(req, { ignoreSearch: true }); }); }));
  } else {
    e.respondWith(caches.match(req).then(function (r) { return r || fromNet(); }));
  }
});
