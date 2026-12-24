/* ALEXNIER · CARTAS DE LUMICHAN (12 dic 2026). Sobres, álbum, repetidas y chispas. Todo pide la cuenta VINCULADA (vincular.js).
   Partes:
   1. CATÁLOGO: cartas/serie-1.json + imágenes en cartas/img/<id>.webp (grande) y cartas/img/chica/<id>.webp (álbum); los copia
      studio/cartas_web.py desde las cartas dibujadas.
   2. TU COLECCIÓN: API/cartas?token= → {monedas, chispas, inicial, c: {id: copias}, precio, chispas_da, chispas_cuesta}.
      Quién manda en precios, probabilidades y colección: el bot (integrations/cartas_fans.py).
   3. SOBRE: «Abrir sobre» → API/cartas/sobre (cobra el precio). Animación: el sobre tiembla; al tocarlo se rompe la tira de arriba
      y caen las 5 cartas boca abajo; las raras, épicas y legendarias brillan ANTES de voltearse (más fuerte entre más rara); al
      tocar cada una se voltea y dice «¡NUEVA!» o «REPETIDA ×n». «Guardar en mi álbum» cierra. Mazo inicial: igual, con 30 cartas
      (API/cartas/inicial, una vez por cuenta).
   4. ÁLBUM: las 80 en orden; las que faltan en gris con su número; ×n = copias. Filtros: todas, las tengo, me faltan, repetidas, tipo.
      Al tocar una: la carta en grande (holográfica desde rara: se inclina y brilla con el dedo o el mouse) con «Deshacer 1 repetida
      (+chispas)» y «Fabricar (−chispas)».
   5. REGALO: si el bot dice «gratis» > 0 (ganaste la partida de práctica de cartas/tutorial.html), el botón dice «Abrir sobre
      GRATIS» y ese sobre no cobra.
   5b. SOBRE DE SUSCRIPTOR (12 dic 2026, #suscriptor): «Ya me suscribí: dame mi sobre» → API/cartas/suscriptor {token}. El bot
      revisa en YouTube que su canal (el del comentario con que se vinculó) esté suscrito a Alexnier y suma 1 a «gratis» una vez.
      Mensajes por «motivo» en SUB_MSG (privado, no_suscrito, sin_canal, espera, error, ya). Con «sub» = true el botón se oculta.
   5c. REGALO DE TEMPORADA (23 dic 2026, #ct-regalo): API/cartas/regalo → {regalo: {nombre, sobres, hasta} | null}. Con la cuenta vinculada el
      bot los suma solo al entrar (una vez); estado.regalo.nuevo = los que acaba de recibir. Manda cartas_fans.REGALO.
   4b. ESPECIALES (18 dic 2026): las cartas que no son de la serie (cartas/especiales.json, las copia studio/cartas_web.py; hoy el
      premio del ranking de duelos del mes, cartas/duelo.html) salen al principio del álbum si las tienes (API/cartas → especiales:
      [{id, mes, p}]), con el mes en que la ganaste; «creador»: true = la de Alex, que no es de campeón (23 dic 2026); «ritmo»: número de canción = premio de Ritmo de la radio en Difícil (24 dic 2026). Solo se ven: no se deshacen, fabrican ni cambian.
   6. window.Cartas: lo comparte con cartas/mazo.js (la pestaña «Mi mazo»): yo(), cat(), porId(id), cambio(fn), poner(estado), pedir, img.
   Opciones (aquí): API, SERIE. */
(() => {
  const API = 'https://lumichan.tail13f4d9.ts.net/canal/fan', SERIE = 'serie-1';
  const $ = id => document.getElementById(id);
  const e = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const num = n => Number(n || 0).toLocaleString('es-MX');
  const RAREZA = { comun: 'Común', rara: 'Rara', epica: 'Épica', legendaria: 'Legendaria' };
  const TIPO = { lumi: 'Lumi', recuerdo: 'Recuerdo del 98', amenaza: 'Amenaza de la red', senal: 'Señal de la red', aliado: 'Aliado' };
  const img = (id, chica) => `cartas/img/${chica ? 'chica/' : ''}${id}.webp`;
  const pedir = (ruta, datos) => fetch(API + ruta, datos ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(datos) } : { cache: 'no-store' })
    .then(async r => { const j = await r.json().catch(() => ({})); if (!r.ok || j.error) throw new Error(j.error || 'No se pudo.'); return j; });
  let cat = [], porId = {}, yo = null, filtro = 'todas', esp = {};
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const mesN = m => { const [a, n] = String(m).split('-'); return `${MESES[+n - 1] || ''} ${a}`; };
  const SUB_MSG = {
    dado: '¡Gracias por suscribirte! Ya tienes un sobre de regalo: ábrelo arriba.',
    ya: 'Ya recibiste tu sobre de suscriptor. ¡Gracias!',
    no_suscrito: 'YouTube dice que tu cuenta aún no está suscrita. Suscríbete y vuelve a intentarlo en un minuto.',
    privado: 'Tus suscripciones son privadas y no podemos verlas. En YouTube → Configuración → Privacidad, apaga «Mantener todas mis suscripciones privadas» y vuelve a intentarlo.',
    sin_canal: 'Para comprobarlo, vincula tu cuenta comentando el código en un video del canal (con !vincular del chat o Twitch no vemos tu canal).',
    espera: 'Espera un minuto antes de volver a intentarlo.',
    error: 'YouTube no respondió. Intenta otra vez en un rato.' };

  /* ── 1. catálogo ── */
  async function cargarCatalogo() {
    const d = await (await fetch(`cartas/${SERIE}.json`, { cache: 'no-cache' })).json();
    cat = d.cartas; porId = Object.fromEntries(cat.map(c => [c.id, c]));
    try { esp = Object.fromEntries((await (await fetch('cartas/especiales.json', { cache: 'no-cache' })).json()).cartas.map(c => [c.id, c])); } catch (_) { esp = {}; }
  }

  /* ── 2. colección ── */
  async function cargarYo() {
    const tok = Vincular.token();
    if (!tok) { yo = null; dado = 0; pintarTodo(); regalo(); return; }
    try { yo = await pedir('/cartas?token=' + encodeURIComponent(tok)); } catch (err) { yo = null; $('ct-msg').textContent = err.message; }
    pintarTodo(); regalo();
  }
  let dado = 0;
  async function regalo() {
    if (yo && yo.regalo && yo.regalo.nuevo) dado = yo.regalo.nuevo;
    let r; try { r = (await pedir('/cartas/regalo')).regalo; } catch (_) { return; }
    const c = $('ct-regalo'); c.hidden = !r; if (!r) return;
    const [, m, d] = r.hasta.split('-');
    c.innerHTML = `<div class="papel ficha"><h3>🎁 ${e(r.nombre)}: ${r.sobres} sobres gratis</h3><p>${dado ? `<b>¡Ya son tuyos!</b> Te acabamos de dar ${dado} sobres. Ábrelos aquí abajo.`
      : yo ? 'Ya recibiste los tuyos. ¡Felices fiestas de parte de Alex y Lumi!' : `Vincula tu cuenta arriba y te llegan solos. Tienes hasta el ${+d} de ${MESES[+m - 1]}.`}</p></div>`;
  }
  function pintarTodo() {
    const tengo = yo ? Object.values(yo.c).filter(n => n > 0).length : 0;
    $('ct-cuenta').textContent = yo ? `${tengo} de ${cat.length}` : '';
    const s = $('ct-saldo');
    if (yo) { s.hidden = false; s.innerHTML = `<span><b>${num(yo.monedas)}</b> monedas</span><span><b>${num(yo.chispas)}</b> chispas ✦</span><span><b>${tengo}</b>/${cat.length} cartas</span>`; }
    else s.hidden = true;
    const gratis = yo ? (yo.gratis || 0) : 0;   // sobres de regalo (tutorial): el siguiente sobre no cobra
    $('ct-abrir').innerHTML = gratis ? `🎁 Abrir sobre GRATIS${gratis > 1 ? ' (' + gratis + ')' : ''}` : `Abrir sobre · <span id="ct-precio">${num(yo ? yo.precio : 1000)}</span> monedas`;
    $('ct-abrir').disabled = !yo || (!gratis && yo.monedas < yo.precio);
    $('ct-inicial').hidden = !yo || yo.inicial;
    $('ct-sub').hidden = !!(yo && yo.sub); $('ct-sub').disabled = !yo;
    if (yo && yo.sub && !$('ct-sub-msg').textContent) $('ct-sub-msg').textContent = SUB_MSG.ya;
    $('ct-msg').textContent = !yo ? 'Vincula tu cuenta arriba para abrir sobres.'
      : gratis ? `¡Tienes ${gratis === 1 ? 'un sobre' : gratis + ' sobres'} de regalo! No te ${gratis === 1 ? 'cuesta' : 'cuestan'} monedas.`
      : yo.monedas < yo.precio ? `Te faltan ${num(yo.precio - yo.monedas)} monedas para el siguiente sobre.` : `Llevas ${yo.sobres} ${yo.sobres === 1 ? 'sobre abierto' : 'sobres abiertos'}.`;
    if (yo) $('ct-tabla').innerHTML = Object.keys(RAREZA).map(r => `<tr><td>${RAREZA[r]}</td><td>+${yo.chispas_da[r]}</td><td>${yo.chispas_cuesta[r]}</td></tr>`).join('');
    album();
    oyentes.forEach(f => f());
  }
  // para cartas/mazo.js («Mi mazo»): leer y cambiar el estado sin pedirlo otra vez
  const oyentes = [];
  window.Cartas = { yo: () => yo, cat: () => cat, porId: id => porId[id], cambio: f => oyentes.push(f), poner: r => { yo = r; pintarTodo(); }, pedir, img };

  /* ── 4. álbum ── */
  function album() {
    const tipo = $('ct-tipo').value;
    const mias = (yo && yo.especiales || []).filter(x => esp[x.id] && !tipo && (filtro === 'todas' || filtro === 'tengo'));
    $('ct-grid').innerHTML = mias.map((x, i) => `<button type="button" class="ct-celda ct-esp" data-esp="${i}" aria-label="${e(esp[x.id].nombre)}, ${e(mesN(x.mes))}">
        <img src="${img(x.id, true)}" alt="" loading="lazy"><span class="ct-n">${x.creador ? '⭐ Creador' : x.ritmo ? '🎧 Ritmo' : '🏆 ' + e(mesN(x.mes))}</span></button>`).join('') + cat.filter(c => {
      const n = yo ? (yo.c[c.id] || 0) : 0;
      return (!tipo || c.tipo === tipo) && (filtro === 'todas' || (filtro === 'tengo' && n) || (filtro === 'faltan' && !n) || (filtro === 'rep' && n > 1));
    }).map(c => {
      const n = yo ? (yo.c[c.id] || 0) : 0;
      return `<button type="button" class="ct-celda ${n ? '' : 'falta'}" data-id="${c.id}" data-num="${String(c.num).padStart(2, '0')}" aria-label="${e(c.nombre)}${n ? ', tienes ' + n : ', te falta'}">
        <img src="${img(c.id, true)}" alt="" loading="lazy">${n > 1 ? `<span class="ct-n">×${n}</span>` : ''}</button>`;
    }).join('') || '<p>No hay cartas con ese filtro.</p>';
  }
  document.querySelectorAll('.ct-filtros [data-f]').forEach(b => b.onclick = () => {
    filtro = b.dataset.f; document.querySelectorAll('.ct-filtros [data-f]').forEach(x => x.classList.toggle('activo', x === b)); album();
  });
  $('ct-tipo').onchange = album;
  $('ct-grid').onclick = ev => { const b = ev.target.closest('.ct-celda'); if (b) b.dataset.esp ? especial(b.dataset.esp) : grande(b.dataset.id); };
  function especial(i) {
    const x = (yo.especiales || []).filter(x => esp[x.id])[+i], c = esp[x.id], g = $('ct-grande');
    g.className = 'ct-grande holo legendaria'; g.innerHTML = `<img src="${img(x.id)}" alt="${e(c.nombre)}">`; holo(g);
    $('ct-info').innerHTML = `<h3>${e(c.nombre)}</h3><p><b>Carta especial</b> · ${x.ritmo ? '🎧 Pasaste una canción de «Ritmo de la radio» en Difícil.' : x.creador ? '⭐ Edición del creador del canal.' : `🏆 Campeón del ranking de duelos de ${e(mesN(x.mes))} con ${x.p} puntos.`}</p>
      <p>${e(c.habilidad)}</p><p class="nota404">${x.ritmo ? '<a href="playroom/">Jugar «Ritmo de la radio»</a>' : '<a href="cartas/duelo.html">Ver el ranking de este mes</a>'}</p>`;
    $('ct-modal').hidden = false;
  }

  /* carta en grande + chispas */
  function holo(el) {
    const mover = ev => {
      const r = el.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width, y = (ev.clientY - r.top) / r.height;
      el.style.setProperty('--mx', Math.round(x * 100)); el.style.setProperty('--my', Math.round(y * 100));
      el.style.setProperty('--ry', ((x - .5) * 18).toFixed(1) + 'deg'); el.style.setProperty('--rx', ((.5 - y) * 18).toFixed(1) + 'deg');
    };
    el.addEventListener('pointermove', mover);
    el.addEventListener('pointerleave', () => ['--rx', '--ry'].forEach(k => el.style.setProperty(k, '0deg')));
  }
  function grande(id) {
    const c = porId[id], n = yo ? (yo.c[id] || 0) : 0;
    const g = $('ct-grande'); g.className = 'ct-grande' + (n && c.rareza !== 'comun' ? ' holo ' + c.rareza : '');
    g.innerHTML = `<img src="${img(id)}" alt="${e(c.nombre)}" style="${n ? '' : 'filter:grayscale(1) brightness(.5) drop-shadow(7px 7px 0 var(--tinta))'}">`;
    if (n && c.rareza !== 'comun') holo(g);
    const da = yo ? yo.chispas_da[c.rareza] : 0, cuesta = yo ? yo.chispas_cuesta[c.rareza] : 0;
    $('ct-info').innerHTML = `<h3>${e(c.nombre)}</h3><p><b>${TIPO[c.tipo]}</b> · ${RAREZA[c.rareza]} · Nº ${c.num}/${cat.length}</p>
      <p>${n ? `Tienes <b>${n}</b> ${n === 1 ? 'copia' : 'copias'}.` : 'Todavía no la tienes.'}</p>
      ${yo && n > 1 ? `<button class="boton chico" type="button" data-acc="deshacer">Deshacer 1 repetida (+${da} ✦)</button>` : ''}
      ${yo ? `<button class="boton chico" type="button" data-acc="fabricar" ${yo.chispas < cuesta ? 'disabled' : ''}>Fabricar (−${cuesta} ✦)</button>` : ''}
      <p class="nota404" id="ct-info-m">${yo ? `Tienes ${num(yo.chispas)} chispas.` : 'Vincula tu cuenta para guardar cartas.'}</p>`;
    $('ct-info').querySelectorAll('[data-acc]').forEach(b => b.onclick = async () => {
      b.disabled = true;
      try {
        yo = await pedir('/cartas/' + b.dataset.acc, { token: Vincular.token(), id, n: 1 });
        pintarTodo(); grande(id);
        $('ct-info-m').textContent = b.dataset.acc === 'deshacer' ? `+${yo.chispas_ganadas} chispas ✦` : '¡Fabricada! Ya está en tu álbum.';
      } catch (err) { $('ct-info-m').textContent = err.message; b.disabled = false; }
    });
    $('ct-modal').hidden = false;
  }
  $('ct-x').onclick = () => { $('ct-modal').hidden = true; };
  $('ct-modal').onclick = ev => { if (ev.target === $('ct-modal')) $('ct-modal').hidden = true; };

  /* ── 3. abrir sobre ── */
  async function abrir(ruta) {
    const btn = ruta === '/cartas/sobre' ? $('ct-abrir') : $('ct-inicial'); btn.disabled = true;
    let r;
    try { r = await pedir(ruta, { token: Vincular.token() }); } catch (err) { $('ct-msg').textContent = err.message; btn.disabled = false; return; }
    const antes = yo ? { ...yo.c } : {};
    yo = r;
    mostrar(r.cartas, antes, ruta === '/cartas/inicial');
  }
  function mostrar(cartas, antes, inicial) {
    const show = $('ct-show'), esc = $('ct-escena'), ayuda = $('ct-ayuda'), listo = $('ct-listo');
    show.hidden = false; listo.hidden = true; document.body.style.overflow = 'hidden';
    esc.innerHTML = `<div class="ct-sobre"><b>LUMICHAN</b><span>カードゲーム</span><i>${inicial ? 'MAZO INICIAL' : 'SERIE 1 · 1998'}</i><em>${cartas.length} CARTAS</em></div>`;
    ayuda.textContent = 'Toca el sobre para abrirlo';
    const sobre = esc.querySelector('.ct-sobre');
    sobre.onclick = () => {
      sobre.onclick = null; sobre.classList.add('rompe');
      setTimeout(() => repartir(cartas, antes, inicial), 650);
    };
  }
  function repartir(cartas, antes, inicial) {
    const esc = $('ct-escena'), ayuda = $('ct-ayuda'), listo = $('ct-listo');
    const cuenta = { ...antes };
    // el orden de volteo: de la más común a la más rara (la sorpresa al final)
    const ord = { comun: 0, rara: 1, epica: 2, legendaria: 3 };
    const lista = cartas.map(x => ({ ...x, c: porId[x.id] })).sort((a, b) => ord[a.c.rareza] - ord[b.c.rareza]);
    esc.innerHTML = `<div class="ct-mano">${lista.map((x, i) => {
      cuenta[x.id] = (cuenta[x.id] || 0) + 1;
      const n = cuenta[x.id];
      return `<div class="ct-volt ${x.c.rareza !== 'comun' ? 'brilla-' + x.c.rareza : ''}" style="--i:${i}" data-rar="${x.c.rareza}">
        <div class="giro"><div class="cara"><img src="${img('reverso', !!inicial)}" alt=""></div>
        <div class="cara frente"><img src="${img(x.id, !!inicial)}" alt="${e(x.c.nombre)}"></div></div>
        <span class="ct-sello ${n === 1 ? 'nueva' : 'rep'}">${n === 1 ? '¡Nueva!' : 'Repetida ×' + n}</span></div>`;
    }).join('')}</div>`;
    ayuda.textContent = inicial ? 'Toca las cartas para voltearlas (o «Voltear todas»)' : 'Toca cada carta para voltearla';
    let faltan = lista.length;
    const voltear = v => {
      if (v.classList.contains('vista')) return;
      v.classList.add('vista'); faltan--;
      if (v.dataset.rar === 'epica' || v.dataset.rar === 'legendaria') { const f = document.createElement('div'); f.className = 'ct-flash'; document.body.appendChild(f); setTimeout(() => f.remove(), 600); }
      if (!faltan) { ayuda.textContent = '¡Listo!'; listo.hidden = false; }
    };
    esc.querySelectorAll('.ct-volt').forEach(v => v.onclick = () => voltear(v));
    if (inicial) { listo.hidden = false; listo.textContent = 'Voltear todas'; listo.onclick = () => { esc.querySelectorAll('.ct-volt').forEach(voltear); listo.textContent = 'Guardar en mi álbum'; listo.onclick = cerrarShow; }; }
    else { listo.textContent = 'Guardar en mi álbum'; listo.onclick = cerrarShow; }
  }
  function cerrarShow() { $('ct-show').hidden = true; document.body.style.overflow = ''; pintarTodo(); }
  $('ct-abrir').onclick = () => abrir('/cartas/sobre');
  $('ct-inicial').onclick = () => abrir('/cartas/inicial');
  $('ct-sub').onclick = async () => {
    $('ct-sub').disabled = true; $('ct-sub-msg').textContent = 'Preguntándole a YouTube…';
    try { const r = await pedir('/cartas/suscriptor', { token: Vincular.token() }); $('ct-sub-msg').textContent = SUB_MSG[r.motivo] || ''; yo = r; pintarTodo(); }
    catch (err) { $('ct-sub-msg').textContent = err.message; $('ct-sub').disabled = false; }
  };

  (async () => {
    try { await cargarCatalogo(); } catch (_) { $('ct-grid').innerHTML = '<p>Las cartas no cargaron. Intenta otra vez.</p>'; return; }
    album();
    Vincular.cambio(cargarYo);
    if (Vincular.nombre()) cargarYo(); else regalo();
  })();
})();
