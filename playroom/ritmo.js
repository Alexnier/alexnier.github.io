/* ALEXNIER · LUMI'S PLAYROOM · «Ritmo de la radio» (21 dic 2026; Alex: «revisa qué tan difícil es hacer como un Guitar Hero o un
   osu de teclas para Lumi con sus canciones» → «dale, a ver qué tal queda»). Juego de ritmo ORIGINAL de 4 carriles con las
   canciones de la Radio Lumi 77–98; no copia el aspecto de ningún juego (casetes que caen en la tele de Lumi, diseño Canal 404).
   Se carga DESPUÉS de playroom/flash.js y ANTES de playroom/playroom.js; se suma a window.PR_EXTRA como el juego «ritmo».

   Cómo se juega:
   · Primero el MENÚ dentro de la tele: eliges nivel (Fácil / Normal / Difícil, se recuerda en localStorage «ritmo-nivel») y
     canción. Cada canción enseña su género, año, BPM, cuántas notas tiene en ese nivel y TU mejor puntaje en este aparato
     (localStorage «ritmo-mejor-<n>-<nivel>»; los récords de la semana de todos siguen saliendo abajo, por juego).
   · Los casetes caen por 4 carriles. Teclas: las que elijas en «Tus teclas» (por defecto D F J K); en el celular, toca el carril
     (la pantalla se parte en 4). Puedes tocar varios a la vez (acordes en Difícil).
   · TUS TECLAS (21 dic 2026; Alex: «una sección para poder cambiar de teclas, o varias combinaciones»), en el menú:
     - Combinaciones listas (COMBOS): D F J K · A S K L · A S D F · ← ↓ ↑ → · 1 2 3 4. Un clic y quedan puestas.
     - A tu gusto: toca el cuadro de un carril y presiona la tecla nueva (letra, número, signo, Espacio, Enter o flecha). Esc o
       tocar otra vez el cuadro cancela. Si esa tecla ya era de otro carril, los dos carriles las intercambian.
     - Las flechas ← ↓ ↑ → funcionan siempre además de las elegidas, salvo que tú uses alguna flecha en tus teclas.
     - Se guardan en este navegador: localStorage «ritmo-teclas» (lista JSON de 4 teclas, de izquierda a derecha; es el único lugar
       y el que manda). Si falta o está mal, se usa COMBOS[0]. Los botones dibujados abajo en la partida enseñan tus teclas.
     - En pantallas táctiles sin ratón la sección se esconde (playroom.css). Para agregar combinaciones: COMBOS, aquí.
   · Calificación por lo lejos que quedas del golpe: PERFECTO ≤ RIT.PERFECTO s, BIEN ≤ RIT.BIEN s; si te pasas de RIT.FALLO s, o
     tocas tarde/temprano entre BIEN y FALLO, es FALLO. Tocar sin nota no cuenta (no castiga).
   · Puntos: PERFECTO RIT.PTS_PERFECTO y BIEN RIT.PTS_BIEN, por el multiplicador (sube 1 cada RIT.MULT_CADA notas seguidas,
     máx. ×RIT.MULT_MAX; un FALLO lo regresa a ×1). Canción sin fallos (FULL COMBO): +RIT.FC de los puntos.
   · SEÑAL (la vida): empieza en RIT.VIDA; FALLO resta RIT.VIDA_FALLO, BIEN suma RIT.VIDA_BIEN y PERFECTO RIT.VIDA_PERFECTO.
     En 0 se corta la señal y termina la partida (cuenta lo que llevabas). Si llegas al final, termina con la canción.
   · RETRASO DEL AUDIO (menú, − / +, de RIT.RETRASO_MIN a RIT.RETRASO_MAX ms, de 10 en 10; localStorage «ritmo-retraso», 0 por
     defecto): si las notas llegan antes que el sonido (audífonos Bluetooth, tele), súbelo. Además se suma solo la latencia que
     reporta el navegador (AudioContext.outputLatency).
   · La Radio Lumi flotante del sitio se pausa mientras suena la canción del juego y vuelve a sonar al salir del juego (si sonaba).
   · CARGA (21 dic 2026: en el Zen de Alex se quedaba «Sintonizando…»): la pantalla de carga dice el paso y el % de descarga. Plan A:
     bajar el .m4a y decodificarlo con Web Audio (reloj exacto). Si no termina en RIT.DECODIFICAR_MAX s o falla, plan B: tocarlo con
     <audio> como la radio (reloj por currentTime con interpolación) y lo recuerda en localStorage «ritmo-modo» = "radio" para no
     esperar otra vez en ese navegador (bórralo para volver a intentar el plan A). Cada paso tiene tope de RIT.CARGA_MAX s; si todo falla, regresa
     al menú con aviso.
   · Velocidad de caída por nivel: RIT.VEL (píxeles por segundo en el canvas de 360×480).
   Mapas: playroom/ritmo/canciones.json y NNN.json; los hace studio/ritmo_lumi.py desde el audio (ver su encabezado). El audio es
   el mismo de la radio (radio/canciones/*.m4a).
   Monedas y récords: igual que los demás (playroom.js → API/juego, clave «ritmo»; el bot valida con integrations/canal_fans.py →
   JUEGOS["ritmo"]: si cambias puntos aquí, cambia allá "pps").
   Opciones (aquí): RIT. */
(() => {
  const RIT = { PERFECTO: .045, BIEN: .1, FALLO: .14, PTS_PERFECTO: 300, PTS_BIEN: 100, MULT_CADA: 10, MULT_MAX: 4, FC: .1,
    CARGA_MAX: 20, DECODIFICAR_MAX: 8, VIDA: 100, VIDA_FALLO: 8, VIDA_BIEN: 1, VIDA_PERFECTO: 2, ESPERA: 2.2, RETRASO_MIN: -200, RETRASO_MAX: 400,
    VEL: { facil: 250, normal: 320, dificil: 390 } };
  const NIVELES = { facil: 'Fácil', normal: 'Normal', dificil: 'Difícil' };
  const FLECHAS = ['arrowleft', 'arrowdown', 'arrowup', 'arrowright'];
  const COMBOS = [['d', 'f', 'j', 'k'], ['a', 's', 'k', 'l'], ['a', 's', 'd', 'f'], FLECHAS, ['1', '2', '3', '4']];   // la primera es la de defecto
  const SIMBOLO = { arrowleft: '←', arrowdown: '↓', arrowup: '↑', arrowright: '→', ' ': 'ESP', enter: '↵' };
  const letra = k => SIMBOLO[k] || k.toUpperCase();
  const sirve = k => typeof k === 'string' && ([...k].length === 1 || k in SIMBOLO);
  const leerTeclas = () => {
    try { const t = JSON.parse(localStorage.getItem('ritmo-teclas')); if (Array.isArray(t) && t.length === 4 && t.every(sirve) && new Set(t).size === 4) return t; } catch (_) {}
    return [...COMBOS[0]];
  };
  const W = 360, H = 480, Z = 3, CAR = 70, X0 = (W - CAR * 4) / 2, LINEA = 412;
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const e = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const num = n => Math.round(n).toLocaleString('es-MX');
  const FRASES = { 25: '¡Eso! ¡Sigue así!', 50: '¡Sugoi! ¡50 seguidas!', 100: '¡¿100?! Me dejas sin palabras', 200: '¡Eres leyenda del cuarto!', 400: '¡Lumi no lo puede creer!' };

  function ritmo(caja, hud, terminar) {
    const C = { noche: css('--noche') || '#0D0716', tinta: css('--tinta') || '#12061F', marca: css('--marca') || '#9B4DE0',
      lav: css('--lavanda') || '#C46BFF', clara: css('--lav-clara') || '#E7C2FF', papel: css('--papel') || '#FFF3FC',
      rosa: css('--rec') || '#FF5A8A', oro: '#FFD27A', verde: '#7FE0B0', agua: '#5BD1C9' };
    const COLOR = [C.marca, C.lav, C.rosa, C.agua];
    let nivel = localStorage.getItem('ritmo-nivel') || 'normal', retraso = +localStorage.getItem('ritmo-retraso') || 0;
    let ctx = null, fuente = null, vivo = true, lista = [];
    let teclas = leerTeclas(), espera = -1;   // espera: carril que está esperando su tecla nueva (-1 = ninguno)
    // la Radio Lumi flotante del sitio (radio/radio.js) se calla mientras suena una canción del juego y regresa al salir
    const radio = window.RadioLumi && window.RadioLumi.au; let radioSonaba = false;
    const callarRadio = () => { if (radio && !radio.paused) { radioSonaba = true; radio.pause(); } };
    const quitar = [];
    const on = (el, ev, f, o) => { el.addEventListener(ev, f, o); quitar.push(() => el.removeEventListener(ev, f, o)); };

    /* ── menú ── */
    const menu = document.createElement('div'); menu.className = 'pr-ritmo'; caja.appendChild(menu);
    hud('Elige nivel y canción');
    function pintarMenu(aviso = '') {
      menu.innerHTML = `<div class="pr-ritmo-cab"><b>Ritmo de la radio</b><span>${teclas.map(k => e(letra(k))).join(' ')} · o toca los carriles</span></div>
        <div class="pr-ritmo-niv">${Object.entries(NIVELES).map(([k, v]) => `<button type="button" data-nivel="${k}" class="${k === nivel ? 'si' : ''}">${v}</button>`).join('')}</div>
        <div class="pr-ritmo-tec"><b>Tus teclas</b>
          <div class="combos">${COMBOS.map((c, i) => `<button type="button" data-combo="${i}" class="${c.join() === teclas.join() ? 'si' : ''}">${c.map(letra).join(' ')}</button>`).join('')}</div>
          <div class="carriles">${teclas.map((k, l) => `<button type="button" data-carril="${l}" class="${l === espera ? 'si' : ''}" aria-label="Cambiar la tecla del carril ${l + 1}">${l === espera ? '?' : e(letra(k))}</button>`).join('')}</div>
          <small aria-live="polite">${espera >= 0 ? `Presiona la tecla del carril ${espera + 1} (Esc cancela).` : 'O toca un cuadro para poner la tecla que quieras.'}</small></div>
        <div class="pr-ritmo-ret">Retraso del audio <button type="button" data-ret="-10">−</button><b>${retraso} ms</b><button type="button" data-ret="10">+</button>
          <small>Súbelo si el sonido llega tarde (Bluetooth).</small></div>
        ${aviso ? `<p class="pr-ritmo-aviso">${e(aviso)}</p>` : ''}
        <ol class="pr-ritmo-lista">${lista.map(c => { const m = +localStorage.getItem(`ritmo-mejor-${c.n}-${nivel}`) || 0;
          return `<li><button type="button" data-n="${c.n}"><span class="t">${e(c.titulo)}</span><span class="en">${e(c.en)}</span>
            <span class="d">${e(c.genero)} · ${c.anio} · ${Math.round(c.bpm)} BPM · ${c.niveles[nivel]} notas</span>
            <span class="m">${m ? 'Tu mejor: ' + num(m) : '¡Estrénala!'}</span></button></li>`; }).join('')}</ol>`;
    }
    const ponerTeclas = t => { teclas = t; localStorage.setItem('ritmo-teclas', JSON.stringify(t)); };
    on(window, 'keydown', ev => {   // tecla nueva para el carril que espera
      if (espera < 0) return;
      const k = ev.key.toLowerCase();
      if (k !== 'escape' && !sirve(k)) return;
      ev.preventDefault(); ev.stopPropagation();
      if (k !== 'escape') { const t = [...teclas], otro = t.indexOf(k); if (otro >= 0) t[otro] = t[espera]; t[espera] = k; ponerTeclas(t); }
      espera = -1; pintarMenu();
    }, true);
    on(menu, 'click', ev => {
      const b = ev.target.closest('button'); if (!b) return;
      if (b.dataset.carril) { espera = espera === +b.dataset.carril ? -1 : +b.dataset.carril; pintarMenu(); return; }
      espera = -1;
      if (b.dataset.combo) { ponerTeclas([...COMBOS[+b.dataset.combo]]); pintarMenu(); return; }
      if (b.dataset.nivel) { nivel = b.dataset.nivel; localStorage.setItem('ritmo-nivel', nivel); pintarMenu(); }
      else if (b.dataset.ret) { retraso = Math.max(RIT.RETRASO_MIN, Math.min(RIT.RETRASO_MAX, retraso + +b.dataset.ret)); localStorage.setItem('ritmo-retraso', retraso); pintarMenu(); }
      else if (b.dataset.n) empezar(lista.find(c => c.n === +b.dataset.n));
    });
    fetch('playroom/ritmo/canciones.json', { cache: 'no-store' }).then(r => r.json()).then(j => { lista = j.canciones || []; if (vivo) pintarMenu(); })
      .catch(() => { menu.innerHTML = '<p class="pr-ritmo-aviso">No cargó la lista de canciones. Intenta otra vez.</p>'; });

    /* ── partida ── */
    async function empezar(c) {
      // el AudioContext se crea en el mismo toque (el navegador no deja sonar sin un toque)
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      const au = new Audio(); au.preload = 'auto';   // plan B (el mismo método de la radio), creado en el toque
      const carga = txt => { if (vivo) menu.innerHTML = `<div class="pr-ritmo-carga"><b>Sintonizando…</b><span>${e(c.titulo)}</span><small>${e(c.en)}</small><small>${e(txt)}</small></div>`; };
      carga('Bajando la canción…'); hud('Cargando la canción…');
      const tiempo = (p, s, msg) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error(msg)), s * 1000))]);
      let mapa, buf = null;
      try { mapa = await tiempo(fetch(c.mapa).then(r => { if (!r.ok) throw new Error('mapa'); return r.json(); }), RIT.CARGA_MAX, 'mapa'); }
      catch (_) { if (vivo) pintarMenu('No se pudo cargar el mapa de esa canción. Prueba otra.'); return; }
      // plan A: bajar (con porcentaje) y decodificar con Web Audio: el reloj más exacto (se salta si este navegador ya falló antes)
      if (localStorage.getItem('ritmo-modo') !== 'radio') try {
        const r = await fetch(c.archivo); if (!r.ok) throw new Error('audio');
        const total = +r.headers.get('Content-Length') || 0, lector = r.body.getReader(), partes = []; let n = 0;
        for (;;) { const { done, value } = await tiempo(lector.read(), RIT.CARGA_MAX, 'descarga'); if (done) break;
          partes.push(value); n += value.length; if (total) carga(`Bajando la canción… ${Math.round(n / total * 100)} %`); }
        const datos = new Uint8Array(n); let k = 0; for (const x of partes) { datos.set(x, k); k += x.length; }
        carga('Preparando el sonido…');
        buf = await tiempo(ctx.decodeAudioData(datos.buffer), RIT.DECODIFICAR_MAX, 'decodificar');
      } catch (err) { buf = null; if (err && err.message === 'decodificar') localStorage.setItem('ritmo-modo', 'radio'); }
      // plan B: si el navegador no decodificó (o tardó), se toca con <audio> como la radio
      if (!buf) {
        carga('Usando el modo de la radio…');
        try {
          au.src = c.archivo;
          await tiempo(new Promise((si, no) => { au.addEventListener('canplaythrough', si, { once: true }); au.addEventListener('error', no, { once: true }); au.load(); }), RIT.CARGA_MAX, 'audio');
        } catch (_) { if (vivo) pintarMenu('Tu navegador no pudo cargar esa canción. Prueba otra o abre la página en Chrome.'); return; }
      }
      if (!vivo) return;
      menu.remove();
      callarRadio();
      jugar(c, mapa, buf, au);
    }

    // el reloj de la canción: Web Audio (buf) o <audio> (au) con interpolación entre sus actualizaciones
    function reloj(buf, au) {
      if (buf) {
        fuente = ctx.createBufferSource(); fuente.buffer = buf;
        const gan = ctx.createGain(); fuente.connect(gan).connect(ctx.destination);
        const inicio = ctx.currentTime + RIT.ESPERA; fuente.start(inicio);
        return { dur: buf.duration, ahora: () => ctx.currentTime - inicio - retraso / 1000 - (ctx.outputLatency || 0),
          callar: () => { try { gan.gain.setTargetAtTime(0, ctx.currentTime, .15); fuente.stop(ctx.currentTime + .6); } catch (_) {} } };
      }
      fuente = { stop: () => au.pause() };
      const t0 = performance.now() + RIT.ESPERA * 1000; let sono = false, base = 0, baseT = 0;
      return { dur: au.duration || Infinity,
        ahora: () => {
          const now = performance.now();
          if (!sono) { if (now < t0) return (now - t0) / 1000 - retraso / 1000; sono = true; au.currentTime = 0; au.play().catch(() => {}); baseT = now; }
          if (au.currentTime !== base) { base = au.currentTime; baseT = now; }
          return (au.paused ? base : base + (now - baseT) / 1000) - retraso / 1000;
        },
        callar: () => au.pause() };
    }

    function jugar(c, mapa, buf, au) {
      const cv = document.createElement('canvas'); cv.width = W * Z; cv.height = H * Z; caja.appendChild(cv);
      const g = cv.getContext('2d'); g.scale(Z, Z);
      const notas = (mapa.notas[nivel] || []).map(([t, l]) => ({ t, l, ok: 0 }));   // ok: 0 pendiente, 1 tocada, -1 fallada
      const R = reloj(buf, au), vel = RIT.VEL[nivel], beat = 60 / mapa.bpm, fin = Math.min(mapa.seg, R.dur);
      let pts = 0, combo = 0, maxCombo = 0, vida = RIT.VIDA, perf = 0, bien = 0, fallo = 0, juicio = null, frase = null, terminado = false;
      const apretado = [0, 0, 0, 0], brillo = [0, 0, 0, 0], chispas = [];
      const ahora = R.ahora;
      const mult = () => Math.min(RIT.MULT_MAX, 1 + Math.floor(combo / RIT.MULT_CADA));
      let sig = 0;   // primera nota aún no resuelta (las notas vienen en orden)

      function calificar(n, tipo) {
        n.ok = tipo === 'fallo' ? -1 : 1;
        if (tipo === 'fallo') { fallo++; combo = 0; vida -= RIT.VIDA_FALLO; }
        else {
          combo++; maxCombo = Math.max(maxCombo, combo);
          if (tipo === 'perfecto') { perf++; pts += RIT.PTS_PERFECTO * mult(); vida += RIT.VIDA_PERFECTO; }
          else { bien++; pts += RIT.PTS_BIEN * mult(); vida += RIT.VIDA_BIEN; }
          for (let i = 0; i < 7; i++) chispas.push({ x: X0 + n.l * CAR + CAR / 2, y: LINEA, vx: (Math.random() - .5) * 220, vy: -60 - Math.random() * 200, v: 1, c: tipo === 'perfecto' ? C.oro : C.clara });
          if (FRASES[combo]) frase = { t: 0, txt: FRASES[combo] };
        }
        vida = Math.max(0, Math.min(RIT.VIDA, vida));
        juicio = { tipo, t: 0, l: n.l };
      }
      function tocar(l) {
        if (terminado) return;
        apretado[l] = 1; brillo[l] = 1;
        const t = ahora(); let mejor = null;
        for (let i = sig; i < notas.length && notas[i].t <= t + RIT.FALLO; i++) {
          const n = notas[i];
          if (n.ok || n.l !== l || Math.abs(n.t - t) > RIT.FALLO) continue;
          if (!mejor || Math.abs(n.t - t) < Math.abs(mejor.t - t)) mejor = n;
        }
        if (!mejor) return;
        const d = Math.abs(mejor.t - t);
        calificar(mejor, d <= RIT.PERFECTO ? 'perfecto' : d <= RIT.BIEN ? 'bien' : 'fallo');
      }
      const mano = teclas.some(k => FLECHAS.includes(k)) ? [teclas] : [teclas, FLECHAS];   // las flechas también valen si no las usas tú
      const cual = ev => { const k = ev.key.toLowerCase(); for (const t of mano) if (t.includes(k)) return t.indexOf(k); return -1; };
      // al terminar, o si escribes en un campo (tu nombre) o usas Ctrl/Alt/Meta, las teclas vuelven a ser normales
      const kd = ev => { if (terminado || ev.ctrlKey || ev.altKey || ev.metaKey || ev.target.closest?.('input,textarea')) return;
        const l = cual(ev); if (l < 0) return; ev.preventDefault(); if (!ev.repeat) tocar(l); };
      const ku = ev => { const l = cual(ev); if (l >= 0) apretado[l] = 0; };
      const dedos = new Map();
      const carril = ev => { const r = cv.getBoundingClientRect(); return Math.max(0, Math.min(3, Math.floor(((ev.clientX - r.left) / r.width * W - X0) / CAR))); };
      const pd = ev => { ev.preventDefault(); const l = carril(ev); dedos.set(ev.pointerId, l); tocar(l); };
      const pu = ev => { const l = dedos.get(ev.pointerId); if (l !== undefined) { apretado[l] = 0; dedos.delete(ev.pointerId); } };
      on(window, 'keydown', kd); on(window, 'keyup', ku);
      on(cv, 'pointerdown', pd); on(window, 'pointerup', pu); on(window, 'pointercancel', pu);

      function casete(x, y, col, a = 1) {
        g.globalAlpha = a;
        g.fillStyle = C.tinta; g.fillRect(x - 27 + 3, y - 9 + 3, 54, 18);            // sombra dura (cel)
        g.fillStyle = col; g.fillRect(x - 27, y - 9, 54, 18); g.strokeStyle = C.tinta; g.lineWidth = 2.5; g.strokeRect(x - 27, y - 9, 54, 18);
        g.fillStyle = C.papel; g.fillRect(x - 18, y - 5, 36, 6);
        g.fillStyle = C.tinta; g.beginPath(); g.arc(x - 9, y - 2, 2.2, 0, 7); g.arc(x + 9, y - 2, 2.2, 0, 7); g.fill();
        g.globalAlpha = 1;
      }
      function texto(t, x, y, tam, color, al = 'center') {
        g.font = `400 ${tam}px Anton,Impact,sans-serif`; g.textAlign = al; g.lineJoin = 'round';
        g.lineWidth = Math.max(3, tam / 6); g.strokeStyle = C.tinta; g.strokeText(t, x, y); g.fillStyle = color; g.fillText(t, x, y);
      }
      function dibujar(t, dt) {
        g.fillStyle = C.noche; g.fillRect(0, 0, W, H);
        g.font = '900 78px "Zen Kaku Gothic New",sans-serif'; g.fillStyle = 'rgba(196,107,255,.07)'; g.textAlign = 'center'; g.fillText('リズム', W / 2, 250);
        // pulso del tiempo en la línea
        const fase = t > 0 ? ((t - mapa.fase) / beat) % 1 : 1, pulso = Math.max(0, 1 - Math.abs(fase < .5 ? fase : fase - 1) * 6);
        for (let l = 0; l < 4; l++) {
          const x = X0 + l * CAR;
          g.fillStyle = l % 2 ? 'rgba(46,22,80,.55)' : 'rgba(36,18,63,.55)'; g.fillRect(x, 0, CAR, H);
          if (brillo[l] > 0) { const gr = g.createLinearGradient(0, LINEA, 0, LINEA - 220); gr.addColorStop(0, COLOR[l] + '88'); gr.addColorStop(1, COLOR[l] + '00');
            g.globalAlpha = brillo[l]; g.fillStyle = gr; g.fillRect(x, LINEA - 220, CAR, 220); g.globalAlpha = 1; }
          g.fillStyle = 'rgba(155,77,224,.35)'; g.fillRect(x, 0, 1, H);
        }
        g.fillStyle = 'rgba(155,77,224,.35)'; g.fillRect(X0 + CAR * 4, 0, 1, H);
        // línea de golpe y botones
        g.fillStyle = `rgba(231,194,255,${.35 + pulso * .5})`; g.fillRect(X0, LINEA - 1, CAR * 4, 3);
        for (let l = 0; l < 4; l++) {
          const x = X0 + l * CAR + CAR / 2, a = apretado[l];
          g.fillStyle = C.tinta; g.fillRect(x - 28 + 3, LINEA + 14 + 3, 56, 40);
          g.fillStyle = a ? COLOR[l] : '#2E1650'; g.fillRect(x - 28, LINEA + 14 + (a ? 2 : 0), 56, 40);
          g.strokeStyle = a ? C.papel : COLOR[l]; g.lineWidth = 3; g.strokeRect(x - 28, LINEA + 14 + (a ? 2 : 0), 56, 40);
          texto(letra(teclas[l]), x, LINEA + 44 + (a ? 2 : 0), 20, a ? C.papel : C.clara);
        }
        // casetes
        for (let i = sig; i < notas.length; i++) {
          const n = notas[i], y = LINEA - (n.t - t) * vel;
          if (y < -20) break;
          if (n.ok === 1) continue;
          casete(X0 + n.l * CAR + CAR / 2, y, n.ok === -1 ? '#4a3a66' : COLOR[n.l], n.ok === -1 ? .5 : 1);
        }
        for (const p of chispas) { g.fillStyle = p.c; g.globalAlpha = Math.max(0, p.v); g.fillRect(p.x - 2, p.y - 2, 4, 4); } g.globalAlpha = 1;
        // combo y juicio
        if (combo >= 5) { g.globalAlpha = .9; texto(String(combo), W / 2, 150, 46, C.clara); texto(`COMBO ×${mult()}`, W / 2, 172, 15, C.oro); g.globalAlpha = 1; }
        if (juicio && juicio.t < .5) {
          const s = 1 + Math.max(0, .15 - juicio.t) * 2, col = { perfecto: C.oro, bien: C.clara, fallo: C.rosa }[juicio.tipo];
          g.save(); g.translate(W / 2, 300); g.scale(s, s); g.globalAlpha = Math.min(1, (.5 - juicio.t) * 4);
          texto({ perfecto: '¡PERFECTO!', bien: 'BIEN', fallo: 'FALLO' }[juicio.tipo], 0, 0, 30, col); g.restore(); g.globalAlpha = 1;
        }
        if (frase && frase.t < 2.2) {
          g.globalAlpha = Math.min(1, (2.2 - frase.t) * 2, frase.t * 6);
          g.fillStyle = C.tinta; g.fillRect(W / 2 - 132 + 4, 196 + 4, 264, 34); g.fillStyle = C.papel; g.fillRect(W / 2 - 132, 196, 264, 34);
          g.strokeStyle = C.tinta; g.lineWidth = 3; g.strokeRect(W / 2 - 132, 196, 264, 34);
          g.font = '700 12px "Space Mono",monospace'; g.textAlign = 'center'; g.fillStyle = C.tinta; g.fillText('LUMI: ' + frase.txt, W / 2, 218); g.globalAlpha = 1;
        }
        // señal (vida) y avance de la canción
        g.fillStyle = C.tinta; g.fillRect(0, 0, W, 26);
        g.font = '700 9px "Space Mono",monospace'; g.textAlign = 'left'; g.fillStyle = C.clara; g.fillText('SEÑAL', 8, 17);
        g.fillStyle = '#3a2a55'; g.fillRect(50, 8, 150, 11);
        g.fillStyle = vida > 50 ? C.verde : vida > 25 ? C.oro : C.rosa; g.fillRect(50, 8, 150 * vida / RIT.VIDA, 11);
        g.textAlign = 'right'; g.fillStyle = C.oro; g.font = '400 15px Anton,Impact,sans-serif'; g.fillText(num(pts), W - 8, 19);
        g.fillStyle = C.marca; g.fillRect(0, 26, W * Math.max(0, Math.min(1, t / fin)), 3);
        if (t < 0) { texto(Math.ceil(-t) > 0 ? String(Math.ceil(-t)) : '', W / 2, 270, 64, C.papel); texto(c.titulo, W / 2, 320, 18, C.clara); }
      }
      function acabar(corte) {
        if (terminado) return; terminado = true;
        R.callar();
        const total = perf + bien + fallo, fc = !corte && fallo === 0 && total > 0 && total === notas.length;
        if (fc) pts = Math.round(pts * (1 + RIT.FC));
        const prec = total ? Math.round((perf + bien * .5) / total * 100) : 0;
        const clave = `ritmo-mejor-${c.n}-${nivel}`; if (pts > (+localStorage.getItem(clave) || 0)) localStorage.setItem(clave, pts);
        g.fillStyle = 'rgba(18,6,31,.78)'; g.fillRect(0, 0, W, H);
        // arriba, porque la tarjeta de puntos del Playroom (#pr-fin) tapa el centro
        texto(corte ? '¡SE CORTÓ LA SEÑAL!' : fc ? '¡FULL COMBO!' : '¡CANCIÓN COMPLETA!', W / 2, 62, 28, corte ? C.rosa : C.oro);
        g.font = '700 12px "Space Mono",monospace'; g.textAlign = 'center'; g.fillStyle = C.papel;
        [`${NIVELES[nivel]} · ${c.en || c.titulo}`, `Perfecto ${perf} · Bien ${bien} · Fallo ${fallo}`, `Combo máximo ${maxCombo} · Precisión ${prec}%`]
          .forEach((x, i) => g.fillText(x, W / 2, 86 + i * 18));
        hud(`${num(pts)} pts · ${NIVELES[nivel]} · precisión ${prec}%`);
        terminar(pts, Math.max(0, Math.min(ahora(), fin)));
      }
      {
        let ult = 0;
        const f = a => {
          if (!vivo || terminado) return;
          const dt = ult ? Math.min(.05, (a - ult) / 1000) : 0; ult = a;
          const t = ahora();
          callarRadio();
          while (sig < notas.length && notas[sig].ok) sig++;
          for (let i = sig; i < notas.length && notas[i].t < t - RIT.FALLO; i++) if (!notas[i].ok) calificar(notas[i], 'fallo');
          for (let l = 0; l < 4; l++) if (!apretado[l]) brillo[l] = Math.max(0, brillo[l] - dt * 5);
          chispas.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 500 * dt; p.v -= dt * 2.2; });
          for (let i = chispas.length - 1; i >= 0; i--) if (chispas[i].v <= 0) chispas.splice(i, 1);
          if (juicio) juicio.t += dt; if (frase) frase.t += dt;
          hud(`${num(pts)} pts · combo ${combo} · ×${mult()} · ${NIVELES[nivel]}`);
          dibujar(t, dt);
          if (vida <= 0) return acabar(true);
          if (t > fin - .3 || (sig >= notas.length && t > (notas.at(-1)?.t || 0) + 2.5)) return acabar(false);
          requestAnimationFrame(f);
        };
        requestAnimationFrame(f);
      }
    }

    return () => {
      vivo = false; quitar.forEach(f => f());
      try { fuente && fuente.stop(); } catch (_) {}
      try { ctx && ctx.close(); } catch (_) {}
      if (radioSonaba && radio) radio.play().catch(() => {});
    };
  }

  window.PR_EXTRA = Object.assign(window.PR_EXTRA || {}, { ritmo });
})();
