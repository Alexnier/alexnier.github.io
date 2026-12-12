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
      const { cv, g } = lienzo(caja), C = colores();
      const PASO = 12, X = 90, R = 8;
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
      function dibujar() {
        g.fillStyle = C.noche; g.fillRect(0, 0, W, H);
        g.font = '900 70px "Zen Kaku Gothic New",sans-serif'; g.fillStyle = 'rgba(196,107,255,.07)'; g.textAlign = 'left'; g.fillText('でんわせん', 10 - (dist * .2 % 400), 270);
        g.fillStyle = 'rgba(155,77,224,.14)'; for (let k = 0; k < 8; k++) g.fillRect((k * 60 - dist * .5) % 480 - 60 + 60, 0, 2, H);
        // paredes del cable (arriba y abajo)
        g.fillStyle = C.marca; g.strokeStyle = C.tinta; g.lineWidth = 4;
        g.beginPath(); g.moveTo(cols[0].x, 0); for (const c of cols) g.lineTo(c.x, c.a); g.lineTo(cols.at(-1).x, 0); g.closePath(); g.fill(); g.stroke();
        g.beginPath(); g.moveTo(cols[0].x, H); for (const c of cols) g.lineTo(c.x, c.b); g.lineTo(cols.at(-1).x, H); g.closePath(); g.fill(); g.stroke();
        g.strokeStyle = C.lav; g.lineWidth = 2; g.setLineDash([6, 8]);
        g.beginPath(); for (const c of cols) g.lineTo(c.x, c.a + 10); g.stroke(); g.beginPath(); for (const c of cols) g.lineTo(c.x, c.b - 10); g.stroke(); g.setLineDash([]);
        for (const o of cosas) {
          if (o.tipo === 'bit') { texto(g, o.v, o.x, o.y + 8, 22, C.verde); }
          else { g.fillStyle = C.tinta; g.fillRect(o.x - o.w / 2 - 3, o.y - o.h / 2 - 3, o.w + 6, o.h + 6);
            for (let i = 0; i < 26; i++) { g.fillStyle = Math.random() < .5 ? C.clara : C.rosa; g.fillRect(o.x - o.w / 2 + Math.random() * (o.w - 4), o.y - o.h / 2 + Math.random() * (o.h - 4), 4, 4); } }
        }
        estela.forEach((p, i) => { g.fillStyle = `rgba(231,194,255,${i / estela.length * .5})`; g.fillRect(p[0] - 3, p[1] - 3, 6, 6); });
        // el paquete: un sobrecito con alas de datos
        g.save(); g.translate(X, y); g.rotate(Math.max(-.5, Math.min(.5, vy / 600)));
        g.fillStyle = C.tinta; g.fillRect(-13, -10, 26, 20); g.fillStyle = C.papel; g.fillRect(-10, -7, 20, 14);
        g.strokeStyle = C.marca; g.lineWidth = 2; g.beginPath(); g.moveTo(-10, -7); g.lineTo(0, 1); g.lineTo(10, -7); g.stroke();
        g.fillStyle = sube ? C.oro : C.lav; g.fillRect(-19, -3 + (sube ? -2 : 2), 7, 4); g.restore();
        if (chispa > 0) { g.fillStyle = `rgba(255,90,138,${chispa})`; g.fillRect(0, 0, W, H); }
        if (!empezo) { texto(g, 'MANTÉN PRESIONADO', W / 2, 150, 28, '#fff'); texto(g, 'PARA SUBIR · SUELTA PARA BAJAR', W / 2, 180, 18, C.clara); }
      }
      const parar = bucle(dt => {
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
          if (o.tipo === 'bit' && Math.hypot(o.x - X, o.y - y) < 20) { bits++; return false; }
          if (o.tipo === 'est' && Math.abs(o.x - X) < o.w / 2 + R && Math.abs(o.y - y) < o.h / 2 + R) fin = true;
          return true;
        });
        const c = cols.find(k => k.x >= X) || cols[0];
        if (y - R < c.a || y + R > c.b) fin = true;
        estela.push([X - 14, y]); if (estela.length > 14) estela.shift(); estela.forEach(p => { p[0] -= d; });
        hud(`${pts().toLocaleString('es-MX')} pts · ${bits} bits · ${Math.floor(t)} s`);
        if (fin) { chispa = 1; quitar(); terminar(pts(), t); }
        dibujar();
      });
      function quitar() { removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('pointerup', off); }
      return () => { parar(); quitar(); };
    },

    /* ── Revienta los pop-ups (clics, sin fin hasta que truena la compu) ── */
    popups(caja, hud, terminar) {
      const { cv, g, pos } = lienzo(caja), C = colores();
      const FRASES = ['¡ERES EL VISITANTE 1,000,000!', 'DESCARGA MÁS RAM GRATIS', 'TU MÓDEM VA LENTO', '¿UN CURSOR ANIMADO?', 'MIDIS GRATIS AQUÍ',
        'INSTALA LA BARRA DE BÚSQUEDA', 'TIENES 1 MENSAJE NUEVO', 'GANASTE UN BEEPER', 'ÚNETE AL WEBRING', 'TU PC TIENE 99 ERRORES',
        'FONDOS DE PANTALLA 3D', 'CHAT DE ANIME 24/7', 'GUESTBOOK: ¡FIRMA!', 'ACTUALIZA TU PLUG-IN'];
      const COL = [C.marca, C.rosa, '#5BD1C9', C.lav];
      let vs = [], pts = 0, combo = 0, racha = 0, t = 0, prox = .4, fin = false, booms = [], sacude = 0, cerradas = 0;
      const mult = () => Math.min(5, 1 + Math.floor(racha / 5));
      function abrir(dorada = false, cx, cy) {
        const w = 130 + Math.random() * 60, h = 78 + Math.random() * 30;
        vs.push({ x: cx ?? 8 + Math.random() * (W - w - 16), y: cy ?? 40 + Math.random() * (H - h - 70), w, h, dorada, f: FRASES[Math.floor(Math.random() * FRASES.length)],
          c: COL[Math.floor(Math.random() * COL.length)], t: 0, dx: t > 40 && Math.random() < .35 ? (Math.random() < .5 ? -1 : 1) * (20 + Math.random() * 30) : 0 });
      }
      function reventar(v, k) { booms.push({ x: v.x + v.w / 2, y: v.y + v.h / 2, t: 0 }); pts += k; cerradas++; }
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
        const s = Math.min(1, v.t * 8);
        g.save(); g.translate(v.x + v.w / 2, v.y + v.h / 2); g.scale(s, s); g.translate(-v.w / 2, -v.h / 2);
        g.fillStyle = C.tinta; g.fillRect(4, 4, v.w, v.h);
        g.fillStyle = v.dorada ? '#FFF1C2' : C.papel; g.fillRect(0, 0, v.w, v.h); g.strokeStyle = C.tinta; g.lineWidth = 3; g.strokeRect(0, 0, v.w, v.h);
        g.fillStyle = v.dorada ? C.oro : v.c; g.fillRect(0, 0, v.w, 20); g.strokeRect(0, 0, v.w, 20);
        g.font = '700 9px "Space Mono",monospace'; g.textAlign = 'left'; g.fillStyle = C.tinta; g.fillText(v.dorada ? 'antivirus98.exe' : 'aviso.exe', 6, 14);
        g.fillStyle = C.rosa; g.fillRect(v.w - 22, 3, 18, 14); g.strokeRect(v.w - 22, 3, 18, 14);
        g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(v.w - 17, 6); g.lineTo(v.w - 9, 14); g.moveTo(v.w - 9, 6); g.lineTo(v.w - 17, 14); g.stroke();
        g.fillStyle = C.tinta; g.font = '400 13px Anton,Impact,sans-serif'; g.textAlign = 'center';
        const pal = (v.dorada ? '¡ANTIVIRUS 98! TÓCAME' : v.f).split(' '); let l = '', ys = 42; const ls = [];
        for (const p of pal) { if (g.measureText(l + ' ' + p).width > v.w - 16 && l) { ls.push(l); l = p; } else l = l ? l + ' ' + p : p; } ls.push(l);
        ls.slice(0, 3).forEach((x, i) => g.fillText(x, v.w / 2, ys + i * 15));
        g.fillStyle = v.dorada ? C.oro : C.clara; g.fillRect(v.w / 2 - 26, v.h - 22, 52, 15); g.strokeStyle = C.tinta; g.lineWidth = 2; g.strokeRect(v.w / 2 - 26, v.h - 22, 52, 15);
        g.font = '700 9px "Space Mono",monospace'; g.fillStyle = C.tinta; g.fillText('ACEPTAR', v.w / 2, v.h - 11);
        g.restore();
      }
      function dibujar() {
        g.save(); if (sacude > 0) g.translate((Math.random() - .5) * 8, (Math.random() - .5) * 8);
        g.fillStyle = '#2E1650'; g.fillRect(0, 0, W, H);
        g.fillStyle = 'rgba(196,107,255,.08)'; for (let y = 0; y < H; y += 24) for (let x = (y / 24 % 2) * 12; x < W; x += 24) g.fillRect(x, y, 3, 3);
        g.font = '900 64px "Zen Kaku Gothic New",sans-serif'; g.fillStyle = 'rgba(231,194,255,.08)'; g.textAlign = 'center'; g.fillText('ポップアップ', W / 2, 250);
        for (const v of vs) ventana(v);
        for (const b of booms) { const r = 10 + b.t * 90; g.strokeStyle = `rgba(255,210,122,${1 - b.t * 2.5})`; g.lineWidth = 5; g.beginPath(); g.arc(b.x, b.y, r, 0, 7); g.stroke(); }
        // barra de tareas con la memoria
        g.fillStyle = C.tinta; g.fillRect(0, H - 30, W, 30); g.fillStyle = C.marca; g.fillRect(6, H - 24, 58, 18);
        g.font = '400 13px Anton,Impact,sans-serif'; g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText('INICIO', 35, H - 10);
        g.font = '700 9px "Space Mono",monospace'; g.textAlign = 'left'; g.fillStyle = C.clara; g.fillText('MEMORIA', 76, H - 12);
        const lleno = vs.length / POP.MAX;
        g.fillStyle = '#3a2a55'; g.fillRect(130, H - 21, 150, 12);
        g.fillStyle = lleno > .74 ? C.rosa : lleno > .5 ? C.oro : C.verde; g.fillRect(130, H - 21, 150 * Math.min(1, lleno), 12);
        g.textAlign = 'right'; g.fillStyle = C.oro; g.fillText(`×${mult()}`, W - 8, H - 12);
        g.restore();
        if (fin) { g.fillStyle = 'rgba(30,60,200,.85)'; g.fillRect(0, 0, W, H); texto(g, '¡TRONÓ LA COMPU!', W / 2, H / 2, 34, '#fff');
          g.font = '700 11px "Space Mono",monospace'; g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText('Demasiadas ventanas abiertas.', W / 2, H / 2 + 28); }
      }
      const parar = bucle(dt => {
        if (fin) { dibujar(); return false; }
        t += dt; sacude = Math.max(0, sacude - dt);
        for (const v of vs) { v.t += dt; if (v.dx) { v.x += v.dx * dt; if (v.x < 4 || v.x + v.w > W - 4) v.dx *= -1; } }
        booms = booms.filter(b => (b.t += dt) < .4);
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
      return () => { parar(); };
    },

    /* ── Defiende el cuarto (resortera con curva, oleadas sin fin) ── */
    defensa(caja, hud, terminar) {
      const { cv, g, pos } = lienzo(caja), C = colores();
      const lumi = new Image(); lumi.src = 'img/chibi-v-guino-1.webp';
      const PISO = 420, LX = 70, LY = 372, GRAV = 520;
      let malos = [], tiros = [], pts = 0, vida = DEF.VIDA, t = 0, prox = 1.2, recarga = 0, jala = null, fin = false, golpe = 0, chispas = [], caidos = 0;
      const pd = ev => { if (fin) return; jala = { a: pos(ev), b: pos(ev) }; cv.setPointerCapture?.(ev.pointerId); };
      const pm = ev => { if (jala) jala.b = pos(ev); };
      const pu = () => {
        if (!jala) return;
        const dx = jala.a[0] - jala.b[0], dy = jala.a[1] - jala.b[1], largo = Math.hypot(dx, dy);
        if (largo > 12 && recarga <= 0) { const k = Math.min(1, largo / 160) * 620 / largo; tiros.push({ x: LX + 18, y: LY - 34, vx: dx * k, vy: dy * k, r: 0 }); recarga = DEF.RECARGA; }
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
      function malo(m) {
        g.save(); g.translate(m.x, m.y); const p = Math.floor(m.f * 8) % 2 ? 2 : 0;
        if (m.golpe > 0) g.globalAlpha = .5;
        if (m.tipo === 'spam') {   // un sobre con alas
          g.fillStyle = C.tinta; g.fillRect(-15, -11, 30, 22); g.fillStyle = C.oro; g.fillRect(-12, -8, 24, 16);
          g.strokeStyle = C.tinta; g.lineWidth = 2; g.beginPath(); g.moveTo(-12, -8); g.lineTo(0, 2); g.lineTo(12, -8); g.stroke();
          g.fillStyle = C.papel; g.fillRect(-6, -16 - p * 2, 12, 5);
        } else if (m.tipo === 'troyano') {   // caballo de madera pixel
          g.fillStyle = C.tinta; g.fillRect(-22, -30, 44, 40); g.fillStyle = '#B07A4A'; g.fillRect(-19, -27, 38, 28);
          g.fillRect(8, -42, 14, 16); g.fillStyle = C.tinta; g.fillRect(14, -38, 3, 3);
          for (const x of [-16, -6, 6, 14]) g.fillRect(x, 1, 4, 10 - (x % 2 ? p : 0));
          g.fillStyle = C.rosa; for (let i = 0; i < m.vida; i++) g.fillRect(-18 + i * 9, -38, 6, 5);
        } else {
          const ancho = m.tipo === 'gusano' ? 30 : 24;
          g.fillStyle = C.tinta; g.fillRect(-ancho / 2 - 3, -14, ancho + 6, 22);
          g.fillStyle = m.tipo === 'gusano' ? '#5BD1C9' : '#E8344E'; g.fillRect(-ancho / 2, -11, ancho, 16);
          g.fillStyle = C.papel; g.fillRect(-ancho / 2 + 3, -7, 4, 4); g.fillRect(-ancho / 2 + 10, -7, 4, 4);
          g.fillStyle = C.tinta; for (let i = 0; i < 3; i++) g.fillRect(-ancho / 2 + 4 + i * 8, 5, 3, 5 + (i % 2 ? p : -p));
        }
        g.restore();
      }
      function dibujar() {
        g.save(); if (golpe > 0) g.translate((Math.random() - .5) * 6, 0);
        g.fillStyle = C.noche; g.fillRect(0, 0, W, H);
        g.fillStyle = '#1C0F33'; g.fillRect(0, 0, W, 300);
        g.font = '900 60px "Zen Kaku Gothic New",sans-serif'; g.fillStyle = 'rgba(196,107,255,.08)'; g.textAlign = 'center'; g.fillText('へやをまもれ', W / 2 + 20, 200);
        g.fillStyle = 'rgba(155,77,224,.15)'; for (let x = 0; x < W; x += 30) g.fillRect(x, PISO, 2, H - PISO);
        g.fillStyle = C.marca; g.fillRect(0, PISO, W, 4); g.fillStyle = '#24123f'; g.fillRect(0, PISO + 4, W, H);
        // la PC de Lumi
        g.fillStyle = C.tinta; g.fillRect(4, PISO - 78, 54, 50); g.fillStyle = '#D9D2E6'; g.fillRect(8, PISO - 74, 46, 42);
        g.fillStyle = vida > 3 ? '#2B6CB0' : C.rosa; g.fillRect(13, PISO - 69, 36, 28);
        g.fillStyle = C.tinta; g.fillRect(10, PISO - 28, 50, 28); g.fillStyle = '#D9D2E6'; g.fillRect(13, PISO - 25, 44, 22);
        g.fillStyle = C.tinta; g.fillRect(18, PISO - 18, 26, 4);
        // vida de la PC
        for (let i = 0; i < DEF.VIDA; i++) { g.fillStyle = i < vida ? C.verde : '#3a2a55'; g.fillRect(8 + i * 11, 12, 9, 12); }
        g.font = '700 9px "Space Mono",monospace'; g.textAlign = 'left'; g.fillStyle = C.clara; g.fillText('PC DE LUMI', 8, 36);
        // Lumi
        const lw = 70, lh = lumi.naturalWidth ? lw * lumi.naturalHeight / lumi.naturalWidth : 80;
        if (lumi.complete && lumi.naturalWidth) g.drawImage(lumi, LX - lw / 2 + 12, PISO - lh, lw, lh); else { g.fillStyle = C.lav; g.fillRect(LX, PISO - 70, 40, 70); }
        for (const m of malos) malo(m);
        for (const s of tiros) { g.save(); g.translate(s.x, s.y); g.rotate(s.r); g.fillStyle = C.tinta; g.fillRect(-9, -9, 18, 18); g.fillStyle = C.lav; g.fillRect(-7, -7, 14, 14); g.fillStyle = C.papel; g.fillRect(-4, -7, 8, 5); g.restore(); }
        for (const c of chispas) { g.fillStyle = `rgba(255,210,122,${c.v})`; g.fillRect(c.x, c.y, 4, 4); }
        if (jala) {   // la línea de tiro
          const dx = jala.a[0] - jala.b[0], dy = jala.a[1] - jala.b[1], largo = Math.hypot(dx, dy);
          if (largo > 12) {
            const k = Math.min(1, largo / 160) * 620 / largo; let x = LX + 18, y = LY - 34, vx = dx * k, vy = dy * k;
            g.fillStyle = C.clara; for (let i = 0; i < 16; i++) { for (let j = 0; j < 4; j++) { x += vx / 120; y += vy / 120; vy += GRAV / 120; } g.fillRect(x - 2, y - 2, 4, 4); }
          }
        }
        if (recarga > 0) { g.fillStyle = C.lav; g.fillRect(LX - 6, PISO + 10, 44 * (1 - recarga / DEF.RECARGA), 4); }
        g.restore();
        if (t < 4) { g.globalAlpha = Math.min(1, 4 - t); texto(g, 'JALA, APUNTA Y SUELTA', W / 2, 120, 24, '#fff'); g.globalAlpha = 1; }
      }
      const parar = bucle(dt => {
        if (fin) { dibujar(); return false; }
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
            if (m.vida <= 0) { pts += DEF.PTS[m.tipo]; caidos++; }
          }
        }
        tiros = tiros.filter(s => !s.muerto && s.y < PISO + 10 && s.x < W + 30 && s.x > -30);
        chispas = chispas.filter(c => { c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 400 * dt; c.v -= dt * 2; return c.v > 0; });
        malos = malos.filter(m => {
          if (m.vida <= 0) return false;
          if (m.x < 62) { vida -= m.tipo === 'troyano' ? 2 : 1; golpe = .3; return false; }
          return true;
        });
        hud(`${pts.toLocaleString('es-MX')} pts · ${caidos} amenazas · PC ${Math.max(0, vida)}/${DEF.VIDA} · ${Math.floor(t)} s`);
        dibujar();
        if (vida <= 0) { fin = true; g.fillStyle = 'rgba(18,6,31,.7)'; g.fillRect(0, 0, W, H); texto(g, '¡SE CAYÓ LA PC!', W / 2, H / 2, 36, '#fff'); terminar(pts, t); }
      });
      return () => { parar(); };
    }
  };
})();
