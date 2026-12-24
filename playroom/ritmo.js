/* ALEXNIER · LUMI'S PLAYROOM · «Ritmo de la radio» (21 dic 2026; Alex: «revisa qué tan difícil es hacer como un Guitar Hero o un
   osu de teclas para Lumi con sus canciones» → «dale, a ver qué tal queda»). Juego de ritmo ORIGINAL de 4 carriles con las
   canciones de la Radio Lumi 77–98; no copia el aspecto de ningún juego (casetes que caen en la tele de Lumi, diseño Canal 404).
   Se carga DESPUÉS de playroom/flash.js y ANTES de playroom/playroom.js; se suma a window.PR_EXTRA como el juego «ritmo».

   Cómo se juega:
   · Primero el MENÚ dentro de la tele: eliges nivel (Fácil / Normal / Difícil, se recuerda en localStorage «ritmo-nivel») y
     canción. Cada canción enseña su género, año, BPM, cuántas notas tiene en ese nivel y TU mejor puntaje en este aparato
     (localStorage «ritmo-mejor-<n>-<nivel>»; los récords del mes de todos siguen saliendo abajo, por juego).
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
   · 24 dic 2026 (Alex: «métele más canciones y mejora la experiencia»): las 200 canciones de la radio, y además:
     - BUSCAR por nombre, filtro (nuevas, sin jugar, mis mejores, por género), 🎲 al azar y ♪ para oír un pedazo antes de jugar
       (RIT.OIR_DESDE s, dura RIT.OIR_SEG). «Nueva» = entró hace menos de RIT.NUEVA_DIAS (campo «desde»; no las primeras del 21 dic).
     - PAUSA: botón ❚❚, Esc o P (si P no es una de tus teclas), y sola si cambias de pestaña. Al seguir hay cuenta de 3.
     - AJUSTES (plegable): teclas, velocidad de caída (VELOCIDADES; localStorage «ritmo-vel»), retraso, CALIBRAR (tocas al ritmo de
       CAL.GOLPES clics y pone el retraso solo) y PRÁCTICA (localStorage «ritmo-practica»: la señal no se corta, pero esa partida no
       da puntos, monedas ni carta).
     - Al calificar dice TEMPRANO / TARDE; al terminar, calificación S A B C D (NOTAS, por precisión; se guarda la mejor en
       localStorage «ritmo-nota-<n>-<nivel>»), «Repetir esta canción» y, si siempre tocas igual de tarde o temprano, un botón que lo corrige.
     - CARTA ESPECIAL «Reina del ritmo»: terminar cualquier canción en Difícil sin que se corte la señal, con la cuenta vinculada. Aquí
       solo se avisa (tercer dato de terminar()); la da el bot una vez por fan (canal_fans.py → RITMO_CARTA).
     - En canciones cuyo tempo se mueve, el mapa trae «tiempos» y la línea pulsa con ellos.
   Mapas: playroom/ritmo/canciones.json y NNN.json; los hace studio/ritmo_lumi.py desde el audio (ver su encabezado). El audio es
   el mismo de la radio (radio/canciones/*.m4a).
   Monedas y récords: igual que los demás (playroom.js → API/juego, clave «ritmo»; el bot valida con integrations/canal_fans.py →
   JUEGOS["ritmo"]: si cambias puntos aquí, cambia allá "pps").
   Opciones (aquí): RIT. */
(() => {
  const RIT = { PERFECTO: .045, BIEN: .1, FALLO: .14, PTS_PERFECTO: 300, PTS_BIEN: 100, MULT_CADA: 10, MULT_MAX: 4, FC: .1,
    CARGA_MAX: 20, DECODIFICAR_MAX: 8, VIDA: 100, VIDA_FALLO: 8, VIDA_BIEN: 1, VIDA_PERFECTO: 2, ESPERA: 2.2, RETRASO_MIN: -200, RETRASO_MAX: 400, OIR_DESDE: 45, OIR_SEG: 15, NUEVA_DIAS: 14,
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
  const VELOCIDADES = { '0.8': 'Lenta', '1': 'Normal', '1.25': 'Rápida', '1.5': 'Turbo' };
  const CAL = { GOLPES: 12, CADA: .6 };
  const NOTAS = [[95, 'S'], [88, 'A'], [78, 'B'], [65, 'C'], [0, 'D']];   // precisión mínima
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
    let vel = VELOCIDADES[localStorage.getItem('ritmo-vel')] ? +localStorage.getItem('ritmo-vel') : 1, practica = localStorage.getItem('ritmo-practica') === '1';
    let buscar = '', filtro = '', ajustes = false, muestra = null, muestraN = 0, muestraT = 0, cal = null;
    const repite = window.PR_RITMO_REPITE; window.PR_RITMO_REPITE = 0;
    if (repite) try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (_) {}   // en el mismo toque de «Repetir»
    const guardar = (k, v) => { try { localStorage.setItem(k, v); } catch (_) {} };
    const callarRadio = () => { if (radio && !radio.paused) { radioSonaba = true; radio.pause(); } };
    const quitar = [];
    const on = (el, ev, f, o) => { el.addEventListener(ev, f, o); quitar.push(() => el.removeEventListener(ev, f, o)); };

    /* ── menú ── */
    caja.classList.add('retro'); const menu = document.createElement('div'); menu.className = 'pr-ritmo'; caja.appendChild(menu);
    hud('Elige nivel y canción');
    const plano = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const nueva = c => c.desde > '2026-12-21' && Date.now() - Date.parse(c.desde) < RIT.NUEVA_DIAS * 864e5;
    const mejor = c => +localStorage.getItem(`ritmo-mejor-${c.n}-${nivel}`) || 0;
    const visibles = () => {
      const q = plano(buscar).trim();
      const xs = lista.filter(c => (!q || plano(`${c.titulo} ${c.en} ${c.genero} ${c.anio}`).includes(q))
        && (!filtro || (filtro === '+nuevas' ? nueva(c) : filtro === '+sin' ? !mejor(c) : filtro === '+mias' ? mejor(c) : c.genero === filtro)));
      return filtro === '+mias' ? xs.sort((a, b) => mejor(b) - mejor(a)) : xs;
    };
    function pintarLista() {
      const xs = visibles(), ol = menu.querySelector('.pr-ritmo-lista'); if (!ol) return;
      menu.querySelector('.pr-ritmo-cuantas').textContent = xs.length === 1 ? '1 canción' : `${xs.length} canciones`;
      ol.innerHTML = xs.map(c => { const m = mejor(c), nt = localStorage.getItem(`ritmo-nota-${c.n}-${nivel}`) || '';
        return `<li><button type="button" class="jugar" data-n="${c.n}"><span class="t">${e(c.titulo)}</span><span class="en">${e(c.en)}${nueva(c) ? ' <i>Nueva</i>' : ''}</span>
            <span class="d">${e(c.genero)} · ${c.anio} · ${Math.round(c.bpm)} BPM · ${c.niveles[nivel]} notas</span>
            <span class="m">${m ? 'Tu mejor: ' + num(m) + (nt ? ' · ' + e(nt) : '') : '¡Estrénala!'}</span></button>
          <button type="button" class="oir ${c.n === muestraN ? 'si' : ''}" data-oir="${c.n}" aria-label="${c.n === muestraN ? 'Parar' : 'Oír un pedazo de'} ${e(c.en || c.titulo)}">${c.n === muestraN ? '■' : '♪'}</button></li>`; }).join('')
        || '<li class="nada">Ninguna canción con eso. Prueba otra palabra.</li>';
    }
    function pintarMenu(aviso = '') {
      const generos = [...new Set(lista.map(c => c.genero))].sort((a, b) => a.localeCompare(b, 'es'));
      const op = (v, t) => `<option value="${e(v)}"${v === filtro ? ' selected' : ''}>${e(t)}</option>`;
      menu.innerHTML = `<div class="pr-ritmo-cab"><b>Ritmo de la radio</b><span class="tec">${teclas.map(k => e(letra(k))).join(' ')} · Esc = pausa</span><span class="dedo">Toca los 4 carriles · ❚❚ = pausa</span></div>
        <div class="pr-ritmo-niv">${Object.entries(NIVELES).map(([k, v]) => `<button type="button" data-nivel="${k}" class="${k === nivel ? 'si' : ''}">${v}</button>`).join('')}</div>
        ${aviso ? `<p class="pr-ritmo-aviso" role="status">${e(aviso)}</p>` : ''}
        ${nivel === 'dificil' ? `<p class="pr-ritmo-premio"><img src="cartas/img/chica/lumi-ritmo.webp" alt="" width="52" height="73"><span><b>Carta especial</b>Termina una canción en Difícil sin que se corte la señal y es tuya.${practica ? ' <b>Apaga la práctica para ganarla.</b>' : ''}</span></p>` : ''}
        <details class="pr-ritmo-aj"${ajustes ? ' open' : ''}><summary>⚙ Ajustes${practica ? ' · práctica' : ''}</summary>
          <div class="pr-ritmo-tec"><b>Tus teclas</b>
            <div class="combos">${COMBOS.map((c, i) => `<button type="button" data-combo="${i}" class="${c.join() === teclas.join() ? 'si' : ''}">${c.map(letra).join(' ')}</button>`).join('')}</div>
            <div class="carriles">${teclas.map((k, l) => `<button type="button" data-carril="${l}" class="${l === espera ? 'si' : ''}" aria-label="Cambiar la tecla del carril ${l + 1}">${l === espera ? '?' : e(letra(k))}</button>`).join('')}</div>
            <small aria-live="polite">${espera >= 0 ? `Presiona la tecla del carril ${espera + 1} (Esc cancela).` : 'O toca un cuadro para poner la tecla que quieras.'}</small></div>
          <div class="pr-ritmo-op"><b>Velocidad</b>${Object.entries(VELOCIDADES).map(([k, v]) => `<button type="button" data-vel="${k}" class="${+k === vel ? 'si' : ''}">${v}</button>`).join('')}</div>
          <div class="pr-ritmo-ret">Retraso del audio <button type="button" data-ret="-10" aria-label="Menos retraso">−</button><b>${retraso} ms</b><button type="button" data-ret="10" aria-label="Más retraso">+</button>
            <button type="button" data-cal="1">Calibrar</button><small>¿Usas Bluetooth o sientes que no cuadra? Calibra: tocas al ritmo y se ajusta solo.</small></div>
          <div class="pr-ritmo-op"><b>Práctica</b><button type="button" data-practica="1" class="${practica ? 'si' : ''}" aria-pressed="${practica}">${practica ? 'Prendida' : 'Apagada'}</button><small>La señal no se corta, pero no da puntos ni monedas.</small></div>
        </details>
        <div class="pr-ritmo-busca"><input type="search" placeholder="Buscar canción" aria-label="Buscar canción" value="${e(buscar)}" autocomplete="off">
          <select aria-label="Qué canciones ver">${op('', 'Todas')}${op('+nuevas', '✨ Nuevas')}${op('+sin', 'Sin jugar')}${op('+mias', 'Mis mejores')}<optgroup label="Género">${generos.map(g => op(g, g)).join('')}</optgroup></select>
          <button type="button" data-azar="1">🎲 Al azar</button></div>
        <p class="pr-ritmo-cuantas" aria-live="polite"></p><ol class="pr-ritmo-lista"></ol>`;
      menu.querySelector('details').ontoggle = ev => { ajustes = ev.target.open; };
      pintarLista();
    }
    on(menu, 'input', ev => { if (ev.target.type === 'search') { buscar = ev.target.value; pintarLista(); } });
    on(menu, 'change', ev => { if (ev.target.tagName === 'SELECT') { filtro = ev.target.value; pintarLista(); } });
    /* ── oír un pedazo antes de jugar ── */
    function callarMuestra() { clearTimeout(muestraT); if (muestra) { muestra.pause(); muestra.removeAttribute('src'); muestra.load(); muestra = null; } muestraN = 0; }
    function oir(n) {
      const otra = n !== muestraN, c = lista.find(x => x.n === n); callarMuestra();
      if (otra && c) {
        callarRadio(); muestraN = n; const au = muestra = new Audio(c.archivo + '#t=' + RIT.OIR_DESDE);
        const listo = () => { if (au.currentTime < RIT.OIR_DESDE - 1) try { au.currentTime = RIT.OIR_DESDE; } catch (_) {} };
        au.addEventListener('loadedmetadata', listo, { once: true });
        au.addEventListener('playing', () => { if (muestra === au) muestraT = setTimeout(() => { callarMuestra(); pintarLista(); }, RIT.OIR_SEG * 1000); }, { once: true });
        au.play().catch(() => { if (muestra === au) { callarMuestra(); pintarLista(); } });
      }
      pintarLista();
    }
    /* ── calibrar: clics parejos; la mediana de lo que te tardas es el retraso ── */
    function calibrar() {
      callarMuestra(); callarRadio();
      const ac = new (window.AudioContext || window.webkitAudioContext)(), t0 = ac.currentTime + 1, golpes = [];
      for (let i = 0; i < CAL.GOLPES; i++) { const o = ac.createOscillator(), g = ac.createGain(), t = t0 + i * CAL.CADA; o.frequency.value = i % 4 ? 880 : 1320;
        g.gain.setValueAtTime(.25, t); g.gain.exponentialRampToValueAtTime(.001, t + .06); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .08); }
      const salir = txt => { clearTimeout(cal.fin); cal = null; ac.close().catch(() => {}); ajustes = true; if (vivo) pintarMenu(txt); };
      cal = { tocar() { const t = ac.currentTime - (ac.outputLatency || 0) - t0, i = Math.round(t / CAL.CADA); if (i < 0 || i >= CAL.GOLPES) return;
          golpes.push(t - i * CAL.CADA); const c = menu.querySelector('.cuenta'); if (c) c.textContent = `${golpes.length} de ${CAL.GOLPES}`; },
        salir, fin: setTimeout(() => {
          const xs = golpes.sort((a, b) => a - b); if (xs.length < 6) return salir('Faltaron toques. Inténtalo otra vez.');
          const m = xs[xs.length >> 1], disp = xs.map(x => Math.abs(x - m)).sort((a, b) => a - b)[xs.length >> 1];
          if (disp > .07) return salir('Los toques salieron muy disparejos. Inténtalo otra vez.');
          retraso = Math.max(RIT.RETRASO_MIN, Math.min(RIT.RETRASO_MAX, Math.round(m * 100) * 10)); guardar('ritmo-retraso', retraso); salir(`¡Listo! Tu retraso quedó en ${retraso} ms.`);
        }, (1 + CAL.GOLPES * CAL.CADA + .3) * 1000) };
      menu.innerHTML = `<div class="pr-ritmo-carga"><b>Calibrar</b><span>Toca con cada «tic»</span><button type="button" class="golpe" data-golpe="1">¡Aquí!</button><small>o usa cualquier tecla (Esc cancela)</small><small class="cuenta">0 de ${CAL.GOLPES}</small></div>`;
    }
    on(menu, 'pointerdown', ev => { if (cal && ev.target.closest('.golpe')) { ev.preventDefault(); cal.tocar(); } });
    on(window, 'keydown', ev => { if (!cal || ev.repeat) return; ev.preventDefault(); ev.stopPropagation(); ev.key === 'Escape' ? cal.salir('') : cal.tocar(); }, true);
    const ponerTeclas = t => { teclas = t; guardar('ritmo-teclas', JSON.stringify(t)); };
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
      if (b.dataset.golpe) return;
      if (b.dataset.oir) { oir(+b.dataset.oir); return; }
      if (b.dataset.cal) { calibrar(); return; }
      if (b.dataset.vel) { vel = +b.dataset.vel; guardar('ritmo-vel', b.dataset.vel); pintarMenu(); return; }
      if (b.dataset.practica) { practica = !practica; guardar('ritmo-practica', practica ? '1' : ''); pintarMenu(); return; }
      if (b.dataset.azar) { const xs = visibles(); if (xs.length) empezar(xs[Math.floor(Math.random() * xs.length)]); return; }
      if (b.dataset.combo) { ponerTeclas([...COMBOS[+b.dataset.combo]]); pintarMenu(); return; }
      if (b.dataset.nivel) { nivel = b.dataset.nivel; localStorage.setItem('ritmo-nivel', nivel); pintarMenu(); }
      else if (b.dataset.ret) { retraso = Math.max(RIT.RETRASO_MIN, Math.min(RIT.RETRASO_MAX, retraso + +b.dataset.ret)); localStorage.setItem('ritmo-retraso', retraso); pintarMenu(); }
      else if (b.dataset.n) empezar(lista.find(c => c.n === +b.dataset.n));
    });
    fetch('playroom/ritmo/canciones.json', { cache: 'no-store' }).then(r => r.json()).then(j => { lista = j.canciones || []; if (!vivo) return; const c = repite && lista.find(x => x.n === repite); c ? empezar(c) : pintarMenu(); })
      .catch(() => { menu.innerHTML = '<p class="pr-ritmo-aviso">No cargó la lista de canciones. Intenta otra vez.</p>'; });

    /* ── partida ── */
    async function empezar(c) {
      // el AudioContext se crea en el mismo toque (el navegador no deja sonar sin un toque)
      callarMuestra(); callarRadio();
      ctx = ctx && ctx.state !== 'closed' ? ctx : new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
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
        return { dur: buf.duration, pausar: () => ctx.suspend().catch(() => {}), seguir: () => ctx.resume().catch(() => {}), ahora: () => ctx.currentTime - inicio - retraso / 1000 - (ctx.outputLatency || 0),
          callar: () => { try { gan.gain.setTargetAtTime(0, ctx.currentTime, .15); fuente.stop(ctx.currentTime + .6); } catch (_) {} } };
      }
      fuente = { stop: () => au.pause() };
      let t0 = performance.now() + RIT.ESPERA * 1000, parado = 0, sono = false, base = 0, baseT = 0;
      return { dur: au.duration || Infinity,
        pausar: () => { parado = performance.now(); if (sono) { base = au.currentTime; au.pause(); } },
        seguir: () => { const now = performance.now(); if (!sono) t0 += now - parado; parado = 0; baseT = now; if (sono) au.play().catch(() => {}); },
        ahora: () => {
          const now = parado || performance.now();
          if (!sono) { if (now < t0) return (now - t0) / 1000 - retraso / 1000; sono = true; au.currentTime = 0; au.play().catch(() => {}); baseT = now; }
          if (au.currentTime !== base) { base = au.currentTime; baseT = now; }
          return (au.paused ? base : base + (now - baseT) / 1000) - retraso / 1000;
        },
        callar: () => au.pause() };
    }

    function jugar(c, mapa, buf, au) {
      const cv = document.createElement('canvas'); cv.width = W * Z; cv.height = H * Z; caja.appendChild(cv);
      const g = cv.getContext('2d'), V = PR_RETRO, { r, fin: pasar } = V.pantalla(cv, g), k = V.K; let tt = 0; ['f-estudio', 'lumi-cara'].forEach(V.sprite);   // 24 dic 2026: dibujado con retro.js (Super Nintendo)
      const notas = (mapa.notas[nivel] || []).map(([t, l]) => ({ t, l, ok: 0 }));   // ok: 0 pendiente, 1 tocada, -1 fallada
      const R = reloj(buf, au), cae = RIT.VEL[nivel] * vel, tiempos = mapa.tiempos || null, beat = 60 / mapa.bpm, fin = Math.min(mapa.seg, R.dur);
      let pts = 0, combo = 0, maxCombo = 0, vida = RIT.VIDA, perf = 0, bien = 0, fallo = 0, juicio = null, frase = null, terminado = false;
      const apretado = [0, 0, 0, 0], brillo = [0, 0, 0, 0], chispas = [];
      const ahora = R.ahora;
      const mult = () => Math.min(RIT.MULT_MAX, 1 + Math.floor(combo / RIT.MULT_CADA));
      const difs = []; let itiempo = 0;   // difs: cuánto antes (−) o después (+) tocaste cada nota
      let pausa = false, cuenta = 0;       // cuenta: hora en que termina el 3-2-1 al seguir
      const pausar = () => { if (terminado) return; cuenta = 0; if (!pausa) { pausa = true; R.pausar(); } bp.textContent = '▶'; };
      const seguir = () => { if (pausa && !cuenta) { cuenta = performance.now() + 3000; bp.textContent = '❚❚'; } };
      const bp = document.createElement('button'); bp.type = 'button'; bp.className = 'pr-ritmo-pausa'; bp.textContent = '❚❚'; bp.setAttribute('aria-label', 'Pausa');
      caja.appendChild(bp); on(bp, 'click', () => { bp.blur(); pausa && !cuenta ? seguir() : pausar(); });
      on(document, 'visibilitychange', () => { if (document.hidden) pausar(); });
      let sig = 0;   // primera nota aún no resuelta (las notas vienen en orden)

      function calificar(n, tipo, dif = 0) {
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
        juicio = { tipo, t: 0, l: n.l, lado: tipo === 'perfecto' || !dif ? '' : dif < 0 ? 'TEMPRANO' : 'TARDE' };
      }
      function tocar(l) {
        if (terminado || pausa) return;
        apretado[l] = 1; brillo[l] = 1;
        const t = ahora(); let mejor = null;
        for (let i = sig; i < notas.length && notas[i].t <= t + RIT.FALLO; i++) {
          const n = notas[i];
          if (n.ok || n.l !== l || Math.abs(n.t - t) > RIT.FALLO) continue;
          if (!mejor || Math.abs(n.t - t) < Math.abs(mejor.t - t)) mejor = n;
        }
        if (!mejor) return;
        const d = Math.abs(mejor.t - t); difs.push(t - mejor.t);
        calificar(mejor, d <= RIT.PERFECTO ? 'perfecto' : d <= RIT.BIEN ? 'bien' : 'fallo', t - mejor.t);
      }
      const mano = teclas.some(k => FLECHAS.includes(k)) ? [teclas] : [teclas, FLECHAS];   // las flechas también valen si no las usas tú
      const cual = ev => { const k = ev.key.toLowerCase(); for (const t of mano) if (t.includes(k)) return t.indexOf(k); return -1; };
      // al terminar, o si escribes en un campo (tu nombre) o usas Ctrl/Alt/Meta, las teclas vuelven a ser normales
      const kd = ev => { if (terminado || ev.ctrlKey || ev.altKey || ev.metaKey || ev.target.closest?.('input,textarea')) return;
        const l = cual(ev);
        if (ev.key === 'Escape' || (l < 0 && ev.key.toLowerCase() === 'p')) { ev.preventDefault(); if (!ev.repeat) pausa && !cuenta ? seguir() : pausar(); return; }
        if (l < 0) return; ev.preventDefault(); if (!ev.repeat) tocar(l); };
      const ku = ev => { const l = cual(ev); if (l >= 0) apretado[l] = 0; };
      const dedos = new Map();
      const carril = ev => { const r = cv.getBoundingClientRect(); return Math.max(0, Math.min(3, Math.floor(((ev.clientX - r.left) / r.width * W - X0) / CAR))); };
      const pd = ev => { ev.preventDefault(); if (pausa) { seguir(); return; } const l = carril(ev); dedos.set(ev.pointerId, l); tocar(l); };
      const pu = ev => { const l = dedos.get(ev.pointerId); if (l !== undefined) { apretado[l] = 0; dedos.delete(ev.pointerId); } };
      on(window, 'keydown', kd); on(window, 'keyup', ku);
      on(cv, 'pointerdown', pd); on(window, 'pointerup', pu); on(window, 'pointercancel', pu);

      // cada carril: cara, luz, sombra
      const TONO = [['#9048d0', '#d8a8f8', '#482078'], ['#d068f8', '#f8d0f8', '#7030a0'], ['#f85080', '#f8b8c8', '#981840'], ['#48c8c0', '#c0f8f0', '#187078']];
      function casete(l, y, roto) {
        const x = Math.round((X0 + l * CAR + CAR / 2) * k) - 18, Y = Math.round(y * k) - 6, [c, h, o] = roto ? ['#584870', '#786890', '#302040'] : TONO[l];
        V.dado(r, x + 2, Y + 3, 36, 12, '#000000'); V.caja(r, x, Y, 36, 13, '#180830'); V.caja(r, x + 1, Y + 1, 34, 11, o); V.caja(r, x + 1, Y + 1, 33, 10, h); V.caja(r, x + 2, Y + 2, 32, 9, c); V.caja(r, x + 7, Y + 3, 22, 6, roto ? '#a090b0' : '#f8f8e8'); V.caja(r, x + 7, Y + 3, 22, 1, o);
        const g2 = Math.floor(tt * 8) % 2; for (const q of [11, 21]) { V.caja(r, x + q, Y + 4, 4, 4, '#180830'); V.caja(r, x + q + 1 + g2, Y + 5 + g2, 1, 1, '#f8f8f8'); } V.caja(r, x + 12, Y + 10, 12, 1, o);
      }
      const texto = (t, x, y, tam, col, al = 'center') => V.T(r, t, x * k, y * k, { col, al, e: tam >= 40 ? 3 : tam >= 26 ? 2 : 1 });
      function dibujar(t, dt) {
        tt += dt; V.fondo(r, 'f-estudio');
        // pulso del tiempo en la línea
        if (tiempos) while (itiempo < tiempos.length - 2 && tiempos[itiempo + 1] <= t) itiempo++;
        const fase = t <= 0 ? 1 : tiempos ? Math.max(0, Math.min(1, (t - tiempos[itiempo]) / (tiempos[itiempo + 1] - tiempos[itiempo]))) : ((t - mapa.fase) / beat) % 1, pulso = Math.max(0, 1 - Math.abs(fase < .5 ? fase : fase - 1) * 6);
        const LX = Math.round(X0 * k), LW = Math.round(CAR * 4 * k), LY = Math.round(LINEA * k); r.fillStyle = 'rgba(16,4,40,.86)'; r.fillRect(LX, 0, LW, 320);
        for (let l = 0; l < 4; l++) {
          const x = Math.round((X0 + l * CAR) * k), w = Math.round((X0 + (l + 1) * CAR) * k) - x, [c, h, o] = TONO[l]; if (l % 2) V.dado(r, x, 0, w, 320, '#280850');
          for (let j = 0; j < 8; j++) V.caja(r, x + (w >> 1), ((j * 48 + tt * 40) % 384) - 40, 1, 14, '#482078');
          if (brillo[l] > 0) { V.dado(r, x + 1, LY - Math.round(130 * brillo[l]), w - 1, Math.round(130 * brillo[l]), o); V.dado(r, x + 5, LY - Math.round(70 * brillo[l]), w - 9, Math.round(70 * brillo[l]), c); }
          V.caja(r, x, 0, 1, 320, '#8038c0');
        }
        V.caja(r, LX + LW, 0, 1, 320, '#8038c0'); V.caja(r, LX - 3, 0, 3, 320, '#180830'); V.caja(r, LX - 2, 0, 1, 320, '#d8a8f8'); V.caja(r, LX + LW + 1, 0, 3, 320, '#180830'); V.caja(r, LX + LW + 2, 0, 1, 320, '#d8a8f8');
        V.caja(r, LX, LY - 2, LW, 4, '#180830'); V.caja(r, LX, LY - 1, LW, 2, pulso > .35 ? '#f8f8f8' : '#d8a8f8');
        for (let l = 0; l < 4; l++) {   // botones de consola
          const x = Math.round((X0 + l * CAR + CAR / 2) * k) - 18, a = apretado[l] ? 3 : 0, y = LY + 10 + a, [c, h, o] = TONO[l]; V.caja(r, x - 1, LY + 9, 38, 31, '#180830'); V.caja(r, x, y, 36, 29 - a, o); V.caja(r, x, y, 36, 24, h); V.caja(r, x + 1, y + 1, 34, 22, a ? '#f8f8f8' : c); V.dado(r, x + 1, y + 16, 34, 7, a ? h : o); V.T(r, letra(teclas[l]), x + 18, y + 16, { al: 'center', col: a ? '#401080' : '#f8f8f8', borde: a ? null : '#180830' });
        }
        for (let i = sig; i < notas.length; i++) { const n = notas[i], y = LINEA - (n.t - t) * cae; if (y < -20) break; if (n.ok !== 1) casete(n.l, y, n.ok === -1); }
        for (const p of chispas) V.caja(r, p.x * k - 1, p.y * k - 1, p.v > .5 ? 3 : 2, p.v > .5 ? 3 : 2, p.v > .7 ? '#f8f8f8' : p.c);
        // combo y juicio
        if (combo >= 5) { V.T(r, String(combo), 120, 100, { al: 'center', e: 3, grad: combo >= 50 ? V.GR.oro : V.GR.lila }); V.T(r, `COMBO ×${mult()}`, 120, 115, { al: 'center', col: '#f8d048' }); }
        if (juicio && juicio.t < .5) { const y = 204 - (juicio.t < .06 ? 3 : 0); V.T(r, { perfecto: '¡PERFECTO!', bien: 'BIEN', fallo: 'FALLO' }[juicio.tipo], 120, y, { al: 'center', e: 2, grad: { perfecto: V.GR.oro, bien: V.GR.agua, fallo: V.GR.rosa }[juicio.tipo] }); if (juicio.lado) V.T(r, juicio.lado, 120, y + 15, { al: 'center' }); }
        if (frase && frase.t < 2.2) { V.caja(r, 14, 126, 212, 34, '#f8f8f8'); V.caja(r, 15, 127, 210, 32, '#180830'); V.caja(r, 16, 128, 208, 30, '#382070'); V.caja(r, 18, 130, 38, 26, '#a858e8'); V.pon(r, 'lumi-cara', 37, 156); const ps = frase.txt.split(' '), m = Math.ceil(ps.length / 2), n = frase.txt.length > 20 ? [ps.slice(0, m).join(' '), ps.slice(m).join(' ')] : [frase.txt]; n.forEach((q, i) => V.T(r, q, 62, (n.length > 1 ? 140 : 147) + i * 13, { borde: null })); }   // globo de diálogo de RPG
        // señal (vida) y avance de la canción
        V.caja(r, 0, 0, 240, 20, '#180830'); V.T(r, practica ? 'PRÁCT' : 'SEÑAL', 4, 14, { col: '#d8a8f8' }); V.caja(r, 53, 4, 92, 11, '#f8f8f8'); V.caja(r, 54, 5, 90, 9, '#401048');
        for (let i = 0; i < 15; i++) if (i < vida / RIT.VIDA * 15) { const c = vida > 50 ? ['#a0f8b8', '#40c878'] : vida > 25 ? ['#f8f098', '#f8c030'] : ['#f8a8b0', '#f85070']; V.caja(r, 55 + i * 6, 6, 5, 3, c[0]); V.caja(r, 55 + i * 6, 9, 5, 4, c[1]); }
        V.T(r, String(Math.round(pts)).padStart(6, '0'), 236, 14, { al: 'right', col: '#f8d048' }); V.caja(r, 0, 20, 240, 3, '#401868'); V.caja(r, 0, 20, 240 * Math.max(0, Math.min(1, t / fin)), 2, '#f85070');
        if (t < 0) { if (Math.ceil(-t) > 0) V.T(r, String(Math.ceil(-t)), 120, 180, { al: 'center', e: 4, grad: V.GR.oro }); V.T(r, c.titulo, 120, 212, { al: 'center' }); }
      }
      function acabar(corte) {
        if (terminado) return; terminado = true;
        R.callar();
        const total = perf + bien + fallo, fc = !corte && fallo === 0 && total > 0 && total === notas.length;
        if (fc) pts = Math.round(pts * (1 + RIT.FC));
        const prec = total ? Math.round((perf + bien * .5) / total * 100) : 0;
        const nota = corte ? '' : NOTAS.find(x => prec >= x[0])[1], completa = !corte && !practica;
        if (!practica) {
          const clave = `ritmo-mejor-${c.n}-${nivel}`; if (pts > (+localStorage.getItem(clave) || 0)) guardar(clave, pts);
          const kn = `ritmo-nota-${c.n}-${nivel}`, orden = 'DCBAS'; if (nota && orden.indexOf(nota) > orden.indexOf(localStorage.getItem(kn) || '?')) guardar(kn, nota);
        }
        bp.remove();
        dibujar(Math.min(ahora(), fin), 0); for (let i = 0; i < 2; i++) V.dado(r, 0, 0, 240, 320, '#180830'); V.caja(r, 0, 218, 240, 102, '#180830'); V.caja(r, 0, 218, 240, 1, '#d8a8f8');
        // abajo, porque la tarjeta de puntos del Playroom (#pr-fin) tapa el centro
        V.rotulo(r, corte ? 'SE CORTÓ LA SEÑAL' : fc ? '¡FULL COMBO!' : '¡COMPLETA!', 250, corte ? V.GR.rosa : V.GR.oro, 2);
        const cx = nota ? 134 : 120, corto = x => x.length > 25 ? x.slice(0, 24) + '…' : x;
        [corto(`${NIVELES[nivel]} · ${c.en || c.titulo}`), `Perf ${perf} · Bien ${bien} · Fallo ${fallo}`, `Combo ${maxCombo} · Precisión ${prec}%`].forEach((x, i) => V.T(r, x, cx, 270 + i * 15, { al: 'center', col: i ? '#d8a8f8' : '#f8f8f8' }));
        if (nota) V.T(r, nota, 24, 304, { al: 'center', e: 3, grad: nota === 'S' ? V.GR.oro : nota === 'D' ? V.GR.rosa : V.GR.lila }); pasar();
        hud(`${num(pts)} pts · ${NIVELES[nivel]} · precisión ${prec}%`);
        const seg = Math.max(0, Math.min(ahora(), fin));
        if (practica) {   // sin puntos ni monedas: solo la tarjeta
          document.getElementById('pr-fin').hidden = false; document.getElementById('pr-fin-t').textContent = 'Práctica';
          document.getElementById('pr-fin-p').textContent = `Precisión ${prec}%. Apaga la práctica en Ajustes para ganar puntos y monedas.`;
        } else terminar(pts, seg, { cancion: c.n, nivel, completa });
        extras();
        setTimeout(limpiar, 900);   // después de que baja la música
      }
      function extras() {   // botones en la tarjeta final (playroom.js los quita con .pr-extra al abrir otra partida)
        const otra = document.getElementById('pr-otra'); if (!otra) return;
        const boton = (txt, f) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'boton chico pr-extra pr-ritmo-otra'; b.textContent = txt; b.onclick = () => f(b); otra.before(b); };
        const xs = [...difs].sort((a, b) => a - b), m = xs.length >= 40 ? Math.round(xs[xs.length >> 1] * 100) * 10 : 0;
        if (Math.abs(m) >= 20) boton(`Tocas ${Math.abs(m)} ms ${m > 0 ? 'tarde' : 'temprano'}: corregir`, b => {
          retraso = Math.max(RIT.RETRASO_MIN, Math.min(RIT.RETRASO_MAX, retraso + m)); guardar('ritmo-retraso', retraso); b.disabled = true; b.textContent = `Retraso: ${retraso} ms ✓`; });
        boton('🔁 Repetir esta canción', () => { window.PR_RITMO_REPITE = c.n; otra.click(); });
      }
      {
        let ult = 0;
        const f = a => {
          if (!vivo || terminado) return;
          if (pausa) {
            if (cuenta && performance.now() >= cuenta) { pausa = false; cuenta = 0; ult = 0; R.seguir(); requestAnimationFrame(f); return; }
            dibujar(ahora(), 0); V.dado(r, 0, 23, 240, 297, '#180830');
            if (cuenta) V.T(r, String(Math.ceil((cuenta - performance.now()) / 1000)), 120, 176, { al: 'center', e: 4, grad: V.GR.oro });
            else { V.T(r, 'PAUSA', 120, 160, { al: 'center', e: 3, grad: V.GR.oro }); V.T(r, 'TOCA PARA SEGUIR', 120, 180, { al: 'center' }); } pasar();
            requestAnimationFrame(f); return;
          }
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
          dibujar(t, dt); pasar();
          if (vida <= 0 && !practica) return acabar(true);
          if (t > fin - .3 || (sig >= notas.length && t > (notas.at(-1)?.t || 0) + 2.5)) return acabar(false);
          requestAnimationFrame(f);
        };
        requestAnimationFrame(f);
      }
    }

    function limpiar() {
      if (!vivo) return;
      vivo = false; if (cal) { clearTimeout(cal.fin); cal = null; } callarMuestra(); quitar.forEach(f => f());
      try { fuente && fuente.stop(); } catch (_) {}
      try { ctx && ctx.close(); } catch (_) {}
      if (radioSonaba && radio) radio.play().catch(() => {});
    }
    return limpiar;
  }

  window.PR_EXTRA = Object.assign(window.PR_EXTRA || {}, { ritmo });
})();
