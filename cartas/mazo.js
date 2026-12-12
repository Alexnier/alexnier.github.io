/* ALEXNIER · «MI MAZO» de las Cartas de Lumichan (12 dic 2026; Alex: «sí» a armar mazos en la página).
   Usa window.Cartas (cartas/cartas.js) para el estado. Quién manda: el bot (integrations/cartas_fans.py) guarda los mazos y revisa
   las reglas (30 cartas, máx. 2 copias, 1 legendaria, solo cartas que tienes); aquí se revisan igual para avisar al momento.
   · Pestañas: hasta 3 mazos (los da el bot en "mazos"; null = vacío). El mazo inicial ya llega guardado como «Mazo inicial».
   · Tocar una carta de la colección la mete; tocarla en la lista la saca. Se guarda solo (GUARDAR_MS después del último cambio).
   · «Ármalo por mí» (auto): mete la legendaria más fuerte (si tienes), luego llena por costo siguiendo CURVA y prefiere personajes
     hasta PERSONAJES_META; lo que falte, lo mejor que quede. Puntaje: rareza + (poder + guardia) / (energía + 1).
   · «Nueva»: las cartas que tienes y no habías visto aquí (localStorage «alexnier-cartas-vistas»; se marcan al tocar otra pestaña
     o al salir).
   Opciones (aquí): GUARDAR_MS (900), CURVA ({0:1,1:7,2:8,3:7,4:5,5:2}), PERSONAJES_META (18). */
(() => {
  const GUARDAR_MS = 900, CURVA = { 0: 1, 1: 7, 2: 8, 3: 7, 4: 5, 5: 2 }, PERSONAJES_META = 18, VISTAS = 'alexnier-cartas-vistas';
  const $ = id => document.getElementById(id);
  const e = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const TIPO = { lumi: 'Lumi', recuerdo: 'Recuerdo', amenaza: 'Amenaza', senal: 'Señal', aliado: 'Aliado' };
  const RAR = { comun: 1, rara: 2, epica: 3, legendaria: 4 };
  const PERS = t => t === 'lumi' || t === 'amenaza' || t === 'aliado';
  let n = 0, cartas = [], nombre = '', timer = null, msg = '', cargado = false;
  const reglas = () => (Cartas.yo() && Cartas.yo().reglas_mazo) || { cartas: 30, copias: 2, legendarias: 1, max: 3 };
  const cuenta = (lista, id) => lista.filter(x => x === id).length;
  let vistas = new Set(JSON.parse(localStorage.getItem(VISTAS) || '[]'));
  const marcarVistas = () => { const yo = Cartas.yo(); if (!yo) return; Object.keys(yo.c).forEach(i => yo.c[i] > 0 && vistas.add(i)); localStorage.setItem(VISTAS, JSON.stringify([...vistas])); };
  window.addEventListener('pagehide', marcarVistas);

  function cargar(i) {
    const m = (Cartas.yo().mazos || [])[i];
    n = i; cartas = m ? [...m.cartas] : []; nombre = m ? m.nombre : '';
  }
  // por qué no se puede meter (o '' si sí)
  function noCabe(id) {
    const yo = Cartas.yo(), r = reglas(), c = Cartas.porId(id), k = cuenta(cartas, id);
    if (cartas.length >= r.cartas) return `Ya tienes ${r.cartas} cartas: saca una para meter otra.`;
    if (k >= r.copias) return `Máximo ${r.copias} copias de la misma carta.`;
    if (k >= (yo.c[id] || 0)) return `Solo tienes ${yo.c[id] || 0} de «${c.nombre}». Abre sobres o fabrícala con chispas.`;
    if (c.rareza === 'legendaria' && cartas.filter(x => Cartas.porId(x).rareza === 'legendaria').length >= r.legendarias) return `Solo puedes llevar ${r.legendarias} legendaria.`;
    return '';
  }
  function problema() {
    const yo = Cartas.yo(), r = reglas();
    for (const id of new Set(cartas)) { const k = cuenta(cartas, id); if (k > (yo.c[id] || 0)) return `Tienes ${yo.c[id] || 0} de «${Cartas.porId(id).nombre}» y el mazo lleva ${k}: sácala.`; }
    if (cartas.length < r.cartas) { const f = r.cartas - cartas.length; return `Te ${f === 1 ? 'falta 1 carta' : 'faltan ' + f + ' cartas'}.`; }
    return '';
  }

  function pintar() {
    const yo = Cartas.yo();
    const hay = !!yo && (yo.inicial || Object.keys(yo.c).length);
    $('mz-sin').hidden = !!hay; $('mz-todo').hidden = !hay;
    if (!hay) { $('mz-cuenta').textContent = ''; return; }
    if (!cargado) { cargado = true; const v = (yo.mazos || []).findIndex(Boolean); cargar(v < 0 ? 0 : v); }
    const r = reglas();
    $('mz-tabs').innerHTML = Array.from({ length: r.max }, (_, i) => {
      const m = yo.mazos[i], txt = i === n ? (nombre || `Mazo ${i + 1}`) : m ? m.nombre : '+ Nuevo';
      const ok = i === n ? !problema() : m && m.valido;
      return `<button type="button" role="tab" aria-selected="${i === n}" class="${i === n ? 'activo' : ''}" data-n="${i}">${e(txt)}${(i === n ? cartas.length : m) ? (ok ? ' ✓' : ' ·') : ''}</button>`;
    }).join('');
    if (document.activeElement !== $('mz-nombre')) $('mz-nombre').value = nombre;
    $('mz-cuenta').textContent = `${cartas.length}/${r.cartas}`;
    const prob = problema();
    $('mz-estado').className = 'mz-estado ' + (prob ? 'mal' : 'bien');
    $('mz-estado').textContent = msg || (prob ? prob : '✓ ¡Listo para jugar!');
    // curva de costo y tipos
    const porCosto = [0, 1, 2, 3, 4, 5].map(k => cartas.filter(x => Math.min(5, Cartas.porId(x).energia) === k).length), alto = Math.max(4, ...porCosto);
    $('mz-curva').innerHTML = porCosto.map((v, k) => `<div><i style="height:${Math.round(v / alto * 100)}%"></i><b>${v || ''}</b><span>${k}${k === 5 ? '+' : ''}</span></div>`).join('');
    $('mz-tipos').innerHTML = Object.keys(TIPO).map(t => { const v = cartas.filter(x => Cartas.porId(x).tipo === t).length; return v ? `<span>${TIPO[t]} <b>${v}</b></span>` : ''; }).join('')
      + `<span>Legendaria <b>${cartas.filter(x => Cartas.porId(x).rareza === 'legendaria').length}/${r.legendarias}</b></span>`;
    // lista del mazo (por costo y nombre)
    const ids = [...new Set(cartas)].sort((a, b) => Cartas.porId(a).energia - Cartas.porId(b).energia || Cartas.porId(a).nombre.localeCompare(Cartas.porId(b).nombre));
    $('mz-lista').innerHTML = ids.length ? ids.map(id => {
      const c = Cartas.porId(id), k = cuenta(cartas, id), falta = k > (yo.c[id] || 0);
      return `<button type="button" class="mz-fila r-${c.rareza} ${falta ? 'falta' : ''}" data-id="${id}" title="Sacar «${e(c.nombre)}»">
        <span class="mz-e">${c.energia}</span><img src="${Cartas.img(id, true)}" alt=""><span class="mz-n">${e(c.nombre)}</span>${k > 1 ? `<b>×${k}</b>` : ''}<i>−</i></button>`;
    }).join('') : '<p class="nota404">Tu mazo está vacío: toca cartas de tu colección o «Ármalo por mí».</p>';
    // colección
    const tipo = $('mz-tipo').value, costo = $('mz-costo').value;
    const tengo = Cartas.cat().filter(c => (yo.c[c.id] || 0) > 0 && (!tipo || c.tipo === tipo) && (costo === '' || Math.min(5, c.energia) === +costo));
    $('mz-grid').innerHTML = tengo.map(c => {
      const k = cuenta(cartas, c.id), tope = Math.min(r.copias, yo.c[c.id]), lleno = k >= tope;
      return `<button type="button" class="ct-celda mz-c ${lleno ? 'lleno' : ''}" data-id="${c.id}" aria-label="${e(c.nombre)}: ${k} de ${tope} en el mazo">
        <img src="${Cartas.img(c.id, true)}" alt="" loading="lazy"><span class="mz-k">${k}/${tope}</span>${vistas.has(c.id) ? '' : '<span class="mz-nueva">Nueva</span>'}</button>`;
    }).join('') || '<p class="nota404">No tienes cartas con ese filtro.</p>';
  }

  function cambio(texto) {
    msg = texto || ''; pintar();
    clearTimeout(timer); timer = setTimeout(guardar, GUARDAR_MS);
  }
  async function guardar() {
    try {
      const r = await Cartas.pedir('/cartas/mazo', { token: Vincular.token(), n, nombre: nombre.trim(), cartas });
      Cartas.poner(r);
    } catch (err) { msg = err.message; pintar(); }
  }

  $('mz-grid').onclick = ev => {
    const b = ev.target.closest('.mz-c'); if (!b) return;
    const id = b.dataset.id, por = noCabe(id);
    if (por) { msg = por; pintar(); setTimeout(() => { if (msg === por) { msg = ''; pintar(); } }, 2600); return; }
    cartas.push(id); vistas.add(id); cambio();
  };
  $('mz-lista').onclick = ev => {
    const b = ev.target.closest('.mz-fila'); if (!b) return;
    cartas.splice(cartas.lastIndexOf(b.dataset.id), 1); cambio();
  };
  $('mz-tabs').onclick = ev => {
    const b = ev.target.closest('[data-n]'); if (!b || +b.dataset.n === n) return;
    clearTimeout(timer); if (timer) guardar();
    marcarVistas(); cargar(+b.dataset.n); msg = ''; pintar();
  };
  $('mz-nombre').oninput = () => { nombre = $('mz-nombre').value; cambio(); };
  $('mz-tipo').onchange = $('mz-costo').onchange = pintar;
  $('mz-vaciar').onclick = () => { if (cartas.length && confirm('¿Sacar todas las cartas de este mazo?')) { cartas = []; cambio(); } };
  $('mz-borrar').onclick = () => {
    if (!confirm(`¿Borrar «${nombre || 'este mazo'}»? Tus cartas no se pierden: siguen en tu álbum.`)) return;
    cartas = []; nombre = ''; clearTimeout(timer); guardar();
  };
  $('mz-auto').onclick = () => {
    const yo = Cartas.yo(), r = reglas();
    const pts = c => RAR[c.rareza] * 2 + (PERS(c.tipo) ? (c.poder + c.guardia) / (c.energia + 1) : 1.5);
    const copias = []; // una entrada por copia que se puede usar
    for (const c of Cartas.cat()) for (let k = 0; k < Math.min(r.copias, yo.c[c.id] || 0); k++) copias.push(c);
    copias.sort((a, b) => pts(b) - pts(a));
    const nuevo = [], ya = id => nuevo.filter(x => x === id).length;
    const puede = c => nuevo.length < r.cartas && ya(c.id) < Math.min(r.copias, yo.c[c.id] || 0)
      && !(c.rareza === 'legendaria' && nuevo.some(x => Cartas.porId(x).rareza === 'legendaria'));
    const leg = copias.find(c => c.rareza === 'legendaria'); if (leg) nuevo.push(leg.id);
    for (const [k, meta] of Object.entries(CURVA)) {          // por costo
      for (const pref of [true, false]) for (const c of copias) {
        if (nuevo.filter(x => Math.min(5, Cartas.porId(x).energia) === +k).length >= meta) break;
        if (Math.min(5, c.energia) !== +k || PERS(c.tipo) !== pref || !puede(c)) continue;
        if (!pref && nuevo.filter(x => PERS(Cartas.porId(x).tipo)).length < PERSONAJES_META && copias.some(o => PERS(o.tipo) && Math.min(5, o.energia) === +k && puede(o))) continue;
        nuevo.push(c.id);
      }
    }
    for (const c of copias) if (puede(c)) nuevo.push(c.id);   // lo que falte
    cartas = nuevo.slice(0, r.cartas);
    cambio(cartas.length < r.cartas ? `Solo te alcanzó para ${cartas.length}: abre sobres o fabrica cartas para completar ${r.cartas}.` : '✨ Listo: lo armé con lo mejor que tienes. Ajústalo como quieras.');
  };

  Cartas.cambio(() => {
    const yo = Cartas.yo();
    if (!yo) { cargado = false; pintar(); return; }
    if (!timer && cargado) cargar(n);   // sin cambios pendientes, manda lo guardado en el bot (p. ej. tras deshacer una carta)
    timer = null; pintar();
  });
})();
