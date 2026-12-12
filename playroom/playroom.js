/* ALEXNIER · LUMI'S PLAYROOM (11 dic 2026). Minijuegos originales de Lumi estilo Flash de los 90, con el diseño del canal.
   Partes:
   1. TU CUENTA (#pr-yo): 12 dic 2026, primero «Vincula tu cuenta» (vincular.js, #vinc): con la cuenta vinculada el premio va con
      el token y el tope es de 300 monedas al día. Si no, el NOMBRE de siempre (el de la Habitación 404, localStorage «alexnier-fan»;
      solo vale si existe en fans.json) con tope de 40, porque cualquiera puede escribir un nombre. Sin ninguno se juega sin monedas.
   2. JUEGOS: cada uno es una función (JUEGOS[clave]) que dibuja en #pr-pantalla y al terminar llama fin(puntos, segundos).
      · cartuchos «Lluvia de cartuchos»: canvas 360×480 (dibujado a ×3 para que se vea nítido), DURACION s, VIDAS vidas. Cartucho +10, dorado +40, bicho = −1 vida.
        La velocidad y los bichos suben con el tiempo. Teclado ◀ ▶ / A D, o desliza el dedo / mueve el mouse.
      · memorama «Memorama del 98»: 6 parejas (ICONOS) de cosas del cuarto de Lumi. Puntos = 600 − 4 × segundos − 20 × errores
        (mínimo 0); el tiempo corre desde la primera carta.
   3. PREMIO: al terminar manda {token | nombre, juego, puntos, segundos} a API/juego; el bot decide cuántas monedas (puntos ÷ 25,
      tope diario de 300 vinculado o 40 solo con nombre, sumando los juegos: integrations/canal_fans.py → JUEGOS, JUEGO_TOPE,
      JUEGO_TOPE_VINCULADO; si cambias puntos aquí, cambia allá
      "max", "pps" y "seg", o rechazará las partidas).
   4. RÉCORDS DE LA SEMANA (#pr-records): API/records (lunes a domingo, hora del Pacífico; los 5 mejores por juego).
   5. MÉTRICAS: eventos «playroom» (entrar) y «juego» (partida) en API/stat (solo se cuentan por día).
   Opciones (aquí): API, DURACION, VIDAS, ICONOS. Quién manda en las monedas y récords: el bot. */
(() => {
  const API = 'https://lumichan.tail13f4d9.ts.net/canal/fan', DURACION = 60, VIDAS = 3;
  const $ = id => document.getElementById(id);
  const e = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const NOMBRES = { cartuchos: 'Lluvia de cartuchos', memorama: 'Memorama del 98' };
  let mio = localStorage.getItem('alexnier-fan') || '', fans = null, jugando = null, actual = '';
  const post = (ruta, datos) => fetch(API + ruta, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(datos) })
    .then(async r => { const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'No se pudo.'); return j; });
  post('/stat', { evento: 'playroom' }).catch(() => {});

  /* ── 1. nombre ── */
  async function cargarFans() {
    if (fans) return fans;
    try { fans = (await (await fetch('fans.json', { cache: 'no-store' })).json()).fans || []; } catch (_) { fans = []; }
    $('pr-fan-l').innerHTML = fans.map(f => `<option value="${e(f.nombre)}">`).join('');
    return fans;
  }
  async function ligar(n) {
    const lista = await cargarFans(), k = String(n || '').trim().replace(/^@/, '').toLowerCase();
    const f = lista.find(x => x.nombre.toLowerCase() === k), r = $('pr-yo-r');
    if (!f) { mio = ''; r.innerHTML = '<span class="nota404">No te encuentro. Escribe en el chat de un directo y apareces en menos de un día.</span>'; return; }
    mio = f.nombre; localStorage.setItem('alexnier-fan', mio); $('pr-yo-q').value = mio;
    r.innerHTML = `✓ Juegas como <b>${e(mio)}</b> · ${f.monedas.toLocaleString('es-MX')} monedas <button class="enlace" type="button" id="pr-yo-x">no soy yo</button>`;
    $('pr-yo-x').onclick = () => { localStorage.removeItem('alexnier-fan'); mio = ''; $('pr-yo-q').value = ''; r.textContent = ''; records(); };
    records();
  if (window.Vincular) Vincular.cambio(() => records());
  }
  $('pr-yo-b').onclick = () => ligar($('pr-yo-q').value);
  $('pr-yo-q').addEventListener('keydown', ev => { if (ev.key === 'Enter') ligar(ev.target.value); });
  if (mio) ligar(mio); else cargarFans();

  /* ── 4. récords ── */
  async function records() {
    try {
      const r = await (await fetch(API + '/records', { cache: 'no-store' })).json();
      $('pr-recs').innerHTML = Object.entries(NOMBRES).map(([k, n]) => {
        const xs = (r.juegos || {})[k] || [];
        return `<div class="papel ficha"><h3>${e(n)}</h3>${xs.length ? '<ol>' + xs.map(x =>
          `<li class="${x.nombre.toLowerCase() === (window.Vincular && Vincular.nombre() || mio).toLowerCase() ? 'yo' : ''}">${e(x.nombre)}<span>${x.pts.toLocaleString('es-MX')}</span></li>`).join('') + '</ol>'
          : '<p>Nadie ha jugado esta semana. El primer récord es tuyo.</p>'}</div>`;
      }).join('');
      $('pr-rec-n').textContent = `Se reinician cada lunes · máximo ${r.tope_vinculado || 300} monedas al día con tu cuenta vinculada (${r.tope || 40} solo con el nombre) · Lumi los anuncia en el directo.`;
    } catch (_) { $('pr-recs').innerHTML = '<p>Los récords no cargaron. Lumi debe estar dormida; intenta más tarde.</p>'; }
  }
  records();

  /* ── 2. marco de juego ── */
  function abrir(juego) {
    cerrar(); actual = juego;
    $('pr-tele').hidden = false; $('pr-fin').hidden = true; $('pr-titulo').textContent = NOMBRES[juego];
    $('pr-pantalla').innerHTML = ''; $('pr-hud').textContent = '';
    $('pr-tele').scrollIntoView({ behavior: 'smooth', block: 'center' });
    jugando = JUEGOS[juego]($('pr-pantalla'), t => { $('pr-hud').textContent = t; }, fin);
    post('/stat', { evento: 'juego' }).catch(() => {});
  }
  function cerrar() { if (jugando) { jugando(); jugando = null; } }
  async function fin(puntos, segundos) {
    jugando = null;
    $('pr-fin').hidden = false; $('pr-fin-t').textContent = `${puntos.toLocaleString('es-MX')} puntos`;
    const p = $('pr-fin-p');
    const tok = window.Vincular ? Vincular.token() : '';
    if (!mio && !tok) { p.textContent = 'Vincula tu cuenta arriba para que tus partidas den monedas.'; return; }
    p.textContent = 'Guardando…';
    try {
      const r = await post('/juego', { ...(tok ? { token: tok } : { nombre: mio }), juego: actual, puntos, segundos: Math.round(segundos * 10) / 10 });
      p.textContent = r.monedas ? `+${r.monedas} monedas para el directo (llevas ${r.hoy} de ${r.tope} hoy). Tu récord de la semana: ${r.record}.`
        : r.hoy >= r.tope ? `Ya ganaste las ${r.tope} monedas de hoy. Tu récord de la semana: ${r.record}. Mañana hay más.`
        : `Necesitas más puntos para ganar monedas. Tu récord de la semana: ${r.record}.`;
      records();
    } catch (err) { p.textContent = err.message; }
  }
  document.querySelectorAll('[data-juego]').forEach(b => b.onclick = () => abrir(b.dataset.juego));
  $('pr-salir').onclick = () => { cerrar(); $('pr-tele').hidden = true; };
  $('pr-otra').onclick = () => abrir(actual);

  /* ── juegos ── */
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const JUEGOS = {
    cartuchos(caja, hud, terminar) {
      const W = 360, H = 480, Z = 3, cv = document.createElement('canvas'); cv.width = W * Z; cv.height = H * Z; caja.appendChild(cv);
      const g = cv.getContext('2d'); g.scale(Z, Z); g.imageSmoothingQuality = 'high'; const lumi = new Image(); lumi.src = 'img/chibi-gameboy-2.webp';
      const C = { noche: css('--noche') || '#0D0716', tinta: css('--tinta') || '#12061F', marca: css('--marca') || '#9B4DE0',
        lav: css('--lavanda') || '#C46BFF', papel: css('--papel') || '#FFF3FC', rosa: css('--rec') || '#FF5A8A', oro: '#FFD27A' };
      const ETIQUETAS = [C.marca, C.lav, C.rosa, '#5BD1C9'];
      let x = W / 2, meta = W / 2, cosas = [], pts = 0, vidas = VIDAS, t = 0, prox = 0, vivo = true, ult = performance.now(), golpe = 0;
      const teclas = {};
      const kd = ev => { if (['ArrowLeft', 'ArrowRight', 'a', 'd', 'A', 'D'].includes(ev.key)) { teclas[ev.key.toLowerCase()] = true; ev.preventDefault(); } };
      const ku = ev => { teclas[ev.key.toLowerCase()] = false; };
      const pm = ev => { const r = cv.getBoundingClientRect(); meta = (ev.clientX - r.left) / r.width * W; };
      addEventListener('keydown', kd); addEventListener('keyup', ku); cv.addEventListener('pointermove', pm); cv.addEventListener('pointerdown', pm);
      function cartucho(c) {
        const col = c.tipo === 'oro' ? C.oro : '#8E86A0';
        g.fillStyle = C.tinta; g.fillRect(c.x - 15, c.y - 18, 30, 36);
        g.fillStyle = col; g.fillRect(c.x - 12, c.y - 15, 24, 30);
        g.fillStyle = c.tipo === 'oro' ? '#FFF1C2' : c.et; g.fillRect(c.x - 9, c.y - 11, 18, 13);
        g.fillStyle = C.tinta; for (let i = -9; i <= 7; i += 4) g.fillRect(c.x + i, c.y + 9, 2, 5);
      }
      function bicho(c) {
        g.fillStyle = C.tinta; g.fillRect(c.x - 13, c.y - 9, 26, 20);
        g.fillStyle = '#E8344E'; g.fillRect(c.x - 10, c.y - 6, 20, 14);
        g.fillStyle = C.papel; g.fillRect(c.x - 6, c.y - 3, 4, 4); g.fillRect(c.x + 2, c.y - 3, 4, 4);
        g.fillStyle = C.tinta; const p = Math.floor(t * 8) % 2 ? 2 : 0;
        for (const s of [-1, 1]) for (let i = 0; i < 3; i++) g.fillRect(c.x + s * (12 + p), c.y - 6 + i * 6, s * 5, 2);
      }
      function dibujar() {
        g.fillStyle = C.noche; g.fillRect(0, 0, W, H);
        g.fillStyle = 'rgba(155,77,224,.12)'; for (let y = 40; y < H; y += 60) g.fillRect(0, y, W, 4);
        g.font = '900 64px "Zen Kaku Gothic New",sans-serif'; g.fillStyle = 'rgba(196,107,255,.08)'; g.fillText('カセット', 24, 260);
        for (const c of cosas) c.tipo === 'bicho' ? bicho(c) : cartucho(c);
        const lw = 74, lh = lumi.naturalWidth ? lw * lumi.naturalHeight / lumi.naturalWidth : 74;
        if (!(golpe > 0 && Math.floor(golpe * 12) % 2)) {
          if (lumi.complete && lumi.naturalWidth) g.drawImage(lumi, x - lw / 2, H - lh - 8, lw, lh);
          else { g.fillStyle = C.lav; g.fillRect(x - 28, H - 70, 56, 60); }
        }
        g.fillStyle = C.tinta; g.fillRect(0, H - 8, W, 8);
      }
      function paso(ahora) {
        if (!vivo) return;
        const dt = Math.min(.05, (ahora - ult) / 1000); ult = ahora; t += dt; golpe = Math.max(0, golpe - dt);
        const avance = Math.min(1, t / DURACION), vel = 130 + 150 * avance;
        if (teclas.arrowleft || teclas.a) meta = x - 400 * dt;
        if (teclas.arrowright || teclas.d) meta = x + 400 * dt;
        meta = Math.max(26, Math.min(W - 26, meta)); x += (meta - x) * Math.min(1, dt * 14);
        prox -= dt;
        if (prox <= 0) {
          const r = Math.random(), pb = .16 + .16 * avance;
          cosas.push({ x: 22 + Math.random() * (W - 44), y: -20, tipo: r < pb ? 'bicho' : r < pb + .07 ? 'oro' : 'cart',
            et: ETIQUETAS[Math.floor(Math.random() * ETIQUETAS.length)], v: vel * (.85 + Math.random() * .3) });
          prox = .75 - .35 * avance;
        }
        for (const c of cosas) c.y += c.v * dt;
        cosas = cosas.filter(c => {
          if (c.y > H - 70 && c.y < H - 20 && Math.abs(c.x - x) < 34) {
            if (c.tipo === 'bicho') { if (!golpe) { vidas--; golpe = 1; } } else pts += c.tipo === 'oro' ? 40 : 10;
            return false;
          }
          return c.y < H + 30;
        });
        dibujar();
        hud(`${'♥'.repeat(Math.max(0, vidas))}${'♡'.repeat(VIDAS - Math.max(0, vidas))} · ${pts} pts · ${Math.max(0, Math.ceil(DURACION - t))} s`);
        if (vidas <= 0 || t >= DURACION) { parar(); terminar(pts, t); return; }
        requestAnimationFrame(paso);
      }
      function parar() { vivo = false; removeEventListener('keydown', kd); removeEventListener('keyup', ku); }
      requestAnimationFrame(a => { ult = a; paso(a); });
      return parar;
    },

    memorama(caja, hud, terminar) {
      const caras = [...ICONOS.keys(), ...ICONOS.keys()].sort(() => Math.random() - .5);
      const red = document.createElement('div'); red.className = 'pr-memo'; caja.appendChild(red);
      let abiertas = [], ok = 0, errores = 0, ini = 0, vivo = true, reloj = 0;
      const pinta = () => hud(`${ok}/6 parejas · ${errores} errores · ${ini ? Math.floor((performance.now() - ini) / 1000) : 0} s`);
      caras.forEach(i => {
        const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', 'Carta');
        b.innerHTML = ICONOS.get(i); b.dataset.i = i; red.appendChild(b);
        b.onclick = () => {
          if (!vivo || b.classList.contains('ver') || b.classList.contains('ok') || abiertas.length === 2) return;
          if (!ini) { ini = performance.now(); reloj = setInterval(pinta, 250); }
          b.classList.add('ver'); abiertas.push(b);
          if (abiertas.length < 2) return;
          const [a, c] = abiertas;
          if (a.dataset.i === c.dataset.i) {
            a.classList.replace('ver', 'ok'); c.classList.replace('ver', 'ok'); abiertas = []; ok++; pinta();
            if (ok === 6) {
              const seg = (performance.now() - ini) / 1000; parar();
              terminar(Math.max(0, Math.round(600 - 4 * seg - 20 * errores)), seg);
            }
          } else {
            errores++; pinta(); a.classList.add('mal'); c.classList.add('mal');
            setTimeout(() => { a.classList.remove('ver', 'mal'); c.classList.remove('ver', 'mal'); abiertas = []; }, 700);
          }
        };
      });
      pinta();
      function parar() { vivo = false; clearInterval(reloj); }
      return parar;
    }
  };

  /* Cosas del cuarto de Lumi (1998): dibujos propios en SVG, con los colores del canal. */
  const s = c => `<svg viewBox="0 0 64 64" aria-hidden="true">${c}</svg>`;
  const T = '#12061F', M = '#9B4DE0', L = '#C46BFF', P = '#FFF3FC', R = '#FF5A8A';
  const ICONOS = new Map([
    ['cartucho', s(`<rect x="14" y="8" width="36" height="46" rx="3" fill="#8E86A0" stroke="${T}" stroke-width="4"/><rect x="20" y="15" width="24" height="18" fill="${M}" stroke="${T}" stroke-width="3"/><path d="M20 46h4M28 46h4M36 46h4" stroke="${T}" stroke-width="4"/>`)],
    ['disquete', s(`<rect x="10" y="10" width="44" height="44" rx="3" fill="${L}" stroke="${T}" stroke-width="4"/><rect x="20" y="10" width="22" height="14" fill="${P}" stroke="${T}" stroke-width="3"/><rect x="18" y="34" width="28" height="20" fill="${P}" stroke="${T}" stroke-width="3"/>`)],
    ['casete', s(`<rect x="6" y="16" width="52" height="34" rx="4" fill="${R}" stroke="${T}" stroke-width="4"/><rect x="14" y="22" width="36" height="14" fill="${P}" stroke="${T}" stroke-width="3"/><circle cx="23" cy="29" r="4" fill="${T}"/><circle cx="41" cy="29" r="4" fill="${T}"/>`)],
    ['tele', s(`<rect x="8" y="14" width="48" height="36" rx="5" fill="${M}" stroke="${T}" stroke-width="4"/><rect x="14" y="20" width="30" height="24" rx="3" fill="${T}"/><path d="M24 14 16 4M40 14l8-10" stroke="${T}" stroke-width="3"/><circle cx="50" cy="28" r="2.5" fill="${P}"/><circle cx="50" cy="37" r="2.5" fill="${P}"/>`)],
    ['control', s(`<path d="M8 26q0-8 8-8h32q8 0 8 8v10q0 10-8 10-5 0-8-6H24q-3 6-8 6-8 0-8-10z" fill="${P}" stroke="${T}" stroke-width="4"/><path d="M18 27v10M13 32h10" stroke="${T}" stroke-width="4"/><circle cx="42" cy="29" r="3.5" fill="${R}"/><circle cx="49" cy="35" r="3.5" fill="${M}"/>`)],
    ['beeper', s(`<rect x="12" y="12" width="40" height="40" rx="6" fill="${T}" stroke="${T}" stroke-width="4"/><rect x="18" y="18" width="28" height="14" rx="2" fill="#7FE0B0"/><path d="M21 25h4M28 25h10" stroke="${T}" stroke-width="3"/><circle cx="24" cy="42" r="3" fill="${L}"/><circle cx="40" cy="42" r="3" fill="${L}"/>`)]
  ]);
})();
