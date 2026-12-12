/* ALEXNIER · INTERCAMBIOS de las Cartas de Lumichan (12 dic 2026; Alex: «dale» a intercambiar). Usa window.Cartas (cartas/cartas.js).
   Quién manda: el bot (integrations/cartas_fans.py: CAMBIO_MAX, CAMBIOS_PENDIENTES, CAMBIOS_DIA, CAMBIO_VENCE_D). Solo se cambian
   REPETIDAS (siempre te queda una): das de 1 a 3 tuyas y pides de 1 a 3 del otro; el otro acepta o rechaza y el bot revisa otra
   vez que los dos las tengan. Lista de fans: GET API/cartas/fans; ofertas: GET API/cartas/cambios (se revisa cada REVISAR_MS).
   Opciones (aquí): REVISAR_MS (30000). */
(() => {
  const REVISAR_MS = 30000;
  const $ = id => document.getElementById(id);
  const e = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  let fans = [], cb = null, doy = [], pido = [], cargando = false;
  const tok = () => window.Vincular && Vincular.token();
  const mini = (id, extra = '') => `<img class="cb-mini" src="${Cartas.img(id, true)}" alt="${e(Cartas.porId(id)?.nombre)}" title="${e(Cartas.porId(id)?.nombre)}" ${extra}>`;
  const cuenta = (l, id) => l.filter(x => x === id).length;

  async function cargar() {
    if (!tok() || cargando || !Cartas.cat().length) { pintar(); return; }
    cargando = true;
    try {
      const [f, c] = await Promise.all([Cartas.pedir('/cartas/fans?token=' + encodeURIComponent(tok())), Cartas.pedir('/cartas/cambios?token=' + encodeURIComponent(tok()))]);
      fans = f.fans; cb = c;
    } catch (err) { $('cb-msg').textContent = err.message; }
    cargando = false; pintar();
  }
  function oferta(c, mia) {
    return `<div class="cb-of"><div class="cb-lado"><small>${mia ? 'Das' : e(c.de_nombre) + ' da'}</small>${c.doy.map(i => mini(i)).join('')}</div><span class="cb-flecha">⇄</span>
      <div class="cb-lado"><small>${mia ? e(c.a_nombre) + ' da' : 'Das'}</small>${c.pido.map(i => mini(i)).join('')}</div>
      <div class="cb-acc">${mia ? `<button class="boton chico" type="button" data-cancelar="${c.id}">Cancelar</button>`
        : c.estado === 'pendiente' ? `<button class="boton chico" type="button" data-aceptar="${c.id}">Aceptar</button><button class="boton chico" type="button" data-rechazar="${c.id}">Rechazar</button>` : ''}</div></div>`;
  }
  function pintar() {
    const yo = Cartas.yo();
    $('cb-sin').hidden = !!yo; $('cb-todo').hidden = !yo;
    if (!yo || !cb) return;
    $('cb-recibidos').innerHTML = cb.recibidos.map(c => oferta(c, false)).join('') || '<p class="nota404">Nadie te ha ofrecido nada todavía.</p>';
    $('cb-enviados').innerHTML = cb.enviados.map(c => oferta(c, true)).join('') || '<p class="nota404">No tienes ofertas esperando.</p>';
    $('cb-recientes').innerHTML = cb.recientes.map(c => `<p class="cb-rec">${e(c.de_nombre)} ⇄ ${e(c.a_nombre)} · <b>${e(c.estado)}</b></p>`).join('') || '<p class="nota404">—</p>';
    const L = cb.limites;
    $('cb-reglas').textContent = `Solo se cambian cartas repetidas (siempre te queda una). De 1 a ${L.max} por lado, ${L.pendientes} ofertas a la vez y ${L.dia} cambios al día (llevas ${cb.hoy}). Las ofertas vencen en ${L.vence_d} días.`;
    const sel = $('cb-fan').value;
    $('cb-fan').innerHTML = '<option value="">Elige un fan…</option>' + fans.map(f => `<option value="${e(f.fan)}" ${f.fan === sel ? 'selected' : ''}>${e(f.nombre)} · ${Object.values(f.repetidas).reduce((a, b) => a + b, 0)} repetidas</option>`).join('');
    const rep = cb.mis_repetidas;
    $('cb-doy').innerHTML = Object.keys(rep).length ? Object.keys(rep).map(i => `<button type="button" class="cb-c ${cuenta(doy, i) ? 'sel' : ''}" data-doy="${i}">${mini(i)}<span>${cuenta(doy, i)}/${rep[i]}</span></button>`).join('')
      : '<p class="nota404">No tienes repetidas. Abre sobres para conseguir.</p>';
    const f = fans.find(x => x.fan === sel);
    $('cb-pido').innerHTML = !f ? '<p class="nota404">Elige primero con quién.</p>' : Object.keys(f.repetidas).length
      ? Object.keys(f.repetidas).map(i => `<button type="button" class="cb-c ${cuenta(pido, i) ? 'sel' : ''} ${yo.c[i] ? '' : 'falta'}" data-pido="${i}">${mini(i)}<span>${cuenta(pido, i)}/${f.repetidas[i]}</span>${yo.c[i] ? '' : '<i>¡Te falta!</i>'}</button>`).join('')
      : '<p class="nota404">Ese fan no tiene repetidas.</p>';
    $('cb-doy-n').textContent = `${doy.length}/${L.max}`; $('cb-pido-n').textContent = `${pido.length}/${L.max}`;
    $('cb-enviar').disabled = !sel || !doy.length || !pido.length;
  }
  function elegir(lista, id, tope) {
    const k = cuenta(lista, id);
    if (k >= tope || lista.length >= cb.limites.max) { const i = lista.indexOf(id); if (i >= 0) lista.splice(i, 1); else return; }
    else lista.push(id);
  }
  $('cb-doy').onclick = ev => { const b = ev.target.closest('[data-doy]'); if (!b) return; elegir(doy, b.dataset.doy, cb.mis_repetidas[b.dataset.doy]); pintar(); };
  $('cb-pido').onclick = ev => { const b = ev.target.closest('[data-pido]'); if (!b) return; const f = fans.find(x => x.fan === $('cb-fan').value); elegir(pido, b.dataset.pido, f.repetidas[b.dataset.pido]); pintar(); };
  $('cb-fan').onchange = () => { pido = []; pintar(); };
  $('cb-enviar').onclick = async () => {
    $('cb-enviar').disabled = true;
    try { cb = await Cartas.pedir('/cartas/cambio/ofrecer', { token: tok(), a: $('cb-fan').value, doy, pido }); doy = []; pido = []; $('cb-msg').textContent = '✓ Oferta enviada. Le llegará la próxima vez que abra sus cartas.'; }
    catch (err) { $('cb-msg').textContent = err.message; }
    pintar();
  };
  document.getElementById('ct-cambio').onclick = async ev => {
    const b = ev.target.closest('[data-aceptar],[data-rechazar],[data-cancelar]'); if (!b) return;
    b.disabled = true;
    try {
      if (b.dataset.cancelar) cb = await Cartas.pedir('/cartas/cambio/cancelar', { token: tok(), id: b.dataset.cancelar });
      else {
        const r = await Cartas.pedir('/cartas/cambio/responder', { token: tok(), id: b.dataset.aceptar || b.dataset.rechazar, acepto: !!b.dataset.aceptar });
        cb = r; Cartas.poner(r.estado);
        $('cb-msg').textContent = b.dataset.aceptar ? '✓ ¡Intercambio hecho! Ya están en tu álbum.' : 'Oferta rechazada.';
      }
    } catch (err) { $('cb-msg').textContent = err.message; cargar(); }
    pintar();
  };
  Cartas.cambio(() => { if (!cb) cargar(); else pintar(); });
  setInterval(() => { if (!document.hidden) cargar(); }, REVISAR_MS);
})();
