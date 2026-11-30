// Zorgt dat de bingo scherm-app ook zonder internet werkt.
// Na een wijziging op GitHub: verhoog het versienummer hieronder.
var VERSIE = 'v4';
var CACHE = 'bingo-scherm-' + VERSIE;
var FILES = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "../assets/common.js", "../assets/supabase.js", "../assets/qrcode.js", "../assets/achtergrond.jpg", "../assets/opening.jpg", "../assets/bingo.mp4", "../assets/applaus.mp3", "../assets/maarten/1.mp3", "../assets/maarten/2.mp3", "../assets/maarten/3.mp3", "../assets/maarten/4.mp3", "../assets/maarten/5.mp3", "../assets/maarten/6.mp3", "../assets/maarten/7.mp3", "../assets/maarten/8.mp3", "../assets/maarten/9.mp3", "../assets/maarten/10.mp3", "../assets/maarten/11.mp3", "../assets/maarten/12.mp3", "../assets/maarten/13.mp3", "../assets/maarten/14.mp3", "../assets/maarten/15.mp3", "../assets/maarten/16.mp3", "../assets/maarten/17.mp3", "../assets/maarten/18.mp3", "../assets/maarten/19.mp3", "../assets/maarten/20.mp3", "../assets/maarten/21.mp3", "../assets/maarten/22.mp3", "../assets/maarten/23.mp3", "../assets/maarten/24.mp3", "../assets/maarten/25.mp3", "../assets/maarten/26.mp3", "../assets/maarten/27.mp3", "../assets/maarten/28.mp3", "../assets/maarten/29.mp3", "../assets/maarten/30.mp3", "../assets/maarten/31.mp3", "../assets/maarten/32.mp3", "../assets/maarten/33.mp3", "../assets/maarten/34.mp3", "../assets/maarten/35.mp3", "../assets/maarten/36.mp3", "../assets/maarten/37.mp3", "../assets/maarten/38.mp3", "../assets/maarten/39.mp3", "../assets/maarten/40.mp3", "../assets/maarten/41.mp3", "../assets/maarten/42.mp3", "../assets/maarten/43.mp3", "../assets/maarten/44.mp3", "../assets/maarten/45.mp3", "../assets/maarten/46.mp3", "../assets/maarten/47.mp3", "../assets/maarten/48.mp3", "../assets/maarten/49.mp3", "../assets/maarten/50.mp3", "../assets/maarten/51.mp3", "../assets/maarten/52.mp3", "../assets/maarten/53.mp3", "../assets/maarten/54.mp3", "../assets/maarten/55.mp3", "../assets/maarten/56.mp3", "../assets/maarten/57.mp3", "../assets/maarten/58.mp3", "../assets/maarten/59.mp3", "../assets/maarten/60.mp3", "../assets/maarten/61.mp3", "../assets/maarten/62.mp3", "../assets/maarten/63.mp3", "../assets/maarten/64.mp3", "../assets/maarten/65.mp3", "../assets/maarten/66.mp3", "../assets/maarten/67.mp3", "../assets/maarten/68.mp3", "../assets/maarten/69.mp3", "../assets/maarten/70.mp3", "../assets/maarten/71.mp3", "../assets/maarten/72.mp3", "../assets/maarten/73.mp3", "../assets/maarten/74.mp3", "../assets/maarten/75.mp3", "../assets/maarten/76.mp3", "../assets/maarten/77.mp3", "../assets/maarten/78.mp3", "../assets/maarten/79.mp3", "../assets/maarten/80.mp3", "../assets/maarten/81.mp3", "../assets/maarten/82.mp3", "../assets/maarten/83.mp3", "../assets/maarten/84.mp3", "../assets/maarten/85.mp3", "../assets/maarten/86.mp3", "../assets/maarten/87.mp3", "../assets/maarten/88.mp3", "../assets/maarten/89.mp3", "../assets/maarten/90.mp3"];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (k) {
    return Promise.all(k.filter(function (x) { return x.indexOf('bingo-scherm-') === 0 && x !== CACHE; }).map(function (x) { return caches.delete(x); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  var url = new URL(e.request.url);
  // video en geluid: uit de opslag (sneller, en nodig voor het afspelen van stukjes video)
  if (url.pathname.indexOf('/assets/') > -1 && !/common\.js$/.test(url.pathname)) {
    e.respondWith(caches.match(e.request, {ignoreSearch: true}).then(function (r) { return r || fetch(e.request); }));
    return;
  }
  // pagina's en code: eerst internet (nieuwste versie), anders de opgeslagen versie
  e.respondWith(fetch(e.request).then(function (r) {
    if (r.ok) { var c = r.clone(); caches.open(CACHE).then(function (ca) { ca.put(e.request, c); }); }
    return r;
  }).catch(function () { return caches.match(e.request, {ignoreSearch: true}); }));
});
