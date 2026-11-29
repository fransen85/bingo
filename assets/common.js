/* Familie Fransen Bingo — gedeelde code voor de spel-app en de scherm-app.
   Beide apps draaien op hetzelfde webadres en praten met elkaar via de telefoon zelf
   (BroadcastChannel + localStorage). Er is geen server of internet nodig na de eerste keer laden. */
var BINGO = (function () {
  var A = '../assets/';
  var KEY = 'fransenBingo2';
  var DEF = {title: '🚐 FAMILIE FRANSEN BINGO 🌴', sub: 'Familie Weekend 2027 · 23 – 25 juli · Schaijk', bg: null, intro: null, introOn: true, ball: '#f27a0d'};

  /* ---------- berichten tussen de apps ---------- */
  var ch = 'BroadcastChannel' in window ? new BroadcastChannel('fransen-bingo') : null;
  var listeners = [];
  function on(f) { listeners.push(f); }
  function emit(m) { listeners.forEach(function (f) { try { f(m); } catch (e) { console.error(e); } }); }
  if (ch) ch.onmessage = function (e) { emit(e.data); };
  addEventListener('storage', function (e) {
    if (e.key === KEY) emit({t: 'state'});
    else if (e.key === KEY + 'Cfg') emit({t: 'cfg'});
    else if (e.key === KEY + 'Msg' && e.newValue && !ch) { try { emit(JSON.parse(e.newValue)); } catch (x) {} }
  });
  function send(m) {
    if (ch) ch.postMessage(m);
    else { try { localStorage.setItem(KEY + 'Msg', JSON.stringify(Object.assign({_: Date.now() + Math.random()}, m))); } catch (e) {} }
  }

  /* ---------- spelstand ---------- */
  function load() {
    var st = {max: 75, drawn: [], bingo: false, bn: 0, snd: 'scherm'};
    try { var s = JSON.parse(localStorage.getItem(KEY)); if (s) Object.assign(st, s); } catch (e) {}
    if (!Array.isArray(st.drawn)) st.drawn = [];
    return st;
  }
  function save(st) {
    try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {}
    send({t: 'state'});
  }
  function settings() {
    var s = {voice: '__maarten__', speak: true, sound: 'scherm'};
    try { Object.assign(s, JSON.parse(localStorage.getItem(KEY + 'Set')) || {}); } catch (e) {}
    return s;
  }
  function saveSettings(s) { try { localStorage.setItem(KEY + 'Set', JSON.stringify(s)); } catch (e) {} }

  /* ---------- opslag in de browser (instellingen en eigen opnames) ---------- */
  var dbp = null;
  function idb() {
    if (!dbp) dbp = new Promise(function (res, rej) {
      var r = indexedDB.open('fransenBingo2', 1);
      r.onupgradeneeded = function () { var db = r.result; db.createObjectStore('n'); db.createObjectStore('cfg'); };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error); };
    });
    return dbp;
  }
  function idbGet(store, k) {
    return idb().then(function (db) { return new Promise(function (res) {
      var rq = db.transaction(store).objectStore(store).get(k);
      rq.onsuccess = function () { res(rq.result); }; rq.onerror = function () { res(undefined); };
    }); }).catch(function () { return undefined; });
  }
  function idbPut(store, k, v) {
    return idb().then(function (db) { return new Promise(function (res, rej) {
      var tx = db.transaction(store, 'readwrite'); tx.objectStore(store).put(v, k);
      tx.oncomplete = res; tx.onerror = function () { rej(tx.error); };
    }); });
  }
  function idbClear(store) {
    return idb().then(function (db) { return new Promise(function (res, rej) {
      var tx = db.transaction(store, 'readwrite'); tx.objectStore(store).clear();
      tx.oncomplete = res; tx.onerror = function () { rej(tx.error); };
    }); });
  }
  function idbAll(store) {
    return idb().then(function (db) { return new Promise(function (res) {
      var out = {}, rq = db.transaction(store).objectStore(store).openCursor();
      rq.onsuccess = function () { var c = rq.result; if (c) { out[c.key] = c.value; c.continue(); } else res(out); };
      rq.onerror = function () { res(out); };
    }); }).catch(function () { return {}; });
  }
  function getCfg() { return idbGet('cfg', 'settings').then(function (c) { return Object.assign(JSON.parse(JSON.stringify(DEF)), c || {}); }); }
  function putCfg(c) {
    return idbPut('cfg', 'settings', c).then(function () {
      try { localStorage.setItem(KEY + 'Cfg', String(Date.now())); } catch (e) {}
      send({t: 'cfg'});
    });
  }

  /* ---------- geluid ---------- */
  var cur = null, applaus = null;
  function stop() {
    if (cur) { cur.pause(); cur = null; }
    if (window.speechSynthesis) speechSynthesis.cancel();
  }
  function play(src) { stop(); cur = new Audio(src); cur.play().catch(function () {}); }
  function nlVoices() {
    if (!window.speechSynthesis) return [];
    var v = speechSynthesis.getVoices().filter(function (x) { return x.lang.toLowerCase().indexOf('nl') === 0; });
    v.sort(function (a, b) { return (/natural|online/i.test(b.name) ? 1 : 0) - (/natural|online/i.test(a.name) ? 1 : 0); });
    return v;
  }
  function tts(text, voice) {
    if (!window.speechSynthesis) return;
    stop();
    var u = new SpeechSynthesisUtterance(String(text));
    u.lang = 'nl-NL'; u.rate = .9;
    var v = nlVoices().filter(function (x) { return x.name === voice; })[0];
    if (v) u.voice = v;
    speechSynthesis.speak(u);
  }
  // n = nummer (1-90); voice = '__maarten__', '__own__' of de naam van een voorleesstem
  function say(n, voice) {
    if (voice === '__own__') {
      return idbGet('n', n).then(function (b) {
        if (b) play(URL.createObjectURL(b)); else play(A + 'maarten/' + n + '.mp3');
      });
    }
    if (voice === '__maarten__' || !voice) { play(A + 'maarten/' + n + '.mp3'); return Promise.resolve(); }
    tts(n, voice); return Promise.resolve();
  }
  function playApplaus() {
    try {
      if (!applaus) applaus = new Audio(A + 'applaus.mp3');
      applaus.pause(); applaus.currentTime = 0; applaus.volume = 0.6;
      applaus.play().catch(function () {});
    } catch (e) {}
  }
  function stopApplaus() { if (applaus) applaus.pause(); }

  function sorted(a) { return a.slice().sort(function (x, y) { return x - y; }); }

  /* ---------- knop "app installeren" ---------- */
  var promptEvt = null;
  addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); promptEvt = e; });
  function isApp() { return matchMedia('(display-mode: standalone), (display-mode: fullscreen), (display-mode: minimal-ui)').matches; }
  // btn = de knop; help = functie die een uitleg laat zien als Chrome geen installatievenster aanbiedt
  function installButton(btn, help) {
    if (isApp()) { btn.style.display = 'none'; return; }
    btn.style.display = '';
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      if (promptEvt) {
        promptEvt.prompt();
        promptEvt.userChoice.then(function (r) { if (r.outcome === 'accepted') btn.style.display = 'none'; promptEvt = null; });
      } else {
        var tel = /Android|iPhone|iPad/i.test(navigator.userAgent);
        help(tel
          ? 'Installeren: tik in Chrome rechtsboven op ⋮ en kies "Toevoegen aan startscherm" → "Installeren". Staat er "Openen in app"? Dan is hij al geïnstalleerd.'
          : 'Installeren op de computer: klik in Chrome rechtsboven op ⋮ → "Casten, opslaan en delen" → "Pagina installeren als app…" (of klik op het installeer-icoon rechts in de adresbalk). Tip: Chrome biedt het installatievenster soms pas aan nadat je even op de pagina bent geweest; probeer de knop dan over een halve minuut nog eens.');
      }
    });
    addEventListener('appinstalled', function () { btn.style.display = 'none'; });
  }

  return {A: A, DEF: DEF, on: on, send: send, load: load, save: save, settings: settings, saveSettings: saveSettings,
    idbGet: idbGet, idbPut: idbPut, idbAll: idbAll, idbClear: idbClear, getCfg: getCfg, putCfg: putCfg,
    say: say, tts: tts, stop: stop, nlVoices: nlVoices, playApplaus: playApplaus, stopApplaus: stopApplaus, sorted: sorted, installButton: installButton, isApp: isApp};
})();
