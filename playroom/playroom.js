/* ALEXNIER · LUMI'S PLAYROOM (11 dic 2026). Minijuegos originales de Lumi estilo Flash de los 90, con el diseño del canal.
   Partes:
   1. TU CUENTA (#pr-yo): 12 dic 2026, primero «Vincula tu cuenta» (vincular.js, #vinc): con la cuenta vinculada el premio va con
      el token y el tope es de 300 monedas al día. Si no, el NOMBRE de siempre (el de la Habitación 404, localStorage «alexnier-fan»;
      solo vale si existe en fans.json) con tope de 40, porque cualquiera puede escribir un nombre. Sin ninguno se juega sin monedas.
   2. JUEGOS: cada uno es una función (JUEGOS[clave]) que dibuja en #pr-pantalla y al terminar llama fin(puntos, segundos).
      12 dic 2026 (Alex: «que no tengan límite de tiempo hasta que pierdas, para que luchen por el highscore»): ningún juego
      termina por tiempo; todos se ponen más difíciles mientras aguantes.
      · cartuchos «Lluvia de cartuchos»: canvas 360×480 (dibujado a ×3 para que se vea nítido), VIDAS vidas, sin fin. Cartucho +10,
        dorado +40, bicho = −1 vida. La velocidad y los bichos suben con el tiempo (RAMPA s hasta la velocidad «normal» y después
        siguen subiendo poco a poco). Teclado ◀ ▶ / A D, o desliza el dedo / mueve el mouse.
      · pinball «Pinball del cuarto» (12 dic 2026): mesa original con 3 bolas (PIN). Bumper 50, resortera 10, carril 100, disquete
        200, L·U·M·I completo +1000 y el multiplicador sube (máx. ×4). Puntos/50 = monedas (la mesa no tiene tope de puntos).
      · memorama «Memorama del 98»: rondas sin fin de 6 parejas (ICONOS). Cada ronda tiene MEMO.SEG0 s (MEMO.MENOS menos en cada
        ronda, mínimo MEMO.SEG_MIN); si se acaba el tiempo, pierdes. Pareja = MEMO.PAREJA × ronda; ronda limpia = MEMO.BONO × los
        segundos que sobraron.
      · paquete, popups y defensa: playroom/flash.js (12 dic 2026; ver su encabezado), se suman aquí desde window.PR_EXTRA.
      · torre, firewall y gusano: playroom/arcade.js (23 dic 2026; ver su encabezado), también desde window.PR_EXTRA.
      · Sonidos, fondos dibujados y «+puntos» para todos: playroom/fx.js (23 dic 2026).
      · ritmo «Ritmo de la radio»: playroom/ritmo.js (21 dic 2026; ver su encabezado), también desde window.PR_EXTRA.
      24 dic 2026: terminar una canción en Difícil da la carta especial lumi-ritmo (una por fan, cuenta vinculada).
   3. PREMIO: al terminar manda {token | nombre, juego, puntos, segundos} a API/juego; el bot decide cuántas monedas (puntos ÷ 25,
      tope diario de 300 vinculado o 40 solo con nombre, sumando los juegos: integrations/canal_fans.py → JUEGOS, JUEGO_TOPE,
      JUEGO_TOPE_VINCULADO; si cambias puntos aquí, cambia allá
      "max", "pps" y "seg", o rechazará las partidas).
   4. RÉCORDS DEL MES (#pr-records; 23 dic 2026, lo pidieron los fans): API/records (del día 1 al último, hora del Pacífico; los 5 mejores por juego).
   4b. MEDALLAS, MISIÓN DEL DÍA y CAMPEONES (23 dic 2026, Alex: «con mejores recompensas»; solo con la cuenta vinculada): los puntos de
      cada medalla, cuánto pagan y la misión los manda el bot (API/records y API/logros); aquí solo se pintan (#pr-premios y tarjetas).
   5. MÉTRICAS: eventos «playroom» (entrar) y «juego» (partida) en API/stat (solo se cuentan por día).
   Opciones (aquí): API, RAMPA, VIDAS, ICONOS, PIN, MEMO. Quién manda en las monedas y récords: el bot. */
(() => {
  const API = 'https://lumichan.tail13f4d9.ts.net/canal/fan', RAMPA = 60, VIDAS = 3;
  const MEMO = { SEG0: 40, MENOS: 3, SEG_MIN: 14, PAREJA: 20, BONO: 5 };
  const $ = id => document.getElementById(id);
  const e = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const NOMBRES = { paquete: 'Paquete de datos', popups: 'Revienta los pop-ups', defensa: 'Defiende el cuarto',
    cartuchos: 'Lluvia de cartuchos', memorama: 'Memorama del 98', pinball: 'Pinball del cuarto', ritmo: 'Ritmo de la radio',
    torre: 'Torre de teles', firewall: 'Rompe el firewall', gusano: 'Gusano de la red' };
  const PIN = { BOLAS: 3, LUMI: 1000, DISQUETE: 200 };   // pinball: bolas, bono L·U·M·I y disquete (el bot: JUEGOS["pinball"])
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
  const MED = ['🥉', '🥈', '🥇'], NMED = ['bronce', 'plata', 'oro'];
  async function logros(r) {
    const tok = window.Vincular ? Vincular.token() : ''; let yo = { medallas: {}, mision: [] };
    if (tok) try { yo = await (await fetch(API + '/logros?token=' + encodeURIComponent(tok), { cache: 'no-store' })).json(); } catch (_) {}
    if (!r.medallas) return;
    document.querySelectorAll('[data-med]').forEach(el => { const m = r.medallas[el.dataset.med] || [], n = (yo.medallas || {})[el.dataset.med] || 0;
      el.innerHTML = m.map((x, i) => `<span class="${i < n ? 'si' : ''}" title="${NMED[i]}: ${x.toLocaleString('es-MX')} puntos">${MED[i]}</span>`).join('') + (n < 3 && m[n] ? `<small>${NMED[n]}: ${m[n].toLocaleString('es-MX')}</small>` : '<small>¡completo!</small>'); });
    const h = (yo.mision || []).length, t = r.mision.juegos, tot = Object.values(yo.medallas || {}).reduce((a, b) => a + b, 0), mm = r.medalla_monedas;
    $('pr-premios').innerHTML = `<div class="papel ficha"><h3>Misión de hoy</h3><p>Juega <b>${t} juegos distintos</b> y gana <b>${r.mision.sobres ? "un sobre de cartas gratis" : ""}${r.mision.sobres ? " y " : ""}+${r.mision.monedas} monedas</b>. Cada día hay otra.</p><div class="pr-pasos">${Array.from({ length: t }, (_, i) => `<i class="${i < h ? 'si' : ''}">${i < h ? '✓' : i + 1}</i>`).join('')}</div></div>
      <div class="papel ficha"><h3>Medallas</h3><p>Bronce <b>+${mm[0]}</b>, plata <b>+${mm[1]}</b> y oro <b>+${mm[2]}</b> monedas en cada juego. Llevas <b>${tot} de ${Object.keys(NOMBRES).length * 3}</b>.</p></div>
      <div class="papel ficha"><h3>Campeón del mes</h3><p>El día 1, el #1 de cada juego se lleva <b>${r.campeon_sobres || 5} sobres de cartas gratis</b> (con medalla de bronce o más).</p>${(r.campeones || []).length ? `<p>El mes pasado: ${r.campeones.map(x => `<b>${e(x.nombre)}</b> en ${e(NOMBRES[x.juego] || x.juego)}`).join(', ')}.</p>` : ''}</div>
      ${tok ? '' : '<p class="pr-sub">Los premios extra son con la cuenta vinculada (arriba, en «Tu cuenta»).</p>'}`;
  }
  async function records() {
    try {
      const r = await (await fetch(API + '/records', { cache: 'no-store' })).json(); logros(r);
      $('pr-recs').innerHTML = Object.entries(NOMBRES).map(([k, n]) => {
        const xs = (r.juegos || {})[k] || [];
        return `<div class="papel ficha"><h3>${e(n)}</h3>${xs.length ? '<ol>' + xs.map(x =>
          `<li class="${x.nombre.toLowerCase() === (window.Vincular && Vincular.nombre() || mio).toLowerCase() ? 'yo' : ''}"><b title="${e(x.nombre)}">${e(x.nombre)}</b><span>${x.pts.toLocaleString('es-MX')}</span></li>`).join('') + '</ol>'
          : '<p>Nadie ha jugado este mes. El primer récord es tuyo.</p>'}</div>`;
      }).join('');
      // 12 dic 2026: marquesina con el líder de cada juego y el récord en cada tarjeta
      const lideres = Object.entries(NOMBRES).map(([k, n]) => { const x = ((r.juegos || {})[k] || [])[0]; return x ? `★ ${n}: ${x.nombre} · ${x.pts.toLocaleString('es-MX')}` : `★ ${n}: ¡nadie todavía!`; });
      $('pr-marq').innerHTML = [0, 1].map(() => `<span>${e(lideres.join('   '))}   </span>`).join('');
      document.querySelectorAll('[data-rec]').forEach(el => { const x = ((r.juegos || {})[el.dataset.rec] || [])[0];
        el.innerHTML = x ? `<span>Récord: ${e(x.nombre)}</span><b>${x.pts.toLocaleString('es-MX')}</b>` : 'Récord: ¡el primero es tuyo!'; if (x) el.title = x.nombre; });
      $('pr-rec-n').textContent = `Récords de ${r.mes_nombre || "este mes"} · se reinician el día 1 · máximo ${r.tope_vinculado || 300} monedas al día con tu cuenta vinculada (${r.tope || 40} solo con el nombre) · Lumi los anuncia en el directo.`;
    } catch (_) { $('pr-recs').innerHTML = '<p>Los récords no cargaron. Lumi debe estar dormida; intenta más tarde.</p>'; }
  }
  records();

  /* ── 2. marco de juego ── */
  const FX = window.PR_FX;
  const bocina = () => { $('pr-son').textContent = FX.mudo ? '🔇' : '🔊'; $('pr-son').setAttribute('aria-label', FX.mudo ? 'Prender los sonidos' : 'Apagar los sonidos'); }; bocina();
  $('pr-son').onclick = () => { FX.mudo = !FX.mudo; bocina(); FX.sonar('oro'); };
  function abrir(juego) {
    cerrar(); actual = juego;
    $('pr-tele').hidden = false; $('pr-fin').hidden = true; $('pr-fin').querySelectorAll('.pr-extra').forEach(x => x.remove()); $('pr-titulo').textContent = NOMBRES[juego];
    $('pr-otra').textContent = juego === 'ritmo' ? '♪ Elegir otra' : '▶ Otra vez';   // 24 dic 2026: en el de ritmo regresa a la lista
    $('pr-pantalla').innerHTML = ''; $('pr-hud').textContent = '';
    $('pr-tele').scrollIntoView({ behavior: 'smooth', block: 'center' });
    const mira = FX.mirar($('pr-pantalla'), juego);   // 23 dic 2026: «+puntos», sacudida y sonidos para todos
    jugando = JUEGOS[juego]($('pr-pantalla'), t => { $('pr-hud').textContent = t; mira(t); }, fin);
    post('/stat', { evento: 'juego' }).catch(() => {});
  }
  function cerrar() { if (jugando) { jugando(); jugando = null; } }
  async function fin(puntos, segundos, mas) {   // mas (24 dic 2026): solo «ritmo»: {cancion, nivel, completa} → el bot da la carta especial
    jugando = null;
    $('pr-fin').hidden = false; $('pr-fin-t').textContent = `${puntos.toLocaleString('es-MX')} puntos`;
    const p = $('pr-fin-p');
    const tok = window.Vincular ? Vincular.token() : '';
    const sinCarta = mas && mas.completa && mas.nivel === 'dificil' && !tok;   // pasó una en Difícil sin cuenta vinculada
    if (!mio && !tok) { p.textContent = sinCarta ? '¡La pasaste en Difícil! Vincula tu cuenta arriba y pásala otra vez para llevarte la carta especial y monedas.' : 'Vincula tu cuenta arriba para que tus partidas den monedas.'; return; }
    p.textContent = 'Guardando…';
    try {
      const r = await post('/juego', { ...(tok ? { token: tok } : { nombre: mio }), juego: actual, puntos, segundos: Math.round(segundos * 10) / 10, ...(mas || {}) });
      p.textContent = r.monedas ? `+${r.monedas} monedas para el directo (llevas ${r.hoy} de ${r.tope} hoy). Tu récord del mes: ${r.record}.`
        : r.hoy >= r.tope ? `Ya ganaste las ${r.tope} monedas de hoy. Tu récord del mes: ${r.record}. Mañana hay más.`
        : `Necesitas más puntos para ganar monedas. Tu récord del mes: ${r.record}.`;
      if ((r.medallas || []).length || r.mision) {
        FX.sonar('medalla');
        p.insertAdjacentHTML('afterend', `<p class="pr-extra">${r.medallas.map(i => `${MED[i - 1]} ¡Medalla de ${NMED[i - 1]}!`).join(' ')}${r.mision ? ' ✓ ¡Misión de hoy completa!' : ''}<b>+${r.extra} monedas</b>${r.mision_sobres ? ' <a class="boton chico" href="cartas/#ct-sobres">🎁 +1 sobre gratis: ábrelo</a>' : ''}</p>`);
      }
      if (sinCarta) p.insertAdjacentHTML('afterend', '<p class="pr-extra">Con tu cuenta vinculada también te llevas la <b>carta especial</b>.</p>');
      if (r.carta) {   // 24 dic 2026: carta especial (canal_fans.py → RITMO_CARTA)
        FX.sonar('medalla');
        p.insertAdjacentHTML('beforebegin', `<a class="pr-extra pr-carta-g" href="cartas/"><img src="cartas/img/${e(r.carta.id)}.webp" alt="Carta especial ${e(r.carta.nombre)}" width="560" height="782"><b>¡Carta especial para tu álbum!</b></a>`);
      }
      records();
    } catch (err) { p.textContent = err.message; }
  }
  document.querySelectorAll('[data-juego]').forEach(b => b.onclick = () => abrir(b.dataset.juego));
  $('pr-salir').onclick = () => { cerrar(); $('pr-tele').hidden = true; };
  $('pr-otra').onclick = () => abrir(actual);

  /* ── juegos ── */
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const JUEGOS = window.PR_EXTRA ? { ...window.PR_EXTRA } : {};
  Object.assign(JUEGOS, {
    cartuchos(caja, hud, terminar) {
      const W = 360, H = 480, cv = document.createElement('canvas'); caja.appendChild(cv); cv.style.touchAction = 'none';   // 24 dic 2026: dibujado con retro.js (Super Nintendo)
      const g = cv.getContext('2d'), R = PR_RETRO, { r, fin: pasar } = R.pantalla(cv, g), k = R.K, ini = R.inicio(cv), fx = R.flota(), ETIQUETAS = [0, 1, 2, 3]; let tt = 0;
      ['f-tienda', 'lumi', 'lumi-cara', 'cart-0', 'cart-1', 'cart-2', 'cart-3', 'cart-oro', 'bicho'].forEach(R.sprite);
      let x = W / 2, meta = W / 2, cosas = [], pts = 0, vidas = VIDAS, t = 0, prox = 0, vivo = true, ult = performance.now(), golpe = 0;
      const teclas = {};
      const kd = ev => { if (['ArrowLeft', 'ArrowRight', 'a', 'd', 'A', 'D'].includes(ev.key)) { teclas[ev.key.toLowerCase()] = true; ev.preventDefault(); } };
      const ku = ev => { teclas[ev.key.toLowerCase()] = false; };
      const pm = ev => { const r = cv.getBoundingClientRect(); meta = (ev.clientX - r.left) / r.width * W; };
      addEventListener('keydown', kd); addEventListener('keyup', ku); cv.addEventListener('pointermove', pm); cv.addEventListener('pointerdown', pm);
      const PISO = 306;
      const pinta = c => { const X = c.x * k, Y = c.y * k; if (c.tipo === 'bicho') R.pon(r, 'bicho', X, Y + (Math.floor(t * 8 + c.x) % 2 ? 1 : -1), { centro: true }); else { R.pon(r, c.tipo === 'oro' ? 'cart-oro' : 'cart-' + c.et, X, Y, { centro: true }); if (c.tipo === 'oro') { const q = Math.floor(tt * 8 + c.x) % 4; R.caja(r, X - 11 + q * 7, Y - 12 + q % 2 * 9, 1, 3, '#f8f8f8'); R.caja(r, X - 12 + q * 7, Y - 11 + q % 2 * 9, 3, 1, '#f8f8f8'); } } };
      function cajaL(X, Y) { R.caja(r, X - 18, Y - 1, 36, 16, '#180830'); R.caja(r, X - 17, Y, 34, 14, '#a86830'); R.caja(r, X - 17, Y, 34, 2, '#f0b878'); R.caja(r, X - 17, Y + 11, 34, 3, '#784018'); R.dado(r, X - 17, Y + 9, 34, 2, '#784018'); R.caja(r, X - 5, Y + 4, 10, 4, '#401808'); R.caja(r, X - 4, Y + 5, 8, 2, '#180830'); }   // la caja de cartón donde los atrapa
      function dibujar() {
        R.fondo(r, 'f-tienda');
        if (!ini.ok) { R.titulo(r, tt, 'LLUVIA DE', 'CARTUCHOS', R.GR.agua, R.GR.rosa, () => { R.pon(r, 'lumi-grande', 120, 322); [[26, 0], [58, 2], [196, 1], [220, 3]].forEach(([X, e], i) => R.pon(r, 'cart-' + e, X, 110 + (tt * 40 + i * 61) % 170, { centro: true })); R.pon(r, 'bicho', 214, 272 - (Math.floor(tt * 5) % 2) * 3); R.pon(r, 'cart-oro', 28, 262, { centro: true }); }); pasar(); return; }
        const X = Math.round(x * k), corre = Math.abs(meta - x) > 3; R.sombra(r, X, PISO + 1, 15);         R.pon(r, 'lumi', X, PISO - (corre && Math.floor(t * 12) % 2 ? 2 : 0), { luz: golpe > .7, sy: !corre && Math.floor(t * 2.2) % 2 ? .985 : 1 }); for (const c of cosas) pinta(c);   // siempre por delante de Lumi (Alex, 24 dic: su cabeza los tapaba al caer)
        cajaL(X, PISO - 25); fx.paso(r, 1 / 60); R.hudSNES(r, vidas, VIDAS, pts, Math.floor(t) + ' s');
        if (t < 3 && Math.floor(t * 3) % 3) R.T(r, 'Atrapa cartuchos, no virus', 120, 66, { al: 'center', col: '#f8d048' });
        if (vidas <= 0) R.perdio(r, 'FIN DEL', 'JUEGO'); pasar();
      }
      function paso(ahora) {
        if (!vivo) return;
        const dt = Math.min(.05, (ahora - ult) / 1000); ult = ahora; tt += dt; if (!ini.ok) { hud('Toca la pantalla para empezar'); dibujar(); requestAnimationFrame(paso); return; }
        t += dt; golpe = Math.max(0, golpe - dt);
        const avance = Math.min(1, t / RAMPA) + Math.max(0, t - RAMPA) / (RAMPA * 4), vel = 130 + 150 * avance;
        if (teclas.arrowleft || teclas.a) meta = x - 400 * dt;
        if (teclas.arrowright || teclas.d) meta = x + 400 * dt;
        meta = Math.max(26, Math.min(W - 26, meta)); x += (meta - x) * Math.min(1, dt * 14);
        prox -= dt;
        if (prox <= 0) {
          const r = Math.random(), pb = Math.min(.5, .16 + .16 * avance);
          cosas.push({ x: 22 + Math.random() * (W - 44), y: -20, tipo: r < pb ? 'bicho' : r < pb + .07 ? 'oro' : 'cart',
            et: ETIQUETAS[Math.floor(Math.random() * ETIQUETAS.length)], v: vel * (.85 + Math.random() * .3) });
          prox = Math.max(.28, .75 - .35 * avance);
        }
        for (const c of cosas) c.y += c.v * dt;
        cosas = cosas.filter(c => {
          if (c.y > H - 70 && c.y < H - 20 && Math.abs(c.x - x) < 34) {
            if (c.tipo === 'bicho') { if (!golpe) { vidas--; golpe = 1; fx.bum(c.x * k, c.y * k); } } else { const n = c.tipo === 'oro' ? 40 : 10; pts += n; fx.mas(c.x * k, 262, n); }
            return false;
          }
          return c.y < H + 30;
        });
        dibujar();
        hud(`${'♥'.repeat(Math.max(0, vidas))}${'♡'.repeat(VIDAS - Math.max(0, vidas))} · ${pts} pts · ${Math.floor(t)} s`);
        if (vidas <= 0) { parar(); terminar(pts, t); return; }
        requestAnimationFrame(paso);
      }
      function parar() { vivo = false; ini.quitar(); removeEventListener('keydown', kd); removeEventListener('keyup', ku); }
      requestAnimationFrame(a => { ult = a; paso(a); });
      return parar;
    },

    /* «Pinball del cuarto» (12 dic 2026; Alex: «más juegos como un pinball»). Mesa original del cuarto de Lumi: 3 bumpers (teles CRT),
       2 resorteras, 4 carriles L·U·M·I arriba (los 4 encendidos = +PIN.LUMI puntos y el multiplicador sube hasta ×4), el disquete
       de la izquierda (+PIN.DISQUETE). PIN.BOLAS bolas. Física propia: gravedad, choques contra segmentos y círculos en SUB pasos por
       cuadro; las aletas giran sobre su eje y empujan la bola con su velocidad. Controles: ← / Z aleta izquierda, → / M derecha,
       Espacio o ↓ lanza; en el celular, toca la mitad izquierda o derecha de la mesa (y cualquier lado para lanzar).
       30 dic 2026: · ejes de las aletas al ras del embudo (la aleta tiene radio 5 y el embudo 0: si se mueve uno, recalcular el otro o la
       bola se atora en el escalón). · compuerta del carril: se cierra cuando la bola entra a la mesa (x < 312) y se abre con cada bola;
       si un tiro débil no sale del carril, la bola vuelve al lanzador sin perderse. · seguro: QUIETA s casi sin moverse (menos de
       QUIETA_PX), fuera del lanzador y sin una aleta levantada que la sostenga = empujoncito. */
    pinball(caja, hud, terminar) {
      const W = 360, H = 480, SUB = 8, cv = document.createElement('canvas'); caja.appendChild(cv);   // 24 dic 2026: dibujado con retro.js (pinball de Windows 95)
      const g = cv.getContext('2d'), R = PR_RETRO, P0 = R.pantalla(cv, g), pasar = P0.fin, k = R.K, ini = R.inicio(cv), fx = R.flota(); let tt = 0, r = P0.r, capa = null; ['f-pinball', 'm-tele-chica', 'lumi-cara'].forEach(R.sprite);
      const GRAV = 620, RB = 7, E = .45, VMAX = 1100;
      // paredes: [x1, y1, x2, y2, rebote extra]
      const paredes = [];
      const P = (a, b, c, d, k = 0, tipo = '') => paredes.push({ a: [a, b], b: [c, d], k, tipo });
      const arco = []; for (let i = 0; i <= 18; i++) { const t = Math.PI + Math.PI * i / 18; arco.push([180 + 170 * Math.cos(t), 190 + 170 * Math.sin(t)]); }
      for (let i = 0; i < arco.length - 1; i++) P(...arco[i], ...arco[i + 1]);
      P(10, 190, 10, 360); P(350, 190, 350, 478);            // costados
      P(322, 160, 322, 478);                                  // carril del lanzador
      P(10, 360, 108, 418); P(322, 360, 224, 418);            // embudo hacia las aletas
      P(48, 300, 74, 362, 260, 'sling'); P(74, 362, 48, 340); // resorteras (la cara de adentro empuja)
      P(284, 300, 258, 362, 260, 'sling'); P(258, 362, 284, 340);
      P(12, 200, 12, 250, 120, 'disquete');                   // el disquete del costado
      const bumpers = [{ x: 122, y: 165, r: 18 }, { x: 238, y: 165, r: 18 }, { x: 180, y: 232, r: 18 }];
      const carriles = [{ x: 115, l: 'L' }, { x: 155, l: 'U' }, { x: 195, l: 'M' }, { x: 235, l: 'I' }].map(c => ({ ...c, y: 86, on: false }));
      for (const c of [95, 135, 175, 215, 255]) P(c, 70, c, 100);   // guías entre carriles
      const aletas = [{ px: 105.5, py: 422.3, lado: 1, ang: .5, w: 0, arriba: false }, { px: 226.5, py: 422.3, lado: -1, ang: .5, w: 0, arriba: false }];
      const LARGO = 50, REPOSO = .5, ARRIBA = -.45, VEL_ARRIBA = 22, VEL_ABAJO = 12;
      let bola = null, bolas = PIN.BOLAS, pts = 0, mult = 1, t = 0, vivo = true, ult = performance.now(), luz = {}, msg = '', msgT = 0, carga = 0, cargando = false;
      const COMP = [322, 160, 344, 145], QUIETA = 4, QUIETA_PX = 6;   // compuerta del carril y seguro contra bolas atoradas
      let compuerta = false, quieta = { x: 0, y: 0, s: 0 };
      const nueva = () => { bola = { x: 336, y: 455, vx: 0, vy: 0, lanz: true }; compuerta = false; quieta.s = 0; };
      nueva();
      const puntos = (n, nombre) => { pts += n * mult; if (nombre) { luz[nombre] = .25; } };
      const aviso = t => { msg = t; msgT = 1.6; };
      function punta(a) { const ang = a.lado === 1 ? a.ang : Math.PI - a.ang; return [a.px + LARGO * Math.cos(ang), a.py + LARGO * Math.sin(ang)]; }
      function choqueSeg(ax, ay, bx, by, vsx, vsy, rad, extra) {
        const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy;
        let u = ((bola.x - ax) * dx + (bola.y - ay) * dy) / L2; u = Math.max(0, Math.min(1, u));
        const qx = ax + u * dx, qy = ay + u * dy, ex = bola.x - qx, ey = bola.y - qy, d = Math.hypot(ex, ey);
        if (d >= RB + rad || d === 0) return false;
        const nx = ex / d, ny = ey / d; bola.x = qx + nx * (RB + rad); bola.y = qy + ny * (RB + rad);
        const vs = typeof vsx === 'function' ? vsx(qx, qy) : [vsx, vsy];
        const rx = bola.vx - vs[0], ry = bola.vy - vs[1], vn = rx * nx + ry * ny;
        if (vn < 0) { bola.vx = rx - (1 + E) * vn * nx + vs[0] + nx * extra; bola.vy = ry - (1 + E) * vn * ny + vs[1] + ny * extra; return true; }
        return false;
      }
      const kd = ev => {
        const k = ev.key.toLowerCase();
        if (k === 'arrowleft' || k === 'z') { aletas[0].arriba = true; ev.preventDefault(); }
        if (k === 'arrowright' || k === 'm') { aletas[1].arriba = true; ev.preventDefault(); }
        if (k === ' ' || k === 'arrowdown') { if (bola && bola.lanz) cargando = true; ev.preventDefault(); }
      };
      const ku = ev => {
        const k = ev.key.toLowerCase();
        if (k === 'arrowleft' || k === 'z') aletas[0].arriba = false;
        if (k === 'arrowright' || k === 'm') aletas[1].arriba = false;
        if ((k === ' ' || k === 'arrowdown') && cargando) lanzar();
      };
      const toques = new Map();
      const pd = ev => {
        ev.preventDefault(); cv.setPointerCapture && cv.setPointerCapture(ev.pointerId);
        if (bola && bola.lanz) { cargando = true; toques.set(ev.pointerId, 'lanzar'); return; }
        const r = cv.getBoundingClientRect(), lado = (ev.clientX - r.left) / r.width < .5 ? 0 : 1;
        aletas[lado].arriba = true; toques.set(ev.pointerId, lado);
      };
      const pu = ev => {
        const v = toques.get(ev.pointerId); toques.delete(ev.pointerId);
        if (v === 'lanzar') { if (cargando) lanzar(); return; }
        if (v != null && ![...toques.values()].includes(v)) aletas[v].arriba = false;
      };
      function lanzar() { cargando = false; if (!bola || !bola.lanz) return; bola.vy = -(560 + 260 * Math.min(1, carga)) ; bola.lanz = false; carga = 0; }
      addEventListener('keydown', kd); addEventListener('keyup', ku);
      cv.addEventListener('pointerdown', pd); cv.addEventListener('pointerup', pu); cv.addEventListener('pointercancel', pu);
      cv.style.touchAction = 'none';

      // ¿la bola descansa en una aleta levantada? (el jugador la está deteniendo a propósito)
      function sostenida() {
        return aletas.some(a => {
          if (!a.arriba) return false;
          const [tx, ty] = punta(a), dx = tx - a.px, dy = ty - a.py, u = Math.max(0, Math.min(1, ((bola.x - a.px) * dx + (bola.y - a.py) * dy) / (LARGO * LARGO)));
          return Math.hypot(bola.x - a.px - u * dx, bola.y - a.py - u * dy) < RB + 5 + 2;
        });
      }
      function fisica(dt) {
        for (const a of aletas) {
          const meta = a.arriba ? ARRIBA : REPOSO, antes = a.ang;
          a.ang = meta < a.ang ? Math.max(meta, a.ang - VEL_ARRIBA * dt) : Math.min(meta, a.ang + VEL_ABAJO * dt);
          a.w = (a.ang - antes) / dt;
        }
        if (!bola) return;
        if (bola.lanz) { if (cargando) carga = Math.min(1, carga + dt * 1.2); bola.x = 336; bola.y = 455; return; }
        bola.vy += GRAV * dt; bola.x += bola.vx * dt; bola.y += bola.vy * dt;
        if (!compuerta && bola.x < 312) compuerta = true;
        if (compuerta) choqueSeg(...COMP, 0, 0, 0, 0);
        if (!compuerta && bola.x > 322 && bola.y > 455 && bola.vy > 0) { nueva(); return; }   // tiro débil: otra vez al lanzador
        for (const p of paredes) if (choqueSeg(p.a[0], p.a[1], p.b[0], p.b[1], 0, 0, 0, p.k)) {
          if (p.tipo === 'sling') puntos(10, 'sling');
          if (p.tipo === 'disquete') { puntos(PIN.DISQUETE, 'disquete'); aviso('¡Disquete guardado!'); }
        }
        for (const b of bumpers) {
          const dx = bola.x - b.x, dy = bola.y - b.y, d = Math.hypot(dx, dy);
          if (d < RB + b.r && d > 0) {
            const nx = dx / d, ny = dy / d; bola.x = b.x + nx * (RB + b.r); bola.y = b.y + ny * (RB + b.r);
            const vn = bola.vx * nx + bola.vy * ny;
            if (vn < 0) { bola.vx -= 2 * vn * nx; bola.vy -= 2 * vn * ny; }
            bola.vx += nx * 230; bola.vy += ny * 230; puntos(50); b.luz = .2; fx.mas(b.x * k, b.y * k - 16, 50 * mult);
          }
        }
        for (const a of aletas) {
          const [tx, ty] = punta(a), w = a.lado === 1 ? a.w : -a.w;
          choqueSeg(a.px, a.py, tx, ty, (qx, qy) => [-w * (qy - a.py), w * (qx - a.px)], 0, 5, 0);
        }
        for (const c of carriles) if (!c.on && Math.abs(bola.x - c.x) < 14 && Math.abs(bola.y - c.y) < 12) {
          c.on = true; puntos(100);
          if (carriles.every(x => x.on)) { puntos(PIN.LUMI); mult = Math.min(4, mult + 1); carriles.forEach(x => { x.on = false; }); aviso(`¡L·U·M·I! ×${mult}`); }
        }
        const v = Math.hypot(bola.vx, bola.vy); if (v > VMAX) { bola.vx *= VMAX / v; bola.vy *= VMAX / v; }
        if (Math.hypot(bola.x - quieta.x, bola.y - quieta.y) > QUIETA_PX || sostenida()) quieta = { x: bola.x, y: bola.y, s: 0 };
        else if ((quieta.s += dt) > QUIETA) { quieta.s = 0; bola.vx += (bola.x < 180 ? 1 : -1) * (60 + Math.random() * 80); bola.vy -= 220; }
        if (bola.y > H + 20) {
          bolas--; bola = null;
          if (bolas > 0) { aviso(`¡Se fue! ${bolas === 1 ? 'Queda 1' : `Quedan ${bolas}`}`); setTimeout(() => { if (vivo) nueva(); }, 900); }
        }
      }
      const BOLA = ['...####...', '.##wwgg##.', '.#wwwggg#.', '#wwwggggG#', '#wwgggggG#', '#gggggGGG#', '#gggggGGG#', '.#gggGGG#.', '.##GGGG##.', '...####...'];
      const riel = (a, b, luz, c, o) => { const [x0, y0, x1, y1] = [a[0] * k, a[1] * k, b[0] * k, b[1] * k]; R.linea(r, x0, y0, x1, y1, 5, '#180830'); R.linea(r, x0, y0, x1, y1, 3, luz ? '#f8f8f8' : o); R.linea(r, x0 - .5, y0 - .5, x1 - .5, y1 - .5, 2, luz ? '#f8f8f8' : c); };
      function dibujar() {
        R.fondo(r, 'f-pinball'); R.dado(r, 0, 0, 240, 320, '#180830');
        if (!ini.ok) { R.marco95(r, 'PINBALL.EXE'); r.save(); r.beginPath(); r.rect(4, 18, 232, 298); r.clip(); R.fondo(r, 'f-pinball'); r.restore(); R.dado(r, 4, 18, 232, 298, '#180830'); const d = Math.round(Math.sin(tt * 2) * 1.5); R.rotulo(r, 'PINBALL', 62 + d, R.GR.agua); R.rotulo(r, 'DEL CUARTO', 100 + d, R.GR.rosa);
          [[60, 0], [120, 1], [180, 2]].forEach(([x, i]) => tope(x, 142, Math.floor(tt * 4) % 3 === i)); R.dialogo(r, 'Lumi 98', ['3 bolas. Que no', 'se te caigan.'], 'Aceptar', 184); R.pon(r, 'lumi-cara', 192, 230); if (Math.floor(tt * 2.4) % 2 === 0) R.T(r, 'PRESIONA PARA EMPEZAR', 120, 294, { al: 'center', col: '#f8d048' }); pasar(); return; }
        R.caja(r, 216, 107, 16, 213, '#180830'); R.dado(r, 216, 107, 16, 213, '#401868'); for (let i = 0; i < 5; i++) if (Math.floor(tt * 8) % 5 === i) R.caja(r, 222, 270 - i * 30, 4, 4, '#f8d048');
        const mu = 308 + carga * 7; for (let i = 0; i < 4; i++) R.caja(r, 219, mu + i * 3, 10, 1, '#c0c0c8'); R.caja(r, 218, mu - 2, 12, 3, '#f85070');   // resorte
        // esquinas de abajo: marcador rojo y multiplicador
        const rieles = q => { for (const p of paredes) { const si = !q && p.tipo && luz[p.tipo] > 0; if (!q && !si) continue; if (p.tipo === 'sling') riel(p.a, p.b, si, '#f85070', '#a01848'); else if (p.tipo === 'disquete') riel(p.a, p.b, si, '#f8d048', '#a05810'); else riel(p.a, p.b, 0, '#e0d8f0', '#8878a8'); } };
        if (!capa) { capa = document.createElement('canvas'); capa.width = 240; capa.height = 320; const r0 = r; r = capa.getContext('2d'); rieles(true); r = r0; } r.drawImage(capa, 0, 0); rieles(false); if (compuerta) riel(COMP.slice(0, 2), COMP.slice(2), false, '#f8d048', '#a05810');   // los rieles se dibujan una sola vez; encima, los que están prendidos
        R.disco(r, 17, 150, luz.disquete > 0 || Math.floor(tt * 2) % 2 === 0); R.led(r, pts, 5, 297, 6); R.bisel(r, 176, 297, 36, 19); R.T(r, '×' + mult, 194, 311, { al: 'center', col: '#a01848', borde: null }); for (let i = 0; i < PIN.BOLAS; i++) R.dib(r, i < bolas ? 'bolaP' : 'bola0', i < bolas ? BOLA : BOLA.map(f => f.replace(/[wgG]/g, 'P')), 182 + i * 12, 288);
        for (const c of carriles) { const x = Math.round(c.x * k), y = Math.round(c.y * k); R.caja(r, x - 6, y - 7, 12, 14, '#180830'); R.caja(r, x - 7, y - 6, 14, 12, '#180830'); R.caja(r, x - 5, y - 6, 10, 12, c.on ? '#f8d048' : '#401868'); R.caja(r, x - 6, y - 5, 12, 10, c.on ? '#f8d048' : '#401868'); R.T(r, c.l, x + .5, y + 5, { al: 'center', col: c.on ? '#180830' : '#d8a8f8', borde: null }); }
        for (const b of bumpers) tope(b.x * k, b.y * k, b.luz > 0);
        for (const a of aletas) { const [tx, ty] = punta(a), q = [a.px * k, a.py * k, tx * k, ty * k]; R.linea(r, ...q, 8, '#180830'); R.linea(r, ...q, 6, '#a01848'); R.linea(r, q[0], q[1] - 1, q[2], q[3] - 1, 4, '#f85070'); R.linea(r, q[0], q[1] - 2, q[2], q[3] - 2, 1, '#f8b0c0'); R.caja(r, q[0] - 1, q[1] - 1, 3, 3, '#f8f8f8'); }
        if (bola) { R.dib(r, 'bolaP', BOLA, bola.x * k, bola.y * k); if (bola.lanz && !cargando && Math.floor(tt * 2.4) % 2 === 0) R.T(r, 'MANTÉN Y SUELTA', 112, 262, { al: 'center', col: '#f8d048' }); }
        fx.paso(r, 1 / 60); if (msgT > 0) { const n = msg.toUpperCase(), a = Math.min(206, Math.max(120, R.ancho(n) + 20)); R.bisel(r, 112 - (a >> 1), 188, a, 20);   // el cuadro crece con el texto
          R.T(r, n, 112, 202, { al: 'center', col: '#401080', borde: null }); }
        if (bolas <= 0) R.dialogo(r, 'Fin del juego', ['Se te fueron', 'las 3 bolas.'], 'Cerrar', 226); pasar();
      }
      function tope(x, y, si) { x = Math.round(x); y = Math.round(y); const aro = (n, c) => { r.fillStyle = c; for (let j = -n; j <= n; j++) { const w = Math.floor(Math.sqrt(n * n + n - j * j)); r.fillRect(x - w, y + j, w * 2 + 1, 1); } }; aro(14, '#180830'); aro(13, si ? '#f8f8f8' : '#a858e8'); aro(11, si ? '#f8d048' : '#401868'); R.pon(r, 'm-tele-chica', x, y, { centro: true, luz: si }); }   // tope: una tele sobre su base
      function paso(ahora) {
        if (!vivo) return;
        const dt = Math.min(.033, (ahora - ult) / 1000); ult = ahora; tt += dt; if (!ini.ok) { hud('Toca la pantalla para empezar'); dibujar(); requestAnimationFrame(paso); return; }
        t += dt; msgT = Math.max(0, msgT - dt);
        for (const k in luz) luz[k] -= dt; for (const b of bumpers) b.luz = (b.luz || 0) - dt;
        for (let i = 0; i < SUB; i++) fisica(dt / SUB);
        dibujar();
        hud(`${'●'.repeat(Math.max(0, bolas))}${'○'.repeat(PIN.BOLAS - Math.max(0, bolas))} · ${pts} pts · ×${mult}`);
        if (bolas <= 0) { parar(); terminar(pts, t); return; }
        requestAnimationFrame(paso);
      }
      function parar() {
        vivo = false; ini.quitar(); removeEventListener('keydown', kd); removeEventListener('keyup', ku);
      }
      requestAnimationFrame(a => { ult = a; paso(a); });
      return parar;
    },

    memorama(caja, hud, terminar) {
      caja.classList.add('retro');   // 24 dic 2026: ventana de Windows 95 (playroom.css → .m95) con sprites de playroom/img/retro
      const marco = document.createElement('div'); marco.className = 'm95'; marco.innerHTML = '<div class="m95-t"><span>MEMORAMA.EXE</span><i aria-hidden="true">×</i></div>'; caja.appendChild(marco);
      const red = document.createElement('div'); red.className = 'pr-memo'; marco.appendChild(red);
      const barra = document.createElement('div'); barra.className = 'pr-memo-t'; marco.appendChild(barra);
      const aviso = document.createElement('div'); aviso.className = 'm95-aviso'; aviso.innerHTML = '<div class="m95-t"><span>Lumi 98</span><i aria-hidden="true">×</i></div><p><img src="playroom/img/retro/lumi-cara.png" alt="">¿Encuentras los 6 pares antes de que se acabe el tiempo?</p><button type="button">Aceptar</button>'; marco.appendChild(aviso);
      aviso.querySelector('button').onclick = () => { aviso.remove(); FX.sonar('medalla'); red.querySelector('button')?.focus({ preventScroll: true }); };
      let ronda = 0, abiertas = [], ok = 0, pts = 0, vivo = true, reloj = 0, limite = 0, resta = 0, ini = performance.now(), corre = false;
      const pinta = () => { hud(`Ronda ${ronda} · ${ok}/6 · ${pts.toLocaleString('es-MX')} pts · ${Math.ceil(resta)} s`); barra.style.setProperty('--p', Math.max(0, resta / limite)); };
      function nueva() {
        ronda++; ok = 0; abiertas = []; limite = Math.max(MEMO.SEG_MIN, MEMO.SEG0 - MEMO.MENOS * (ronda - 1)); resta = limite; corre = false;
        red.innerHTML = '';
        [...ICONOS.keys(), ...ICONOS.keys()].sort(() => Math.random() - .5).forEach(i => {
          const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', 'Carta');
          b.innerHTML = ICONOS.get(i); b.dataset.i = i; red.appendChild(b);
          b.onclick = () => {
            if (!vivo || b.classList.contains('ver') || b.classList.contains('ok') || abiertas.length === 2) return;
            corre = true; b.classList.add('ver'); abiertas.push(b);
            if (abiertas.length < 2) return;
            const [a, c] = abiertas;
            if (a.dataset.i === c.dataset.i) {
              a.classList.replace('ver', 'ok'); c.classList.replace('ver', 'ok'); abiertas = []; ok++; pts += MEMO.PAREJA * ronda; pinta();
              if (ok === 6) { pts += Math.round(MEMO.BONO * resta); corre = false; setTimeout(() => vivo && nueva(), 600); }
            } else {
              a.classList.add('mal'); c.classList.add('mal');
              setTimeout(() => { a.classList.remove('ver', 'mal'); c.classList.remove('ver', 'mal'); abiertas = []; }, 650);
            }
          };
        });
        pinta();
      }
      let ult = performance.now();
      reloj = setInterval(() => {
        const ahora = performance.now(), dt = (ahora - ult) / 1000; ult = ahora;
        if (!vivo || !corre) return;
        resta -= dt; pinta();
        if (resta <= 0) { parar(); terminar(pts, (ahora - ini) / 1000); }
      }, 100);
      nueva();
      function parar() { vivo = false; clearInterval(reloj); }
      return parar;
    }
  });

  /* Cosas del cuarto de Lumi (1998): sprites de playroom/img/retro (24 dic 2026; antes eran dibujos en SVG). */
  const ICONOS = new Map(['cartucho', 'disquete', 'casete', 'tele', 'control', 'beeper'].map(n => [n, `<img src="playroom/img/retro/m-${n}.png" alt="${n}" draggable="false">`]));
})();
