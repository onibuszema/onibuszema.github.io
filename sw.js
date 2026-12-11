/* Ônibus Zema — modo offline (app + mapa de Araxá) */
var V = 'onibus-zema-v2';
/* Ao trocar o araxa.pmtiles no repositório, mude para -v2, -v3… para os celulares baixarem o mapa novo. */
var MAPA = 'onibus-zema-mapa-v1';
var SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png'];
var PM_URL = new URL('araxa.pmtiles', self.registration.scope).href;
var PL_URL = 'https://cdn.jsdelivr.net/npm/protomaps-leaflet@5.1.0/dist/protomaps-leaflet.js';

/* ---------- mapa: baixa o arquivo inteiro uma vez e responde às leituras por partes (Range) ---------- */
var blobMapa = null;
function guardarMapa() {
  return caches.open(MAPA).then(function (c) {
    return c.match(PM_URL).then(function (r) {
      if (r) return r;
      return fetch(PM_URL, { cache: 'no-cache' }).then(function (res) {
        if (!res.ok || res.status !== 200) return null;
        return c.put(PM_URL, res.clone()).then(function () { return res; });
      });
    });
  });
}
function pegarBlob() {
  if (blobMapa) return Promise.resolve(blobMapa);
  return guardarMapa().then(function (r) {
    if (!r) return null;
    return r.blob().then(function (b) { blobMapa = b; return b; });
  });
}
function servirMapa(req) {
  return pegarBlob().then(function (b) {
    if (!b) return fetch(req);
    var tam = b.size, ini = 0, fim = tam - 1;
    var m = /bytes=(\d*)-(\d*)/.exec(req.headers.get('range') || '');
    if (!m) {
      return new Response(b, { status: 200, headers: { 'Content-Type': 'application/octet-stream', 'Content-Length': String(tam), 'Accept-Ranges': 'bytes' } });
    }
    if (m[1] === '' && m[2] !== '') { ini = Math.max(0, tam - parseInt(m[2], 10)); }
    else { ini = parseInt(m[1] || '0', 10); if (m[2] !== '') fim = Math.min(parseInt(m[2], 10), tam - 1); }
    if (ini >= tam || ini > fim) {
      return new Response('', { status: 416, headers: { 'Content-Range': 'bytes */' + tam } });
    }
    return new Response(b.slice(ini, fim + 1), { status: 206, headers: {
      'Content-Type': 'application/octet-stream',
      'Content-Length': String(fim - ini + 1),
      'Content-Range': 'bytes ' + ini + '-' + fim + '/' + tam,
      'Accept-Ranges': 'bytes'
    } });
  }).catch(function () { return fetch(req); });
}

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(V).then(function (c) {
    return c.addAll(SHELL).then(function () {
      return fetch(PL_URL, { mode: 'cors' }).then(function (r) { if (r.ok) return c.put(PL_URL, r); }).catch(function () {});
    });
  }).then(function () {
    return guardarMapa().catch(function () {}); /* sem o arquivo, o app continua com o mapa online */
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== V && k !== MAPA; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  var u = new URL(e.request.url);
  if (u.origin + u.pathname === PM_URL) { e.respondWith(servirMapa(e.request)); return; }
  if (u.origin === location.origin) {
    e.respondWith(fetch(e.request).then(function (r) {
      if (r.status === 200) { var c = r.clone(); caches.open(V).then(function (x) { x.put(e.request, c); }); }
      return r;
    }).catch(function () {
      return caches.match(e.request, { ignoreSearch: true }).then(function (r) { return r || caches.match('index.html'); });
    }));
    return;
  }
  if (/(^|\.)cdnjs\.cloudflare\.com$|(^|\.)unpkg\.com$|(^|\.)jsdelivr\.net$|^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) {
    e.respondWith(caches.match(e.request).then(function (r) {
      return r || fetch(e.request).then(function (res) { var c = res.clone(); caches.open(V).then(function (x) { x.put(e.request, c); }); return res; });
    }));
  }
});
