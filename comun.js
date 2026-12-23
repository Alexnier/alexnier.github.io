/* ALEXNIER · lo común de todas las páginas (4 dic 2026, Alex: «que mi página tenga secciones, animaciones como mi canal y que se
   pueda bajar como app; que se vea bonita»). Estilo «Canal 404» (el de los overlays v7 de OBS); nada de Game Effect.
   1. MENÚ: marca la sección donde estás (SECCIONES = carpeta de cada página; el menú está escrito igual en cada página).
      Desde el 4 dic (noche) casi todo vive en Inicio y el menú salta a cada parte («./#directos»…): en Inicio se marca la
      parte que estás viendo (la que cruza la línea a MIRA de la altura de la pantalla) y, en el celular, el menú se recorre
      solo para que se vea; en lumi/ y resenas/ se marca su enlace (#lumi, #resenas).
   2. ENTRADA DE LOS OVERLAYS: cada tarjeta, panel y cinta entra como en OBS (overlays v7: «v7in», sube 26 px con un giro y un
      rebote; una tras otra, ESCALON s) cuando aparece en pantalla.
   3. TRANSICIÓN TIPO STINGER entre secciones: dos cintas en diagonal (morada y papel) con «CH-404» y el kana de la sección
      cruzan la pantalla al salir y se van al entrar (como el stinger de Lumi en OBS). DURACION ms.
   4. APP: registra sw.js (se puede instalar y abre sin internet lo que ya viste) y enseña «Instalar la app» cuando el navegador
      lo permite; en iPhone explica «Compartir → Agregar a inicio».
   5. AVISOS «EN VIVO»: los botones [data-avisos] activan/quitan las notificaciones de cuando empieza el directo (Web Push; las
      manda la laptop: bot integrations/canal_avisos.py, por Tailscale Funnel en AVISOS). En iPhone solo funcionan con la app
      instalada (Apple lo pide así): si no, el botón explica cómo instalarla.
   Todo respeta «reducir movimiento» del sistema (sin animaciones). Opciones (aquí): SECCIONES, KANA, ESCALON, DURACION, MIRA (0.3 = 30 % de la pantalla), AVISOS. */
(() => {
  const SECCIONES = { '': 'Inicio', 'lumi': 'Lumi', 'resenas': 'Reseñas' };   // 4 dic (noche): directos/, comunidad/ y tienda/ ya solo redirigen
  const KANA = { '': 'ホーム', 'lumi': 'ルミ', 'resenas': 'レビュー' };
  const ESCALON = 0.08, DURACION = 520, MIRA = 0.3, AVISOS = 'https://lumichan.tail13f4d9.ts.net/canal/avisos';
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const raiz = new URL(document.querySelector('base')?.href || './', location.href);   // la raíz del sitio (las secciones usan <base href="../">)
  const seccionDe = u => { const r = new URL(u, location.href).pathname.slice(raiz.pathname.length).split('/')[0]; return r === 'index.html' ? '' : r in SECCIONES ? r : (r.endsWith('.html') ? null : r); };
  const aqui = seccionDe(location.href) ?? '';

  // 1. menú
  const enlaces = [...document.querySelectorAll('#menu a')], menu = document.getElementById('menu');
  const marcar = a => { enlaces.forEach(x => x.toggleAttribute('aria-current', x === a)); if (a) a.setAttribute('aria-current', 'page');
    if (a && menu && menu.scrollWidth > menu.clientWidth) menu.scrollTo({ left: a.offsetLeft - menu.clientWidth / 2 + a.offsetWidth / 2, behavior: quieto ? 'auto' : 'smooth' }); };
  if (aqui) marcar(enlaces.find(a => new URL(a.href).hash === '#' + aqui) || enlaces.find(a => seccionDe(a.href) === aqui));
  else {
    const partes = enlaces.map(a => [a, new URL(a.href).hash && document.getElementById(new URL(a.href).hash.slice(1))]).filter(x => x[1]);
    const mirar = () => { const y = innerHeight * MIRA; let cual = enlaces.find(a => !new URL(a.href).hash);
      for (const [a, s] of partes) if (!s.hidden && s.getBoundingClientRect().top <= y) cual = a;
      if (cual && !cual.hasAttribute('aria-current')) marcar(cual); };
    let pend = 0; addEventListener('scroll', () => { if (!pend) pend = requestAnimationFrame(() => { pend = 0; mirar(); }); }, { passive: true }); mirar();
  }

  // 2. entrada de los overlays (v7in) al aparecer
  if (!quieto && 'IntersectionObserver' in window) {
    const piezas = document.querySelectorAll('.hero .txt > *, .hero .lumi, .portada-sec > *, section h2, .papel, .panel, .serie, .prod, .resena, .zona, .dia, .sec');   // .envivo no: ya tiene su latido
    piezas.forEach(p => p.classList.add('por-entrar'));
    const obs = new IntersectionObserver(es => {
      let n = 0;
      for (const e of es) if (e.isIntersecting) {
        e.target.style.setProperty('--retraso', (n++ * ESCALON).toFixed(2) + 's');
        e.target.classList.add('entra'); obs.unobserve(e.target);
      }
    }, { rootMargin: '0px 0px -6% 0px' });
    piezas.forEach(p => obs.observe(p));
  }

  // 3. transición tipo stinger
  const cortina = document.createElement('div');
  cortina.className = 'stinger'; cortina.setAttribute('aria-hidden', 'true');
  cortina.innerHTML = '<i class="c1"></i><i class="c2"></i><b><span class="punto"></span>CH-404 <em></em></b>';
  const ponerKana = s => { cortina.querySelector('em').textContent = KANA[s] ?? 'アレクスニエル'; };
  document.body.appendChild(cortina);
  try {
    if (!quieto && sessionStorage.getItem('stinger')) {
      sessionStorage.removeItem('stinger'); ponerKana(aqui);
      cortina.classList.add('cubre'); requestAnimationFrame(() => requestAnimationFrame(() => cortina.classList.replace('cubre', 'sale')));
      setTimeout(() => cortina.classList.remove('sale'), DURACION + 80);
    }
  } catch (e) {}
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (quieto || !a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target || a.hasAttribute('download')) return;
    const u = new URL(a.href, location.href);
    if (u.origin !== location.origin || (u.pathname === location.pathname && u.hash) || u.pathname.startsWith(raiz.pathname + 'red/') || u.pathname.startsWith(raiz.pathname + 'campanas/')) return;
    const s = seccionDe(u.href); if (s === null || !(s in SECCIONES)) return;   // solo entre secciones (no Patrocinios, Términos…)
    e.preventDefault(); ponerKana(s);
    try { sessionStorage.setItem('stinger', '1'); } catch (_) {}
    cortina.classList.add('entra-c');
    setTimeout(() => { location.href = u.href; }, DURACION);
  });
  addEventListener('pageshow', e => { if (e.persisted) cortina.className = 'stinger'; });   // al regresar con «atrás»

  // 4. la app
  if ('serviceWorker' in navigator) navigator.serviceWorker.register(new URL('sw.js', raiz)).catch(() => {});
  const enApp = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) && !/crios|fxios/i.test(navigator.userAgent);
  let pedido = null;
  const botones = () => document.querySelectorAll('.instalar, [data-instalar]');
  const mostrar = si => document.querySelectorAll('.instalar').forEach(b => b.hidden = !si);
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); pedido = e; mostrar(true); });
  addEventListener('appinstalled', () => { pedido = null; mostrar(false); });
  if (ios && !enApp) mostrar(true);
  if (enApp) document.querySelectorAll('[data-instalar]').forEach(b => b.remove());
  botones().forEach(b => b.addEventListener('click', async e => {
    e.preventDefault();
    if (pedido) { pedido.prompt(); await pedido.userChoice.catch(() => 0); pedido = null; mostrar(false); return; }
    const ayuda = ios ? 'En iPhone: toca «Compartir» (el cuadro con la flecha) y luego «Agregar a inicio».'
      : 'Abre el menú del navegador (⋮) y elige «Instalar app» o «Agregar a la pantalla principal».';
    let t = document.querySelector('.aviso-app');
    if (!t) { t = document.createElement('div'); t.className = 'aviso-app papel'; document.body.appendChild(t); }
    t.textContent = ayuda; t.classList.add('ve'); setTimeout(() => t.classList.remove('ve'), 6000);
  }));

  // 5. avisos «en vivo»
  const avisar = m => { let t = document.querySelector('.aviso-app'); if (!t) { t = document.createElement('div'); t.className = 'aviso-app papel'; document.body.appendChild(t); }
    t.textContent = m; t.classList.add('ve'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('ve'), 6000); };
  const b64 = s => { const p = '='.repeat((4 - s.length % 4) % 4), r = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(r, c => c.charCodeAt(0)); };
  const puede = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const suscripcion = async () => puede ? (await navigator.serviceWorker.ready).pushManager.getSubscription() : null;
  const pintar = async () => { const s = await suscripcion().catch(() => null);
    document.querySelectorAll('[data-avisos]').forEach(b => { b.classList.toggle('activo', !!s); const t = b.querySelector('.t') || b; t.textContent = b.dataset.avisos === 'corto' ? (s ? '✓ Te aviso' : '🔔 Avísame') : s ? '✓ Te aviso cuando empiece · quitar' : '🔔 Avísame cuando haya directo'; }); };
  document.querySelectorAll('[data-avisos]').forEach(b => b.addEventListener('click', async e => {
    e.preventDefault();
    if (!puede) { avisar(ios && !enApp ? 'En iPhone los avisos funcionan con la app: toca «Compartir» → «Agregar a inicio» y actívalos desde ahí.' : 'Este navegador no puede recibir avisos.'); return; }
    try {
      const ya = await suscripcion();
      if (ya) { await fetch(AVISOS + '/baja', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ endpoint: ya.endpoint }) }).catch(() => 0);
        await ya.unsubscribe(); avisar('Listo: ya no te llegan avisos.'); return pintar(); }
      if (await Notification.requestPermission() !== 'granted') { avisar('Para avisarte, permite las notificaciones de esta página en tu navegador.'); return; }
      const { llave } = await (await fetch(AVISOS + '/llave')).json();
      const sub = await (await navigator.serviceWorker.ready).pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(llave) });
      const ua = /android/i.test(navigator.userAgent) ? 'android' : /iphone|ipad/i.test(navigator.userAgent) ? 'iphone' : 'pc';
      const r = await fetch(AVISOS + '/alta', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sub: sub.toJSON(), ua }) });
      if (!r.ok) throw new Error('alta');
      avisar('¡Listo! Te aviso en cuanto empiece el directo.'); pintar();
    } catch (err) { avisar('No se pudo activar los avisos. Intenta otra vez en un rato.'); }
  }));
  if (document.querySelector('[data-avisos]')) pintar();
})();

/* 6. RADIO LUMI de fondo (12 dic 2026; Alex: «la canción … como principal en la página, con la posibilidad de bajarle sonido y
   pausarla»): en cada página que carga este archivo se carga también radio/radio.js (botón flotante abajo a la izquierda, música al
   primer toque si no la pausaron; ver su encabezado). Si la página ya la carga (portada, radio/), no se repite. */
(() => {
  if (document.querySelector('script[src*="radio/radio.js"]')) return;
  const base = new URL('.', document.currentScript.src).href;
  const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = base + 'radio/radio.css?v=2'; document.head.appendChild(css);
  const js = document.createElement('script'); js.src = base + 'radio/radio.js?v=2'; js.defer = true; document.head.appendChild(js);
})();

/* ── LUMI VIVA (23 dic 2026): cambia el dibujo por Lumi 2D (lumi/viva/, copia de overlays/avatar2d hecha por studio/lumi_pagina.py). Carga cuando
   falta poco para verla, se pausa al salir de la pantalla, y no sale con «menos movimiento», ahorro de datos o sin WebGL2. ── */
(() => {
  const L = document.querySelectorAll('[data-lumi-viva]'); if (!L.length || !('IntersectionObserver' in window)) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || (navigator.connection && navigator.connection.saveData)) return;
  try { if (!document.createElement('canvas').getContext('webgl2')) return; } catch (e) { return; }
  L.forEach(c => {
    let f = null;
    new IntersectionObserver(es => { const ve = es[es.length - 1].isIntersecting;
      if (ve && !f) { f = document.createElement('iframe'); f.src = c.dataset.lumiViva; f.title = 'Lumi: tócala'; f.setAttribute('scrolling', 'no'); c.append(f);
        let n = 0; const t = setInterval(() => { const w = f.contentWindow; if (w && w.lista) { clearInterval(t); c.classList.add('lista'); window.lumiViva = w; setTimeout(() => w.gesto('saluda'), 500); } else if (++n > 150) { clearInterval(t); f.remove(); } }, 100); }
      if (f && f.contentWindow) f.contentWindow.pausa = !ve; }, { rootMargin: '200px' }).observe(c);
  });
})();
