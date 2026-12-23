/* ALEXNIER · LA HABITACIÓN 404 (5 dic 2026). Plan de Alex: «que la página sea más didáctica y divertida, algo que te motive a
   entrar y descargarla». Todo en el diseño del canal (Canal 404: morado, cel, cintas). Partes y de dónde salen sus datos:
   1. LUMI TE SALUDA (#lumi-dice): un globo con un chibi que cambia según la hora de quien entra, si Alex está en vivo
      (vivo.json), si hoy hay directo y a qué hora (horario.json → proximo) y si ya sabemos tu nombre (tu racha de visitas).
   2. ¿CÓMO FUNCIONA? (#como): 3 pasos fijos en index.html; el botón lleva al simulador.
   3. TU NOMBRE DEL CHAT (#yo): se guarda en este teléfono (localStorage «alexnier-fan», el mismo de «Busca tus datos»). Solo vale
      si existe en fans.json (escribió en un directo). Con él:
      · RACHA DE VISITAS: la 1.ª visita del día da monedas de Lumi (bot: integrations/canal_fans.py → /canal/fan/visita).
      · RETO DEL DÍA (#reto): 3 preguntas iguales para todos (/canal/fan/reto); una vez al día; monedas reales del directo.
      · VOTAR el próximo juego desde «Fieles del chat» (/canal/fan/voto; misma votación que «!voto» en el chat).
      · BIENVENIDA: BIENVENIDA monedas una sola vez al ligar tu nombre desde la APP INSTALADA (/canal/fan/bienvenida).
   4. SOLO EN LA APP (#regalo): el wallpaper fijo del mes (WALLPAPER: studio/wallpapers_canal.py, diseño v8, con una
      Lumi distinta a la del animado de miembros) y un enlace a la membresía (MEMBRESIA) para el animado; fuera de la app, cómo instalarla.
   5. LO MEJOR DE LA SEMANA (#mejores): reels.json (studio/pagina_extra.py: Shorts que publicó Lumi en 14 días); la miniatura
      vertical se cambia por el video al tocarla (no carga YouTube hasta entonces).
   6. DIARIO DE LUMI (#diario): diario.json (studio/pagina_extra.py, lo escribe Gemma con la voz de Lumi tras cada directo).
   7. SIMULADOR DEL CHAT (#sim): respuestas PREPARADAS (RESPUESTAS, aquí); no habla con el bot ni gasta nada.
   8. MURO (#muro): MVP del último directo, campeón del mes, mecenas del mes (10 dic 2026: quien más monedas gastó en canjes
      este mes, tablero.json → mecenas_mes) y cumpleañeros (tablero.json) con su chibi.
   9. CREDENCIAL Y STICKERS (dentro de «Busca tus datos», H404.ficha): la credencial es una imagen 1080×1350 hecha aquí mismo
      (canvas) para descargar o compartir; el ÁLBUM tiene STICKERS que se ganan con tus datos (directos, racha, mensajes,
      monedas, lugar del mes, «Mecenas del mes» desde el 10 dic 2026: fans.json → mecenas = meses ganados) y los de temporada al entrar en esas fechas (se guardan en este teléfono: «alexnier-stickers»).
  10. MÉTRICAS sin cookies: eventos que solo se suman por día (/canal/fan/stat; los lee el reporte semanal).
   Opciones (aquí): API, BIENVENIDA, WALLPAPER, STICKERS, RESPUESTAS. Quién manda: las monedas y rachas viven en el bot. */
(() => {
  const API = 'https://lumichan.tail13f4d9.ts.net/canal/fan', BIENVENIDA = 100;
  const MEMBRESIA = 'https://www.youtube.com/@ALEXNIER/join';   // 5 dic 2026: el wallpaper ANIMADO es de miembros (nivel Operador, $59)
  const WALLPAPER = { nombre: 'Lumi · Navidad 2026', mini: 'img/app/wallpaper-2026-12-mini.jpg', celular: 'img/app/wallpaper-2026-12-celular.jpg', pc: 'img/app/wallpaper-2026-12-pc.jpg' };
  const $ = id => document.getElementById(id);
  const e = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const sin = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/^@/, '').trim();
  const hoyISO = () => new Date().toLocaleDateString('en-CA');
  const enApp = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const json = async u => (await fetch(u, { cache: 'no-cache' })).json();
  const api = async (ruta, cuerpo) => { const r = await fetch(API + ruta, cuerpo ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) } : {});
    const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'No se pudo.'); return j; };
  const stat = ev => { const k = 'h404-stat-' + ev; if (localStorage.getItem(k) === hoyISO()) return; localStorage.setItem(k, hoyISO());
    fetch(API + '/stat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ evento: ev }) }).catch(() => {}); };
  const toast = (t, ms = 5000) => { const d = document.createElement('div'); d.className = 'toast404'; d.textContent = t; document.body.append(d); setTimeout(() => d.remove(), ms); };
  let fans = null, mio = localStorage.getItem('alexnier-fan') || '';
  const datosFans = async () => fans || (fans = await json('fans.json').catch(() => ({ fans: [] })));
  const buscarFan = async n => (await datosFans()).fans.find(f => sin(f.nombre) === sin(n));
  stat('visita'); if (enApp) stat('app');

  /* ── 1. LUMI TE SALUDA ── */
  async function saludo(visita) {
    const caja = $('lumi-dice'); if (!caja) return;
    const h = new Date().getHours(), hola = h < 6 ? '¿Desvelado?' : h < 12 ? '¡Buenos días' : h < 19 ? '¡Buenas tardes' : '¡Buenas noches';
    const nom = mio ? `, ${mio}` : '';
    let t = `${hola}${h < 6 ? '' : nom + '!'} Soy Lumi, vivo aquí desde 1998. `, chibi = 'saluda-control-1';
    try {
      const [v, ho] = await Promise.all([json('vivo.json').catch(() => ({})), json('horario.json').catch(() => ({}))]);
      const p = ho.proximo, ini = p && new Date(p.inicio), min = ini ? Math.round((ini - Date.now()) / 6e4) : null;
      if (v.vivo) { t += '¡Estamos EN VIVO ahorita! Corre al chat, te estoy esperando.'; chibi = 'senala-1'; }
      else if (ini && min > 0 && ini.toDateString() === new Date().toDateString()) { t += `Hoy jugamos ${p.juego || 'algo'} a las ${p.hora_txt} (Pacífico). Te guardo lugar en el chat.`; chibi = 'gameboy-1'; }
      else if (ini && min > 0) { t += `Hoy Alex descansa. El siguiente directo es ${ini.toLocaleDateString('es-MX', { weekday: 'long' })} con ${p.juego || 'un juego sorpresa'}. Mientras, juega el reto del día.`; chibi = 'cafe-1'; }
      else t += 'Mientras empieza el directo, juega el reto del día y gana monedas.';
    } catch (_) {}
    if (visita && visita.monedas) t += ` +${visita.monedas} monedas por venir hoy (racha de ${visita.racha} ${visita.racha === 1 ? 'día' : 'días'}).`;
    $('lumi-dice-i').src = `img/stickers/${chibi}.webp`; $('lumi-dice-t').textContent = t; caja.hidden = false;
  }

  /* ── 3. TU NOMBRE, RACHA DE VISITAS, BIENVENIDA ── */
  async function ligar(n, avisar) {
    const f = await buscarFan(n), r = $('yo-r');
    if (!f) { r.innerHTML = '<span class="nota404">No te encuentro. Escribe en el chat de un directo y apareces en menos de un día.</span>'; return null; }
    mio = f.nombre; localStorage.setItem('alexnier-fan', mio); $('yo-q').value = mio;
    r.innerHTML = `✓ Hola, <b>${e(mio)}</b> · ${f.monedas.toLocaleString('es-MX')} monedas · racha ${f.racha} ${f.racha === 1 ? 'directo' : 'directos'} <button class="enlace" type="button" id="yo-x">no soy yo</button>`;
    $('yo-x').onclick = () => { localStorage.removeItem('alexnier-fan'); mio = ''; $('yo-q').value = ''; r.textContent = ''; reto(); };
    let visita = null;
    if (localStorage.getItem('h404-visita') !== hoyISO() + mio) {
      try { visita = await api('/visita', { nombre: mio }); localStorage.setItem('h404-visita', hoyISO() + mio);
        if (visita.monedas) toast(`+${visita.monedas} monedas de Lumi por venir hoy · racha de ${visita.racha} ${visita.racha === 1 ? 'día' : 'días'} 🔥`); } catch (_) {}
    }
    if (enApp && !localStorage.getItem('h404-bienvenida-' + sin(mio))) {
      try { const b = await api('/bienvenida', { nombre: mio }); localStorage.setItem('h404-bienvenida-' + sin(mio), '1');
        if (b.monedas) toast(`🎁 ¡Bienvenido a la app! +${b.monedas} monedas de Lumi para el directo.`, 7000); } catch (_) {}
    }
    if (avisar) stat('fan');
    reto(); regalo(); votos();
    return visita;
  }

  /* ── 3b. RETO DEL DÍA ── */
  async function reto() {
    const caja = $('reto-q'); if (!caja) return;
    try {
      const d = await api('/reto?nombre=' + encodeURIComponent(mio));
      if (d.jugado) { caja.innerHTML = `<p class="hecho">Hoy sacaste <b>${d.jugado.ok} de ${d.jugado.n}</b>. Mañana hay otro reto.</p>`; return; }
      caja.innerHTML = d.preguntas.map((q, i) => `<fieldset class="preg"><legend>${i + 1}. ${e(q.p)}</legend>${q.opciones.map((o, j) =>
        `<label><input type="radio" name="p${i}" value="${j}"><span>${e(o)}</span></label>`).join('')}</fieldset>`).join('')
        + `<button class="boton" type="button" id="reto-b">${mio ? 'Mandar respuestas' : 'Escribe tu nombre arriba para jugar'}</button><p id="reto-r"></p>`;
      $('reto-b').onclick = async () => {
        if (!mio) { $('yo-q').focus(); return; }
        const rs = d.preguntas.map((_, i) => { const x = caja.querySelector(`input[name=p${i}]:checked`); return x ? +x.value : -1; });
        if (rs.includes(-1)) { $('reto-r').textContent = 'Contesta las 3.'; return; }
        $('reto-b').disabled = true;
        try { const r = await api('/reto', { nombre: mio, respuestas: rs }); stat('reto');
          caja.querySelectorAll('fieldset').forEach((f, i) => { f.querySelectorAll('label').forEach((l, j) => { l.classList.toggle('bien', j === r.correctas[i]); l.classList.toggle('mal', j === rs[i] && j !== r.correctas[i]); }); f.disabled = true; });
          $('reto-r').innerHTML = `<b>${r.aciertos} de ${rs.length}</b> · ${r.monedas ? `+${r.monedas} monedas de Lumi 🪙` : 'esta vez no hubo monedas'}. ${r.aciertos === rs.length ? '¡Perfecto! Lumi está orgullosa.' : 'Mañana hay revancha.'}`;
        } catch (err) { $('reto-r').textContent = err.message; $('reto-b').disabled = false; }
      };
    } catch (_) { caja.innerHTML = '<p class="nota404">El reto no carga ahorita (la laptop de Lumi descansa). Intenta más tarde.</p>'; }
  }

  /* ── 4. SOLO EN LA APP ── */
  function regalo() {
    const c = $('regalo-c'); if (!c) return;
    c.innerHTML = enApp
      ? `<div class="wall404"><img src="${WALLPAPER.mini}" alt=""><div><b>Wallpaper del mes · ${e(WALLPAPER.nombre)}</b><p class="nota404">Gracias por instalar la app 💜</p>
         <a class="boton chico" href="${WALLPAPER.celular}" download>⬇ Celular</a> <a class="boton chico" href="${WALLPAPER.pc}" download>⬇ PC</a></div></div>
         <p class="nota404">¿Lo quieres <b>animado</b> (rayos que giran, nieve, en bucle)? Viene con la membresía <b>Operador de Lumi</b> en YouTube. <a href="${MEMBRESIA}">Ver membresías →</a></p>
         <p class="nota404">${mio ? (localStorage.getItem('h404-bienvenida-' + sin(mio)) ? '✓ Ya tienes tus ' + BIENVENIDA + ' monedas de bienvenida.' : '') : `Escribe tu nombre del chat y te llevas <b>${BIENVENIDA} monedas</b> de bienvenida.`}</p>`
      : `<div class="wall404"><img src="${WALLPAPER.mini}" alt="" class="borroso"><div><b>Instala la app y llévate:</b><ul class="lista404">
         <li>el wallpaper de Lumi del mes</li><li><b>${BIENVENIDA} monedas</b> de Lumi para el directo</li><li>aviso cuando Alex entra en vivo</li></ul>
         <button class="boton chico" type="button" data-h404-instalar>⬇ Instalar la app</button></div></div>
         <p class="nota404">iPhone: en Safari toca Compartir → «Agregar a pantalla de inicio». Android: el botón de arriba o el menú ⋮ → «Instalar app».</p>`;
    // comun.js solo conecta los botones que ya estaban al cargar: este «presiona» el de la página (pie), que sí sabe instalar
    c.querySelectorAll('[data-h404-instalar]').forEach(b => b.addEventListener('click', () => { stat('instalar'); document.querySelector('.instalar')?.click(); }));
  }

  /* ── 5. LO MEJOR DE LA SEMANA ── */
  async function reels() {
    const xs = await json('reels.json').catch(() => []); if (!xs.length) return;
    $('reels').innerHTML = xs.map(x => `<button class="reel" type="button" data-id="${e(x.id)}"><span class="rv"><img src="https://i.ytimg.com/vi/${e(x.id)}/oar2.jpg" alt="" loading="lazy"
      onerror="this.onerror=null;this.src='https://i.ytimg.com/vi/${e(x.id)}/hqdefault.jpg'"><i>▶</i></span><small>${e(x.juego)}</small><b>${e(x.titulo)}</b></button>`).join('');
    $('reels').querySelectorAll('.reel').forEach(b => b.onclick = () => { stat('reels');
      b.querySelector('.rv').innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${b.dataset.id}?autoplay=1&playsinline=1&rel=0" title="Clip" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`; });
    $('mejores').hidden = false;
  }

  /* ── 6. DIARIO DE LUMI ── */
  async function diario() {
    const xs = await json('diario.json').catch(() => []); if (!xs.length) return;
    const ch = ['cafe-2', 'sorprendida-1', 'v-guino-2', 'asoma-2', 'senala-2', 'gameboy-2'];
    $('diario-l').innerHTML = xs.map((x, i) => `<article class="pagina-d papel"><img src="img/stickers/${ch[i % ch.length]}.webp" alt="" loading="lazy">
      <small>${e(new Date(x.fecha + 'T12:00').toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' }))} · ${e(x.juego)}</small>
      <h3>${e(x.titulo)}</h3><p>${e(x.texto)}</p>${x.muertes != null ? `<i>💀 ${x.muertes} muertes · ⚔ ${x.jefes ?? 0} jefes</i>` : ''}<span class="firma">— Lumi ♡</span></article>`).join('');
    $('diario').hidden = false;
  }

  /* ── 7. SIMULADOR DEL CHAT ── */
  const RESPUESTAS = [
    [/^lumi\W*(hola|holi|buenas|hey)/i, n => `¡Hola, ${n}! Bienvenido a la habitación 404. En el directo me acuerdo de tu nombre, así que pórtate bien 😏`],
    [/^lumi\W*di\W*:?\s*(.+)/i, (n, m) => `🔊 (en voz) «${m[1].slice(0, 80)}». Listo, ya lo dije. En el directo sale con mi voz de verdad.`],
    [/^!?puntos|^!?monedas/i, n => `${n}, tienes 0 monedas… porque esto es de práctica 😅 En el directo ganas por platicar, por la trivia y por venir aquí cada día.`],
    [/^!?trivia/i, () => `🎮 Trivia: ¿Cómo se llama el hermano de Mario? Escribe «luigi»… (en el directo el primero que acierta gana monedas)`],
    [/^luigi$/i, n => `¡Correcto, ${n}! +20 monedas… de mentiritas. Las de verdad están en el reto del día, arriba 👆`],
    [/^!?adivina/i, () => `🖼 Te enseño un pedacito de una portada y adivinas el juego. Aquí no cabe, pero en el directo sale en pantalla.`],
    [/^!?apuesta|^!?duelo/i, () => `🎲 En el directo puedes apostar monedas a si Alex muere o no, o retar a alguien a un duelo. Spoiler: Alex muere.`],
    [/^!?voto/i, () => `🗳 Con «!voto 1» votas el próximo juego. Aquí en la página también puedes votar, en «Fieles del chat».`],
    [/^!?cumple/i, () => `🎂 Escribe «!cumple 7 julio» (con tu fecha) y te festejo en el directo. El 7 de julio es el mío, por cierto.`],
    [/^lumi\W*(quien|quién) eres/i, () => `Soy Rumi Kisaragi, de Setagaya. Me quedé en la red en noviembre de 1998. Me gustan el City Pop, FF7 y Evangelion. ¿Y tú?`],
    [/^lumi\W*(te quiero|te amo)/i, () => `Ay… b-baka. Digo, gracias 💜`],
    [/^lumi/i, n => `Mmm… en el directo te contesto de verdad, ${n}, con mi voz. Aquí solo es práctica. Prueba: «!trivia», «lumi di: hola» o «!puntos».`],
  ];
  function simulador() {
    const caja = $('sim'); if (!caja) return;
    const l = $('sim-l'), msg = (quien, t, lumi) => { const d = document.createElement('div'); d.className = 'm' + (lumi ? ' lumi' : '');
      d.innerHTML = `<b>${e(quien)}</b> ${e(t)}`; l.append(d); l.scrollTop = l.scrollHeight; if (lumi && window.lumiViva) try { lumiViva.dice(t, 'feliz'); } catch (x) {} };
    const mandar = t => { t = t.trim(); if (!t) return; const n = mio || 'Visitante'; msg(n, t); stat('simulador');
      const r = RESPUESTAS.find(([re]) => re.test(t)); setTimeout(() => msg('Lumi', r ? r[1](n, t.match(r[0])) : 'Eso no es un comando… ¡pero en el directo platicamos de lo que quieras! Prueba «lumi hola».', true), 650); };
    $('sim-chips').innerHTML = ['lumi hola', '!trivia', 'lumi di: hola chat', '!puntos', '!apuesta', 'lumi quién eres'].map(c => `<button type="button" class="chip404">${e(c)}</button>`).join('');
    $('sim-chips').querySelectorAll('button').forEach(b => b.onclick = () => mandar(b.textContent));
    $('sim-f').onsubmit = ev => { ev.preventDefault(); mandar($('sim-q').value); $('sim-q').value = ''; };
    msg('Lumi', '¡Hola! Este es un chat de práctica: escribe como en el directo y te enseño qué pasa.', true);
    caja.hidden = false;
    document.querySelectorAll('[data-sim-ir]').forEach(a => a.addEventListener('click', ev => { ev.preventDefault(); caja.scrollIntoView({ behavior: 'smooth', block: 'center' }); setTimeout(() => $('sim-q').focus(), 600); }));
  }

  /* ── 8. MURO ── y VOTAR desde la página */
  let tablero = null;
  async function muro() {
    tablero = await json('tablero.json').catch(() => null); const m = $('muro'); if (!tablero || !m) return;
    const c = [];
    if (tablero.mvp) c.push(`<div class="papel tarjeta404"><img src="img/stickers/v-guino-1.webp" alt=""><small>MVP del último directo</small><b>${e(tablero.mvp.nombre)}</b><span>${e(tablero.mvp.juego || '')}</span></div>`);
    if ((tablero.top_mes || [])[0]) c.push(`<div class="papel tarjeta404"><img src="img/stickers/gameboy-2.webp" alt=""><small>Va ganando ${e(tablero.mes || 'el mes')}</small><b>${e(tablero.top_mes[0].nombre)}</b><span>${tablero.top_mes[0].pts} puntos</span></div>`);
    if (tablero.mecenas_mes) c.push(`<div class="papel tarjeta404"><img src="img/stickers/mecenas.webp" alt=""><small>Mecenas de ${e(tablero.mes || 'este mes')} (va ganando)</small><b>${e(tablero.mecenas_mes.nombre)}</b><span>${tablero.mecenas_mes.monedas} monedas en canjes</span></div>`);   /* 10 dic 2026 */
    if ((tablero.cumples || []).length) c.push(`<div class="papel tarjeta404"><img src="img/stickers/tema-cumple-de-lumi.webp" alt=""><small>Cumplen en ${e(tablero.mes || 'este mes')}</small><b>${tablero.cumples.map(x => e(x.nombre)).join(', ')}</b><span>Lumi los festeja en el directo</span></div>`);
    m.innerHTML = c.join('');
    votos();
  }
  function votos() {
    const l = $('f-voto-l'), v = tablero && tablero.votacion; if (!l || !v || !v.activa || !(v.opciones || []).length) return;
    l.querySelectorAll('.votar').forEach(x => x.remove());
    [...l.children].forEach((li, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'votar chip404'; b.textContent = 'Votar';
      b.onclick = async () => { if (!mio) { toast('Escribe tu nombre del chat en «Juega con Lumi» para votar.'); $('yo-q').scrollIntoView({ block: 'center' }); return; }
        try { await api('/voto', { nombre: mio, opcion: i + 1 }); stat('voto'); toast(`🗳 Votaste por ${v.opciones[i].texto}. Cuenta igual que en el chat.`); } catch (err) { toast(err.message); } };
      li.append(b); });
  }

  /* ── 9. STICKERS Y CREDENCIAL (dentro de Busca tus datos) ── */
  const md = new Date().getMonth() + 1, dd = new Date().getDate();
  const STICKERS = [
    ['asoma-1', 'Primer directo', f => f.directos >= 1], ['saluda-control-1', '3 directos', f => f.directos >= 3], ['cafe-1', '5 directos', f => f.directos >= 5],
    ['gameboy-1', '10 directos', f => f.directos >= 10], ['v-guino-1', '20 directos', f => f.directos >= 20],
    ['senala-1', 'Racha de 3', f => f.racha >= 3], ['sorprendida-1', 'Racha de 5', f => f.racha >= 5], ['v-guino-2', 'Racha de 10', f => f.racha >= 10],
    ['cafe-2', '100 mensajes', f => f.mensajes >= 100], ['senala-2', '500 mensajes', f => f.mensajes >= 500],
    ['gameboy-2', '1,000 monedas', f => f.monedas >= 1000], ['saluda-control-2', '5,000 monedas', f => f.monedas >= 5000],
    ['sorprendida-2', '100 puntos en el mes', f => f.pts_mes >= 100], ['asoma-2', 'Top 3 del mes', f => f.puesto_mes && f.puesto_mes <= 3],
    ['tema-neon', 'Cumples este mes', f => f.cumple_mes],
    ['mecenas', 'Mecenas del mes', f => f.mecenas >= 1],   /* 10 dic 2026: el que más gastó en canjes en un mes (bot: comunidad MECENAS DEL MES) */
    ['tema-navidad', 'Entra en diciembre', () => md === 12, 'navidad'], ['tema-halloween', 'Entra en octubre', () => md === 10, 'halloween'],
    ['tema-cumple-de-lumi', 'Entra el 7 de julio', () => md === 7 && dd === 7, 'cumple-lumi'], ['tema-cumple-de-alexnier', 'Entra el 26 de febrero', () => md === 2 && dd === 26, 'cumple-alex'],
  ];
  function ganados(f) {
    const guardados = JSON.parse(localStorage.getItem('alexnier-stickers') || '[]');
    const xs = STICKERS.map(([img, txt, regla, temporada]) => { let si = !!regla(f);
      if (temporada) { if (si && !guardados.includes(temporada)) guardados.push(temporada); si = guardados.includes(temporada); }
      return { img, txt, si }; });
    localStorage.setItem('alexnier-stickers', JSON.stringify(guardados)); return xs;
  }
  async function credencial(f, mes, xs) {
    stat('credencial'); await document.fonts.ready;
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const x = c.getContext('2d');
    const img = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
    const g = x.createLinearGradient(0, 0, 0, 1350); g.addColorStop(0, '#2a0f4a'); g.addColorStop(1, '#0d0716'); x.fillStyle = g; x.fillRect(0, 0, 1080, 1350);
    x.fillStyle = 'rgba(181,101,245,.18)'; for (let yy = 20; yy < 1350; yy += 28) for (let xx = 20 + (yy / 28 % 2) * 14; xx < 1080; xx += 28) { x.beginPath(); x.arc(xx, yy, 2.4, 0, 7); x.fill(); }   // trama
    const card = (X, Y, W, H, fill) => { x.fillStyle = '#7b2fd0'; x.fillRect(X + 14, Y + 14, W, H); x.fillStyle = fill; x.fillRect(X, Y, W, H); x.strokeStyle = '#0d0716'; x.lineWidth = 8; x.strokeRect(X, Y, W, H); };
    card(60, 60, 960, 1230, '#fdf3ff');
    x.fillStyle = '#0d0716'; x.fillRect(60, 60, 960, 120); x.fillStyle = '#fff'; x.font = '64px Anton'; x.fillText('HABITACIÓN 404', 100, 145);
    x.font = '700 26px "Space Mono"'; x.fillStyle = '#c99bff'; x.fillText('CREDENCIAL · ALEXNIER', 640, 135);
    const top = xs.filter(s => s.si).pop(); const st = await img(`img/stickers/${top ? top.img : 'asoma-1'}.webp`);
    if (st) { const h = 520, w = st.width * h / st.height; x.drawImage(st, 1020 - w - 20, 200, w, h); }
    x.fillStyle = '#0d0716'; let n = f.nombre.toUpperCase(), t = 96; x.font = `${t}px Anton`;   // el nombre se achica hasta caber (mín. 48) y solo entonces se corta
    while (x.measureText(n).width > 520 && t > 48) x.font = `${t -= 4}px Anton`;
    while (x.measureText(n).width > 520 && n.length > 3) n = n.slice(0, -2) + '…';
    x.fillText(n, 100, 300);
    if (f.insignia) { x.font = '40px Anton'; const w = x.measureText(f.insignia.toUpperCase()).width + 40; x.fillStyle = '#9b4dea'; x.fillRect(100, 330, w, 64); x.fillStyle = '#fff'; x.fillText(f.insignia.toUpperCase(), 120, 377); }
    const datos = [['MONEDAS', f.monedas.toLocaleString('es-MX')], ['RACHA', f.racha + ' dir.'], ['DIRECTOS', f.directos], [`PUNTOS ${String(mes || '').toUpperCase()}`, f.pts_mes + (f.puesto_mes ? ` · #${f.puesto_mes}` : '')]];
    datos.forEach(([k, v], i) => { const X = 100, Y = 440 + i * 150; x.fillStyle = '#0d0716'; x.fillRect(X, Y, 520, 126); x.fillStyle = '#c99bff'; x.font = '700 24px "Space Mono"'; x.fillText(k, X + 22, Y + 38);
      x.fillStyle = '#fff'; x.font = '64px Anton'; x.fillText(String(v), X + 22, Y + 106); });
    x.fillStyle = '#0d0716'; x.font = '700 26px "Space Mono"'; x.fillText(`STICKERS: ${xs.filter(s => s.si).length} / ${xs.length}`, 660, 800);
    const logo = await img('img/logo.png'); if (logo) { const w = 420, h = logo.height * w / logo.width; x.drawImage(logo, 100, 1100, w, h); }
    x.fillStyle = '#0d0716'; x.font = '700 28px "Space Mono"'; x.fillText('alexnier.github.io', 600, 1230);
    const blob = await new Promise(r => c.toBlob(r, 'image/png')), archivo = new File([blob], `credencial-${sin(f.nombre)}.png`, { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [archivo] })) { try { await navigator.share({ files: [archivo], title: 'Mi credencial de la habitación 404' }); return; } catch (_) {} }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = archivo.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  window.H404 = { ficha(f, caja, mes) {
    const xs = ganados(f), n = xs.filter(s => s.si).length; stat('stickers');
    const div = document.createElement('div'); div.className = 'album';
    div.innerHTML = `<div class="album-cab"><b>Álbum de stickers · ${n} / ${xs.length}</b><button class="boton chico" type="button" data-cred>📸 Mi credencial</button></div>
      <div class="stickers">${xs.map(s => `<figure class="${s.si ? 'si' : 'no'}" title="${e(s.txt)}"><img src="img/stickers/${s.img}.webp" alt="" loading="lazy"><figcaption>${s.si ? '✓ ' : '🔒 '}${e(s.txt)}</figcaption></figure>`).join('')}</div>`;
    div.querySelector('[data-cred]').onclick = ev => { ev.target.disabled = true; credencial(f, mes, xs).finally(() => ev.target.disabled = false); };
    caja.append(div);
  } };

  /* ── arranque ── */
  (async () => {
    const fl = $('fan-l'); await datosFans();
    if (fl && !fl.children.length) fl.innerHTML = fans.fans.map(f => `<option value="${e(f.nombre)}">`).join('');
    if ($('juega')) { $('juega').hidden = false; $('yo-b').onclick = () => ligar($('yo-q').value, true); $('yo-q').addEventListener('keydown', ev => { if (ev.key === 'Enter') ligar($('yo-q').value, true); }); }
    regalo(); simulador(); reels(); diario(); muro();
    let visita = null; if (mio) visita = await ligar(mio, false); else reto();
    saludo(visita);
  })().catch(err => console.log('habitación 404', err));
})();
