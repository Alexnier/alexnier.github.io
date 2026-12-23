/* ALEXNIER · LUMI'S PLAYROOM · tres juegos más (23 dic 2026; Alex: «si puedes agregar más juegos»). Juegos ORIGINALES por género, con el
   mundo de Lumi (1998). Mismo trato que flash.js: canvas 360×480 (×3), hud(texto), terminar(puntos, segundos) y sin límite de tiempo.
   Se carga después de fx.js y flash.js, y ANTES de playroom.js.
   · torre «Torre de teles»: la tele va y viene; un toque la suelta. Lo que sobra se cae. Si cae casi perfecta (TOR.PERF px) sube el combo
     (TOR.PTS × combo, máx. ×5) y cada 3 perfectas seguidas la tele crece. Si no toca a la de abajo, se acabó.
   · firewall «Rompe el firewall»: rompe la pared de datos con la bola. FIR.LADRILLO × combo (sube cada 6 sin tocar la barra, máx. ×4).
     Regalos: «3» = tres bolas, «↔» = barra ancha, «♥» = vida. Cada pared nueva es más dura y más rápida. 3 vidas.
   · gusano «Gusano de la red»: come disquetes y crece; el dorado vale GUS.ORO y dura poco. Chocar con la orilla o contigo = fin.
     Flechas/WASD o desliza el dedo.
   Monedas, récords y medallas: el bot (integrations/canal_fans.py → JUEGOS y MEDALLAS; si cambias puntos aquí, cambia allá "pps").
   Opciones (aquí): TOR, FIR, GUS. */
(() => {
  const TOR = { ANCHO: 150, ALTO: 36, VEL0: 120, VEL_MAX: 330, PERF: 5, PTS: 20 };
  const FIR = { LADRILLO: 10, VEL0: 250, VEL_MAX: 430, VIDAS: 3, REGALO: .13 };
  const GUS = { N: 18, M: 24, PTS: 10, ORO: 50, PASO0: .17, PASO_MIN: .07 };
  const W = 360, H = 480, Z = 3, T = '#12061F', MA = '#9B4DE0', LA = '#C46BFF', CL = '#E7C2FF', PA = '#FFF3FC', RO = '#FF5A8A', OR = '#FFD27A', VE = '#7FE0B0', FX = window.PR_FX;
  const num = n => n.toLocaleString('es-MX');
  function lienzo(caja) { const cv = document.createElement('canvas'); cv.width = W * Z; cv.height = H * Z; caja.appendChild(cv); const g = cv.getContext('2d'); g.scale(Z, Z); cv.style.touchAction = 'none'; return { cv, g }; }
  function letra(g, t, x, y, s, col, al = 'center') { g.font = `400 ${s}px Anton,Impact,sans-serif`; g.textAlign = al; g.lineJoin = 'round'; g.lineWidth = s / 5; g.strokeStyle = T; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y); }
  function bucle(f) { let vivo = true, u = performance.now(); const p = a => { if (!vivo) return; const dt = Math.min(.033, (a - u) / 1000); u = a; if (f(dt) === false) { vivo = false; return; } requestAnimationFrame(p); }; requestAnimationFrame(a => { u = a; p(a); }); return () => { vivo = false; }; }
  const oye = (el, ev, f) => { el.addEventListener(ev, f); return () => el.removeEventListener(ev, f); };

  /* ── Torre de teles ── */
  function torre(caja, hud, terminar) {
    const { cv, g } = lienzo(caja), px = FX.particulas(), A = TOR.ALTO, COL = ['#8E86A0', '#B9A9C9', '#6B5B86', '#A27BC8'];
    let pila = [{ x: W / 2 - TOR.ANCHO / 2, w: TOR.ANCHO, c: 0, k: 0 }], cam = 0, pts = 0, combo = 0, t = 0, fin = 0, trozos = [], msg = '', mt = 0, luz = 0, lado = 1, act;
    const nueva = () => { const u = pila.at(-1); lado = -lado; act = { x: lado > 0 ? -u.w : W, w: u.w, d: lado, c: pila.length % 4, k: pila.length % 3 }; }; nueva();
    const yDe = i => H - 46 - A * (i + 1) + cam;
    function tele(b, y, brillo = 0) {
      g.fillStyle = T; g.fillRect(b.x - 3, y - 3, b.w + 6, A + 3); g.fillStyle = COL[b.c]; g.fillRect(b.x, y, b.w, A - 3);
      g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(b.x, y, b.w, 3);
      const sw = Math.max(0, b.w - 26); if (sw > 6) { g.fillStyle = T; g.fillRect(b.x + 5, y + 5, sw, A - 14); const q = g.createLinearGradient(0, y, 0, y + A); q.addColorStop(0, brillo ? '#fff' : [LA, '#5BD1C9', RO][b.k]); q.addColorStop(1, '#2E1650'); g.fillStyle = q; g.fillRect(b.x + 7, y + 7, Math.max(0, sw - 4), A - 18); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(b.x + 9, y + 9, Math.min(14, sw / 4), 2); }
      if (b.w > 22) { g.fillStyle = T; g.fillRect(b.x + b.w - 14, y + 7, 7, 5); g.fillRect(b.x + b.w - 14, y + 17, 7, 5); }
    }
    function suelta(ev) {
      ev?.preventDefault?.(); if (fin) return; const u = pila.at(-1), y = yDe(pila.length), d = act.x - u.x;
      if (Math.abs(d) >= u.w) { trozos.push({ ...act, y, vy: 0 }); fin = .9; FX.sonar('fin'); return; }
      if (Math.abs(d) <= TOR.PERF) {
        act.x = u.x; act.w = u.w; combo = Math.min(5, combo + 1); luz = .25; px.crear(u.x + u.w / 2, y + A, OR, 22, 220);
        if (combo >= 3 && u.w < TOR.ANCHO) { act.w = Math.min(TOR.ANCHO, u.w + 14); act.x = Math.max(4, Math.min(W - act.w - 4, u.x - 7)); }
        pts += TOR.PTS * combo; msg = combo > 1 ? `¡PERFECTA ×${combo}!` : '¡PERFECTA!'; mt = .9;
      } else {
        combo = 0; const x0 = Math.max(act.x, u.x), x1 = Math.min(act.x + act.w, u.x + u.w);
        trozos.push({ x: d > 0 ? x1 : act.x, w: Math.abs(d), c: act.c, k: act.k, y, vy: 0 }); act.x = x0; act.w = x1 - x0; pts += 10; px.crear(d > 0 ? x1 : x0, y + A / 2, CL, 8);
      }
      pila.push({ x: act.x, w: act.w, c: act.c, k: act.k }); nueva();
    }
    const q = [oye(cv, 'pointerdown', suelta), oye(window, 'keydown', ev => { if ([' ', 'ArrowDown', 'Enter'].includes(ev.key) && !ev.repeat) suelta(ev); })];
    const para = bucle(dt => {
      t += dt; mt -= dt; luz -= dt; if (!fin) { const v = Math.min(TOR.VEL_MAX, TOR.VEL0 + pila.length * 7); act.x += act.d * v * dt; if (act.x > W - act.w * .4) act.d = -1; if (act.x < -act.w * .6) act.d = 1; }
      const meta = Math.max(0, (pila.length - 6) * A); cam += (meta - cam) * Math.min(1, dt * 6);
      FX.fondo(g, 'torre', W, H, .35);
      g.fillStyle = '#1C0F33'; g.fillRect(0, H - 46 + cam, W, 60); g.fillStyle = MA; g.fillRect(0, H - 46 + cam, W, 4);
      pila.forEach((b, i) => { const y = yDe(i); if (y < H + 40) tele(b, y, i === pila.length - 1 && luz > 0); }); if (!fin) tele(act, yDe(pila.length));
      for (const r of trozos) { r.vy += 900 * dt; r.y += r.vy * dt; tele(r, r.y); } trozos = trozos.filter(r => r.y < H + 60);
      px.paso(g, dt); if (mt > 0) letra(g, msg, W / 2, 130 - (0.9 - mt) * 20, 30, OR); letra(g, String(pila.length - 1), W / 2, 58, 44, '#fff');
      if (pila.length === 1 && !fin) letra(g, 'TOCA PARA SOLTAR LA TELE', W / 2, 96, 20, CL);
      hud(`${num(pts)} pts · ${pila.length - 1} teles · ×${Math.max(1, combo)}`);
      if (fin) { fin -= dt; if (fin <= 0) { q.forEach(f => f()); terminar(pts, t); return false; } }
    });
    return () => { para(); q.forEach(f => f()); };
  }

  /* ── Rompe el firewall ── */
  function firewall(caja, hud, terminar) {
    const { cv, g } = lienzo(caja), px = FX.particulas(), CO = 9, BW = 36, BH = 17, Y0 = 56, COL = [RO, LA, MA, '#5BD1C9', OR];
    let nivel = 0, muro = [], bolas = [], regalos = [], bx = W / 2, meta = W / 2, ancho = 70, anT = 0, vidas = FIR.VIDAS, pts = 0, racha = 0, t = 0, mt = 0, msg = '', fin = 0, sac = 0, pega = true, teclas = {};
    const DIB = [(x, y) => y < 5, (x, y) => (x + y) % 2 === 0 || y < 2, (x, y) => Math.abs(x - 4) + y < 7, (x, y) => y !== 2 && x % 4 !== 3, (x, y) => x === 0 || x === 8 || y === 0 || y === 5 || (Math.abs(x - 4) < 2 && y > 1 && y < 4)];
    const vel = () => Math.min(FIR.VEL_MAX, FIR.VEL0 + nivel * 18 + t * .5);
    function pared() { nivel++; const d = DIB[(nivel - 1) % DIB.length]; muro = []; for (let y = 0; y < 7; y++) for (let x = 0; x < CO; x++) if (d(x, y)) { const duro = Math.random() < Math.min(.4, (nivel - 1) * .08); muro.push({ x: 18 + x * BW, y: Y0 + y * BH, c: COL[y % 5], v: duro ? 2 : 1 }); } msg = `FIREWALL ${nivel}`; mt = 1.4; saque(); }
    function saque() { bolas = [{ x: bx, y: H - 52, vx: 0, vy: 0, e: [] }]; pega = true; }
    function lanza() { if (!pega) return; pega = false; const v = vel(), a = -Math.PI / 2 + (Math.random() - .5) * .7; bolas[0].vx = Math.cos(a) * v; bolas[0].vy = Math.sin(a) * v; }
    pared();
    const mueve = ev => { const r = cv.getBoundingClientRect(); meta = (ev.clientX - r.left) / r.width * W; };
    const q = [oye(cv, 'pointermove', mueve), oye(cv, 'pointerdown', mueve), oye(cv, 'pointerup', lanza),
      oye(window, 'keydown', ev => { if (['ArrowLeft', 'ArrowRight', ' '].includes(ev.key)) ev.preventDefault(); teclas[ev.key] = true; if (ev.key === ' ' || ev.key === 'ArrowUp') lanza(); }), oye(window, 'keyup', ev => { teclas[ev.key] = false; })];
    function rompe(b, bo) {
      b.v--; sac = .08; if (b.v > 0) { px.crear(bo.x, bo.y, PA, 5); return; } racha++; const m = Math.min(4, 1 + Math.floor(racha / 6)); pts += FIR.LADRILLO * m; px.crear(b.x + BW / 2, b.y + BH / 2, b.c, 12);
      if (Math.random() < FIR.REGALO) { const r = Math.random(); regalos.push({ x: b.x + BW / 2, y: b.y, k: r < .45 ? '3' : r < .88 ? '↔' : '♥' }); }
    }
    const para = bucle(dt => {
      t += dt; mt -= dt; sac -= dt; anT -= dt; const an = anT > 0 ? 112 : 70; ancho += (an - ancho) * Math.min(1, dt * 10);
      if (teclas.ArrowLeft) meta = bx - 420 * dt; if (teclas.ArrowRight) meta = bx + 420 * dt; meta = Math.max(ancho / 2 + 6, Math.min(W - ancho / 2 - 6, meta)); bx += (meta - bx) * Math.min(1, dt * 22);
      if (!fin) for (const b of bolas) {
        if (pega) { b.x = bx; b.y = H - 52; continue; }
        const n = Math.ceil(Math.hypot(b.vx, b.vy) * dt / 5);
        for (let i = 0; i < n; i++) {
          b.x += b.vx * dt / n; b.y += b.vy * dt / n;
          if (b.x < 11 && b.vx < 0 || b.x > W - 11 && b.vx > 0) b.vx *= -1; if (b.y < 40 && b.vy < 0) b.vy *= -1;
          if (b.vy > 0 && b.y > H - 48 && b.y < H - 32 && Math.abs(b.x - bx) < ancho / 2 + 6) { const k = (b.x - bx) / (ancho / 2), a = -Math.PI / 2 + k * 1.05, v = vel(); b.vx = Math.cos(a) * v; b.vy = Math.sin(a) * v; racha = 0; px.crear(b.x, H - 44, LA, 4, 90); }
          const c = muro.find(m => m.v > 0 && b.x > m.x - 6 && b.x < m.x + BW + 6 && b.y > m.y - 6 && b.y < m.y + BH + 6);
          if (c) { const dx = Math.min(Math.abs(b.x - c.x), Math.abs(b.x - c.x - BW)), dy = Math.min(Math.abs(b.y - c.y), Math.abs(b.y - c.y - BH)); const cx = c.x + BW / 2, cy = c.y + BH / 2; if (dx < dy && (b.y > c.y && b.y < c.y + BH)) b.vx = Math.abs(b.vx) * Math.sign(b.x - cx || 1); else b.vy = Math.abs(b.vy) * Math.sign(b.y - cy || 1); rompe(c, b); }
        }
        if (Math.abs(b.vy) < 60) b.vy = 60 * Math.sign(b.vy || 1);
        b.e.push([b.x, b.y]); if (b.e.length > 9) b.e.shift();
      }
      bolas = bolas.filter(b => b.y < H + 16); muro = muro.filter(m => m.v > 0);
      for (const r of regalos) { r.y += 120 * dt; if (r.y > H - 52 && r.y < H - 28 && Math.abs(r.x - bx) < ancho / 2 + 12) { r.y = 999; FX.sonar('oro'); px.crear(r.x, H - 44, OR, 20); if (r.k === '3') { const b = bolas[0]; if (b && !pega) for (const s of [-.5, .5]) { const v = vel(), a = Math.atan2(b.vy, b.vx) + s; bolas.push({ x: b.x, y: b.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, e: [] }); } } else if (r.k === '↔') anT = 14; else vidas = Math.min(5, vidas + 1); } } regalos = regalos.filter(r => r.y < H + 20);
      if (!bolas.length && !fin) { vidas--; racha = 0; regalos = []; if (vidas > 0) saque(); else { fin = .9; FX.sonar('fin'); } } if (!muro.length && !fin) { pts += 100; FX.sonar('medalla'); regalos = []; pared(); }
      g.save(); FX.fondo(g, 'firewall', W, H, .5); if (sac > 0) g.translate((Math.random() - .5) * 5, (Math.random() - .5) * 5);
      g.strokeStyle = MA; g.lineWidth = 3; g.strokeRect(5, 34, W - 10, H + 10);
      for (const m of muro) { g.fillStyle = T; g.fillRect(m.x, m.y, BW, BH); g.fillStyle = m.v > 1 ? '#D9D2E6' : m.c; g.fillRect(m.x + 2, m.y + 2, BW - 4, BH - 4); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(m.x + 2, m.y + 2, BW - 4, 3); if (m.v > 1) { g.fillStyle = T; g.fillRect(m.x + BW / 2 - 4, m.y + 6, 8, 6); } }
      for (const r of regalos) { g.fillStyle = T; g.fillRect(r.x - 13, r.y - 11, 26, 22); g.fillStyle = r.k === '♥' ? RO : OR; g.fillRect(r.x - 10, r.y - 8, 20, 16); g.fillStyle = T; g.font = '700 14px "Space Mono",monospace'; g.textAlign = 'center'; g.fillText(r.k, r.x, r.y + 5); }
      for (const b of bolas) { b.e.forEach((e, i) => { g.fillStyle = `rgba(231,194,255,${i / 22})`; g.beginPath(); g.arc(e[0], e[1], 2 + i * .45, 0, 7); g.fill(); }); g.fillStyle = T; g.beginPath(); g.arc(b.x, b.y, 8, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(b.x, b.y, 5.5, 0, 7); g.fill(); }
      g.fillStyle = T; g.fillRect(bx - ancho / 2 - 3, H - 43, ancho + 6, 16); g.fillStyle = anT > 0 ? OR : LA; g.fillRect(bx - ancho / 2, H - 40, ancho, 10); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(bx - ancho / 2, H - 40, ancho, 3);
      px.paso(g, dt); if (mt > 0) letra(g, msg, W / 2, 250, 40, '#fff'); if (pega && !fin && mt <= 0) letra(g, 'TOCA PARA LANZAR', W / 2, 290, 24, CL); g.restore();
      hud(`${'♥'.repeat(Math.max(0, vidas))} · ${num(pts)} pts · ×${Math.min(4, 1 + Math.floor(racha / 6))} · pared ${nivel}`);
      if (fin) { fin -= dt; if (fin <= 0) { q.forEach(f => f()); terminar(pts, t); return false; } }
    });
    return () => { para(); q.forEach(f => f()); };
  }

  /* ── Gusano de la red ── */
  function gusano(caja, hud, terminar) {
    const { cv, g } = lienzo(caja), px = FX.particulas(), C = 20, NO = '#0B1F14', V1 = '#7FE0B0', V2 = '#3FA777';
    let cu = [[8, 12], [7, 12], [6, 12]], dir = [1, 0], cola = [], com, oro = null, oroT = 0, pts = 0, t = 0, ac = 0, crece = 0, fin = 0, empezo = false, comidos = 0, luz = 0;
    const libre = () => { let p; do p = [Math.floor(Math.random() * GUS.N), 1 + Math.floor(Math.random() * (GUS.M - 1))]; while (cu.some(c => c[0] === p[0] && c[1] === p[1]) || com && com[0] === p[0] && com[1] === p[1]); return p; }; com = libre();
    const gira = d => { const u = cola.at(-1) || dir; empezo = true; if (cola.length < 3 && (d[0] !== -u[0] || d[1] !== -u[1]) && (d[0] !== u[0] || d[1] !== u[1])) cola.push(d); };
    const TE = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1], arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] }; let toque = null;
    const q = [oye(window, 'keydown', ev => { const d = TE[ev.key.toLowerCase()]; if (d) { ev.preventDefault(); gira(d); } }), oye(cv, 'pointerdown', ev => { toque = [ev.clientX, ev.clientY]; empezo = true; }),
      oye(cv, 'pointermove', ev => { if (!toque) return; const x = ev.clientX - toque[0], y = ev.clientY - toque[1]; if (Math.max(Math.abs(x), Math.abs(y)) < 22) return; gira(Math.abs(x) > Math.abs(y) ? [Math.sign(x), 0] : [0, Math.sign(y)]); toque = [ev.clientX, ev.clientY]; }), oye(window, 'pointerup', () => { toque = null; })];
    const disco = (p, col) => { const x = p[0] * C, y = p[1] * C; g.fillStyle = col; g.fillRect(x + 2, y + 2, 16, 16); g.fillStyle = NO; g.fillRect(x + 6, y + 2, 8, 5); g.fillRect(x + 5, y + 10, 10, 8); g.fillStyle = col; g.fillRect(x + 7, y + 12, 6, 2); };
    const para = bucle(dt => {
      t += dt; luz -= dt; if (empezo && !fin) {
        ac += dt; if (oro) { oroT -= dt; if (oroT <= 0) oro = null; } const paso = Math.max(GUS.PASO_MIN, GUS.PASO0 - comidos * .003);
        while (ac >= paso && !fin) {
          ac -= paso; if (cola.length) dir = cola.shift(); const c = [cu[0][0] + dir[0], cu[0][1] + dir[1]];
          if (c[0] < 0 || c[0] >= GUS.N || c[1] < 1 || c[1] >= GUS.M || cu.slice(0, crece ? undefined : -1).some(x => x[0] === c[0] && x[1] === c[1])) { fin = 1; FX.sonar('fin'); cu.forEach(x => px.crear(x[0] * C + 10, x[1] * C + 10, V1, 4)); break; }
          cu.unshift(c); if (crece) crece--; else cu.pop();
          if (c[0] === com[0] && c[1] === com[1]) { comidos++; crece += 1; pts += GUS.PTS + 5 * Math.floor(comidos / 5); luz = .1; px.crear(c[0] * C + 10, c[1] * C + 10, V1, 14); com = libre(); if (comidos % 5 === 0) { oro = libre(); oroT = 6; } }
          if (oro && c[0] === oro[0] && c[1] === oro[1]) { pts += GUS.ORO; oro = null; px.crear(c[0] * C + 10, c[1] * C + 10, OR, 26, 230); }
        }
      }
      g.fillStyle = luz > 0 ? '#12331F' : NO; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(127,224,176,.05)'; for (let x = 0; x < GUS.N; x++) for (let y = 1; y < GUS.M; y++) if ((x + y) % 2) g.fillRect(x * C, y * C, C, C);
      g.fillStyle = V2; g.fillRect(0, C - 3, W, 3); g.font = '700 12px "Space Mono",monospace'; g.textAlign = 'left'; g.fillText('C:\\RED> GUSANO.EXE', 6, 13); g.textAlign = 'right'; g.fillText(`LARGO ${cu.length}`, W - 6, 13);
      disco(com, V1); if (oro && (oroT > 2 || Math.floor(oroT * 8) % 2)) { disco(oro, OR); }
      if (!fin) cu.forEach((c, i) => { g.fillStyle = i ? (i % 2 ? V2 : V1) : '#C8FFE2'; g.fillRect(c[0] * C + 1, c[1] * C + 1, 18, 18); if (!i) { g.fillStyle = NO; const [dx, dy] = dir, x = c[0] * C + 10 + dx * 4, y = c[1] * C + 10 + dy * 4; g.fillRect(x - 2 + dy * 4, y - 2 + dx * 4, 4, 4); g.fillRect(x - 2 - dy * 4, y - 2 - dx * 4, 4, 4); } });
      px.paso(g, dt); if (!empezo) { letra(g, 'FLECHAS O DESLIZA', W / 2, 190, 30, '#fff'); letra(g, 'COME DISQUETES Y NO CHOQUES', W / 2, 218, 18, V1); }
      hud(`${num(pts)} pts · largo ${cu.length} · ${comidos} disquetes`);
      if (fin) { fin -= dt; if (fin <= 0) { q.forEach(f => f()); terminar(pts, t); return false; } }
    });
    return () => { para(); q.forEach(f => f()); };
  }
  window.PR_EXTRA = Object.assign(window.PR_EXTRA || {}, { torre, firewall, gusano });
})();
