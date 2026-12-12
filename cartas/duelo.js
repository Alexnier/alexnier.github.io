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
   Opciones (aquí): API, PASO_MS (1000), OBJETIVO. */
(() => {
  const API = 'https://lumichan.tail13f4d9.ts.net/canal/fan', PASO_MS = 1000;
  // Recuerdos que se le dan a alguien: «yo» = a uno de tus personajes; «rival» = a uno de Lumi (igual que studio/cartas_sim.py _recuerdo)
  const OBJETIVO = { 'control-gris': 'yo', 'gyoza-keiko': 'yo', 'casete-city-pop': 'yo', 'arroz-ciruela': 'yo', 'cafe-en-lata': 'yo',
    'reloj-seiko': 'yo-nuevo', 'pc-koenji': 'rival', 'mascota-virtual': 'rival', 'vhs-yumi': 'rival' };
  const $ = id => document.getElementById(id);
  const e = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const espera = ms => new Promise(r => setTimeout(r, ms));
  const img = id => `cartas/img/chica/${id}.webp`;
  const PERS = t => t === 'lumi' || t === 'amenaza' || t === 'aliado';
  const pedir = (ruta, datos) => fetch(API + ruta, datos ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(datos) } : { cache: 'no-store' })
    .then(async r => { const j = await r.json().catch(() => ({})); if (!r.ok || j.error) throw new Error(j.error || 'No se pudo.'); return j; });
  let C = {}, D = null, sel = null, aviso = null, ocupado = false, nivel = 'normal', mazoN = null, record = null;
  const FRASES_INI = ['¡A ver qué traes! No te la voy a dejar fácil.', '¿Listo? Mis Amenazas de la red no tienen piedad.', 'Uy, ese mazo se ve bien… ¡pero yo juego desde 1998!'];
  const FRASES_GANA = ['¡GAME OVER para ti! Otra vez será.', '¡Gané! Las Amenazas de la red siempre regresan.'];
  const FRASES_PIERDE = ['¡No puede ser! Me ganaste… revancha cuando quieras.', '¡GAME OVER para mí! Jugaste muy bien.'];
  const una = a => a[Math.floor(Math.random() * a.length)];

  /* ── 1. menú ── */
  async function menu() {
    $('du-menu').hidden = false; $('tu-juego').hidden = true;
    const tok = Vincular.token();
    $('du-sin').hidden = !!tok; $('du-ok').hidden = !tok;
    if (!tok) return;
    try {
      const [yo, du] = await Promise.all([pedir('/cartas?token=' + encodeURIComponent(tok)), pedir('/cartas/duelo?token=' + encodeURIComponent(tok))]);
      record = du.record; D = du.duelo;
      const ms = yo.mazos || [];
      if (mazoN == null || !ms[mazoN] || !ms[mazoN].valido) { const v = ms.findIndex(m => m && m.valido); mazoN = v < 0 ? null : v; }
      $('du-mazos').innerHTML = ms.map((m, i) => !m ? '' : `<button type="button" data-n="${i}" class="${i === mazoN ? 'activo' : ''}" ${m.valido ? '' : 'disabled'}>
        <b>${e(m.nombre)}</b><span>${m.valido ? '✓ 30 cartas' : e(m.problema)}</span></button>`).join('')
        || '<p>No tienes mazos todavía. <a href="cartas/#ct-mazo">Arma uno en «Mi mazo»</a> (o recibe tu mazo inicial).</p>';
      $('du-va').disabled = mazoN == null;
      $('du-seguir').hidden = !(D && !D.fin);
      $('du-p1').textContent = record.monedas_premio; $('du-p2').textContent = record.monedas_premio * 2;
      $('du-record').textContent = `Tu récord contra Lumi: ${record.v} ${record.v === 1 ? 'victoria' : 'victorias'} y ${record.d} ${record.d === 1 ? 'derrota' : 'derrotas'}. Premios hoy: ${record.premios} de ${record.premios_dia}.`;
      $('du-msg').textContent = mazoN == null ? 'Necesitas un mazo de 30 cartas listo para jugar.' : '';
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
  $('du-seguir').onclick = () => abrir('¡Seguimos donde nos quedamos!');

  /* ── 2–4. la mesa ── */
  function abrir(frase) {
    $('du-menu').hidden = true; $('tu-juego').hidden = false; sel = null; aviso = null;
    $('tu-titulo').textContent = `Duelo · ${D.nivel === 'dificil' ? 'Difícil' : 'Normal'}`;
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
  function pintar(v) {
    const yo = v.yo, lu = v.lumi, mio = v.turno === 'yo' && !v.fin && !v.cambio;
    const fichas = n => '◆'.repeat(Math.max(0, n)) + '<i>' + '◇'.repeat(Math.max(0, 5 - Math.max(0, n))) + '</i>';
    $('tu-fichas-riv').innerHTML = fichas(lu.fichas); $('tu-fichas-yo').innerHTML = fichas(yo.fichas);
    $('tu-info-riv').textContent = `Mano ${lu.nmano} · Mazo ${lu.mazo}`;
    $('tu-info-yo').textContent = `Mazo ${yo.mazo} · Papelera ${yo.pap}`;
    $('tu-pilas').innerHTML = mio ? `<b>${yo.pilas}</b> ${yo.pilas === 1 ? 'pila' : 'pilas'}` : '';
    $('tu-turno').textContent = v.fin ? 'Fin' : v.cambio ? 'Antes de empezar' : mio ? `Tu turno ${yo.turnos}` : 'Turno de Lumi';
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
      $('du-cambio-p').textContent = v.primero === 'yo' ? 'Empiezas tú (no robas en tu primer turno).' : 'Empieza Lumi: tú robaste 6 cartas y tendrás 1 pila extra en tu primer turno.';
      $('du-mano-ini').innerHTML = yo.mano.map(id => `<img src="${img(id)}" alt="${e(C[id].nombre)}" title="${e(C[id].nombre)}">`).join('');
    }
    focos(v);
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
      const r = await pedir('/cartas/duelo/jugar', { token: Vincular.token(), accion });
      record = r.record;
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
    decir(D.ganador == null ? '¡Empate! Se nos acabó el tiempo.' : gano ? una(FRASES_PIERDE) : una(FRASES_GANA));
    const premio = gano ? (D.premio ? ` Ganaste ${D.premio} monedas del canal.` : ' Ya cobraste los premios de hoy, pero la victoria cuenta para tu récord.') : '';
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
  $('du-rendir').onclick = async () => { if (!confirm('¿Rendirte? Cuenta como derrota.')) return; try { await pedir('/cartas/duelo/rendirse', { token: Vincular.token() }); } catch (_) {} D = null; menu(); };
  $('tu-mano').onclick = ev => {
    const b = ev.target.closest('.tu-m'); if (!b || !D || ocupado) return;
    const m = +b.dataset.m, id = D.yo.mano[m], c = C[id], mio = D.turno === 'yo' && !D.fin;
    if (!mio || !D.yo.jugables.includes(id)) {
      sel = null; pintar(D);
      return decir(detalle(id) + (!mio ? '' : D.fase !== 'jugar' ? ' Ya atacaste: este turno ya no puedes jugar cartas.' : ` No te alcanzan las pilas (tienes ${D.yo.pilas}).`));
    }
    if (sel === m) {   // segundo toque: usar (Recuerdo/Señal) o soltar (personaje)
      if (PERS(c.tipo)) { sel = null; pintar(D); return decir('Carta soltada.'); }
      return mandar({ t: 'o', carta: id });
    }
    sel = m; aviso = null; pintar(D);
    const o = OBJETIVO[id];
    decir(detalle(id) + ' ' + (PERS(c.tipo) ? 'Toca una de tus pantallas vacías.' : o ? `Toca ${o === 'rival' ? 'a un personaje de Lumi' : 'a uno de tus personajes'}, o toca la carta otra vez y el juego elige.` : 'Tócala otra vez para usarla.'));
  };
  $('tu-pant-yo').onclick = ev => {
    const b = ev.target.closest('[data-i]'); if (!b || !D || ocupado) return;
    const i = +b.dataset.i, u = D.yo.pant[i];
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
    if (sel != null && OBJETIVO[D.yo.mano[sel]] === 'rival') return mandar({ t: 'o', carta: D.yo.mano[sel], obj: i });
    decir(detalle(D.lumi.pant[i].id));
  };

  (async () => {
    const d = await (await fetch('cartas/serie-1.json', { cache: 'no-cache' })).json();
    C = Object.fromEntries(d.cartas.map(c => [c.id, c]));
    Vincular.cambio(menu);
    menu();
  })();
})();
