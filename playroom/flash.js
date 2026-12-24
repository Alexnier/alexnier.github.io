/* 24 dic 2026: se dibujan con retro.js (estilo Super Nintendo / Windows 95; Alex: «una estética más como juego de los 90»). Empiezan con pantalla de título.
   Las reglas y los puntos son los de siempre. */
/* ALEXNIER · LUMI'S PLAYROOM · juegos «de la época Flash» (12 dic 2026; Alex: «haz los 3» y «que no tengan límite de tiempo hasta
   que pierdas, para que luchen por el highscore»). Juegos ORIGINALES por género, con el mundo de Lumi (su compu de 1998); no son
   copias de ningún juego. Se cargan ANTES de playroom/playroom.js, que los suma a sus JUEGOS (window.PR_EXTRA). Cada uno dibuja en
   un canvas 360×480 (a ×3 para que se vea nítido), llama hud(texto) en cada cuadro y terminar(puntos, segundos) al perder.
   Todos se ponen más difíciles con el tiempo, sin tope: la partida dura lo que aguantes.
   · paquete «Paquete de datos»: un solo botón. Mantén presionado (clic, toque, Espacio o ↑) y el paquete sube; suelta y baja. Vas
     por la línea telefónica: el cable se angosta y aparece estática. Empieza cuando presionas por primera vez. 1 punto cada 10 px; cada bit (0/1) da PAQ.BIT. Chocar = fin.
   · popups «Revienta los pop-ups»: salen ventanas en la pantalla de Lumi. Ciérralas en su ✕ (POP.CERRAR × combo; el combo sube
     cada 5 seguidas, máx. ×5). Si tocas la ventana fuera del ✕ se abre otra (y se rompe el combo). La «ANTIVIRUS 98» dorada las
     revienta todas en cadena (POP.CADENA cada una). Con POP.MAX abiertas a la vez, la compu truena: fin.
   · defensa «Defiende el cuarto»: las Amenazas de la red vienen hacia la PC de Lumi. Jala hacia atrás desde cualquier parte (como
     resortera), apunta y suelta para lanzar disquetes con curva. Bicho DEF.PTS.bicho, gusano (rápido), spam (vuela), troyano
     (3 golpes). La PC aguanta DEF.VIDA golpes. Oleadas sin fin.
   Monedas y récords: igual que los demás (playroom.js → API/juego; el bot valida con integrations/canal_fans.py → JUEGOS["paquete"],
   ["popups"], ["defensa"]: si cambias puntos aquí, cambia allá "pps").
   Opciones (aquí): PAQ, POP, DEF. */
(() => {
  const PAQ = { BIT: 25, VEL0: 150, VEL_MAX: 390, HUECO0: 250, HUECO_MIN: 120 };
  const POP = { CERRAR: 10, CADENA: 15, MAX: 8, CADA0: 1.5, CADA_MIN: .38 };
  const DEF = { VIDA: 10, RECARGA: .32, PTS: { bicho: 10, gusano: 15, spam: 20, troyano: 40 } };
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const colores = () => ({ noche: css('--noche') || '#0D0716', tinta: css('--tinta') || '#12061F', marca: css('--marca') || '#9B4DE0',
    lav: css('--lavanda') || '#C46BFF', clara: css('--lav-clara') || '#E7C2FF', papel: css('--papel') || '#FFF3FC', rosa: css('--rec') || '#FF5A8A',
    oro: '#FFD27A', verde: '#7FE0B0' });
  const W = 360, H = 480, Z = 3;
  function lienzo(caja) {
    const cv = document.createElement('canvas'); cv.width = W * Z; cv.height = H * Z; caja.appendChild(cv);
    const g = cv.getContext('2d'); g.scale(Z, Z);
    const pos = ev => { const r = cv.getBoundingClientRect(); return [(ev.clientX - r.left) / r.width * W, (ev.clientY - r.top) / r.height * H]; };
    return { cv, g, pos };
  }
  // un bucle con dt acotado; «cuadro(dt)» devuelve false para parar
  function bucle(cuadro) {
    let vivo = true, ult = 0;
    const f = a => { if (!vivo) return; const dt = ult ? Math.min(.05, (a - ult) / 1000) : 0; ult = a; if (cuadro(dt) === false) { vivo = false; return; } requestAnimationFrame(f); };
    requestAnimationFrame(f);
    return () => { vivo = false; };
  }
  const texto = (g, t, x, y, tam, color, borde = '#12061F', al = 'center') => {
    g.font = `400 ${tam}px Anton,Impact,sans-serif`; g.textAlign = al; g.lineJoin = 'round';
    g.lineWidth = Math.max(3, tam / 6); g.strokeStyle = borde; g.strokeText(t, x, y); g.fillStyle = color; g.fillText(t, x, y);
  };

  window.PR_EXTRA = {
    /* ── Paquete de datos (un botón, cueva sin fin) ── */
    paquete(caja, hud, terminar) {
      const { cv, g } = lienzo(caja), R = PR_RETRO, { r, fin: pasar } = R.pantalla(cv, g), k = R.K, ini = R.inicio(cv), fx = R.flota(); let tt = 0; ['f-cable', 'heroe'].forEach(R.sprite);
      const PASO = 12, X = 90, RA = 8;
      let cols = [], centro = H / 2, hueco = PAQ.HUECO0, deriva = 0, y = H / 2, vy = 0, sube = false, t = 0, dist = 0, bits = 0, cosas = [], estela = [], prox = 1.2, fin = false, chispa = 0, empezo = false;
      for (let x = 0; x <= W + PASO; x += PASO) cols.push({ x, a: centro - hueco / 2, b: centro + hueco / 2 });
      const on = ev => { sube = true; empezo = true; ev.preventDefault?.(); }, off = () => { sube = false; };
      const kd = ev => { if ([' ', 'ArrowUp', 'w', 'W'].includes(ev.key)) { sube = true; empezo = true; ev.preventDefault(); } };
      const ku = ev => { if ([' ', 'ArrowUp', 'w', 'W'].includes(ev.key)) sube = false; };
      cv.addEventListener('pointerdown', on); addEventListener('pointerup', off); cv.addEventListener('pointercancel', off);
      addEventListener('keydown', kd); addEventListener('keyup', ku);
      const pts = () => Math.floor(dist / 10) + bits * PAQ.BIT;
      function nuevaCol(x) {
        deriva += (Math.random() - .5) * 26; deriva *= .9;
        centro = Math.max(hueco / 2 + 20, Math.min(H - hueco / 2 - 20, centro + deriva));
        return { x, a: centro - hueco / 2, b: centro + hueco / 2 };
      }
      const CERO = ['.####.', '##..##', '##..##', '##..##', '##..##', '.####.'], UNO = ['..##..', '.###..', '..##..', '..##..', '..##..', '.####.'];
      function pared(c, arriba) {   // tubería de metal morado: borde con luz, remaches y trama hacia adentro
        const x = Math.round(c.x * k), y0 = Math.round((arriba ? c.a : c.b) * k), n = Math.round((c.x + dist) / PASO), h = arriba ? y0 : 320 - y0; if (h <= 0) return; const q = (d, a, col) => R.caja(r, x, arriba ? y0 - d - a : y0 + d, 8, a, col);
        q(0, h, '#401078'); q(0, 1, '#180830'); q(1, 1, '#f0c8f8'); q(2, 3, '#b868f0'); q(5, 3, '#8038c0'); q(8, 1, '#180830'); R.dado(r, x, arriba ? Math.max(0, y0 - 18) : y0 + 9, 8, 9, '#6020a0');
        if (n % 4 === 0) { q(12, Math.max(0, h - 12), '#28084c'); q(3, 1, '#f8f8f8'); } if (n % 4 === 2) R.caja(r, x + 2, arriba ? y0 - 16 : y0 + 13, 3, 3, Math.floor(tt * 4 + n) % 5 ? '#208898' : '#80f8f0');
      }
      function dibujar() {
        const f = R.sprite('f-cable'); if (f.complete && f.naturalWidth) { const w = f.naturalWidth, o = -Math.round(dist * k * .3) % (w * 2); for (let i = 0; i < 4; i++) { const x = o + i * w; if (x > 240 || x < -w) continue; r.save(); if (i % 2) { r.translate(x + w, 0); r.scale(-1, 1); r.drawImage(f, 0, 0); } else r.drawImage(f, x, 0); r.restore(); } } else R.caja(r, 0, 0, 240, 320, '#180830');
        for (let i = 0; i < 14; i++) { const x = 250 - (dist * k * (.6 + i % 3 * .3) + i * 71) % 270; R.caja(r, x, 20 + i * 47 % 280, 8 + i % 3 * 5, 1, i % 2 ? '#6828a8' : '#208898'); }
        if (!ini.ok) { R.titulo(r, tt, 'PAQUETE', 'DE DATOS', R.GR.agua, R.GR.oro, () => { for (let i = 1; i < 7; i++) R.caja(r, 84 - i * 13, 186 + Math.sin(tt * 3 - i * .5) * 6, 9 - i, 3, i % 2 ? '#58d8d0' : '#d8a8f8'); R.pon(r, 'heroe-grande', 128, 186 + Math.sin(tt * 3) * 6, { centro: true }); [[42, 128, 0], [204, 142, 1], [206, 236, 0], [36, 246, 1]].forEach(([x, y, v], i) => bit(x, y + Math.round(Math.sin(tt * 4 + i) * 3), v)); }); pasar(); return; }
        for (const c of cols) { pared(c, true); pared(c, false); }
        for (const o of cosas) { const x = Math.round(o.x * k), y0 = Math.round(o.y * k);
          if (o.tipo === 'bit') bit(x, y0 + Math.round(Math.sin(tt * 5 + o.y) * 1), +o.v);
          else { const w = Math.round(o.w * k), h = Math.round(o.h * k), z = Math.floor(tt * 14); R.caja(r, x - w / 2 - 1, y0 - h / 2 - 1, w + 2, h + 2, '#180830'); for (let j = 0; j < h; j += 2) for (let i = 0; i < w; i += 2) R.caja(r, x - Math.round(w / 2) + i, y0 - Math.round(h / 2) + j, 2, 2, ['#f8f8f8', '#787890', '#f85070', '#301048', '#c0c0c8'][(i * 7 + j * 13 + z * 11 + (i * j >> 2)) % 5]); } }   // estática
        estela.forEach((p, i) => { if (i % 2) R.caja(r, p[0] * k - 2, p[1] * k - 1, i > 9 ? 4 : 2, i > 9 ? 3 : 2, i > 9 ? '#f8f8f8' : i > 5 ? '#58d8d0' : '#6828a8'); });
        if (fin && chispa > .4) R.boom(r, X * k, y * k, 1 - chispa, 1.5); else if (!fin) R.pon(r, 'heroe', X * k, y * k + (Math.floor(tt * 10) % 2 && sube ? -1 : 0), { centro: true, sy: sube && Math.floor(tt * 12) % 2 ? .9 : 1 });
        fx.paso(r, 1 / 60); R.T(r, String(pts()).padStart(6, '0'), 236, 15, { al: 'right' }); R.T(r, 'BITS ' + bits, 5, 15, { col: '#58d8d0' });
        if (!empezo && Math.floor(tt * 2.4) % 3) { R.T(r, 'MANTÉN PRESIONADO', 120, 112, { al: 'center', col: '#f8d048' }); R.T(r, 'Suelta para bajar', 120, 128, { al: 'center' }); }
        if (fin) R.perdio(r, 'SE CORTÓ', 'LA LÍNEA'); pasar();
      }
      function bit(x, y, v) { R.caja(r, x - 6, y - 7, 12, 14, '#180830'); R.caja(r, x - 7, y - 6, 14, 12, '#180830'); R.caja(r, x - 6, y - 6, 12, 12, v ? '#58d8d0' : '#f8d048'); R.caja(r, x - 6, y - 6, 12, 2, '#f8f8f8'); R.caja(r, x - 6, y + 4, 12, 2, v ? '#208898' : '#a05810'); R.dib(r, 'n' + v, v ? UNO : CERO, x, y); }
      const parar = bucle(dt => {
        tt += dt; if (!ini.ok) { hud('Toca la pantalla para empezar'); dibujar(); return; }
        if (fin) { chispa = Math.max(0, chispa - dt * 2); dibujar(); return chispa > 0; }
        if (!empezo) { y = H / 2 + Math.sin(performance.now() / 300) * 8; dibujar(); hud('Mantén presionado para empezar'); return; }
        t += dt;
        const vel = Math.min(PAQ.VEL_MAX, PAQ.VEL0 + 5 * t);
        hueco = Math.max(PAQ.HUECO_MIN, PAQ.HUECO0 - 1.6 * t);
        vy += (sube ? -950 : 680) * dt; vy = Math.max(-310, Math.min(360, vy)); y += vy * dt;
        const d = vel * dt; dist += d;
        for (const c of cols) c.x -= d; for (const o of cosas) o.x -= d;
        while (cols[0].x < -PASO) cols.shift();
        while (cols.at(-1).x < W + PASO) cols.push(nuevaCol(cols.at(-1).x + PASO));
        prox -= dt;
        if (prox <= 0) {
          const c = cols.at(-1), r = Math.random();
          if (t > 5 && r < Math.min(.55, .2 + t / 120)) cosas.push({ tipo: 'est', x: W + 30, y: c.a + 30 + Math.random() * (c.b - c.a - 60), w: 18, h: 30 + Math.random() * Math.min(60, 20 + t), });
          else cosas.push({ tipo: 'bit', v: Math.random() < .5 ? '0' : '1', x: W + 30, y: c.a + 25 + Math.random() * (c.b - c.a - 50) });
          prox = Math.max(.55, 1.4 - t / 90);
        }
        cosas = cosas.filter(o => {
          if (o.x < -40) return false;
          if (o.tipo === 'bit' && Math.hypot(o.x - X, o.y - y) < 20) { bits++; fx.mas(o.x * k, o.y * k - 8, PAQ.BIT); return false; }
          if (o.tipo === 'est' && Math.abs(o.x - X) < o.w / 2 + RA && Math.abs(o.y - y) < o.h / 2 + RA) fin = true;
          return true;
        });
        const c = cols.find(k => k.x >= X) || cols[0];
        if (y - RA < c.a || y + RA > c.b) fin = true;
        estela.push([X - 14, y]); if (estela.length > 14) estela.shift(); estela.forEach(p => { p[0] -= d; });
        hud(`${pts().toLocaleString('es-MX')} pts · ${bits} bits · ${Math.floor(t)} s`);
        if (fin) { chispa = 1; quitar(); terminar(pts(), t); }
        dibujar();
      });
      function quitar() { ini.quitar(); removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('pointerup', off); }
      return () => { parar(); quitar(); };
    },

    /* ── Revienta los pop-ups (clics, sin fin hasta que truena la compu) ── */
    popups(caja, hud, terminar) {
      const { cv, g, pos } = lienzo(caja), R = PR_RETRO, { r, fin: pasar } = R.pantalla(cv, g), k = R.K, ini = R.inicio(cv), fx = R.flota(); let tt = 0; ['f-escritorio', 'm-tele', 'cart-0', 'm-disquete', 'lumi-cara'].forEach(R.sprite);
      const FRASES = ['¡ERES EL VISITANTE 1,000,000!', 'DESCARGA MÁS RAM GRATIS', 'TU MÓDEM VA LENTO', '¿UN CURSOR ANIMADO?', 'MIDIS GRATIS AQUÍ',
        'INSTALA LA BARRA DE BÚSQUEDA', 'TIENES 1 MENSAJE NUEVO', 'GANASTE UN BEEPER', 'ÚNETE AL WEBRING', 'TU PC TIENE 99 ERRORES',
        'FONDOS DE PANTALLA 3D', 'CHAT DE ANIME 24/7', 'GUESTBOOK: ¡FIRMA!', 'ACTUALIZA TU PLUG-IN'];
      const COL = [[[40, 8, 104], [168, 88, 232]], [[120, 8, 56], [248, 96, 136]], [[0, 64, 88], [80, 200, 200]], [[0, 0, 128], [16, 132, 208]]];   // título de la ventana: oscuro → claro
      let vs = [], pts = 0, combo = 0, racha = 0, t = 0, prox = .4, fin = false, sacude = 0, cerradas = 0;
      const mult = () => Math.min(5, 1 + Math.floor(racha / 5));
      function abrir(dorada = false, cx, cy) {
        const w = 147 + Math.random() * 45, h = 93 + Math.random() * 18; if (cx != null) cx = Math.min(cx, W - w - 4);   // 24 dic 2026: un poco más anchas para que quepa la letra, y la ✕ nunca queda fuera
        vs.push({ x: cx ?? 8 + Math.random() * (W - w - 16), y: cy ?? 40 + Math.random() * (H - h - 70), w, h, dorada, f: FRASES[Math.floor(Math.random() * FRASES.length)],
          c: COL[Math.floor(Math.random() * COL.length)], t: 0, dx: t > 40 && Math.random() < .35 ? (Math.random() < .5 ? -1 : 1) * (20 + Math.random() * 30) : 0 });
      }
      function reventar(v, n) { fx.bum((v.x + v.w / 2) * k, (v.y + v.h / 2) * k, 1.4); fx.mas((v.x + v.w / 2) * k, (v.y + v.h / 2) * k, n); pts += n; cerradas++; }
      const pd = ev => {
        if (fin) return;
        const [x, y] = pos(ev);
        for (let i = vs.length - 1; i >= 0; i--) {
          const v = vs[i];
          if (x < v.x || x > v.x + v.w || y < v.y || y > v.y + v.h) continue;
          const enX = x > v.x + v.w - 24 && y < v.y + 20;
          if (v.dorada) {   // la dorada revienta todas en cadena
            vs.splice(i, 1); reventar(v, POP.CADENA * mult());
            vs.forEach((o, n) => setTimeout(() => { const k = vs.indexOf(o); if (k >= 0) { vs.splice(k, 1); reventar(o, POP.CADENA * mult()); } }, 70 * (n + 1)));
            racha += 3;
          } else if (enX) { vs.splice(i, 1); racha++; reventar(v, POP.CERRAR * mult()); }
          else { racha = 0; sacude = .25; abrir(false, Math.min(W - 150, v.x + 18), Math.min(H - 110, v.y + 18)); }
          return;
        }
      };
      cv.addEventListener('pointerdown', pd);
      function ventana(v) {
        const x = Math.round(v.x * k), y = Math.round(v.y * k), w = Math.round(v.w * k), h = Math.round(v.h * k), a = Math.min(1, v.t * 7);
        if (a < 1) { const q = Math.round(w * a / 2), z = Math.round(h * a / 2), cx = x + (w >> 1), cy = y + (h >> 1); for (const [i, j, m, n] of [[cx - q, cy - z, q * 2, 1], [cx - q, cy + z, q * 2, 1], [cx - q, cy - z, 1, z * 2], [cx + q, cy - z, 1, z * 2]]) R.dado(r, i, j, m + 1, n + 1, '#000000'); return; }   // el marco punteado de Windows al abrir
        R.dado(r, x + 3, y + 3, w, h, '#000000'); R.bisel(r, x, y, w, h, false, v.dorada ? '#f8e088' : '#c0c0c0'); R.barra95(r, x + 3, y + 3, w - 6, v.dorada ? 'antivirus' : 'aviso.exe', true, true, v.dorada ? [[160, 88, 16], [248, 208, 72]] : v.c);
        const pal = (v.dorada ? '¡ANTIVIRUS 98! TÓCAME' : v.f).split(' '), ls = []; let l = '';
        for (const p of pal) { const n = l ? l + ' ' + p : p; if (R.ancho(n) > w - 8 && l) { ls.push(l); l = p; } else l = n; } ls.push(l);
        const n = Math.min(3, ls.length), boton = h - 17 - n * 11 > 17, y0 = y + 27 + (boton ? Math.floor((h - 34 - n * 11) / 2) : Math.floor((h - 20 - n * 11) / 2)); r.save(); r.beginPath(); r.rect(x + 3, y + 16, w - 6, h - 19); r.clip(); ls.slice(0, 3).forEach((q, i) => R.T(r, q, x + w / 2, y0 + i * 11, { al: 'center', col: '#000000', borde: null })); r.restore();
        if (boton) { R.bisel(r, x + (w >> 1) - 30, y + h - 18, 60, 14, false, v.dorada ? '#f8e088' : '#c0c0c0'); R.T(r, 'Aceptar', x + w / 2, y + h - 7, { al: 'center', col: '#000000', borde: null }); }
      }
      function escritorio(memo) {   // iconos y barra de tareas de Windows 95
        R.fondo(r, 'f-escritorio'); [['m-tele', 'Mi PC'], ['m-disquete', 'Fotos'], ['cart-0', 'Juegos']].forEach(([n, q], i) => { R.pon(r, n, 24, 38 + i * 52); R.T(r, q, 24, 50 + i * 52, { al: 'center' }); });
        if (!memo) return; R.caja(r, 0, 299, 240, 21, '#c0c0c0'); R.caja(r, 0, 299, 240, 1, '#ffffff'); R.bisel(r, 2, 301, 65, 17); [['#f85070', 0, 0], ['#58c878', 5, 0], ['#5878f8', 0, 5], ['#f8d048', 5, 5]].forEach(([c, i, j]) => R.caja(r, 6 + i, 305 + j, 4, 4, c)); R.T(r, 'Inicio', 18, 313, { col: '#000000', borde: null });
        R.T(r, 'RAM', 70, 313, { col: '#000000', borde: null }); R.bisel(r, 101, 302, POP.MAX * 12 + 5, 15, true, '#ffffff'); for (let i = 0; i < Math.min(POP.MAX, vs.length); i++) R.caja(r, 104 + i * 12, 305, 10, 9, vs.length > 5 ? '#e02040' : vs.length > 3 ? '#e89018' : '#5020a0');
        R.bisel(r, 205, 302, 33, 15, true, '#c0c0c0'); R.T(r, '×' + mult(), 221, 313, { al: 'center', col: '#a01848', borde: null });
      }
      function dibujar() {
        if (!ini.ok) { escritorio(false); R.dado(r, 0, 0, 240, 320, '#180830'); const d = Math.round(Math.sin(tt * 2) * 1.5); R.rotulo(r, 'REVIENTA', 44 + d, R.GR.rosa); R.rotulo(r, 'LOS POP-UPS', 82 + d, R.GR.oro);
          [[12, 112, 0], [104, 122, 1], [30, 232, 2], [116, 224, 3]].forEach(([x, y, i]) => ventana({ x: x / k, y: (y + Math.round(Math.sin(tt * 2 + i) * 2)) / k, w: 172, h: 100, f: FRASES[[0, 1, 7, 10][i]], c: COL[i], t: 1 })); R.dialogo(r, 'Lumi 98', ['Ciérralas en su X', 'antes de que truene'], 'Aceptar', 164); if (Math.floor(tt * 2.4) % 2 === 0) R.T(r, 'PRESIONA PARA EMPEZAR', 120, 314, { al: 'center', col: '#f8d048' }); pasar(); return; }
        if (fin) { R.caja(r, 0, 0, 240, 320, '#0000a8'); R.caja(r, 72, 18, 96, 15, '#c0c0c0'); R.T(r, 'Lumi 98', 120, 30, { al: 'center', col: '#0000a8', borde: null }); ['Demasiadas ventanas.', 'La memoria se llenó y', 'tronó la compu.'].forEach((q, i) => R.T(r, q, 120, 228 + i * 13, { al: 'center', borde: null })); ['* Cerraste ' + cerradas + ' ventanas', '* Presiona Otra vez para', '  reiniciar tu PC _'].forEach((q, i) => R.T(r, q, 18, 278 + i * 14, { borde: null })); pasar(); return; }
        const q = sacude > 0 ? (Math.floor(sacude * 40) % 2 ? 2 : -2) : 0; r.setTransform(1, 0, 0, 1, q, 0); escritorio(true); for (const v of vs) ventana(v); fx.paso(r, 1 / 60); r.setTransform(1, 0, 0, 1, 0, 0); pasar();
      }
      const parar = bucle(dt => {
        tt += dt; if (!ini.ok) { hud('Toca la pantalla para empezar'); dibujar(); return; }
        if (fin) { dibujar(); return false; }
        t += dt; sacude = Math.max(0, sacude - dt);
        for (const v of vs) { v.t += dt; if (v.dx) { v.x += v.dx * dt; if (v.x < 4 || v.x + v.w > W - 4) v.dx *= -1; } }
        prox -= dt;
        if (prox <= 0) {
          abrir(Math.random() < .06 && vs.length >= 3);
          if (t > 25 && Math.random() < Math.min(.45, t / 200)) abrir();
          prox = Math.max(POP.CADA_MIN, POP.CADA0 - t / 55);
        }
        hud(`${pts.toLocaleString('es-MX')} pts · ${cerradas} cerradas · ×${mult()} · ${Math.floor(t)} s`);
        if (vs.length >= POP.MAX) { fin = true; terminar(pts, t); }
        dibujar();
      });
      return () => { parar(); ini.quitar(); };
    },

    /* ── Defiende el cuarto (resortera con curva, oleadas sin fin) ── */
    defensa(caja, hud, terminar) {
      const { cv, g, pos } = lienzo(caja), R = PR_RETRO, { r, fin: pasar } = R.pantalla(cv, g), k = R.K;
      ['f-defensa', 'bicho', 'gusano', 'spam', 'troyano', 'lumi', 'lumi-grande', 'lumi-cara'].forEach(R.sprite);
      let empezo = false, tt = 0, pausa = 0, booms = [], mas = [], lanzo = 0;
      const PISO = 420, LX = 70, LY = 404, GRAV = 520;
      let malos = [], tiros = [], pts = 0, vida = DEF.VIDA, t = 0, prox = 1.2, recarga = 0, jala = null, fin = false, golpe = 0, chispas = [], caidos = 0;
      const pd = ev => { if (fin) return; if (!empezo) { empezo = true; PR_FX.sonar('medalla'); return; } jala = { a: pos(ev), b: pos(ev) }; cv.setPointerCapture?.(ev.pointerId); };
      const pm = ev => { if (jala) jala.b = pos(ev); };
      const pu = () => {
        if (!jala) return;
        const dx = jala.a[0] - jala.b[0], dy = jala.a[1] - jala.b[1], largo = Math.hypot(dx, dy);
        if (largo > 12 && recarga <= 0) { const k = Math.min(1, largo / 160) * 620 / largo; tiros.push({ x: LX + 18, y: LY - 34, vx: dx * k, vy: dy * k, r: 0 }); recarga = DEF.RECARGA; lanzo = .16; }
        jala = null;
      };
      cv.addEventListener('pointerdown', pd); cv.addEventListener('pointermove', pm); cv.addEventListener('pointerup', pu); cv.addEventListener('pointercancel', () => { jala = null; });
      function nuevo() {
        const r = Math.random(), dif = t / 60;
        const tipo = r < .12 + Math.min(.15, dif * .05) && t > 20 ? 'troyano' : r < .35 && t > 8 ? 'spam' : r < .55 && t > 15 ? 'gusano' : 'bicho';
        const vel = { bicho: 38, gusano: 82, spam: 46, troyano: 24 }[tipo] * (1 + Math.min(1.2, dif * .18));
        malos.push({ tipo, x: W + 20, y: tipo === 'spam' ? 140 + Math.random() * 160 : PISO - 12, y0: 0, vel, vida: tipo === 'troyano' ? 3 : 1, f: Math.random() * 6, golpe: 0 });
        malos.at(-1).y0 = malos.at(-1).y;
      }
      const TAM = { bicho: 30, gusano: 32, spam: 40, troyano: 43 };
      const DISCO = ['##########', '#pp####gp#', '#pp####gp#', '#pp####gp#', '#pppppppp#', '#pwwwwwwp#', '#pwGGGGwp#', '#pwwwwwwp#', '#pwGGwwwp#', '##########'];
      function malo(m) {   // caminan con rebote de 2 cuadros; el que recibe golpe se pone blanco
        const x = m.x * k, paso = Math.floor(m.f * (m.tipo === 'gusano' ? 9 : 5)) % 2, vuela = m.tipo === 'spam', y = (vuela ? m.y + 12 : PISO + 2) * k;
        R.sombra(r, x, PISO * k + 2, Math.round(TAM[m.tipo] * .42));
        R.pon(r, m.tipo, x + (m.golpe > 0 ? 2 : 0), y - (m.tipo === 'bicho' && paso ? 3 : 0), { luz: m.golpe > 0, sx: m.tipo === 'gusano' && paso ? 1.12 : 1, sy: m.tipo === 'gusano' && paso ? .88 : vuela && paso ? .92 : 1 });
        if (m.tipo === 'troyano') for (let i = 0; i < 3; i++) R.caja(r, x - 10 + i * 7, y - 57, 6, 3, i < m.vida ? '#f85070' : '#301048');
      }
      function hud90() {   // marcador de consola: retrato, energía por cuadros y puntos de 6 cifras
        R.caja(r, 0, 0, 240, 30, '#180830'); R.caja(r, 0, 30, 240, 1, '#d8a8f8'); R.caja(r, 0, 31, 240, 1, '#6828a8'); R.dado(r, 0, 32, 240, 2, '#180830');
        R.caja(r, 3, 2, 38, 26, '#a858e8'); R.caja(r, 4, 3, 36, 24, '#401868'); R.pon(r, 'lumi-cara', 22, 28);
        R.T(r, 'LUMI', 45, 13, { col: '#f8d048' }); R.caja(r, 45, 17, 82, 9, '#f8f8f8'); R.caja(r, 46, 18, 80, 7, '#401048');
        for (let i = 0; i < DEF.VIDA; i++) if (i < vida) { const c = vida > 5 ? ['#a0f8b8', '#40c878', '#208850'] : vida > 2 ? ['#f8f098', '#f8c030', '#b87010'] : ['#f8a8b0', '#f85070', '#a01848']; c.forEach((q, j) => R.caja(r, 47 + i * 8, 19 + j * 2, 7, j === 2 ? 1 : 2, q)); }
        R.T(r, 'PUNTOS', 236, 13, { col: '#d8a8f8', al: 'right' }); R.T(r, String(pts).padStart(6, '0'), 236, 27, { al: 'right' }); R.T(r, 'OLA ' + (1 + Math.floor(t / 30)), 152, 13, { al: 'center', col: '#58d8d0' });
      }
      function dibujar() {
        const tem = golpe > 0 ? (Math.floor(golpe * 40) % 2 ? 2 : -2) : 0; r.setTransform(1, 0, 0, 1, tem, 0);
        const f = R.sprite('f-defensa'); if (f.complete && f.naturalWidth) r.drawImage(f, 0, 0); else R.caja(r, 0, 0, 240, 320, '#180830');
        for (const [x, y, q] of [[166, 60, 0], [174, 74, 1.3], [170, 96, 2.1], [216, 62, 3], [221, 90, 4.2]]) if (Math.sin(tt * 3 + q) > .3) R.caja(r, x, y, 1, 1, '#f8f8f8');   // estrellas que parpadean
        if (golpe > 0) R.dado(r, 16, 120, 38, 27, '#f85070'); else { R.caja(r, 16, 120, 38, 27, '#083048'); for (let i = 0; i < 6; i++) R.caja(r, 19, 123 + i * 4, 6 + (i * 13 + Math.floor(tt * 3) * 7) % 26, 1, i % 3 ? '#58d8d0' : '#d8a8f8'); }   // la pantalla de la compu
        if (!empezo) { titulo(); r.setTransform(1, 0, 0, 1, 0, 0); pasar(); return; }
        const LXp = 52, LYp = PISO * k + 3, res = Math.floor(tt * 2.2) % 2;
        R.sombra(r, LXp, LYp, 15); R.pon(r, 'lumi', LXp + (lanzo > 0 ? 4 : jala ? -3 : 0), LYp, { sy: lanzo > 0 ? .96 : res ? .988 : 1, luz: golpe > .22 });
        for (const m of malos) malo(m);
        for (const s of tiros) { r.save(); r.translate(Math.round(s.x * k), Math.round(s.y * k)); r.rotate(Math.floor(s.r / .8) % 4 * Math.PI / 2); R.dib(r, 'disco', DISCO, 0, 0); r.restore(); }
        for (const c of chispas) R.caja(r, c.x * k, c.y * k, c.v > .5 ? 3 : 2, c.v > .5 ? 3 : 2, c.v > .6 ? '#f8f8f8' : c.v > .3 ? '#f8d048' : '#e08820');
        for (const b of booms) R.boom(r, b.x * k, b.y * k, b.t / .38, b.e);
        for (const q of mas) R.T(r, '+' + q.n, q.x * k, q.y * k - q.t * 26, { al: 'center', col: q.n > 19 ? '#f8d048' : '#f8f8f8' });
        if (jala) {   // la línea de tiro: puntos que corren
          const dx = jala.a[0] - jala.b[0], dy = jala.a[1] - jala.b[1], largo = Math.hypot(dx, dy);
          if (largo > 12) { const q = Math.min(1, largo / 160) * 620 / largo; let x = LX + 18, y = LY - 34, vx = dx * q, vy = dy * q; for (let i = 0; i < 16; i++) { for (let j = 0; j < 4; j++) { x += vx / 120; y += vy / 120; vy += GRAV / 120; } const z = (i + Math.floor(tt * 12)) % 4 === 0; R.caja(r, x * k - 2, y * k - 2, 4, 4, '#180830'); R.caja(r, x * k - 1, y * k - 1, 2, 2, z ? '#f8d048' : '#f8f8f8'); } }
        }
        r.setTransform(1, 0, 0, 1, 0, 0); hud90();
        if (t < 4) { R.T(r, 'OLA 1', 120, 92, { al: 'center', e: 3, grad: ['#f8f8f8', '#f8f098', '#f8c030', '#e08820'], sombra: 1 }); if (Math.floor(t * 3) % 3) R.T(r, 'Jala, apunta y suelta', 120, 116, { al: 'center', col: '#58d8d0' }); }
        if (fin) R.perdio(r, 'SE CAYÓ', 'LA PC');
        pasar();
      }
      function titulo() {
        R.dado(r, 0, 0, 240, 320, '#180830'); R.pon(r, 'lumi-grande', 120, 322); const dy = Math.round(Math.sin(tt * 2) * 1.5);
        R.T(r, 'DEFIENDE', 120, 44 + dy, { al: 'center', e: 3, grad: ['#f8f8f8', '#f8d8f8', '#d8a8f8', '#a858e8', '#6828a8'], sombra: 2 }); R.T(r, 'EL CUARTO', 120, 82 + dy, { al: 'center', e: 3, grad: ['#f8f8f8', '#f8f098', '#f8c030', '#e08820', '#a04818'], sombra: 2 });
        const p = Math.floor(tt * 5) % 2; R.pon(r, 'troyano', 213, 274 - p); R.pon(r, 'bicho', 24, 274 - p * 3); R.pon(r, 'spam', 214, 208 + Math.round(Math.sin(tt * 4) * 4)); R.pon(r, 'gusano', 22, 222, { flip: true, sx: p ? 1.12 : 1, sy: p ? .88 : 1 });
        R.caja(r, 0, 276, 240, 44, '#180830'); R.caja(r, 0, 275, 240, 1, '#a858e8'); R.caja(r, 0, 295, 240, 1, '#a858e8'); if (Math.floor(tt * 2.4) % 2 === 0) R.T(r, 'PRESIONA START', 120, 290, { al: 'center', col: '#f8d048', borde: null }); R.T(r, '© 1998 ALEXNIER', 120, 314, { al: 'center', col: '#d8a8f8' });
      }
      const parar = bucle(dt => {
        tt += dt; if (fin) { dibujar(); return false; }
        if (!empezo) { hud('Toca la pantalla para empezar'); dibujar(); return; }
        lanzo = Math.max(0, lanzo - dt); booms = booms.filter(b => (b.t += dt) < .38); mas = mas.filter(b => (b.t += dt) < .7); if (pausa > 0) { pausa -= dt; dibujar(); return; }   // pausa corta al vencer a alguien
        t += dt; recarga = Math.max(0, recarga - dt); golpe = Math.max(0, golpe - dt);
        prox -= dt;
        if (prox <= 0) { nuevo(); if (t > 45 && Math.random() < Math.min(.5, t / 240)) nuevo(); prox = Math.max(.45, 2.1 - t / 45); }
        for (const m of malos) { m.x -= m.vel * dt; m.f += dt; m.golpe = Math.max(0, m.golpe - dt); if (m.tipo === 'spam') m.y = m.y0 + Math.sin(m.f * 3) * 22; }
        for (const s of tiros) { s.vy += GRAV * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.r += dt * 10; }
        for (const s of tiros) for (const m of malos) {
          if (s.muerto || m.vida <= 0) continue;
          const rad = m.tipo === 'troyano' ? 26 : 18;
          if (Math.abs(s.x - m.x) < rad && Math.abs(s.y - (m.y - 8)) < rad) {
            s.muerto = true; m.vida--; m.golpe = .15;
            for (let i = 0; i < 8; i++) chispas.push({ x: m.x, y: m.y - 8, vx: (Math.random() - .5) * 160, vy: -Math.random() * 160, v: 1 });
            if (m.vida <= 0) { pts += DEF.PTS[m.tipo]; caidos++; pausa = .05; booms.push({ x: m.x, y: m.y - 14, t: 0, e: m.tipo === 'troyano' ? 1.7 : 1 }); mas.push({ x: m.x, y: m.y - 30, n: DEF.PTS[m.tipo], t: 0 }); }
          }
        }
        tiros = tiros.filter(s => !s.muerto && s.y < PISO + 10 && s.x < W + 30 && s.x > -30);
        chispas = chispas.filter(c => { c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 400 * dt; c.v -= dt * 2; return c.v > 0; });
        malos = malos.filter(m => {
          if (m.vida <= 0) return false;
          if (m.x < 62) { vida -= m.tipo === 'troyano' ? 2 : 1; golpe = .3; booms.push({ x: m.x, y: m.y - 10, t: 0, e: 1 }); return false; }
          return true;
        });
        hud(`${pts.toLocaleString('es-MX')} pts · ${caidos} amenazas · PC ${Math.max(0, vida)}/${DEF.VIDA} · ${Math.floor(t)} s`);
        dibujar();
        if (vida <= 0) { fin = true; dibujar(); terminar(pts, t); }
      });
      return () => { parar(); };
    }
  };
})();
