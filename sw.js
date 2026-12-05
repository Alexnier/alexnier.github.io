/* ALEXNIER · la app (4 dic 2026). Guarda las páginas para abrir al instante y sin internet (lo que ya viste).
   · Páginas y datos (.json: directos, en vivo, horario, tablero, tienda): primero internet (siempre lo más nuevo); sin internet,
     lo último guardado.
   · Estilos, código e imágenes: lo guardado al instante y se actualiza por detrás.
   · No toca red/ ni campanas/ (la tarjeta de OBS) ni nada de otros sitios (YouTube, Google Fonts, la tienda).
   Cambiar VERSION cuando cambien PAGINAS o PIEZAS (borra lo viejo). Opciones (aquí): VERSION, PAGINAS, PIEZAS. */
const VERSION = 'alexnier-v1';
const PAGINAS = ['/', '/directos/', '/lumi/', '/comunidad/', '/tienda/', '/resenas/'];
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
