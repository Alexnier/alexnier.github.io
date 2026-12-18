/* ALEXNIER · LUMI LOFI (18 dic 2026; Alex: «un lofi Lumi para que la gente pueda entrar a escuchar música»).
   1. CANCIONES: lofi/lofi.json ({nombre, canciones: [{n, titulo, en, estilo, archivo, seg[, nota]}]}; lo escribe studio/lofi_lumi.py y
      manda). Cada una sale como `título “English title”` (como la radio). Siempre en aleatorio sin repetir hasta oírlas todas, y
      la siguiente al terminar. Si todavía no hay canciones, lo dice.
   2. LLUVIA: se ve (canvas, LLUVIA_GOTAS gotas) y se oye (ruido filtrado con WebAudio, sin archivos; volumen LLUVIA_VOL). El botón
      🌧 la prende/apaga (se guarda en localStorage «alexnier-lofi-lluvia»).
   3. VOLUMEN: se guarda en «alexnier-lofi-vol». Teclas: espacio = pausa, → = siguiente.
   4. RELOJ: la hora de Tokio (Asia/Tokyo), como si estuvieras con Lumi.
   5. QUIETO: sin mover el mouse QUIETO_SEG segundos, la tarjeta se hace casi transparente (para dejarla de fondo).
   6. ?obs (fuente de navegador en OBS o el directo 24/7 del canal de Lumi): sin botones; empieza sola. ?vol=0.5 cambia el volumen.
   7. EN VIVO (18 dic 2026): botón «Míralo en vivo 24/7 en YouTube» si lofi/directos.json trae «lofi» (enlace del directo público del
      canal de Rumi; lo escribe `python3 studio/lofi_directo.py --enlaces`). Sin ese archivo, oculto. En ?obs nunca sale.
   Opciones (aquí): VOL (0.7), LLUVIA_VOL (0.12), LLUVIA_GOTAS (220), QUIETO_SEG (8). */
(() => {
  const VOL = .7, LLUVIA_VOL = .12, LLUVIA_GOTAS = 220, QUIETO_SEG = 8;
  const $ = id => document.getElementById(id);
  const e = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const nom = c => c.en ? `<span class="jp">${e(c.titulo)}</span> “${e(c.en)}”` : `<span class="jp">${e(c.titulo)}</span>`;
  const q = new URLSearchParams(location.search), OBS = q.has('obs');
  const guarda = (k, v) => { try { localStorage.setItem(k, v); } catch (_) {} };
  const lee = k => { try { return localStorage.getItem(k); } catch (_) { return null; } };
  if (OBS) document.body.classList.add('lf-obs');

  // ── 1. canciones ──
  const au = new Audio(); au.preload = 'auto';
  let lista = [], orden = [], i = -1, actual = null;
  au.volume = +(q.get('vol') || lee('alexnier-lofi-vol') || VOL); $('lf-vol').value = au.volume;
  const barajar = () => { orden = lista.map(c => c.n); for (let k = orden.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [orden[k], orden[j]] = [orden[j], orden[k]]; } i = -1; };
  function poner(n) {
    actual = lista.find(c => c.n === n); if (!actual) return;
    au.src = 'lofi/' + actual.archivo; au.play().catch(() => {});
    $('lf-ahora').innerHTML = nom(actual); $('lf-estilo').textContent = `${actual.estilo} · Lumi Lofi`;
    $('lf-dice').textContent = actual.nota ? `Lumi: «${actual.nota}»` : '';   // 18 dic 2026: la nota de Lumi (lofi.json → nota)
    if ('mediaSession' in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: `${actual.titulo} “${actual.en}”`, artist: 'Lumi Lofi', album: 'ルミ ローファイ',
      artwork: [{ src: new URL('lofi/escena-chica.webp', document.baseURI).href, sizes: '960x540', type: 'image/webp' }] });
    document.querySelectorAll('#lf-ol li').forEach(li => li.classList.toggle('suena', +li.dataset.n === n));
  }
  const siguiente = () => { if (!lista.length) return; if (++i >= orden.length) barajar(), i = 0; poner(orden[i]); };
  au.addEventListener('ended', siguiente);
  au.addEventListener('timeupdate', () => { $('lf-avance').style.width = (au.duration ? au.currentTime / au.duration * 100 : 0) + '%'; });
  au.addEventListener('play', () => { $('lf-play').textContent = '❚❚'; $('lf-play').setAttribute('aria-label', 'Pausa'); });
  au.addEventListener('pause', () => { $('lf-play').textContent = '▶'; $('lf-play').setAttribute('aria-label', 'Reproducir'); });
  function tocar() {
    if (!lista.length) return;
    lluviaSonido(); if (!actual) return siguiente();
    au.paused ? au.play() : au.pause();
  }
  $('lf-play').onclick = tocar; $('lf-sig').onclick = () => { lluviaSonido(); siguiente(); };
  $('lf-vol').oninput = ev => { au.volume = +ev.target.value; guarda('alexnier-lofi-vol', au.volume); };
  document.addEventListener('keydown', ev => { if (ev.target.tagName === 'INPUT') return; if (ev.code === 'Space') { ev.preventDefault(); tocar(); } if (ev.code === 'ArrowRight') siguiente(); });
  if ('mediaSession' in navigator) { navigator.mediaSession.setActionHandler('nexttrack', siguiente); navigator.mediaSession.setActionHandler('play', () => au.play()); navigator.mediaSession.setActionHandler('pause', () => au.pause()); }
  $('lf-lista-b').onclick = () => { $('lf-lista').hidden = !$('lf-lista').hidden; };
  $('lf-lista-x').onclick = () => { $('lf-lista').hidden = true; };
  $('lf-ol').onclick = ev => { const li = ev.target.closest('li'); if (!li) return; lluviaSonido(); const n = +li.dataset.n; i = orden.indexOf(n); poner(n); };
  // 18 dic 2026: el botón del directo 24/7 en YouTube, solo cuando lofi/directos.json trae «lofi» (lo escribe lofi_directo.py --enlaces)
  fetch('lofi/directos.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : {}).catch(() => ({})).then(d => { if (d.lofi && !OBS) { $('lf-envivo').href = d.lofi; $('lf-envivo').hidden = false; } });
  fetch('lofi/lofi.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : { canciones: [] }).catch(() => ({ canciones: [] })).then(d => {
    lista = d.canciones || [];
    if (!lista.length) { $('lf-ahora').textContent = 'Lumi está grabando las canciones…'; $('lf-estilo').textContent = 'Vuelve en un rato: la lluvia ya está.'; return; }
    $('lf-ol').innerHTML = lista.map(c => `<li data-n="${c.n}">${nom(c)}<small>${e(c.estilo)}</small></li>`).join('');
    barajar();
    if (OBS) siguiente();
  });

  // ── 2. lluvia ──
  const cv = $('lf-lluvia'), cx = cv.getContext('2d'); let gotas = [], llueve = lee('alexnier-lofi-lluvia') !== '0', ac = null, ganancia = null;
  $('lf-llueve').classList.toggle('activo', llueve);
  const tam = () => { cv.width = innerWidth * devicePixelRatio; cv.height = innerHeight * devicePixelRatio; };
  addEventListener('resize', tam); tam();
  for (let k = 0; k < LLUVIA_GOTAS; k++) gotas.push({ x: Math.random(), y: Math.random(), v: .6 + Math.random() * .9, l: 10 + Math.random() * 22, a: .08 + Math.random() * .22 });
  (function cae() {
    cx.clearRect(0, 0, cv.width, cv.height);
    if (llueve && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const d = devicePixelRatio; cx.lineWidth = 1.1 * d;
      for (const g of gotas) {
        g.y += g.v * .012; g.x -= .0012; if (g.y > 1.05) { g.y = -.05; g.x = Math.random() * 1.1; }
        cx.strokeStyle = `rgba(214,190,255,${g.a})`; cx.beginPath(); cx.moveTo(g.x * cv.width, g.y * cv.height); cx.lineTo(g.x * cv.width - 3 * d, g.y * cv.height + g.l * d); cx.stroke();
      }
    }
    requestAnimationFrame(cae);
  })();
  function lluviaSonido() {   // ruido «café» filtrado = lluvia suave (los navegadores solo dejan sonar después de un toque)
    if (ac) { ganancia.gain.value = llueve ? LLUVIA_VOL : 0; return; }
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)(); const n = ac.sampleRate * 4, buf = ac.createBuffer(2, n, ac.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const x = buf.getChannelData(ch); let u = 0; for (let k = 0; k < n; k++) { u = (u + .02 * (Math.random() * 2 - 1)) / 1.02; x[k] = u * 3.2 + (Math.random() < .0006 ? (Math.random() - .5) * .6 : 0); } }
      const src = ac.createBufferSource(); src.buffer = buf; src.loop = true;
      const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1800;
      ganancia = ac.createGain(); ganancia.gain.value = llueve ? LLUVIA_VOL : 0;
      src.connect(f).connect(ganancia).connect(ac.destination); src.start();
    } catch (_) {}
  }
  $('lf-llueve').onclick = () => { llueve = !llueve; guarda('alexnier-lofi-lluvia', llueve ? '1' : '0'); $('lf-llueve').classList.toggle('activo', llueve); lluviaSonido(); };

  // ── 4. reloj de Tokio ──
  const hora = () => { $('lf-hora').textContent = new Date().toLocaleTimeString('es-MX', { timeZone: 'Asia/Tokyo', hour: '2-digit', minute: '2-digit', hour12: false }); };
  hora(); setInterval(hora, 15000);

  // ── 5. quieto ──
  let reloj = 0; const despierta = () => { document.body.classList.remove('lf-quieto'); clearTimeout(reloj); reloj = setTimeout(() => { if (!OBS) document.body.classList.add('lf-quieto'); }, QUIETO_SEG * 1000); };
  ['mousemove', 'touchstart', 'keydown'].forEach(t => addEventListener(t, despierta, { passive: true })); despierta();
})();
