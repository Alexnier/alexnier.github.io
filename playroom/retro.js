/* ALEXNIER · LUMI'S PLAYROOM · motor «juegos de los 90» (24 dic 2026; Alex: «que parezca como de PC de ese tiempo o de Super Nintendo»).
   La usan los 10 juegos (Alex vio la muestra de dos y dijo «haz los otros ocho y publica los 10»). Todo se dibuja en un lienzo de 240×320 pixeles reales y se agranda ×4 sin suavizar: un solo tamaño de pixel en toda la pantalla
   (nada de letras o sprites con pixeles de otro tamaño). Reglas de la época: colores RGB555 del Super Nintendo, 15 por personaje, contorno
   con tinte, destello blanco y pausa corta al golpear, explosión por cuadros, y ventanas con el bisel gris de Windows 95.
   Los juegos siguen midiendo en 360×480: aquí se convierte con K (2/3). Se carga después de fx.js y antes de flash.js, arcade.js, ritmo.js y playroom.js. window.PR_RETRO:
   · pantalla(cv, g) → {r, fin()}: r = contexto de 240×320; fin() lo pasa al canvas del juego.
   · T(r, texto, x, y, {col, borde, al, e, grad, sombra}): letra BoldPixels sin suavizado (e = tamaño ×1, ×2…; grad = lista de colores por renglón).
   · sprite(nombre), pon(r, nombre, x, y, {w0, flip, blanco, dy, sx, sy}): playroom/img/retro/<nombre>.png, con los pies en (x, y).
   · boom(r, x, y, t): explosión (t de 0 a 1). · dado: trama (dithering). · linea(r, x0, y0, x1, y1, ancho, color): recta de pixeles.
   · Windows 95: bisel, barra95, led, dialogo(r, título, renglones, botón, y), marco95(r, título).
   · Super Nintendo: hudSNES, titulo(r, tt, l1, l2, g1, g2, dibujos), rotulo, perdio(r, l1, l2), corazon.
   · inicio(cv) → {ok, quitar()}: el primer toque (o Enter, espacio, flecha) solo quita la pantalla de título. · flota(): «+puntos».
   Familias: SNES = defensa, cartuchos, torre, paquete, ritmo; PC con Windows 95 = firewall, popups, gusano, pinball, memorama.
   Las imágenes se hacen con ~/alexnier/studio/playroom_retro (ahí está cómo). Letra: BoldPixels, de Yūki
   (YukiPixels), CC BY 4.0, con crédito al pie de la página. Reglas, puntos y monedas NO viven aquí: están en cada juego y en el bot.
   Opciones (aquí): RW, RH, VECES. */
(() => {
  const RW = 240, RH = 320, VECES = 4, K = RW / 360;
  const I = {}, sprite = n => I[n] || (I[n] = Object.assign(new Image(), { src: `playroom/img/retro/${n}.png` }));
  const lz = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); const x = c.getContext('2d', { willReadFrequently: false }); x.imageSmoothingEnabled = false; return [c, x]; };
  const listo = document.fonts.load('16px BoldPixels').catch(() => {});

  function pantalla(cv, g) {
    cv.width = RW * VECES; cv.height = RH * VECES; cv.parentElement?.classList.add('retro'); const [c, r] = lz(RW, RH);
    return { r, fin() { g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(c, 0, 0, cv.width, cv.height); } };
  }

  /* ── letra ── */
  const LET = new Map(); let hay = false; listo.then(() => { hay = true; LET.clear(); });
  function masca(t, col, grad) {
    const k = t + '|' + col + '|' + (grad || ''); let m = LET.get(k); if (m) return m;
    const [c, x] = lz(1, 1); x.font = '16px BoldPixels,monospace'; const w = Math.ceil(x.measureText(t).width) + 2, [d, y] = lz(w, 20);
    y.font = '16px BoldPixels,monospace'; y.fillStyle = '#fff'; y.fillText(t, 1, 15);
    const p = y.getImageData(0, 0, w, 20), rgb = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)), cs = grad ? grad.map(rgb) : [rgb(col)];
    let a = 20, b = 0; for (let j = 0; j < 20; j++) for (let i = 0; i < w; i++) if (p.data[(j * w + i) * 4 + 3] > 110) { a = Math.min(a, j); b = Math.max(b, j); }
    for (let j = 0; j < 20; j++) for (let i = 0; i < w; i++) { const q = (j * w + i) * 4, si = p.data[q + 3] > 110, cc = cs[Math.max(0, Math.min(cs.length - 1, Math.floor((j - a) / Math.max(1, b - a + 1) * cs.length)))]; p.data[q] = cc[0]; p.data[q + 1] = cc[1]; p.data[q + 2] = cc[2]; p.data[q + 3] = si ? 255 : 0; }
    y.putImageData(p, 0, 0); if (LET.size > 400) LET.clear(); m = { c: d, w, h: 20 }; if (hay) LET.set(k, m); return m;
  }
  function T(r, t, x, y, { col = '#ffffff', borde = '#180830', al = 'left', e = 1, grad = null, sombra = 1 } = {}) {
    t = String(t); const m = masca(t, col, grad), w = m.w * e, h = m.h * e; x = Math.round(al === 'center' ? x - w / 2 : al === 'right' ? x - w : x); y = Math.round(y - 15 * e);
    if (borde) { const b = masca(t, borde); for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [1, -1], [-1, 1]]) r.drawImage(b.c, x + i * e, y + j * e, w, h); if (sombra) for (let s = 2; s <= sombra + 1; s++) r.drawImage(b.c, x + e, y + s * e, w, h); }
    r.drawImage(m.c, x, y, w, h); return w;
  }

  /* ── sprites ── */
  const BL = {};
  function blanco(n, im) { if (BL[n]) return BL[n]; const [c, x] = lz(im.naturalWidth, im.naturalHeight); x.drawImage(im, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); return BL[n] = c; }
  function pon(r, n, x, y, { flip = false, luz = false, sx = 1, sy = 1, centro = false } = {}) {
    const im = sprite(n); if (!im.complete || !im.naturalWidth) return; const w = Math.round(im.naturalWidth * sx), h = Math.round(im.naturalHeight * sy), f = luz ? blanco(n, im) : im;
    x = Math.round(x - w / 2); y = Math.round(centro ? y - h / 2 : y - h);
    if (flip) { r.save(); r.translate(x + w, y); r.scale(-1, 1); r.drawImage(f, 0, 0, w, h); r.restore(); } else r.drawImage(f, x, y, w, h);
  }
  function sombra(r, x, y, w) { r.fillStyle = '#100820'; x = Math.round(x); y = Math.round(y); for (let i = -w; i <= w; i++) for (let j = -2; j <= 1; j++) if ((i * i) / (w * w) + (j * j) / 5 < 1 && (x + i + y + j) % 2) r.fillRect(x + i, y + j, 1, 1); }
  // dibujo desde texto: cada letra es un color de PAL
  const PAL = { '#': '#180830', w: '#f8f8f8', g: '#c0c0c8', G: '#787890', p: '#a858e8', P: '#6828a8', l: '#d8a8f8', y: '#f8d048', o: '#e08820', r: '#f85070', R: '#a01848', c: '#58d8d0', C: '#208898', v: '#80e0a8', V: '#308860', b: '#3868d8', B: '#182878' };
  const DIB = {}; function dib(r, nombre, filas, x, y) { let c = DIB[nombre]; if (!c) { const [d, q] = lz(filas[0].length, filas.length); filas.forEach((f, j) => [...f].forEach((k, i) => { if (PAL[k]) { q.fillStyle = PAL[k]; q.fillRect(i, j, 1, 1); } })); c = DIB[nombre] = d; } r.drawImage(c, Math.round(x - c.width / 2), Math.round(y - c.height / 2)); }

  /* ── explosión de 5 cuadros ── */
  function boom(r, x, y, t, e = 1) {
    x = Math.round(x); y = Math.round(y); const k = Math.min(4, Math.floor(t * 5)), disco = (R, c, hueco = 0) => { R = Math.round(R * e); r.fillStyle = c; for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const d = i * i + j * j; if (d <= R * R && d >= hueco * hueco * e * e) r.fillRect(x + i, y + j, 1, 1); } };
    if (k === 0) { disco(7, '#f8f8f8'); } else if (k === 1) { disco(11, '#f85070'); disco(9, '#f8d048'); disco(5, '#f8f8f8'); } else if (k === 2) { disco(14, '#a01848', 6); disco(12, '#f8a030', 7); disco(10, '#f8d048', 8); }
    if (k >= 2) for (let i = 0; i < 8; i++) { const a = i * .785 + .3, d = (9 + (k - 1) * 4) * e, s = Math.max(1, 5 - k); r.fillStyle = k === 4 ? '#a858e8' : i % 2 ? '#f8d048' : '#f8f8f8'; r.fillRect(Math.round(x + Math.cos(a) * d - s / 2), Math.round(y + Math.sin(a) * d - s / 2), s, s); }
  }

  /* ── Windows 95 ── */
  const caja = (r, x, y, w, h, c) => { r.fillStyle = c; r.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  function bisel(r, x, y, w, h, hundido = false, cara = '#c0c0c0') {
    const [a, b, c, d] = hundido ? ['#808080', '#000000', '#ffffff', '#dfdfdf'] : ['#ffffff', '#dfdfdf', '#000000', '#808080'];
    caja(r, x, y, w, h, c); caja(r, x, y, w - 1, h - 1, a); caja(r, x + 1, y + 1, w - 2, h - 2, d); caja(r, x + 1, y + 1, w - 3, h - 3, b); caja(r, x + 2, y + 2, w - 4, h - 4, cara);
  }
  function barra95(r, x, y, w, t, activa = true, solo = false, col = null) {   // solo = nada más la ✕; col = [oscuro, claro]   // título con el azul que se degrada (aquí al morado del canal), en franjas de 256 colores
    const a = col ? col[0] : activa ? [40, 8, 104] : [96, 96, 104], b = col ? col[1] : activa ? [168, 88, 232] : [168, 168, 176], n = 16; for (let i = 0; i < n; i++) caja(r, x + Math.floor(i * w / n), y, Math.ceil(w / n), 13, `rgb(${a.map((v, k) => Math.round(v + (b[k] - v) * i / (n - 1))).join()})`);
    T(r, t, x + 2, y + 11, { borde: null }); [['×', 12], ['□', 24], ['_', 35]].slice(0, solo ? 1 : 3).forEach(([s, d]) => { const bx = x + w - d; bisel(r, bx, y + 1, 11, 11); r.fillStyle = '#000'; if (s === '×') for (let i = 0; i < 5; i++) { r.fillRect(bx + 3 + i, y + 4 + i, 1, 1); r.fillRect(bx + 7 - i, y + 4 + i, 1, 1); } else if (s === '□') { r.fillRect(bx + 3, y + 3, 6, 2); r.fillRect(bx + 3, y + 3, 1, 6); r.fillRect(bx + 8, y + 3, 1, 6); r.fillRect(bx + 3, y + 8, 6, 1); } else r.fillRect(bx + 3, y + 8, 4, 2); });
  }
  const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g' };
  function led(r, n, x, y, cifras = 3) {   // contador rojo de 7 segmentos
    bisel(r, x, y, cifras * 9 + 4, 19, true, '#200008'); String(Math.max(0, n)).padStart(cifras, '0').slice(-cifras).split('').forEach((d, i) => { const X = x + 3 + i * 9, Y = y + 3, s = { a: [1, 0, 5, 1], g: [1, 6, 5, 1], d: [1, 12, 5, 1], f: [0, 1, 1, 5], b: [6, 1, 1, 5], e: [0, 7, 1, 5], c: [6, 7, 1, 5] }; for (const k in s) { r.fillStyle = (SEG[d] || '').includes(k) ? '#f83040' : '#480010'; r.fillRect(X + s[k][0], Y + s[k][1], s[k][2], s[k][3]); } });
  }
  const TRA = {};   // trama de tablero (dithering), como patrón para que no pese en el celular
  function dado(r, x, y, w, h, c) { if (!TRA[c]) { const [d, q] = lz(2, 2); q.fillStyle = c; q.fillRect(0, 0, 1, 1); q.fillRect(1, 1, 1, 1); TRA[c] = r.createPattern(d, 'repeat'); } r.fillStyle = TRA[c]; r.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  const ancho = t => masca(String(t), '#ffffff').w;
  function linea(r, x0, y0, x1, y1, a, c) { r.fillStyle = c; const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))), m = a / 2; for (let i = 0; i <= n; i++) r.fillRect(Math.round(x0 + (x1 - x0) * i / n - m), Math.round(y0 + (y1 - y0) * i / n - m), a, a); }

  /* ── piezas que comparten los juegos ── */
  const GR = { lila: ['#f8f8f8', '#f8d8f8', '#d8a8f8', '#a858e8', '#6828a8'], oro: ['#f8f8f8', '#f8f098', '#f8c030', '#e08820', '#a04818'], agua: ['#f8f8f8', '#c0f8f0', '#58d0c8', '#207880'], rosa: ['#f8a8b0', '#f85070', '#a01848'] };
  const COR = ['.##.##.', '#rr#rr#', '#rwrrr#', '#rrrrr#', '.#rrr#.', '..#r#..', '...#...'], COR0 = COR.map(f => f.replace(/[rw]/g, 'G'));
  const DISCO = ['###########', '#pp#ggg#pp#', '#pp#g#g#pp#', '#pp#ggg#pp#', '#ppppppppp#', '#pwwwwwwwp#', '#pwGGGGGwp#', '#pwwwwwwwp#', '#pwGGGwwwp#', '#pwwwwwwwp#', '###########'], DISCO_ORO = DISCO.map(f => f.replace(/p/g, 'y').replace(/G/g, 'o'));
  const corazon = (r, x, y, si = true) => dib(r, si ? 'cor' : 'cor0', si ? COR : COR0, x, y);
  const disco = (r, x, y, oro = false) => dib(r, oro ? 'disco-oro' : 'disco', oro ? DISCO_ORO : DISCO, x, y);
  function rotulo(r, t, y, grad, e = 3) { while (e > 1 && masca(t, '#ffffff').w * e > 238) e--; T(r, t, 120, y, { al: 'center', e, grad, sombra: 2 }); }
  function fondo(r, n, dy = 0) { const f = sprite(n); if (f.complete && f.naturalWidth) r.drawImage(f, 0, dy); else caja(r, 0, 0, RW, RH, '#180830'); }
  function titulo(r, tt, l1, l2, g1, g2, dibujos) {   // pantalla de título de consola
    dado(r, 0, 0, RW, RH, '#180830'); dibujos?.(); const d = Math.round(Math.sin(tt * 2) * 1.5); rotulo(r, l1, 44 + d, g1); rotulo(r, l2, 82 + d, g2);
    caja(r, 0, 276, 240, 44, '#180830'); caja(r, 0, 275, 240, 1, '#a858e8'); caja(r, 0, 295, 240, 1, '#a858e8');
    if (Math.floor(tt * 2.4) % 2 === 0) T(r, 'PRESIONA START', 120, 290, { al: 'center', col: '#f8d048', borde: null }); T(r, '© 1998 ALEXNIER', 120, 314, { al: 'center', col: '#d8a8f8' });
  }
  function hudSNES(r, vidas, max, pts, medio = '') {
    caja(r, 0, 0, 240, 30, '#180830'); caja(r, 0, 30, 240, 1, '#d8a8f8'); caja(r, 0, 31, 240, 1, '#6828a8'); dado(r, 0, 32, 240, 2, '#180830');
    caja(r, 3, 2, 38, 26, '#a858e8'); caja(r, 4, 3, 36, 24, '#401868'); pon(r, 'lumi-cara', 22, 28); T(r, 'LUMI', 45, 13, { col: '#f8d048' }); for (let i = 0; i < max; i++) corazon(r, 49 + i * 10, 22, i < vidas);
    T(r, 'PUNTOS', 236, 13, { col: '#d8a8f8', al: 'right' }); T(r, String(pts).padStart(6, '0'), 236, 27, { al: 'right' }); if (medio) T(r, medio, 140, 20, { al: 'center', col: '#58d8d0' });
  }
  function perdio(r, l1, l2) { dado(r, 0, 0, RW, RH, '#180830'); rotulo(r, l1, 262, GR.rosa); if (l2) rotulo(r, l2, 300, GR.rosa); }   // abajo: la tarjeta de puntos (#pr-fin) tapa el centro
  function marco95(r, t) { bisel(r, 0, 0, 240, 320); barra95(r, 3, 3, 234, t); }
  function dialogo(r, t1, ls, bot, y = 176) {
    const w = 196, h = 82, x = 22; dado(r, x + 4, y + 4, w, h, '#000000'); bisel(r, x, y, w, h); barra95(r, x + 3, y + 3, w - 6, t1);
    for (let j = 0; j < 20; j++) { const q = Math.floor(j / 2); caja(r, x + 22 - q, y + 25 + j, q * 2 + 1, 1, j === 19 ? '#000' : '#f8d048'); } caja(r, x + 21, y + 32, 3, 6, '#000'); caja(r, x + 21, y + 40, 3, 2, '#000');
    ls.forEach((l, i) => T(r, l, x + 40, y + 34 + i * 13, { col: '#000000', borde: null })); bisel(r, x + w / 2 - 34, y + 57, 68, 19); T(r, bot, x + w / 2, y + 71, { col: '#000000', borde: null, al: 'center' });
  }
  function inicio(cv) {
    const o = { ok: false, quitar }, va = ev => { ev.preventDefault(); ev.stopImmediatePropagation(); o.ok = true; quitar(); window.PR_FX?.sonar('medalla'); };
    const kd = ev => { if (!ev.repeat && [' ', 'Enter', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(ev.key) && !ev.target.closest?.('input,textarea,select')) va(ev); };
    function quitar() { cv.removeEventListener('pointerdown', va, true); removeEventListener('keydown', kd, true); }
    cv.addEventListener('pointerdown', va, true); addEventListener('keydown', kd, true); return o;
  }
  function flota() { let xs = [], bs = []; return { mas(x, y, n) { xs.push({ x, y, n, t: 0 }); }, bum(x, y, e = 1) { bs.push({ x, y, e, t: 0 }); }, paso(r, dt) { bs = bs.filter(b => (b.t += dt) < .38); xs = xs.filter(b => (b.t += dt) < .7); for (const b of bs) boom(r, b.x, b.y, b.t / .38, b.e); for (const q of xs) T(r, '+' + q.n, Math.max(14, Math.min(226, q.x)), q.y - q.t * 26, { al: 'center', col: q.n > 19 ? '#f8d048' : '#f8f8f8' }); } }; }

  window.PR_RETRO = { RW, RH, K, pantalla, T, ancho, sprite, pon, sombra, dib, boom, bisel, barra95, led, dado, caja, linea, listo, GR, corazon, disco, rotulo, fondo, titulo, hudSNES, perdio, marco95, dialogo, inicio, flota };
})();
