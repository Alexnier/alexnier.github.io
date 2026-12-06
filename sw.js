/* ALEXNIER · la app (4 dic 2026). Guarda las páginas para abrir al instante y sin internet (lo que ya viste).
   · Páginas y datos (.json: directos, en vivo, horario, tablero, tienda): primero internet (siempre lo más nuevo); sin internet,
     lo último guardado.
   · Estilos, código e imágenes: lo guardado al instante y se actualiza por detrás.
   · No toca red/ ni campanas/ (la tarjeta de OBS) ni nada de otros sitios (YouTube, Google Fonts, la tienda).
   · AVISOS (4 dic 2026): «🔴 ALEXNIER EN VIVO» llega por Web Push desde la laptop (bot integrations/canal_avisos.py) con
     {titulo, texto, url}; al tocarlo abre el directo.
   Cambiar VERSION cuando cambien PAGINAS o PIEZAS (borra lo viejo). Opciones (aquí): VERSION, PAGINAS, PIEZAS. */
const VERSION = 'alexnier-v6';   // v6 (5 dic): reproductor 16:9 sin aspect-ratio (iPhone) · v5: iframe absoluto · v4: reproductor en iPhone, próximo directo y Busca tus datos · v3 (4 dic, noche): una sola página
const PAGINAS = ['/', '/lumi/', '/resenas/'];
const PIEZAS = ['/estilo.css', '/comun.js', '/manifest.webmanifest', '/img/logo.png', '/img/lumi.webp', '/img/avatar.webp',
  '/img/app/icono-192.png', '/img/lumi-agenda.webp', '/img/chibi-gameboy-2.webp', '/img/chibi-v-guino-1.webp',
  '/img/chibi-saluda-control-2.webp', '/img/chibi-asoma-1.webp'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll([...PAGINAS, ...PIEZAS])).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k))))
  .then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/red/') || u.pathname.startsWith('/campanas/')) return;
  const fresco = r.mode === 'navigate' || u.pathname.endsWith('.json') || u.pathname.endsWith('.html') || u.pathname.endsWith('/');
  if (fresco) {
    const clave = u.pathname.endsWith('.json') ? u.pathname : r;   // los .json se guardan sin «?…»
    e.respondWith(fetch(r).then(res => { if (res.ok) { const c = res.clone(); caches.open(VERSION).then(k => k.put(clave, c)); } return res; })
      .catch(() => caches.match(clave, { ignoreSearch: true }).then(x => x || caches.match('/'))));
    return;
  }
  e.respondWith(caches.match(r, { ignoreSearch: true }).then(x => {
    const red = fetch(r).then(res => { if (res.ok) { const c = res.clone(); caches.open(VERSION).then(k => k.put(r, c)); } return res; }).catch(() => x);
    return x || red;
  }));
});
self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json(); } catch (_) { d = { titulo: 'ALEXNIER', texto: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.titulo || 'ALEXNIER', { body: d.texto || '', icon: '/img/app/icono-192.png',
    badge: '/img/app/icono-mask-192.png', tag: 'directo', renotify: true, data: { url: d.url || '/' } }));
});
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(clients.openWindow(e.notification.data.url || '/')); });
