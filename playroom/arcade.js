/* 24 dic 2026: se dibujan con retro.js (torre = Super Nintendo; firewall y gusano = Windows 95) y empiezan con pantalla de título. Mismas reglas y puntos. */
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
    const { cv, g } = lienzo(caja), R = PR_RETRO, { r, fin: pasar } = R.pantalla(cv, g), k = R.K, ini = R.inicio(cv), px = FX.particulas(), A = TOR.ALTO; let tt = 0; ['f-azotea', 'lumi', 'lumi-cara'].forEach(R.sprite);
    let pila = [{ x: W / 2 - TOR.ANCHO / 2, w: TOR.ANCHO, c: 0, k: 0 }], cam = 0, pts = 0, combo = 0, t = 0, fin = 0, trozos = [], msg = '', mt = 0, luz = 0, lado = 1, act;
    const nueva = () => { const u = pila.at(-1); lado = -lado; act = { x: lado > 0 ? -u.w : W, w: u.w, d: lado, c: pila.length % 4, k: pila.length % 3 }; }; nueva();
    const yDe = i => H - 46 - A * (i + 1) + cam;
    // plástico de cada tele: cara, luz, sombra
    const TONO = [['#d8d0b0', '#f8f8e8', '#888060'], ['#b068e0', '#e8c0f8', '#602090'], ['#9898a8', '#e0e0e8', '#505068'], ['#f080a8', '#f8d0e0', '#a03060']], BARRAS = ['#f8f8f8', '#f8d048', '#58d8d0', '#58c878', '#c060e0', '#f85070', '#3868d8'];
    function tele(b, y, brillo = 0) {   // y y b van en 360×480
      const x = Math.round(b.x * k), Y = Math.round(y * k), w = Math.round((b.x + b.w) * k) - x, h = Math.round(A * k), [c, l, o] = TONO[b.c]; if (w < 1) return;
      R.caja(r, x - 1, Y - 1, w + 2, h + 1, '#180830'); R.caja(r, x, Y, w, h - 1, o); R.caja(r, x, Y, Math.max(1, w - 1), h - 2, l); R.caja(r, x + 1, Y + 1, w - 2, h - 3, c); if (w > 6) R.dado(r, x + 1, Y + h - 5, w - 2, 3, o);
      const sw = w - 19; if (sw > 4) {
        const sx = x + 3, sy = Y + 3, sh = h - 8; R.caja(r, sx, sy, sw, sh, '#180830'); r.save(); r.beginPath(); r.rect(sx + 1, sy + 1, sw - 2, sh - 2); r.clip();
        if (brillo) R.caja(r, sx, sy, sw, sh, '#f8f8f8'); else if (b.k === 0) for (let i = 0; i < 7; i++) R.caja(r, sx + 1 + Math.floor(i * (sw - 2) / 7), sy + 1, Math.ceil(sw / 7), sh, BARRAS[i]);   // barras de color
        else if (b.k === 1) { R.caja(r, sx, sy, sw, sh, '#203890'); R.caja(r, sx, sy + 8, sw, sh, '#308860'); for (let i = -1; i < sw / 24 + 1; i++) { const q = sx + i * 24 - Math.floor(tt * 14) % 24; R.caja(r, q + 4, sy + 3, 7, 2, '#f8f8f8'); R.caja(r, q + 14, sy + 5, 6, 3, '#e08820'); } R.caja(r, sx + sw / 2 - 2, sy + 5 - (Math.floor(tt * 4) % 3 ? 0 : 2), 4, 4, '#f85070'); }   // un juego
        else for (let j = 0; j < sh; j += 2) for (let i = 0; i < sw; i += 2) R.caja(r, sx + i, sy + j, 2, 2, ['#f8f8f8', '#787890', '#301048', '#c0c0c8'][(i * 7 + j * 13 + Math.floor(tt * 12) * 5 + (i * j >> 2)) % 4]);   // estática
        R.caja(r, sx + 2, sy + 2, Math.min(9, sw / 4), 1, '#f8f8f8'); r.restore(); }
      if (w > 17) { R.caja(r, x + w - 13, Y + 3, 9, 6, '#180830'); R.caja(r, x + w - 12, Y + 4, 3, 3, '#f8d048'); R.caja(r, x + w - 8, Y + 4, 3, 3, l); for (let i = 0; i < 3; i++) R.caja(r, x + w - 13, Y + 11 + i * 2, 9, 1, o); }
    }
    function ambiente() {
      const f = R.sprite('f-azotea'), alto = f.naturalHeight || 320, extra = Math.max(0, alto - 320), d = Math.min(extra, Math.round(cam * k * .35)); R.caja(r, 0, 0, 240, 320, '#100830'); if (f.complete && f.naturalWidth) r.drawImage(f, 0, d - extra);
      for (let i = 0; i < 12; i++) if (Math.sin(tt * 2 + i * 2.3) > .2) R.caja(r, i * 83 % 236, (i * 37 + d) % 120, 1, 1, '#f8f8f8');
      const p = Math.round((H - 46 + cam) * k); if (p < 320) { R.caja(r, 0, p, 240, 320 - p, '#383050'); R.caja(r, 0, p - 1, 240, 1, '#180830'); R.caja(r, 0, p, 240, 2, '#c8b8e0'); R.caja(r, 0, p + 2, 240, 3, '#7868a0'); R.dado(r, 0, p + 5, 240, 5, '#7868a0'); for (let i = 0; i < 8; i++) R.caja(r, i * 32 + 14, p + 5, 1, 30, '#201838'); }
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
      tt += dt; if (!ini.ok) { hud('Toca la pantalla para empezar'); ambiente(); R.titulo(r, tt, 'TORRE', 'DE TELES', R.GR.agua, R.GR.oro, () => { [[150, 0, 0], [138, 1, 1], [144, 2, 2], [120, 3, 0], [96, 0, 1]].forEach(([w, c, n], i) => tele({ x: 172 + [0, 6, -4, 5, -2][i] - w / 2 + 50, w, c, k: n }, 413 - A * (i + 1))); R.pon(r, 'lumi', 40, 276); tele({ x: 176 + Math.sin(tt * 1.6) * 50, w: 92, c: 1, k: 2 }, 178); }); pasar(); return; }
      t += dt; mt -= dt; luz -= dt; if (!fin) { const v = Math.min(TOR.VEL_MAX, TOR.VEL0 + pila.length * 7); act.x += act.d * v * dt; if (act.x > W - act.w * .4) act.d = -1; if (act.x < -act.w * .6) act.d = 1; }
      const meta = Math.max(0, (pila.length - 6) * A); cam += (meta - cam) * Math.min(1, dt * 6);
      ambiente(); if (cam < 60) R.pon(r, 'lumi', 26, (H - 46 + cam) * k);
      pila.forEach((b, i) => { const y = yDe(i); if (y < H + 40) tele(b, y, i === pila.length - 1 && luz > 0); });
      if (!fin) { const x = (act.x + act.w / 2) * k, y = yDe(pila.length) * k; R.linea(r, x, 0, x, y - 9, 1, '#c0c0c8'); R.linea(r, x, y - 9, x - Math.min(26, act.w * k * .35), y - 1, 1, '#c0c0c8'); R.linea(r, x, y - 9, x + Math.min(26, act.w * k * .35), y - 1, 1, '#c0c0c8'); R.caja(r, x - 3, y - 12, 7, 5, '#180830'); R.caja(r, x - 2, y - 11, 5, 3, '#f8d048'); tele(act, yDe(pila.length)); }   // cuelga de la grúa
      for (const q of trozos) { q.vy += 900 * dt; q.y += q.vy * dt; tele(q, q.y); } trozos = trozos.filter(q => q.y < H + 60);
      r.save(); r.scale(k, k); px.paso(r, dt); r.restore();
      R.T(r, 'PUNTOS', 5, 13, { col: '#d8a8f8' }); R.T(r, String(pts).padStart(6, '0'), 5, 26); R.T(r, 'TELES', 236, 13, { al: 'right', col: '#58d8d0' }); R.T(r, String(pila.length - 1), 236, 38, { al: 'right', e: 2, grad: R.GR.oro });
      if (mt > 0) R.T(r, msg, 120, 74 - (0.9 - mt) * 14, { al: 'center', col: Math.floor(mt * 12) % 2 ? '#f8f8f8' : '#f8d048' });
      if (pila.length === 1 && !fin && Math.floor(tt * 2.4) % 3) R.T(r, 'TOCA PARA SOLTAR LA TELE', 120, 60, { al: 'center', col: '#f8d048' });
      if (fin) R.perdio(r, 'SE CAYÓ', 'LA TORRE'); pasar();
      hud(`${num(pts)} pts · ${pila.length - 1} teles · ×${Math.max(1, combo)}`);
      if (fin) { fin -= dt; if (fin <= 0) { q.forEach(f => f()); terminar(pts, t); return false; } }
    });
    return () => { para(); ini.quitar(); q.forEach(f => f()); };
  }

  /* ── Rompe el firewall ── */
  function firewall(caja, hud, terminar) {
    const { cv, g } = lienzo(caja), R = PR_RETRO, { r, fin: pasar } = R.pantalla(cv, g), k = R.K, px = FX.particulas(), CO = 9, BW = 36, BH = 17, Y0 = 56, COL = [RO, LA, MA, '#5BD1C9', OR];
    let nivel = 0, muro = [], bolas = [], regalos = [], bx = W / 2, meta = W / 2, ancho = 70, anT = 0, vidas = FIR.VIDAS, pts = 0, racha = 0, t = 0, mt = 0, msg = '', fin = 0, sac = 0, pega = true, teclas = {}, tt = 0, empezo = false, abre = 0; R.sprite('f-firewall'); R.sprite('lumi-cara');
    const DIB = [(x, y) => y < 5, (x, y) => (x + y) % 2 === 0 || y < 2, (x, y) => Math.abs(x - 4) + y < 7, (x, y) => y !== 2 && x % 4 !== 3, (x, y) => x === 0 || x === 8 || y === 0 || y === 5 || (Math.abs(x - 4) < 2 && y > 1 && y < 4)];
    const vel = () => Math.min(FIR.VEL_MAX, FIR.VEL0 + nivel * 18 + t * .5);
    function pared() { nivel++; const d = DIB[(nivel - 1) % DIB.length]; muro = []; for (let y = 0; y < 7; y++) for (let x = 0; x < CO; x++) if (d(x, y)) { const duro = Math.random() < Math.min(.4, (nivel - 1) * .08); muro.push({ x: 18 + x * BW, y: Y0 + y * BH, c: COL[y % 5], v: duro ? 2 : 1 }); } msg = `FIREWALL ${nivel}`; mt = 1.4; saque(); }
    function saque() { bolas = [{ x: bx, y: H - 52, vx: 0, vy: 0, e: [] }]; pega = true; }
    function lanza() { if (!empezo) { empezo = true; FX.sonar('medalla'); mt = 1.2; return; } if (!pega || mt > 0) return; pega = false; const v = vel(), a = -Math.PI / 2 + (Math.random() - .5) * .7; bolas[0].vx = Math.cos(a) * v; bolas[0].vy = Math.sin(a) * v; }
    pared();
    const mueve = ev => { const r = cv.getBoundingClientRect(); meta = (ev.clientX - r.left) / r.width * W; };
    const q = [oye(cv, 'pointermove', mueve), oye(cv, 'pointerdown', mueve), oye(cv, 'pointerup', lanza),
      oye(window, 'keydown', ev => { if (['ArrowLeft', 'ArrowRight', ' '].includes(ev.key)) ev.preventDefault(); teclas[ev.key] = true; if (ev.key === ' ' || ev.key === 'ArrowUp') lanza(); }), oye(window, 'keyup', ev => { teclas[ev.key] = false; })];
    function rompe(b, bo) {
      b.v--; sac = .08; if (b.v > 0) { px.crear(bo.x, bo.y, PA, 5); return; } racha++; const m = Math.min(4, 1 + Math.floor(racha / 6)); pts += FIR.LADRILLO * m; px.crear(b.x + BW / 2, b.y + BH / 2, b.c, 12);
      if (Math.random() < FIR.REGALO) { const r = Math.random(); regalos.push({ x: b.x + BW / 2, y: b.y, k: r < .45 ? '3' : r < .88 ? '↔' : '♥' }); }
    }
    // cada color: cara, luz, sombra (paleta de 256 colores)
    const TON = { [RO]: ['#f85070', '#f8b0c0', '#901840'], [LA]: ['#c878f8', '#f0d0f8', '#6830a0'], [MA]: ['#9048d0', '#c898f8', '#482078'], '#5BD1C9': ['#58d0c8', '#c0f8f0', '#207880'], [OR]: ['#f8c040', '#f8f0a8', '#a05810'] };
    const CD = ['...####...', '.##wwcc##.', '.#wwwccl#.', '#wwww#lll#', '#yww###lp#', '#yyw###pp#', '#ryyy#www#', '.#rryyww#.', '.##rrww##.', '...####...'], CD2 = ['...####...', '.##lppw##.', '.#cllwww#.', '#ccc#wwww#', '#ccw###wy#', '#www###yy#', '#wwww#yrr#', '.#pwwyyr#.', '.##ppyy##.', '...####...'];
    const COR = ['.##.##.', '#rr#rr#', '#rwrrr#', '#rrrrr#', '.#rrr#.', '..#r#..', '...#...'];
    function ladrillo(m) {
      const x = Math.round(m.x * k), y = Math.round(m.y * k), w = Math.round((m.x + BW) * k) - x, h = Math.round((m.y + BH) * k) - y, [c, l, o] = m.v > 1 ? ['#b8b8c0', '#f8f8f8', '#585868'] : TON[m.c];
      R.caja(r, x, y, w, h, '#100420'); R.caja(r, x + 1, y + 1, w - 2, h - 2, o); R.caja(r, x + 1, y + 1, w - 3, h - 3, l); R.caja(r, x + 2, y + 2, w - 4, h - 4, c); R.dado(r, x + 2, y + h - 5, w - 4, 2, o);
      if (m.v > 1) { R.caja(r, x + 9, y + 4, 6, 5, '#100420'); R.caja(r, x + 10, y + 2, 4, 1, '#100420'); R.caja(r, x + 10, y + 3, 1, 1, '#100420'); R.caja(r, x + 13, y + 3, 1, 1, '#100420'); R.caja(r, x + 11, y + 6, 2, 1, '#f8d048'); for (const q of [3, w - 5]) R.caja(r, x + q, y + 4, 2, 2, o); }
      else { R.caja(r, x + 8, y + 4, 8, 3, '#100420'); R.caja(r, x + 9, y + 5, 6, 1, l); for (const q of [6, 16]) { R.caja(r, x + q, y + 4, 1, 1, l); R.caja(r, x + q, y + 6, 1, 1, l); } }
    }
    function marco() { R.bisel(r, 0, 0, 240, 320); R.barra95(r, 3, 3, 234, 'FIREWALL.EXE'); R.caja(r, 2, 17, 236, 1, '#808080'); }
    function fondo() { const f = R.sprite('f-firewall'); r.save(); r.beginPath(); r.rect(4, 20, 232, 278); r.clip(); if (f.complete && f.naturalWidth) r.drawImage(f, 0, 0); else R.caja(r, 0, 18, 240, 280, '#100420');
      if (sac > 0 || Math.sin(tt * 1.7) > .93) { R.caja(r, 109, 119, 6, 2, '#f83040'); R.caja(r, 126, 119, 6, 2, '#f83040'); }   // al demonio se le prenden los ojos
      for (let i = 0; i < 9; i++) { const y = 296 - (tt * (18 + i * 5) + i * 47) % 270; R.caja(r, 14 + i * 26, y, 1, 3, i % 2 ? '#58d8d0' : '#a858e8'); } }   // datos que suben
    function escena() {
      marco(); fondo(); const tx = sac > 0 ? (Math.random() < .5 ? -1 : 1) : 0; r.translate(tx, 0);
      for (const m of muro) R.dado(r, Math.round(m.x * k) + 3, Math.round(m.y * k) + 4, 24, 11, '#000000'); for (const m of muro) ladrillo(m);
      for (const q of regalos) { const x = Math.round(q.x * k), y = Math.round(q.y * k); R.bisel(r, x - 9, y - 9, 18, 18, false, q.k === '♥' ? '#f8b0c0' : '#f8e088'); if (q.k === '♥') R.dib(r, 'cor', COR, x, y); else if (q.k === '3') { for (const [i, j] of [[-3, 2], [3, 2], [0, -3]]) { R.caja(r, x + i - 2, y + j - 2, 4, 4, '#180830'); R.caja(r, x + i - 1, y + j - 1, 2, 2, '#f8f8f8'); } } else { R.caja(r, x - 5, y - 1, 10, 2, '#180830'); for (const s of [-1, 1]) { R.caja(r, x + s * 4 - (s > 0 ? 0 : 1), y - 3, 1, 6, '#180830'); R.caja(r, x + s * 5 - (s > 0 ? 0 : 1), y - 2, 1, 4, '#180830'); } } }
      for (const b of bolas) { b.e.forEach((e, i) => { if (i % 2 && i < 8) R.dado(r, Math.round(e[0] * k) - 2, Math.round(e[1] * k) - 2, 5, 5, i > 5 ? '#d8a8f8' : '#6828a8'); }); R.dib(r, 'cd' + Math.floor(t * 9) % 2, Math.floor(t * 9) % 2 ? CD2 : CD, b.x * k, b.y * k); }
      const x = Math.round((bx - ancho / 2) * k), y = 285, w = Math.round(ancho * k); R.dado(r, x + 2, y + 4, w, 12, '#000000');   // teclado beige
      R.caja(r, x - 1, y - 1, w + 2, 14, '#180830'); R.caja(r, x, y, w, 12, anT > 0 ? '#a05810' : '#888060'); R.caja(r, x, y, w - 1, 11, '#f8f8e8'); R.caja(r, x + 1, y + 1, w - 2, 10, anT > 0 ? '#f8d048' : '#d8d0b0');
      const n = Math.floor((w - 4) / 5), x0 = x + Math.floor((w - n * 5 + 1) / 2); for (let f = 0; f < 3; f++) for (let q = 0; q < n; q++) { if (f === 2 && q > 1 && q < n - 2) { if (q === 2) { R.caja(r, x0 + q * 5, y + 8, (n - 4) * 5 - 1, 2, '#888060'); R.caja(r, x0 + q * 5, y + 8, (n - 4) * 5 - 2, 1, '#f8f8e8'); } continue; } R.caja(r, x0 + q * 5, y + 2 + f * 3, 4, 2, '#888060'); R.caja(r, x0 + q * 5, y + 2 + f * 3, 3, 1, f === 0 && q === 0 ? '#f85070' : '#f8f8e8'); }
      r.save(); r.scale(k, k); px.paso(r, 1 / 60); r.restore(); r.restore(); r.setTransform(1, 0, 0, 1, 0, 0);
      R.caja(r, 2, 298, 236, 20, '#c0c0c0'); R.caja(r, 2, 298, 236, 1, '#ffffff'); R.led(r, pts, 4, 299, 6); R.led(r, nivel, 213, 299, 2); R.T(r, 'PARED', 209, 313, { col: '#000000', borde: null, al: 'right' });   // barra de estado
      for (let i = 0; i < 5; i++) if (i < vidas) R.dib(r, 'cor', COR, 76 + i * 10, 309); const mu = Math.min(4, 1 + Math.floor(racha / 6)); if (mu > 1) R.T(r, '×' + mu, 128, 313, { col: '#a01848', borde: null });
      if (mt > 0 && !fin) dialogo('Aviso', [`Firewall ${nivel} detectado`, nivel > 1 ? 'Pared más dura.' : '¿Romper la pared?'], 'Aceptar'); else if (pega && !fin && Math.floor(tt * 2.4) % 2 === 0) R.T(r, 'TOCA PARA LANZAR', 120, 230, { al: 'center', col: '#f8d048' });
      if (fin) dialogo('Error', ['FIREWALL.EXE realizó una', 'operación no válida.'], 'Cerrar', 214);
    }
    const dialogo = (...a) => R.dialogo(r, ...a);
    function titulo() { sac = 0; marco(); fondo(); r.restore(); R.dado(r, 4, 20, 232, 276, '#100420'); const d = Math.round(Math.sin(tt * 2) * 1.5);
      R.T(r, 'ROMPE EL', 120, 62 + d, { al: 'center', e: 3, grad: ['#f8f8f8', '#c0f8f0', '#58d0c8', '#207880'], sombra: 2 }); R.T(r, 'FIREWALL', 120, 100 + d, { al: 'center', e: 3, grad: ['#f8f0a8', '#f8c040', '#f85070', '#901840'], sombra: 2 });
      for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) ladrillo({ x: 18 + i * BW, y: 172 + j * BH, c: COL[(i + j) % 5], v: (i + j) % 4 === 3 ? 2 : 1 });
      dialogo('Lumi 98', ['¿Ejecutar', 'FIREWALL.EXE?'], 'Aceptar', 166); R.pon(r, 'lumi-cara', 192, 212); if (Math.floor(tt * 2.4) % 2 === 0) R.T(r, 'PRESIONA PARA EMPEZAR', 120, 276, { al: 'center', col: '#f8d048' });
      R.caja(r, 2, 296, 236, 22, '#c0c0c0'); R.caja(r, 2, 296, 236, 1, '#ffffff'); R.T(r, '© 1998 ALEXNIER', 120, 312, { al: 'center', col: '#000000', borde: null }); pasar(); }
    const para = bucle(dt => {
      tt += dt; if (!empezo) { hud('Toca la pantalla para empezar'); titulo(); return; }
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
      escena(); pasar();
      hud(`${'♥'.repeat(Math.max(0, vidas))} · ${num(pts)} pts · ×${Math.min(4, 1 + Math.floor(racha / 6))} · pared ${nivel}`);
      if (fin) { fin -= dt * .6; if (fin <= 0) { q.forEach(f => f()); terminar(pts, t); return false; } }
    });
    return () => { para(); q.forEach(f => f()); };
  }

  /* ── Gusano de la red ── */
  function gusano(caja, hud, terminar) {
    const { cv, g } = lienzo(caja), R = PR_RETRO, { r, fin: pasar } = R.pantalla(cv, g), k = R.K, ini = R.inicio(cv), fx = R.flota(), px = FX.particulas(), C = 20, V1 = '#f8a8c8'; let tt = 0; ['f-tablero', 'cabeza', 'cabeza-grande', 'lumi-cara'].forEach(R.sprite);
    let cu = [[8, 12], [7, 12], [6, 12]], dir = [1, 0], cola = [], com, oro = null, oroT = 0, pts = 0, t = 0, ac = 0, crece = 0, fin = 0, empezo = false, comidos = 0, luz = 0;
    const libre = () => { let p; do p = [Math.floor(Math.random() * GUS.N), 1 + Math.floor(Math.random() * (GUS.M - 1))]; while (cu.some(c => c[0] === p[0] && c[1] === p[1]) || com && com[0] === p[0] && com[1] === p[1]); return p; }; com = libre();
    const gira = d => { const u = cola.at(-1) || dir; empezo = true; if (cola.length < 3 && (d[0] !== -u[0] || d[1] !== -u[1]) && (d[0] !== u[0] || d[1] !== u[1])) cola.push(d); };
    const TE = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1], arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] }; let toque = null;
    const q = [oye(window, 'keydown', ev => { const d = TE[ev.key.toLowerCase()]; if (d) { ev.preventDefault(); gira(d); } }), oye(cv, 'pointerdown', ev => { toque = [ev.clientX, ev.clientY]; empezo = true; }),
      oye(cv, 'pointermove', ev => { if (!toque) return; const x = ev.clientX - toque[0], y = ev.clientY - toque[1]; if (Math.max(Math.abs(x), Math.abs(y)) < 22) return; gira(Math.abs(x) > Math.abs(y) ? [Math.sign(x), 0] : [0, Math.sign(y)]); toque = [ev.clientX, ev.clientY]; }), oye(window, 'pointerup', () => { toque = null; })];
    // el tablero mide 18×23 cuadros de 13 pixeles, dentro de la ventana
    const cx = p => 3 + p[0] * 13 + 6, cy = p => 18 + (p[1] - 1) * 13 + 6;
    const BOLA = ['...#####...', '..#lllrr#..', '.#llwlrrr#.', '#llwwlrrrr#', '#lllllrrrr#', '#rlrrrrrrR#', '#rrrrrrrrR#', '#rrrrrrrRR#', '.#rrrrrRR#.', '..#RRRRR#..', '...#####...'], BOLA2 = BOLA.map(f => f.replace(/r/g, 'p').replace(/R/g, 'P'));
    function tablero() { R.marco95(r, 'GUSANO.EXE'); r.save(); r.beginPath(); r.rect(3, 18, 234, 299); r.clip(); R.fondo(r, 'f-tablero'); R.dado(r, 3, 18, 234, 299, '#180830'); r.fillStyle = 'rgba(168,88,232,.10)'; for (let x = 0; x < GUS.N; x++) for (let y = 1; y < GUS.M; y++) if ((x + y) % 2) r.fillRect(3 + x * 13, 18 + (y - 1) * 13, 13, 13); r.restore(); }
    function cuerpo(xs, d) { for (let i = xs.length - 1; i > 0; i--) { const [x, y] = [cx(xs[i]), cy(xs[i])], [a, b] = [cx(xs[i - 1]), cy(xs[i - 1])]; R.dib(r, i % 3 ? 'bola' : 'bola2', i % 3 ? BOLA : BOLA2, x, y); if (Math.abs(a - x) + Math.abs(b - y) === 13) R.caja(r, (a + x) / 2 - 2, (b + y) / 2 - 2, 4, 4, '#f85070'); }
      const f = R.sprite('cabeza'); if (!f.naturalWidth) return; r.save(); r.translate(cx(xs[0]) + .5, cy(xs[0]) + .5); r.rotate(d[0] ? d[0] * Math.PI / 2 : d[1] > 0 ? Math.PI : 0); r.drawImage(f, -Math.floor(f.naturalWidth / 2), -Math.floor(f.naturalHeight / 2)); r.restore(); }
    const para = bucle(dt => {
      tt += dt; if (!ini.ok) { hud('Toca la pantalla para empezar'); tablero(); R.dado(r, 3, 18, 234, 299, '#180830'); const d = Math.round(Math.sin(tt * 2) * 1.5); R.rotulo(r, 'GUSANO', 62 + d, R.GR.rosa); R.rotulo(r, 'DE LA RED', 100 + d, R.GR.lila);
        R.dialogo(r, 'Lumi 98', ['¿Soltar al gusano', 'en la red?'], 'Aceptar', 186); for (let i = 6; i > 0; i--) R.dib(r, i % 3 ? 'bola' : 'bola2', i % 3 ? BOLA : BOLA2, 118 - i * 12, 152 + Math.sin(tt * 6 - i * .7) * 5); R.pon(r, 'cabeza-grande', 124, 150 + Math.sin(tt * 6) * 5, { centro: true }); R.disco(r, 172, 152); R.disco(r, 196, 152, true);
        if (Math.floor(tt * 2.4) % 2 === 0) R.T(r, 'PRESIONA PARA EMPEZAR', 120, 296, { al: 'center', col: '#f8d048' }); pasar(); return; }
      t += dt; luz -= dt; if (empezo && !fin) {
        ac += dt; if (oro) { oroT -= dt; if (oroT <= 0) oro = null; } const paso = Math.max(GUS.PASO_MIN, GUS.PASO0 - comidos * .003);
        while (ac >= paso && !fin) {
          ac -= paso; if (cola.length) dir = cola.shift(); const c = [cu[0][0] + dir[0], cu[0][1] + dir[1]];
          if (c[0] < 0 || c[0] >= GUS.N || c[1] < 1 || c[1] >= GUS.M || cu.slice(0, crece ? undefined : -1).some(x => x[0] === c[0] && x[1] === c[1])) { fin = 1; FX.sonar('fin'); cu.forEach(x => px.crear(x[0] * C + 10, x[1] * C + 10, V1, 4)); break; }
          cu.unshift(c); if (crece) crece--; else cu.pop();
          if (c[0] === com[0] && c[1] === com[1]) { comidos++; crece += 1; const n = GUS.PTS + 5 * Math.floor(comidos / 5); pts += n; fx.mas(cx(c), cy(c) - 6, n); luz = .1; px.crear(c[0] * C + 10, c[1] * C + 10, V1, 14); com = libre(); if (comidos % 5 === 0) { oro = libre(); oroT = 6; } }
          if (oro && c[0] === oro[0] && c[1] === oro[1]) { pts += GUS.ORO; fx.mas(cx(c), cy(c) - 6, GUS.ORO); oro = null; px.crear(c[0] * C + 10, c[1] * C + 10, OR, 26, 230); }
        }
      }
      tablero(); const b = Math.floor(tt * 4) % 2; R.disco(r, cx(com), cy(com) - b); if (oro && (oroT > 2 || Math.floor(oroT * 8) % 2)) R.disco(r, cx(oro), cy(oro) - b, true);
      if (!fin) cuerpo(cu, dir); r.save(); r.scale(k, k); px.paso(r, dt); r.restore(); fx.paso(r, dt); R.T(r, String(pts).padStart(5, '0'), 196, 14, { al: 'right', col: '#f8d048', borde: null });
      if (!empezo) { R.T(r, 'FLECHAS O DESLIZA', 120, 100, { al: 'center', col: '#f8d048' }); R.T(r, 'Come disquetes y no choques', 120, 116, { al: 'center' }); }
      if (fin) R.dialogo(r, 'Error', ['GUSANO.EXE chocó', 'y dejó de funcionar.'], 'Cerrar', 226); pasar();
      hud(`${num(pts)} pts · largo ${cu.length} · ${comidos} disquetes`);
      if (fin) { fin -= dt; if (fin <= 0) { q.forEach(f => f()); terminar(pts, t); return false; } }
    });
    return () => { para(); ini.quitar(); q.forEach(f => f()); };
  }
  window.PR_EXTRA = Object.assign(window.PR_EXTRA || {}, { torre, firewall, gusano });
})();
