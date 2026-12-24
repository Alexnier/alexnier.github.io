/* ALEXNIER · LUMI'S PLAYROOM · chispa para TODOS los juegos (23 dic 2026; Alex: «mejorar estéticamente los que ya estén»).
   Se carga primero. window.PR_FX:
   · sonar(tipo): efectos de consola hechos aquí mismo (sin archivos): punto, oro, golpe, medalla, fin. Botón 🔊 en la barra del juego
     (localStorage «alexnier-pr-mudo»). «Ritmo de la radio» no los usa: ahí manda la canción.
   · fondo(g, clave, W, H, velo): dibuja playroom/img/fondo-<clave>.webp detrás del juego, oscurecido (velo 0–1) para que se lea lo
     importante. Mientras carga, el negro morado de siempre.
     Sin uso desde el 24 dic 2026: los fondos de los juegos son los de retro.js (img/retro/f-*.png).
   · particulas(): chispas de colores (las usan los juegos de arcade.js).
   · mirar(caja, juego): lee el texto del marcador de cada juego y agrega «+puntos» flotante, sacudida y sonido al perder una vida. Así
     los juegos viejos ganan efectos sin tocarlos por dentro. */
(() => {
  const FONDOS = { cartuchos: 'cuarto', pinball: 'cielo', paquete: 'red', popups: 'digital', defensa: 'cuarto', torre: 'cielo', firewall: 'digital' };
  let mudo = localStorage.getItem('alexnier-pr-mudo') === '1', ac = null;
  const nota = (f, t, d, tipo = 'square', v = .05, a = f) => {
    const o = ac.createOscillator(), g = ac.createGain(), i = ac.currentTime + t; o.type = tipo; o.frequency.setValueAtTime(f, i); o.frequency.exponentialRampToValueAtTime(Math.max(30, a), i + d);
    g.gain.setValueAtTime(v, i); g.gain.exponentialRampToValueAtTime(.0001, i + d); o.connect(g).connect(ac.destination); o.start(i); o.stop(i + d + .02);
  };
  const SON = { punto: () => nota(660, 0, .07, 'square', .035, 880), oro: () => { nota(880, 0, .08); nota(1320, .07, .16); }, golpe: () => nota(180, 0, .28, 'sawtooth', .07, 50),
    medalla: () => [523, 659, 784, 1047].forEach((f, i) => nota(f, i * .1, .22, 'square', .05)), fin: () => [440, 349, 262].forEach((f, i) => nota(f, i * .16, .24, 'triangle', .08)) };
  let ultimo = 0;
  function sonar(t) {
    if (mudo || !SON[t]) return; const n = performance.now(); if (t === 'punto' && n - ultimo < 60) return; ultimo = n;
    try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); SON[t](); } catch (_) {}
  }
  const imgs = {};
  function fondo(g, juego, W, H, velo = .55) {
    const k = FONDOS[juego]; g.fillStyle = '#0D0716'; g.fillRect(0, 0, W, H); if (!k) return;
    const im = imgs[k] || (imgs[k] = Object.assign(new Image(), { src: `playroom/img/fondo-${k}.webp` }));
    if (!im.complete || !im.naturalWidth) return;
    const e = Math.max(W / im.naturalWidth, H / im.naturalHeight), w = im.naturalWidth * e, h = im.naturalHeight * e;
    g.drawImage(im, (W - w) / 2, (H - h) / 2, w, h); g.fillStyle = `rgba(13,7,22,${velo})`; g.fillRect(0, 0, W, H);
  }
  function particulas() {
    let xs = [];
    return { crear(x, y, col, n = 12, v = 160) { for (let i = 0; i < n; i++) { const a = Math.random() * 7, f = v * (.3 + Math.random()); xs.push({ x, y, vx: Math.cos(a) * f, vy: Math.sin(a) * f, t: .5 + Math.random() * .3, col, r: 2 + Math.random() * 3 }); } if (xs.length > 260) xs = xs.slice(-260); },
      paso(g, dt) { for (const p of xs) { p.t -= dt; p.vy += 320 * dt; p.x += p.vx * dt; p.y += p.vy * dt; g.globalAlpha = Math.max(0, Math.min(1, p.t * 2)); g.fillStyle = p.col; g.fillRect(p.x - p.r / 2, p.y - p.r / 2, p.r, p.r); } g.globalAlpha = 1; xs = xs.filter(p => p.t > 0); } };
  }
  function mirar(caja, juego) {
    let antes = 0, vidas = null;
    return texto => {
      if (juego === 'ritmo') return;
      const m = /([\d.,\s]+) pts/.exec(texto); if (!m) return;
      const p = +m[1].replace(/\D/g, ''), v = (texto.match(/[♥●]/g) || []).length || (/PC (\d+)\//.exec(texto) || [])[1];
      if (p - antes >= 10) {
        sonar(p - antes >= 40 ? 'oro' : 'punto');
        if (caja.querySelectorAll('.pr-mas').length < 5) { const d = document.createElement('i'); d.className = 'pr-mas' + (p - antes >= 40 ? ' oro' : ''); d.textContent = '+' + (p - antes); d.style.left = 20 + Math.random() * 55 + '%'; caja.appendChild(d); setTimeout(() => d.remove(), 800); }
      }
      if (p !== antes) antes = p;
      if (v != null && vidas != null && +v < +vidas) { sonar('golpe'); caja.classList.remove('pr-tiembla'); void caja.offsetWidth; caja.classList.add('pr-tiembla'); }
      if (v != null) vidas = v;
    };
  }
  window.PR_FX = { sonar, fondo, particulas, mirar, get mudo() { return mudo; }, set mudo(x) { mudo = x; localStorage.setItem('alexnier-pr-mudo', x ? '1' : ''); } };
})();
