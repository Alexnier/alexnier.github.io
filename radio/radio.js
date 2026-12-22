/* ALEXNIER · RADIO LUMI 77–98 (12 dic 2026; Alex: «80 canciones de todos los años de Lumi, un reproductor como una radio en la página
   y ese mismo radio en mis directos»; y luego: «pensaba que iban a salir en la página principal… como canción principal en la página
   con la posibilidad de bajarle sonido y pausarla»). Las canciones las hace studio/radio_lumi.py (ACE-Step + letras de Gemma, todas
   en japonés) y escribe radio/radio.json: {nombre, canciones: [{n, titulo, en, genero, anio, idioma, archivo, seg}]}. Quién manda: ese
   archivo. 18 dic 2026 (Alex: «que tengan entre comillas su nombre en inglés para que la gente las identifique»): «en» = el título en
   inglés; en todas las vistas la canción sale como `título “English title”` (nom()). Mientras se graban, se publican de a poco (las que ya están).
   UNA sola radio por página (un solo <audio>); cada forma es una vista de la misma radio. Formas (atributo data-radio):
     · "" (página radio/): radio completa con dial de años, controles, volumen y la lista con filtro por género.
     · "mini" (portada): barra grande con ▶, canción actual y «Abrir la radio».
     · "obs" (radio/?obs, fuente de navegador en OBS): fondo transparente, letrero «AHORA SUENA» abajo a la izquierda, empieza solo,
       en aleatorio y sin fin. En OBS activa «Controlar audio mediante OBS» para mezclarla. ?vol=0.4 cambia el volumen (0–1).
     · FLOTANTE (sola, en todas las páginas que cargan comun.js, menos radio/ y OBS): botón redondo abajo a la izquierda con ▶/❚❚,
       la canción, ⏭, volumen y ▾ para hacerla chiquita. Es la «música de fondo» del sitio.
   MÚSICA DE FONDO: si la persona no la ha pausado, empieza en su primer toque o tecla en la página (los navegadores no dejan que
   suene sola antes). Al cambiar de página sigue la MISMA canción desde el segundo donde iba. Si la pausas, se queda pausada en
   todas las páginas hasta que le vuelvas a dar ▶. Se guarda en localStorage «alexnier-radio» ({n, t, pausada, chica}) y el volumen
   en «alexnier-radio-vol». Siempre: aleatorio (sin repetir hasta oírlas todas) y «siguiente» al terminar.
   Opciones (aquí): VOL (0.6, volumen en la página de la radio), VOL_FONDO (0.3, volumen de inicio de la música de fondo),
   FONDO (true: la flotante empieza sola al primer toque; false: solo con ▶), LETRERO_SEG (12, letrero de OBS).
   Estilo: radio/radio.css (.rc completa, .rm mini, .rf flotante, .ro OBS). La carga en cada página: comun.js (punto 6). */
(() => {
  if (window.RadioLumi) return;
  const RAIZ = new URL('.', document.currentScript.src).href;   // …/radio/
  const VOL = .6, VOL_FONDO = .3, FONDO = true, LETRERO_SEG = 12, GUARDA = 'alexnier-radio', GUARDA_VOL = 'alexnier-radio-vol';
  const e = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const nom = c => c.en ? `${c.titulo} “${c.en}”` : c.titulo;   // 18 dic 2026: título + nombre en inglés entre comillas
  const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const q = new URLSearchParams(location.search);
  const leer = () => { try { return JSON.parse(localStorage.getItem(GUARDA)) || {}; } catch (_) { return {}; } };
  const guardar = x => { try { localStorage.setItem(GUARDA, JSON.stringify({ ...leer(), ...x })); } catch (_) {} };

  // ---------- la radio (una por página) ----------
  const R = window.RadioLumi = { lista: [], actual: null, filtro: '', vistas: [], obs: false };
  const au = R.au = new Audio(); au.preload = 'none';
  let orden = [], i = 0;
  const pintar = () => R.vistas.forEach(f => f());
  R.barajar = () => { const xs = R.lista.filter(c => !R.filtro || c.genero === R.filtro).map(c => c.n); for (let k = xs.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [xs[k], xs[j]] = [xs[j], xs[k]]; } orden = xs; i = 0; };
  const porN = n => R.lista.find(c => c.n === n);
  R.poner = (n, tocar = true, desde = 0) => {
    const c = porN(n); if (!c) return; R.actual = c; au.src = RAIZ + c.archivo;
    if (desde) au.addEventListener('loadedmetadata', () => { au.currentTime = Math.min(desde, (au.duration || desde + 1) - 1); }, { once: true });
    if (!R.obs) guardar({ n, t: desde });
    if (tocar) R.tocar(); pintar();
    if ('mediaSession' in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: nom(c), artist: `Radio Lumi · ${c.genero} ${c.anio}`, album: 'Radio Lumi 77–98' });
  };
  R.tocar = () => { if (!R.actual) return R.poner(orden[0]); if (!R.obs) guardar({ pausada: false }); au.play().catch(() => {}); };
  R.pausar = () => { au.pause(); if (!R.obs) guardar({ pausada: true }); };
  R.alternar = () => (au.paused ? R.tocar() : R.pausar());
  R.sig = () => { if (++i >= orden.length) R.barajar(); R.poner(orden[i]); };
  R.ant = () => { i = Math.max(0, i - 1); R.poner(orden[i]); };
  R.elegir = n => { const k = orden.indexOf(n); if (k < 0) orden.splice(i, 0, n); else i = k; R.poner(n); };
  R.volumen = v => { au.volume = v; try { localStorage.setItem(GUARDA_VOL, v); } catch (_) {} pintar(); };
  au.addEventListener('ended', R.sig); au.addEventListener('error', () => { if (R.actual) setTimeout(R.sig, 1500); });
  au.addEventListener('play', pintar); au.addEventListener('pause', pintar);
  let ultimo = 0;   // guarda el segundo cada 3 s y al salir (para seguir en la otra página)
  au.addEventListener('timeupdate', () => { if (!R.obs && Date.now() - ultimo > 3000) { ultimo = Date.now(); guardar({ t: au.currentTime }); } });
  addEventListener('pagehide', () => { if (!R.obs && R.actual) guardar({ n: R.actual.n, t: au.currentTime }); });
  if ('mediaSession' in navigator) { navigator.mediaSession.setActionHandler('nexttrack', R.sig); navigator.mediaSession.setActionHandler('previoustrack', R.ant); }

  // ---------- vistas ----------
  function vistaObs(raiz) {
    R.obs = true; document.documentElement.classList.add('radio-obs');
    au.volume = +(q.get('vol') ?? VOL);
    raiz.innerHTML = `<div class="ro"><small>AHORA SUENA · ラジオ</small><b></b><i></i></div>`;
    let quita = 0, ya = null;
    R.vistas.push(() => { if (!R.actual || ya === R.actual) return; ya = R.actual;
      raiz.querySelector('b').textContent = nom(R.actual); raiz.querySelector('i').textContent = `Radio Lumi · ${R.actual.genero} · ${R.actual.anio}`;
      const ro = raiz.querySelector('.ro'); ro.classList.add('ve'); clearTimeout(quita); quita = setTimeout(() => ro.classList.remove('ve'), LETRERO_SEG * 1000); });
    R.poner(orden[0]);
  }
  function vistaMini(raiz) {
    raiz.innerHTML = `<div class="rm papel"><button class="rm-play" type="button" aria-label="Tocar o pausar">▶</button><span class="rm-ond" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
      <span class="rm-t"><small>RADIO LUMI 77–98 · ラジオ</small><b>La estación de Lumi: ${R.lista.length} canciones de sus años</b><i>Toca ▶ para escucharla</i></span>
      <button class="boton chico rm-sig" type="button" aria-label="Siguiente">⏭</button><a class="boton chico" href="radio/">Abrir la radio</a></div>`;
    raiz.querySelector('.rm-play').onclick = R.alternar; raiz.querySelector('.rm-sig').onclick = R.sig;
    R.vistas.push(() => { raiz.querySelector('.rm-play').textContent = au.paused ? '▶' : '❚❚'; raiz.querySelector('.rm').classList.toggle('suena', !au.paused);
      if (R.actual) { raiz.querySelector('b').textContent = nom(R.actual); raiz.querySelector('.rm-t i').textContent = `${R.actual.genero} · ${R.actual.anio}`; } });
  }
  function vistaFlota() {
    const d = document.createElement('div'); d.className = 'rf' + (leer().chica ?? matchMedia('(max-width:600px)').matches ? ' chica' : '');   // 21 dic 2026: en el celular empieza chiquita (tapaba el título); al tocarla se abre y suena d.setAttribute('role', 'region'); d.setAttribute('aria-label', 'Radio Lumi');
    d.innerHTML = `<button class="rf-play" type="button" aria-label="Tocar o pausar la radio">▶</button>
      <a class="rf-t" href="radio/"><small>RADIO LUMI · ラジオ</small><b>Toca ▶ para la música</b></a>
      <button class="rf-b rf-sig" type="button" aria-label="Siguiente canción">⏭</button>
      <label class="rf-vol"><span aria-hidden="true">🔊</span><input type="range" min="0" max="1" step=".01" aria-label="Volumen de la radio"></label>
      <button class="rf-b rf-min" type="button" aria-label="Hacer chiquita la radio">▾</button>`;
    d.querySelector('.rf-t').href = RAIZ;
    document.body.appendChild(d);
    const vol = d.querySelector('input');
    d.querySelector('.rf-play').onclick = () => { if (d.classList.contains('chica')) { d.classList.remove('chica'); guardar({ chica: false }); } R.alternar(); };
    d.querySelector('.rf-sig').onclick = R.sig;
    d.querySelector('.rf-min').onclick = () => { d.classList.add('chica'); guardar({ chica: true }); };
    vol.oninput = () => R.volumen(+vol.value);
    R.vistas.push(() => { d.querySelector('.rf-play').textContent = au.paused ? '▶' : '❚❚'; d.classList.toggle('suena', !au.paused); vol.value = au.volume;
      if (R.actual) d.querySelector('.rf-t b').textContent = `${nom(R.actual)} · ${R.actual.anio}`; });
  }
  function vistaCompleta(raiz) {
    raiz.innerHTML = `<div class="rc">
      <div class="rc-equipo papel"><div class="rc-dial"><span class="rc-aguja"></span>${Array.from({ length: 22 }, (_, k) => `<i>${String(77 + k).slice(-2)}</i>`).join('')}</div>
       <div class="rc-pantalla"><small id="rc-gen">RADIO LUMI · FM 77–98</small><b id="rc-tit">Toca ▶ para prender la radio</b><span id="rc-anio"></span></div>
       <div class="rc-barra"><span id="rc-t">0:00</span><input type="range" id="rc-pos" min="0" max="1000" value="0" aria-label="Posición"><span id="rc-d">0:00</span></div>
       <div class="rc-botones"><button class="boton chico" type="button" id="rc-ant" aria-label="Anterior">⏮</button><button class="boton rc-play" type="button" id="rc-play">▶</button>
        <button class="boton chico" type="button" id="rc-sig" aria-label="Siguiente">⏭</button><label class="rc-vol">🔊<input type="range" id="rc-vol" min="0" max="1" step=".01" aria-label="Volumen"></label></div>
       <div class="rc-gens"><button type="button" class="activo" data-g="">Todo</button>${[...new Set(R.lista.map(c => c.genero))].map(g => `<button type="button" data-g="${e(g)}">${e(g)}</button>`).join('')}</div></div>
      <ol class="rc-lista" id="rc-lista"></ol></div>`;
    const $ = id => raiz.querySelector('#' + id);
    $('rc-vol').oninput = ev => R.volumen(+ev.target.value);
    R.vistas.push(() => {
      $('rc-play').textContent = au.paused ? '▶' : '❚❚'; $('rc-vol').value = au.volume;
      if (!R.actual) return;
      $('rc-tit').textContent = nom(R.actual); $('rc-gen').textContent = `${R.actual.genero} · RADIO LUMI`; $('rc-anio').textContent = R.actual.anio;
      raiz.querySelector('.rc-aguja').style.left = `${(R.actual.anio - 1977) / 21 * 100}%`;
      raiz.querySelectorAll('[data-n]').forEach(li => li.classList.toggle('ahora', +li.dataset.n === R.actual.n));
      raiz.querySelector('.rc-equipo').classList.toggle('suena', !au.paused);
    });
    const pintarLista = () => { $('rc-lista').innerHTML = R.lista.filter(c => !R.filtro || c.genero === R.filtro).sort((a, b) => a.anio - b.anio || a.n - b.n)
      .map(c => `<li data-n="${c.n}"><button type="button"><em>${c.anio}</em><b>${e(nom(c))}</b><span>${e(c.genero)}</span><i>${mmss(c.seg)}</i></button></li>`).join(''); pintar(); };
    $('rc-lista').onclick = ev => { const li = ev.target.closest('[data-n]'); if (li) R.elegir(+li.dataset.n); };
    $('rc-play').onclick = R.alternar; $('rc-sig').onclick = R.sig; $('rc-ant').onclick = R.ant;
    raiz.querySelector('.rc-gens').onclick = ev => { const b = ev.target.closest('[data-g]'); if (!b) return; R.filtro = b.dataset.g;
      raiz.querySelectorAll('.rc-gens button').forEach(x => x.classList.toggle('activo', x === b)); R.barajar(); pintarLista(); };
    au.addEventListener('timeupdate', () => { if (!au.duration) return; $('rc-t').textContent = mmss(au.currentTime); $('rc-d').textContent = mmss(au.duration); $('rc-pos').value = au.currentTime / au.duration * 1000; });
    $('rc-pos').oninput = ev => { if (au.duration) au.currentTime = ev.target.value / 1000 * au.duration; };
    pintarLista();
  }

  async function iniciar() {
    const raices = [...document.querySelectorAll('[data-radio]')];
    try { R.lista = (await (await fetch(RAIZ + 'radio.json', { cache: 'no-store' })).json()).canciones || []; } catch (_) {}
    if (!R.lista.length) { raices.forEach(r => { r.innerHTML = r.dataset.radio === 'obs' ? '' : '<p class="nota404">La radio de Lumi se está grabando. Vuelve en un rato.</p>'; }); return; }
    R.barajar();
    const obs = raices.find(r => r.dataset.radio === 'obs');
    if (obs) return vistaObs(obs);
    au.volume = +(localStorage.getItem(GUARDA_VOL) ?? (raices.some(r => !r.dataset.radio) ? VOL : VOL_FONDO));
    raices.forEach(r => (r.dataset.radio === 'mini' ? vistaMini(r) : vistaCompleta(r)));
    const completa = raices.some(r => !r.dataset.radio);
    if (!completa && window.top === window) vistaFlota();
    // sigue donde iba (otra página) · música de fondo al primer toque si no la pausaron
    const g = leer();
    if (g.n && porN(g.n)) { const k = orden.indexOf(g.n); if (k >= 0) i = k; R.poner(g.n, false, g.t || 0); }
    pintar();
    if (FONDO && !completa && !g.pausada) {
      if (R.actual) au.play().catch(() => {});   // si el navegador ya deja (venías de otra página del sitio), sigue sin esperar
      const arranca = ev => { if (ev.target.closest && ev.target.closest('.rf, .rm')) return quitar();
        if (au.paused && !leer().pausada) R.tocar(); quitar(); };
      const quitar = () => ['pointerdown', 'keydown'].forEach(t => removeEventListener(t, arranca, true));
      ['pointerdown', 'keydown'].forEach(t => addEventListener(t, arranca, true));
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
