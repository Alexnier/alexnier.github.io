/* ALEXNIER · DUELO CONTRA LUMI (12 dic 2026; Alex: «dale»). La partida se juega en el bot (integrations/cartas_duelo.py, con el
   motor de studio/cartas_sim.py): aquí solo se pinta la mesa y se manda «qué quiero hacer». Pide la cuenta vinculada (vincular.js)
   y un mazo válido de «Mi mazo».
   1. MENÚ: tus mazos (GET API/cartas: los válidos se pueden elegir), nivel Normal o Difícil (premio en el bot: DUELO_PREMIO, el
      doble en difícil, hasta DUELO_PREMIOS_DIA victorias con premio al día), tu récord y «Continuar mi duelo» si hay uno a medias.
   2. MANO INICIAL: te quedas con ella o la cambias una vez.
   3. TU TURNO: toca una carta de tu mano (se ve qué hace). Personaje → toca una pantalla vacía. Recuerdo con objetivo (OBJETIVO)
      → toca a quién (o la carta otra vez y el juego elige el mejor). Otros Recuerdos y Señales se usan al tocarlos otra vez.
      Atacar: toca a tu personaje que brilla; si todavía puedes jugar cartas, la primera vez te avisa que al atacar ya no podrás.
   4. TURNO DE LUMI: el bot manda sus jugadas (pasos) y se enseñan una por una (PASO_MS).
   5. ENTRE FANS (12 dic 2026, pestaña «Contra un fan»): lista de rivales con mazo válido (GET API/cartas/duelo/rivales; ● = anda
      en la página), «Retar» con el mazo elegido, retos recibidos (Aceptar con tu mazo elegido / Rechazar) y enviados (Cancelar).
      En el duelo, la página pregunta cada POLL_MS qué pasó (el registro "log" del bot, cada línea contada desde tu lado) y enseña el
      reloj del turno (TURNO_SEG en el bot). Al cerrar el final se avisa al bot que ya lo viste. En el menú revisa retos cada MENU_MS.
   6. RANKING DEL MES (18 dic 2026): GET API/cartas/duelo/ranking?token= (público) → top 10, tu lugar, puntos por victoria y
      campeones de otros meses. El #1 se lleva la carta especial lumi-campeona (la da el bot al cambiar el mes). Se pinta al abrir
      el menú (con o sin cuenta) y al terminar un duelo la ventana dice los puntos que ganaste ("ranking_pts").
   7. RACHA Y TOPES (19 dic 2026): el récord trae premios_n {normal, dificil} y premios_dia por nivel (Normal 6, Difícil 4), racha y
      racha_max; al ganar, el duelo trae "racha" y "bono" (monedas extra en la 3.ª, 5.ª, 10.ª… seguidas; lo decide el bot).
   8. HABILIDADES A LA VISTA (23 dic 2026, Alex: «que se puedan ver las habilidades en la pantalla»): #du-det (arriba de esa lista) enseña en grande la carta
      que tocas (o por la que pasas el mouse) con su habilidad y sus palabras clave explicadas (PALABRAS; NOTAS = lo que en la página
      escoge el juego); #du-act lista las habilidades de lo que está en la mesa, tuyo y del rival; al entrar una carta sale el nombre
      de su habilidad en grande (animar). Los Recuerdos que no harían nada (D.yo.nada, lo dice el bot) avisan antes de gastarse.
   Opciones (aquí): API, PASO_MS (1000), POLL_MS (3000), MENU_MS (10000), OBJETIVO. */
(() => {
  const API = 'https://lumichan.tail13f4d9.ts.net/canal/fan', PASO_MS = 1000, POLL_MS = 3000, MENU_MS = 10000;
  // Recuerdos que se le dan a alguien: «yo» = a uno de tus personajes; «rival» = a uno de Lumi (igual que studio/cartas_sim.py _recuerdo)
  const OBJETIVO = { 'control-gris': 'yo', 'gyoza-keiko': 'yo', 'casete-city-pop': 'yo', 'arroz-ciruela': 'yo', 'cafe-en-lata': 'yo',
    'cable-enlace': 'yo', 'reloj-seiko': 'yo-nuevo', 'pc-koenji': 'rival', 'mascota-virtual': 'rival', 'vhs-yumi': 'rival' };
  const TIPOS = { lumi: ['光', 'Lumi', '#8B3BE8'], amenaza: ['影', 'Amenaza', '#C8192F'], aliado: ['友', 'Aliado', '#F2C21A'], recuerdo: ['物', 'Recuerdo', '#22A65E'], senal: ['波', 'Señal', '#1E8BE6'] };
  const PALABRAS = { 'Turbo': 'puede atacar el mismo turno en que entra.', 'Escudo': 'la primera vez que iba a caer, no cae.', 'Pausa': 'no puede atacar en el siguiente turno de su dueño.',
    'Combo Lumi': 'si ya jugaste otra Lumi este turno, recibe su bono y puede atacar en seguida.', 'Papelera': 'donde van las cartas usadas y los personajes vencidos.' };
  const NOTAS = { 'disquete': 'El juego toma el de más energía.', 'memory-card': 'El juego toma el de más energía.', 'lumi-entra-a-la-red': 'El juego toma el de más energía.', 'zip-drive': 'El juego se queda con la que más te conviene.',
    'navegador-bueno': 'El juego se queda con la que más te conviene.', 'manual-tecnico': 'Se tira la más cara de tu mano.', 'takeshi': 'El juego las ordena por ti.', 'lumi-7am': 'El juego decide por ti.', 'melodia-taxi': 'El juego decide por ti.',
    'rumi-backup': 'Sale tu personaje de más energía.', 'keiko': 'Protege a Lumis de energía 3 o más.', 'cable-enlace': 'Se mueve a una pantalla vacía frente a otra vacía, si hay.' };
  const $ = id => document.getElementById(id);
  const e = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const espera = ms => new Promise(r => setTimeout(r, ms));
  const img = id => `cartas/img/chica/${id}.webp`;
  const PERS = t => t === 'lumi' || t === 'amenaza' || t === 'aliado';
  const pedir = (ruta, datos) => fetch(API + ruta, datos ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(datos) } : { cache: 'no-store' })
    .then(async r => { const j = await r.json().catch(() => ({})); if (!r.ok || j.error) throw new Error(j.error || 'No se pudo.'); return j; });
  let C = {}, D = null, sel = null, aviso = null, ocupado = false, nivel = 'normal', mazoN = null, record = null;
  let modo = 'lumi', P = null, retos = { recibidos: [], enviados: [] }, ultimoN = 0, sondeo = 0, menuReloj = 0, enJuego = false;
  const FRASES_INI = ['¡A ver qué traes! No te la voy a dejar fácil.', '¿Listo? Mis Amenazas de la red no tienen piedad.', 'Uy, ese mazo se ve bien… ¡pero yo juego desde 1998!'];
  const FRASES_GANA = ['¡GAME OVER para ti! Otra vez será.', '¡Gané! Las Amenazas de la red siempre regresan.'];
  const FRASES_PIERDE = ['¡No puede ser! Me ganaste… revancha cuando quieras.', '¡GAME OVER para mí! Jugaste muy bien.'];
  const una = a => a[Math.floor(Math.random() * a.length)];

  /* ── 1. menú ── */
  async function ranking() {
    try {
      const r = await pedir('/cartas/duelo/ranking?token=' + encodeURIComponent(Vincular.token() || ''));
      $('du-rank-mes').textContent = r.mes_nombre;
      $('du-pt-n').textContent = r.puntos.normal; $('du-pt-d').textContent = r.puntos.dificil; $('du-pt-f').textContent = r.puntos.pvp; $('du-pt-tope').textContent = r.pvp_tope;
      $('du-rank-lista').innerHTML = r.top.map(x => `<li class="${x.yo ? 'yo' : ''}"><b>${x.pos}</b><span>${e(x.nombre)}</span><i>${x.p} ${x.p === 1 ? 'punto' : 'puntos'} · ${x.v} ${x.v === 1 ? 'victoria' : 'victorias'}</i></li>`).join('')
        || '<li class="vacio">Nadie ha ganado este mes todavía. ¡El primer lugar está libre!</li>';
      $('du-rank-yo').textContent = r.yo ? `Vas en el lugar ${r.yo.pos} de ${r.jugadores} con ${r.yo.p} ${r.yo.p === 1 ? 'punto' : 'puntos'}.`
        : Vincular.token() ? 'Gana un duelo para entrar al ranking.' : 'Vincula tu cuenta para jugar y entrar al ranking.';
      $('du-rank-camp').hidden = !r.campeones.length;
      $('du-rank-camp').textContent = 'Campeones: ' + r.campeones.map(c => `${c.mes_nombre} — ${c.nombre} (${c.p})`).join(' · ');
    } catch (_) { $('du-rank-yo').textContent = 'El ranking no cargó: Lumi no responde ahorita.'; }
  }
  async function menu() {
    enJuego = false; clearInterval(sondeo);
    $('du-menu').hidden = false; $('tu-juego').hidden = true;
    ranking();
    const tok = Vincular.token();
    $('du-sin').hidden = !!tok; $('du-ok').hidden = !tok;
    if (!tok) return;
    try {
      const [yo, du] = await Promise.all([pedir('/cartas?token=' + encodeURIComponent(tok)), pedir('/cartas/duelo?token=' + encodeURIComponent(tok))]);
      record = du.record; D = du.duelo; P = du.pvp; retos = du.retos;
      pintarPvp();
      const ms = yo.mazos || [];
      if (mazoN == null || !ms[mazoN] || !ms[mazoN].valido) { const v = ms.findIndex(m => m && m.valido); mazoN = v < 0 ? null : v; }
      $('du-mazos').innerHTML = ms.map((m, i) => !m ? '' : `<button type="button" data-n="${i}" class="${i === mazoN ? 'activo' : ''}" ${m.valido ? '' : 'disabled'}>
        <b>${e(m.nombre)}</b><span>${m.valido ? '✓ 30 cartas' : e(m.problema)}</span></button>`).join('')
        || '<p>No tienes mazos todavía. <a href="cartas/#ct-mazo">Arma uno en «Mi mazo»</a> (o recibe tu mazo inicial).</p>';
      $('du-va').disabled = mazoN == null;
      $('du-seguir').hidden = !(D && !D.fin);
      $('du-p1').textContent = record.monedas_premio; $('du-p2').textContent = record.monedas_premio * 2;
      $('du-record').textContent = `Tu récord contra Lumi: ${record.v} ${record.v === 1 ? 'victoria' : 'victorias'} y ${record.d} ${record.d === 1 ? 'derrota' : 'derrotas'}. Premios hoy: Normal ${(record.premios_n || {}).normal || 0} de ${record.premios_dia.normal ?? record.premios_dia}, Difícil ${(record.premios_n || {}).dificil || 0} de ${record.premios_dia.dificil ?? record.premios_dia}.${record.racha ? ` 🔥 Racha: ${record.racha} seguidas.` : ''}${record.racha_max ? ` Tu mejor racha: ${record.racha_max}.` : ''} Contra fans: ${record.pv || 0} ganados y ${record.pd || 0} perdidos.`;
      if (mazoN == null) $('du-msg').textContent = 'Necesitas un mazo de 30 cartas listo para jugar.';
    } catch (err) { $('du-msg').textContent = err.message; }
  }
  $('du-mazos').onclick = ev => { const b = ev.target.closest('[data-n]'); if (!b || b.disabled) return; mazoN = +b.dataset.n; $('du-mazos').querySelectorAll('button').forEach(x => x.classList.toggle('activo', x === b)); $('du-va').disabled = false; };
  $('du-niveles').onclick = ev => { const b = ev.target.closest('[data-n]'); if (!b) return; nivel = b.dataset.n; $('du-niveles').querySelectorAll('button').forEach(x => x.classList.toggle('activo', x === b)); };
  $('du-va').onclick = async () => {
    if (D && !D.fin && !confirm('Tienes un duelo a medias. Si empiezas otro, ese cuenta como derrota. ¿Empezar uno nuevo?')) return;
    $('du-va').disabled = true;
    try {
      if (D && !D.fin) await pedir('/cartas/duelo/rendirse', { token: Vincular.token() });
      const r = await pedir('/cartas/duelo/nuevo', { token: Vincular.token(), mazo: mazoN, nivel });
      D = r.duelo; record = r.record; abrir(una(FRASES_INI));
    } catch (err) { $('du-msg').textContent = err.message; }
    $('du-va').disabled = false;
  };
  $('du-seguir').onclick = () => { modo = 'lumi'; abrir('¡Seguimos donde nos quedamos!'); };

  /* ── 5. entre fans: menú ── */
  async function pintarPvp() {
    $('du-badge').textContent = retos.recibidos.length || '';
    $('du-pvp-seguir').hidden = !P;
    if (P) $('du-pvp-seguir').textContent = P.fin ? `Ver el final contra ${P.rival}` : `Continuar mi duelo contra ${P.rival}`;
    $('du-recibidos').innerHTML = retos.recibidos.map(r => `<div class="du-fila"><b>${e(r.de_nombre)}</b><i>vence en ${r.min} min</i>
      <button class="boton chico" type="button" data-aceptar="${r.id}">Aceptar con mi mazo</button><button class="boton chico" type="button" data-rechazar="${r.id}">No</button></div>`).join('')
      || '<p class="nota404">Nadie te ha retado.</p>';
    $('du-enviados').innerHTML = retos.enviados.map(r => `<div class="du-fila"><b>${e(r.a_nombre)}</b><i>esperando · ${r.min} min</i>
      <button class="boton chico" type="button" data-rechazar="${r.id}">Cancelar</button></div>`).join('') || '<p class="nota404">—</p>';
    if (modo !== 'pvp') return;
    try {
      const r = await pedir('/cartas/duelo/rivales?token=' + encodeURIComponent(Vincular.token()));
      $('du-rivales').innerHTML = r.rivales.map(f => `<div class="du-fila"><span class="du-punto ${f.en_linea ? 'on' : ''}" title="${f.en_linea ? 'Anda en la página' : ''}"></span><b>${e(f.nombre)}</b>
        <i>${f.jugando ? 'en un duelo' : ''}</i><button class="boton chico" type="button" data-retar="${e(f.fan)}" ${f.jugando || retos.enviados.some(x => x.a === f.fan) ? 'disabled' : ''}>Retar</button></div>`).join('')
        || '<p class="nota404">Todavía no hay otros fans con un mazo listo. ¡Invita a alguien del chat!</p>';
    } catch (err) { $('du-rivales').textContent = err.message; }
  }
  $('du-modo').onclick = ev => {
    const b = ev.target.closest('[data-m]'); if (!b) return; modo = b.dataset.m;
    $('du-modo').querySelectorAll('button').forEach(x => x.classList.toggle('activo', x === b));
    $('du-lumi').hidden = modo !== 'lumi'; $('du-pvp').hidden = modo !== 'pvp'; pintarPvp();
  };
  $('du-pvp').onclick = async ev => {
    const b = ev.target.closest('[data-retar],[data-aceptar],[data-rechazar]'); if (!b) return;
    if ((b.dataset.retar || b.dataset.aceptar) && mazoN == null) { $('du-msg').textContent = 'Elige arriba un mazo listo para jugar.'; return; }
    b.disabled = true;
    try {
      const r = b.dataset.retar ? await pedir('/cartas/duelo/retar', { token: Vincular.token(), a: b.dataset.retar, mazo: mazoN })
        : b.dataset.aceptar ? await pedir('/cartas/duelo/aceptar', { token: Vincular.token(), id: b.dataset.aceptar, mazo: mazoN })
        : await pedir('/cartas/duelo/rechazar', { token: Vincular.token(), id: b.dataset.rechazar });
      retos = r.retos; P = r.pvp; record = r.record;
      if (b.dataset.aceptar && P) return abrirPvp();
      $('du-msg').textContent = b.dataset.retar ? '✓ Reto enviado. Cuando lo acepte, aquí te sale «Continuar mi duelo».' : '';
    } catch (err) { $('du-msg').textContent = err.message; }
    pintarPvp();
  };
  $('du-pvp-seguir').onclick = () => abrirPvp();
  function abrirPvp() {
    modo = 'pvp'; D = P; ultimoN = P.log && P.log.length ? P.log.at(-1).n : 0;
    abrir(P.fin ? 'Este duelo ya terminó.' : `Duelo contra ${P.rival}. ¡Suerte!`);
    clearInterval(sondeo); sondeo = setInterval(sondear, POLL_MS);
    if (P.fin) terminado();
  }
  async function sondear() {
    if (document.hidden || ocupado || modo !== 'pvp' || !enJuego) return;
    try {
      const r = await pedir('/cartas/duelo?token=' + encodeURIComponent(Vincular.token()));
      if (!r.pvp) return;
      const nuevos = (r.pvp.log || []).filter(x => x.n > ultimoN);
      if (nuevos.length) { ultimoN = nuevos.at(-1).n; decir(nuevos.map(x => x.textos[r.pvp.lado]).filter(Boolean).join(' ')); }
      const antes = D; D = r.pvp; if (!(sel != null && antes && antes.turno === 'yo' && D.turno === 'yo')) sel = null;
      pintar(D);
      if (D.fin && !(antes && antes.fin)) { clearInterval(sondeo); terminado(); }
      else if (antes && antes.turno !== 'yo' && D.turno === 'yo' && !D.cambio) decir((nuevos.length ? nuevos.map(x => x.textos[r.pvp.lado]).filter(Boolean).join(' ') + ' ' : '') + '¡Tu turno!');
    } catch (_) {}
  }
  setInterval(() => { if (!enJuego && !document.hidden && Vincular.token() && !$('du-ok').hidden) menu(); }, MENU_MS);

  /* ── 2–4. la mesa ── */
  function abrir(frase) {
    $('du-menu').hidden = true; $('tu-juego').hidden = false; sel = null; aviso = null; enJuego = true; previa = null; fijo = null;
    $('tu-titulo').textContent = D.tipo === 'pvp' ? `Duelo · contra ${D.rival}` : `Duelo · ${D.nivel === 'dificil' ? 'Difícil' : 'Normal'}`;
    document.querySelector('.tu-lado.riv .tu-quien').textContent = D.tipo === 'pvp' ? D.rival : 'Lumi';
    pintar(D); decir(frase);
    window.scrollTo({ top: $('tu-juego').offsetTop - 10, behavior: 'smooth' });
  }
  function unidadHTML(q, u, i) {
    if (!u) return `<button type="button" class="tu-hueco" data-i="${i}" aria-label="Pantalla ${i + 1} vacía"><span>${i + 1}</span></button>`;
    const c = C[u.id];
    return `<button type="button" class="tu-u ${u.puede ? 'listo' : ''}" data-i="${i}" aria-label="${e(c.nombre)}, poder ${u.poder}, guardia ${u.guardia}">
      <img src="${img(u.id)}" alt="">
      <span class="tu-pod ${u.poder > c.poder ? 'mas' : u.poder < c.poder ? 'menos' : ''}">${u.poder}</span><span class="tu-gua ${u.guardia > c.guardia ? 'mas' : u.guardia < c.guardia ? 'menos' : ''}">${u.guardia}</span>
      ${u.escudo ? '<span class="tu-esc" title="Escudo">🛡</span>' : ''}${u.pausa ? '<span class="tu-zz" title="Pausa">zz</span>' : ''}
      ${q === 'yo' && u.nuevo && !u.puede ? '<span class="tu-zz" title="Acaba de entrar">nuevo</span>' : ''}</button>`;
  }
  /* ── 8. habilidades a la vista ── */
  const partes = c => { const m = /^([^:]{1,28}): (.+)$/.exec(c.habilidad); return m ? [m[1], m[2]] : ['', c.habilidad]; };
  const mayus = t => t.charAt(0).toUpperCase() + t.slice(1);
  function ficha(id, u) {
    const c = C[id], [n, h] = partes(c), t = TIPOS[c.tipo], pal = Object.keys(PALABRAS).filter(p => c.habilidad.includes(p));
    return `<img src="cartas/img/${id}.webp" alt=""><div style="--t:${t[2]}"><span class="du-tipo">${t[0]} ${t[1]}</span><b>${e(c.nombre)}</b>
      <span class="du-num"><i>⚡ ${D && D.yo.costos[id] != null && !u ? D.yo.costos[id] : c.energia}</i>${PERS(c.tipo) ? `<i>⚔ ${u ? u.poder : c.poder}</i><i>🛡 ${u ? u.guardia : c.guardia}</i>` : `<i>${c.tipo === 'senal' ? 'Se queda en tu Radio' : 'Se usa y se va'}</i>`}</span>
      <p>${n ? `<strong>${e(n)}</strong> ` : ''}${e(mayus(h))}</p>${pal.map(p => `<small><b>${p}:</b> ${PALABRAS[p]}</small>`).join('')}${NOTAS[id] ? `<small>${NOTAS[id]}</small>` : ''}</div>`;
  }
  let fijo = null;   // la carta que se tocó: el mouse la cambia por un momento y al salir regresa
  const verFicha = (id, u, fijar) => { if (fijar) fijo = [id, u]; $('du-det').innerHTML = ficha(id, u); };
  function activas(v) {
    const fila = (id, u, q) => { const c = C[id], [n, h] = partes(c); return `<button type="button" class="du-hab" data-id="${id}" data-q="${q}" style="--t:${TIPOS[c.tipo][2]}"><b>${e(c.nombre)}</b><span>${n ? `<strong>${e(n)}:</strong> ` : ''}${e(h)}</span></button>`; };
    const lado = (l, q, t) => { const xs = l.pant.filter(Boolean).map(u => fila(u.id, u, q)); if (l.radio) xs.push(fila(l.radio, null, q)); return `<h4>${e(t)}</h4>${xs.join('') || '<p>Nada en la mesa.</p>'}`; };
    $('du-act').innerHTML = lado(v.lumi, 'riv', v.tipo === 'pvp' ? v.rival : 'De Lumi') + lado(v.yo, 'yo', 'Tuyas');
  }
  let previa = null;
  function animar(v) {
    const a = previa; previa = v; if (!a || a.cambio || v.cambio) return;
    for (const [q, l, m] of [['riv', 'lumi', '#tu-pant-riv'], ['yo', 'yo', '#tu-pant-yo']]) {
      v[l].pant.forEach((u, i) => {
        const w = a[l].pant[i], el = document.querySelector(m).children[i];
        if (u && (!w || w.id !== u.id)) { el.classList.add('entra'); const n = partes(C[u.id])[0]; if (n) flota(n, q); }
        else if (!u && w) el.classList.add('cayo');
        else if (u && (u.poder > w.poder || u.guardia > w.guardia || u.escudo && !w.escudo)) el.classList.add('sube');
        else if (u && (u.poder < w.poder || u.guardia < w.guardia)) el.classList.add('baja');
      });
      if (v[l].radio && v[l].radio !== a[l].radio) flota(partes(C[v[l].radio])[0] || C[v[l].radio].nombre, q);
      if (v[l].fichas < a[l].fichas) { $('tu-mesa').classList.remove('golpe'); void $('tu-mesa').offsetWidth; $('tu-mesa').classList.add('golpe'); flota(`−${a[l].fichas - v[l].fichas} ${a[l].fichas - v[l].fichas === 1 ? 'ficha' : 'fichas'}`, q); }
    }
  }
  function flota(t, q) { const d = document.createElement('div'); d.className = 'tu-flota ' + q; d.textContent = t; $('tu-mesa').appendChild(d); setTimeout(() => d.remove(), 1500); }

  function pintar(v) {
    const yo = v.yo, lu = v.lumi, mio = v.turno === 'yo' && !v.fin && !v.cambio;
    const fichas = n => '◆'.repeat(Math.max(0, n)) + '<i>' + '◇'.repeat(Math.max(0, 5 - Math.max(0, n))) + '</i>';
    $('tu-fichas-riv').innerHTML = fichas(lu.fichas); $('tu-fichas-yo').innerHTML = fichas(yo.fichas);
    $('tu-info-riv').textContent = `Mano ${lu.nmano} · Mazo ${lu.mazo}`;
    $('tu-info-yo').textContent = `Mazo ${yo.mazo} · Papelera ${yo.pap}`;
    $('tu-pilas').innerHTML = mio ? `<b>${yo.pilas}</b> ${yo.pilas === 1 ? 'pila' : 'pilas'}` : '';
    const rel = v.tiempo != null ? ` · ${Math.floor(v.tiempo / 60)}:${String(v.tiempo % 60).padStart(2, '0')}` : '';
    $('tu-turno').textContent = v.fin ? 'Fin' : v.cambio ? 'Antes de empezar' : v.esperando ? `Esperando a ${v.rival}` : mio ? `Tu turno ${yo.turnos}${rel}` : `Turno de ${v.tipo === 'pvp' ? v.rival : 'Lumi'}${rel}`;
    $('du-fase').textContent = mio ? (v.fase === 'jugar' ? 'Jugar cartas' : 'Atacar') : '';
    $('tu-pant-riv').innerHTML = lu.pant.map((u, i) => unidadHTML('riv', u, i)).join('');
    $('tu-pant-yo').innerHTML = yo.pant.map((u, i) => unidadHTML('yo', u, i)).join('');
    const radio = id => id ? `<img src="${img(id)}" alt="${e(C[id].nombre)}" title="${e(C[id].nombre + ': ' + C[id].habilidad)}">` : '<span>Radio</span>';
    $('tu-radio-yo').innerHTML = radio(yo.radio); $('tu-radio-riv').innerHTML = radio(lu.radio);
    $('tu-mano').innerHTML = (yo.mano || []).map((id, m) => `<button type="button" class="tu-m ${mio && yo.jugables.includes(id) ? 'ok' : ''} ${sel === m ? 'sel' : ''}" data-m="${m}" data-id="${id}" aria-label="${e(C[id].nombre)}, cuesta ${yo.costos[id]}"><img src="${img(id)}" alt=""></button>`).join('');
    $('tu-fin').disabled = !mio || ocupado;
    $('du-rendir').hidden = v.fin;
    // mano inicial
    $('du-cambio').hidden = !v.cambio;
    if (v.cambio) {
      $('du-cambio-p').textContent = v.primero === 'yo' ? 'Empiezas tú (no robas en tu primer turno).' : `Empieza ${v.tipo === 'pvp' ? v.rival : 'Lumi'}: tú robaste 6 cartas y tendrás 1 pila extra en tu primer turno.`;
      $('du-mano-ini').innerHTML = yo.mano.map(id => `<img src="${img(id)}" alt="${e(C[id].nombre)}" title="${e(C[id].nombre)}">`).join('');
    }
    activas(v); animar(v); focos(v);
    if (!fijo) $('du-det').innerHTML = '<p class="du-vacia">Toca cualquier carta para leer su habilidad.</p>';
  }
  function focos(v) {
    document.querySelectorAll('.foco').forEach(x => x.classList.remove('foco'));
    if (sel == null || !v || v.turno !== 'yo') return;
    const id = v.yo.mano[sel], o = OBJETIVO[id];
    if (PERS(C[id].tipo)) document.querySelectorAll('#tu-pant-yo .tu-hueco').forEach(x => x.classList.add('foco'));
    else if (o === 'rival') document.querySelectorAll('#tu-pant-riv .tu-u').forEach(x => x.classList.add('foco'));
    else if (o) document.querySelectorAll('#tu-pant-yo .tu-u').forEach(x => x.classList.add('foco'));
  }
  const decir = t => { $('tu-dice').textContent = t; };
  const detalle = id => { const c = C[id]; return `«${c.nombre}» (cuesta ${D.yo.costos[id] ?? c.energia}${PERS(c.tipo) ? `; poder ${c.poder}, guardia ${c.guardia}` : ''}): ${c.habilidad}`; };

  async function mandar(accion) {
    if (ocupado) return;
    ocupado = true; sel = null; aviso = null; $('tu-fin').disabled = true;
    try {
      const r = await pedir('/cartas/duelo/jugar', { token: Vincular.token(), accion, pvp: modo === 'pvp' });
      record = r.record;
      if (modo === 'pvp') {
        D = r.pvp; ocupado = false;
        const nuevos = (D.log || []).filter(x => x.n > ultimoN); if (nuevos.length) ultimoN = nuevos.at(-1).n;
        pintar(D); decir(nuevos.map(x => x.textos[D.lado]).filter(Boolean).join(' ') || (D.esperando ? `Listo. Esperando a que ${D.rival} decida su mano.` : accion.t === 'fin' ? `Turno de ${D.rival}…` : ''));
        if (D.fin) { clearInterval(sondeo); terminado(); }
        return;
      }
      const pasos = r.pasos || [];
      if (pasos.length && pasos[0].vista === null) { decir(pasos[0].texto || '…'); pasos.shift(); }
      for (const p of pasos) { if (p.vista) pintar(p.vista); decir(p.texto); await espera(PASO_MS); }
      D = r.duelo; ocupado = false; pintar(D);
      if (D.fin) return terminado();
      if (accion.t === 'fin' || accion.t === 'mano') { if (D.turno === 'yo') decir(pasos.length ? '¡Tu turno! ' + (pasos.at(-1).texto || '') : '¡Tu turno! Juega tus cartas y luego ataca.'); }
    } catch (err) { ocupado = false; pintar(D); decir(err.message); }
  }
  function terminado() {
    const gano = D.ganador === 'yo';
    if (D.tipo === 'pvp') {
      const t = gano ? `¡Le ganaste a ${D.rival}!` : D.ganador == null ? 'Empate.' : `${D.rival} ganó esta vez.`;
      decir(t + (D.motivo ? ' ' + D.motivo : ''));
      const cerrar = async () => { try { await pedir('/cartas/duelo/rendirse', { token: Vincular.token(), pvp: true }); } catch (_) {} P = null; };
      const rk = gano ? (D.ranking_pts ? ` +${D.ranking_pts} puntos en el ranking del mes.` : ' Hoy ya no suma al ranking contra este fan.') : '';
      return ventana(gano ? '¡Ganaste!' : D.ganador == null ? 'Empate' : 'GAME OVER', t + (D.motivo ? ' ' + D.motivo : '') + ' Cuenta para tu récord contra fans.' + rk,
        [['Volver', async () => { await cerrar(); menu(); }], ['Mis cartas', async () => { await cerrar(); location.href = 'cartas/'; }]]);
    }
    decir(D.ganador == null ? '¡Empate! Se nos acabó el tiempo.' : gano ? una(FRASES_PIERDE) : una(FRASES_GANA));
    const premio = gano ? (D.premio ? ` Ganaste ${D.premio} monedas del canal.` : ' Ya cobraste los premios de hoy en este nivel, pero la victoria cuenta para tu récord, tu racha y el ranking.')
      + (D.racha ? ` 🔥 Racha de ${D.racha} ${D.racha === 1 ? 'victoria' : 'victorias seguidas'}.` : '') + (D.bono ? ` ¡Bono de racha: +${D.bono} monedas!` : '')
      + (D.ranking_pts ? ` +${D.ranking_pts} ${D.ranking_pts === 1 ? 'punto' : 'puntos'} en el ranking del mes.` : '') : '';
    ventana(gano ? '¡GAME OVER para Lumi!' : D.ganador == null ? 'Empate' : 'GAME OVER', (gano ? '¡Le ganaste a Lumi!' : D.ganador == null ? 'Nadie ganó.' : 'Lumi ganó esta vez.') + premio,
      [['Otro duelo', () => menu()], ['Mis cartas', () => { location.href = 'cartas/'; }]]);
  }
  function ventana(titulo, texto, botones) {
    $('tu-v-t').textContent = titulo; $('tu-v-p').textContent = texto; $('tu-v-b').innerHTML = '';
    botones.forEach(([t, f], i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'boton' + (i ? ' chico' : ''); b.textContent = t; b.onclick = () => { $('tu-ventana').hidden = true; f(); }; $('tu-v-b').appendChild(b); });
    $('tu-ventana').hidden = false;
  }

  /* toques */
  $('du-quedo').onclick = () => mandar({ t: 'mano', cambiar: false });
  $('du-cambiar').onclick = () => mandar({ t: 'mano', cambiar: true });
  $('tu-fin').onclick = () => mandar({ t: 'fin' });
  $('du-rendir').onclick = async () => {
    if (!confirm('¿Rendirte? Cuenta como derrota.')) return;
    try { await pedir('/cartas/duelo/rendirse', { token: Vincular.token(), pvp: modo === 'pvp' }); } catch (_) {}
    if (modo === 'pvp') { P = null; } D = null; menu();
  };
  $('tu-mano').onclick = ev => {
    const b = ev.target.closest('.tu-m'); if (!b || !D || ocupado) return;
    const m = +b.dataset.m, id = D.yo.mano[m], c = C[id], mio = D.turno === 'yo' && !D.fin;
    verFicha(id, null, true);
    if (!mio || !D.yo.jugables.includes(id)) {
      sel = null; pintar(D);
      return decir(detalle(id) + (!mio ? '' : D.fase !== 'jugar' ? ' Ya atacaste: este turno ya no puedes jugar cartas.' : ` No te alcanzan las pilas (tienes ${D.yo.pilas}).`));
    }
    if (sel === m) {   // segundo toque: usar (Recuerdo/Señal) o soltar (personaje)
      if (PERS(c.tipo)) { sel = null; pintar(D); return decir('Carta soltada.'); }
      if ((D.yo.nada || []).includes(id) && aviso !== 'nada' + id) { aviso = 'nada' + id; return decir(`Ojo: ahorita «${c.nombre}» no tiene a quién aplicarse y se gastaría en nada. Toca otra vez si aun así la quieres usar.`); }
      return mandar({ t: 'o', carta: id });
    }
    sel = m; aviso = null; pintar(D);
    const o = OBJETIVO[id];
    decir(`«${c.nombre}»: ` + (PERS(c.tipo) ? 'toca una de tus pantallas vacías.' : o ? `toca ${o === 'rival' ? 'a un personaje de Lumi' : 'a uno de tus personajes'}, o toca la carta otra vez y el juego elige.` : 'tócala otra vez para usarla.'));
  };
  $('tu-pant-yo').onclick = ev => {
    const b = ev.target.closest('[data-i]'); if (!b || !D || ocupado) return;
    const i = +b.dataset.i, u = D.yo.pant[i];
    if (u) verFicha(u.id, u, true);
    if (sel != null) {
      const id = D.yo.mano[sel], c = C[id], o = OBJETIVO[id];
      if (PERS(c.tipo) && !u) return mandar({ t: 'p', carta: id, pantalla: i });
      if (o && o !== 'rival' && u) return mandar({ t: 'o', carta: id, obj: i });
      return decir(PERS(c.tipo) ? 'Esa pantalla está ocupada: elige una vacía.' : 'Toca un objetivo válido o la carta otra vez.');
    }
    if (!u) return;
    if (u.puede) {
      if (D.fase === 'jugar' && D.yo.jugables.length && aviso !== i) { aviso = i; return decir('Ojo: después de atacar ya no puedes jugar cartas este turno. Toca otra vez para atacar.'); }
      return mandar({ t: 'a', pantalla: i });
    }
    decir(detalle(u.id) + (u.nuevo ? ' Acaba de entrar: ataca en tu siguiente turno.' : u.pausa ? ' Está en Pausa.' : ''));
  };
  $('tu-pant-riv').onclick = ev => {
    const b = ev.target.closest('.tu-u'); if (!b || !D) return;
    const i = +b.dataset.i;
    verFicha(D.lumi.pant[i].id, D.lumi.pant[i], true);
    if (sel != null && OBJETIVO[D.yo.mano[sel]] === 'rival') return mandar({ t: 'o', carta: D.yo.mano[sel], obj: i });
    decir(detalle(D.lumi.pant[i].id));
  };

  $('du-act').onclick = ev => { const b = ev.target.closest('.du-hab'); if (b) verFicha(b.dataset.id, null, true); };
  for (const z of ['tu-radio-yo', 'tu-radio-riv']) $(z).onclick = () => { const id = D && D[z === 'tu-radio-yo' ? 'yo' : 'lumi'].radio; if (id) { verFicha(id, null, true); decir(detalle(id)); } };
  if (matchMedia('(hover:hover)').matches) $('tu-mesa').addEventListener('mouseover', ev => {
    const m = ev.target.closest('.tu-m'), u = ev.target.closest('.tu-u'), r = ev.target.closest('.tu-radio'); if (!D) return;
    if (m) verFicha(m.dataset.id); else if (u) { const l = u.closest('#tu-pant-yo') ? 'yo' : 'lumi', x = D[l].pant[+u.dataset.i]; if (x) verFicha(x.id, x); }
    else if (r) { const id = D[r.id === 'tu-radio-yo' ? 'yo' : 'lumi'].radio; if (id) verFicha(id); } else if (fijo && !ev.target.closest('.du-det')) verFicha(...fijo);
  });

  (async () => {
    const d = await (await fetch('cartas/serie-1.json', { cache: 'no-cache' })).json();
    C = Object.fromEntries(d.cartas.map(c => [c.id, c]));
    Vincular.cambio(menu);
    menu();
  })();
})();
