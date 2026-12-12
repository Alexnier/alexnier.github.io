/* ALEXNIER · TUTORIAL DE LAS CARTAS DE LUMICHAN (12 dic 2026; Alex: «un tutorial didáctico como los juegos de cartas como
   Hearthstone que te dice qué hace cada cosa»). Se juega en el navegador, contra Lumi; nada se guarda en el bot salvo el premio.
   Partes:
   1. CARTAS: el catálogo cartas/serie-1.json (lo copia studio/cartas_web.py). Quién manda en las reglas: studio/cartas/REGLAS.md.
      Aquí está programado SOLO lo de las cartas que usa el tutorial (HABIL: Turbo, Escudo, «al entrar, roba», Combo Lumi, etc.).
      Los duelos de verdad usarán el motor completo (studio/cartas_sim.py) en el bot.
   2. MOTOR (12 dic 2026: con fases como los duelos: primero se juegan cartas y luego se ataca; al atacar ya no se juega): 3 pantallas por lado, pilas = número de turno (máx. 5; quien va segundo +1 en su primer turno), robar 1 (quien
      empieza no roba en su 1.er turno; mazo vacío = −1 ficha), personajes que acaban de entrar no atacan (salvo Turbo), choque
      poder ≥ guardia (pueden caer los dos), ataque directo −1 ficha (−2 Amenaza épica/legendaria), mano máx. 7 al terminar.
   3. LECCIONES (LECCIONES): cada una pone la mesa, dice qué hacer (consejo), resalta dónde tocar (foco) y termina cuando el rival
      se queda sin fichas. Puedes jugar libre: el consejo cambia con lo que hagas; si pierdes, «Otra vez».
      1 Pantallas y fichas · 2 Choques · 3 Recuerdos y Señales · 4 Combo Lumi · 5 Partida de práctica (mazos fijos, 4 fichas).
   4. PROGRESO: localStorage «alexnier-tutorial» = lecciones ganadas. Al ganar la 5 con la cuenta vinculada: POST
      API/cartas/tutorial {token} → 1 sobre gratis (una vez por cuenta; lo da integrations/cartas_fans.py).
   Opciones (aquí): API, PAUSA_MS (lo que tarda cada jugada de Lumi), MAX_MANO, MAX_PILAS. */
(() => {
  const API = 'https://lumichan.tail13f4d9.ts.net/canal/fan', PAUSA_MS = 750, MAX_MANO = 7, MAX_PILAS = 5, CLAVE = 'alexnier-tutorial';
  const $ = id => document.getElementById(id);
  const e = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const espera = ms => new Promise(r => setTimeout(r, ms));
  const img = id => `cartas/img/chica/${id}.webp`;
  let C = {};                       // catálogo por id
  let S = null, L = null, sel = null, ocupado = false, uid = 0;

  /* ── 1. habilidades programadas (solo las de las cartas del tutorial) ── */
  const PERSONAJE = t => t === 'lumi' || t === 'amenaza' || t === 'aliado';
  const HABIL = {
    'lumi-koenji': { entra: (s, yo) => robar(s, yo, 1) },
    'lumi-viernes-fresas': { entra: (s, yo) => { s.P[yo].pilas += 1; } },
    'lumi-todai': { entra: (s, yo, u) => { if (s.combo > 0) u.mod.poder += 1; } },
    'lumi-shibuya': { turbo: true },
    'lumi-arcade': { vsPersonaje: 1 },
    'lumi-cabina-fotos': { escudo: true },
    'lumi-y-luna': { entra: (s, yo) => { if (s.P[yo].pant.some(u => u && C[u.id].tipo === 'aliado')) robar(s, yo, 1); } },
    'tienda-akihabara': { turbo: true },
    'haruko': { entra: (s, yo) => robar(s, yo, 1) },
    'luna-la-gata': { guardia: (s, yo) => s.P[yo].pant.some(u => u && C[u.id].tipo === 'lumi') ? 1 : 0 },
    'tormenta-1142': { escudo: true },
    'navegador-enemigo': { cae: (s, yo) => robar(s, otro(yo), 1) },
    'pasos-pasillo': { entra: (s, yo) => { const t = mejorBlanco(s, otro(yo), 'guardia'); if (t) t.mod.guardia -= 1; } },
    'mitocondria-rebelde': { entra: (s, yo) => { const t = mejorBlanco(s, otro(yo), 'poder'); if (t) t.mod.poder -= 1; } },
    // Recuerdos (blanco: true = eliges uno de tus personajes)
    'fresas': { usa: (s, yo) => { s.P[yo].pilas += 2; } },
    'control-gris': { blanco: true, usa: (s, yo, u) => { u.mod.poder += 2; } },
    'gyoza-keiko': { blanco: true, usa: (s, yo, u) => { u.mod.poder += 1; u.mod.guardia += 1; } },
    'beeper-plateado': { usa: (s, yo) => { const c = robar(s, yo, 1); if (c && C[c].tipo === 'lumi') robar(s, yo, 1); } },
    'revista-trucos': { usa: (s, yo) => robar(s, yo, 2) },
    // Señales (en la Radio)
    'city-pop-en-bucle': { radioPoder: (s, yo, u) => C[u.id].energia === 1 ? 1 : 0 },
    'guitarra-vecino': { alVencer: (s, yo) => robar(s, yo, 1) },
  };
  const otro = q => q === 'yo' ? 'riv' : 'yo';
  const H = id => HABIL[id] || {};

  /* ── 2. motor ── */
  function lado(fichas, mazo, mano) {
    return { fichas, mazo: [...mazo], mano: [...mano], papelera: [], pant: [null, null, null], radio: null, pilas: 0, turnos: 0 };
  }
  function unidad(id, listo) { return { uid: ++uid, id, nuevo: !listo, ataco: false, escudo: !!H(id).escudo, mod: { poder: 0, guardia: 0 }, pausa: 0 }; }
  function robar(s, q, n) {
    let ult = null;
    for (let i = 0; i < n; i++) {
      const p = s.P[q];
      if (!p.mazo.length) { if (!s.sinMazoVacio) { p.fichas -= 1; aviso(q, '−1 ficha (mazo vacío)'); } continue; }
      ult = p.mazo.shift();
      if (p.mano.length < 10) p.mano.push(ult); else p.papelera.push(ult);
    }
    return ult;
  }
  function poder(s, q, u, contraPersonaje) {
    const c = C[u.id], p = s.P[q];
    let v = c.poder + u.mod.poder + (contraPersonaje ? (H(u.id).vsPersonaje || 0) : 0);
    if (p.radio && H(p.radio).radioPoder) v += H(p.radio).radioPoder(s, q, u);
    return Math.max(0, v);
  }
  function guardia(s, q, u) {
    const c = C[u.id];
    return Math.max(0, c.guardia + u.mod.guardia + (H(u.id).guardia ? H(u.id).guardia(s, q) : 0));
  }
  function puedeAtacar(s, q, i) {
    const u = s.P[q].pant[i];
    return !!u && s.turno === q && !u.ataco && !u.pausa && (!u.nuevo || H(u.id).turbo || u.turbo);
  }
  function costo(s, q, id) { return C[id].energia; }
  function mejorBlanco(s, q, cosa) {
    const us = s.P[q].pant.filter(Boolean);
    if (!us.length) return null;
    return us.sort((a, b) => (cosa === 'poder' ? poder(s, q, b) - poder(s, q, a) : guardia(s, q, a) - guardia(s, q, b)))[0];
  }
  function quitar(s, q, i, porChoque) {
    const u = s.P[q].pant[i]; s.P[q].pant[i] = null; s.P[q].papelera.push(u.id);
    if (porChoque && H(u.id).cae) H(u.id).cae(s, q);
  }
  // juega la carta en la posición «m» de la mano; destino = número de pantalla (personaje) o uid (Recuerdo con blanco)
  function jugar(s, q, m, destino) {
    const p = s.P[q], id = p.mano[m], c = C[id], k = costo(s, q, id);
    if (k > p.pilas || s.fase === 'atacar') return false;   // REGLAS.md «Tu turno»: primero se juega y luego se ataca
    if (PERSONAJE(c.tipo)) {
      if (destino == null || p.pant[destino]) return false;
      p.pilas -= k; p.mano.splice(m, 1);
      const u = unidad(id); p.pant[destino] = u;
      if (c.tipo === 'lumi') { if (s.combo > 0 && /Combo Lumi/.test(c.habilidad || '')) u.turbo = true; s.combo++; }
      if (H(id).entra) H(id).entra(s, q, u);
    } else if (c.tipo === 'recuerdo') {
      const h = H(id); let u = null;
      if (h.blanco) { u = p.pant.find(x => x && x.uid === destino); if (!u) return false; }
      p.pilas -= k; p.mano.splice(m, 1);
      if (h.usa) h.usa(s, q, u);
      p.papelera.push(id);
    } else {
      p.pilas -= k; p.mano.splice(m, 1);
      if (p.radio) p.papelera.push(p.radio);
      p.radio = id;
    }
    return true;
  }
  // ataca con la pantalla i: devuelve qué pasó para la animación
  function atacar(s, q, i) {
    if (!puedeAtacar(s, q, i)) return null;
    const p = s.P[q], r = s.P[otro(q)], u = p.pant[i], f = r.pant[i];
    u.ataco = true; s.fase = 'atacar';
    if (!f) {
      const c = C[u.id], n = c.tipo === 'amenaza' && (c.rareza === 'epica' || c.rareza === 'legendaria') ? 2 : 1;
      r.fichas -= n; return { directo: n };
    }
    const pa = poder(s, q, u, true), ga = guardia(s, q, u), pf = poder(s, otro(q), f, false), gf = guardia(s, otro(q), f);
    let cae1 = pf >= ga, cae2 = pa >= gf, esc1 = false, esc2 = false;
    if (cae1 && u.escudo) { u.escudo = false; cae1 = false; esc1 = true; }
    if (cae2 && f.escudo) { f.escudo = false; cae2 = false; esc2 = true; }
    const res = { pa, ga, pf, gf, cae1, cae2, esc1, esc2, nombre1: C[u.id].nombre, nombre2: C[f.id].nombre };
    if (cae2) { quitar(s, otro(q), i, true); if (p.radio && H(p.radio).alVencer) H(p.radio).alVencer(s, q); }
    if (cae1) { quitar(s, q, i, true); if (r.radio && H(r.radio).alVencer) H(r.radio).alVencer(s, otro(q)); }
    return res;
  }
  function empezarTurno(s, q) {
    const p = s.P[q]; s.turno = q; s.combo = 0; s.fase = 'jugar'; p.turnos++;
    p.pilas = Math.min(p.turnos, MAX_PILAS) + (q !== s.primero && p.turnos === 1 ? 1 : 0);
    for (const u of p.pant) if (u) { u.nuevo = false; u.ataco = false; if (u.pausa) u.pausa--; }
    for (const qq of ['yo', 'riv']) for (const u of s.P[qq].pant) if (u) u.mod = { poder: 0, guardia: 0 };
    if (!(q === s.primero && p.turnos === 1)) robar(s, q, 1);
  }
  function terminarTurno(s, q) {
    const p = s.P[q];
    while (p.mano.length > MAX_MANO) p.papelera.push(p.mano.pop());
    for (const u of p.pant) if (u) u.turbo = false;
  }
  const ganador = s => s.P.riv.fichas <= 0 ? 'yo' : s.P.yo.fichas <= 0 ? 'riv' : null;

  /* ── 3. lecciones ── */
  const mazo = lista => lista.flatMap(x => Array.isArray(x) ? Array(x[1]).fill(x[0]) : [x]);
  const barajar = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const enMano = (s, id) => s.P.yo.mano.includes(id);
  const enPant = (s, id, q = 'yo') => s.P[q].pant.findIndex(u => u && u.id === id);
  const LECCIONES = [
    {
      titulo: 'Pantallas y fichas', kana: 'はじめて',
      intro: '¡Hola! Soy Lumi. Este es mi juego de cartas. Cada quien tiene 3 pantallas, como las teles de mi cuarto. Pones personajes en tus pantallas y atacan la de enfrente. Si enfrente no hay nadie, le quitas una FICHA al rival. Quien se queda sin fichas pierde. ¡Quítame mis 2 fichas!',
      armar() {
        const s = base(['lumi-koenji'], ['lumi-shibuya', 'haruko', 'luna-la-gata'], [], [], 3, 2);
        s.sinMazoVacio = true; s.rivalPasa = true; return s;
      },
      consejo(s) {
        const p = s.P.yo;
        if (p.turnos === 1 && enMano(s, 'lumi-koenji') && sel == null) return 'Arriba a la izquierda tienes tus PILAS: en el turno 1 tienes 1. Toca la carta «Lumi en Koenji» de tu mano (cuesta 1 pila: el círculo rosa).';
        if (p.turnos === 1 && sel != null) return 'Ahora toca una de tus pantallas vacías (las de abajo) para ponerla ahí.';
        if (p.turnos === 1) return '¡Bien! Al entrar robó 1 carta (lo dice su habilidad). Los personajes que acaban de entrar no atacan hasta tu siguiente turno. Toca «Terminar turno».';
        if (enMano(s, 'lumi-shibuya') && s.fase === 'jugar') return 'Tu turno 2: ahora tienes 2 pilas. Tu turno siempre va así: PRIMERO juegas cartas y DESPUÉS atacas (cuando atacas ya no puedes jugar más). Juega «Lumi cruza Shibuya»: tiene TURBO, así que puede atacar el mismo turno en que entra.';
        if (p.pant.some((x, i) => x && puedeAtacar(s, 'yo', i))) return '¡Ahora a atacar! Toca a tus personajes que brillan: cada uno ataca la pantalla de enfrente y, si no hay nadie, me quita una ficha.';
        return 'Toca «Terminar turno» cuando acabes.';
      },
      foco(s) {
        const p = s.P.yo;
        if (p.turnos === 1 && enMano(s, 'lumi-koenji') && sel == null) return ['mano:lumi-koenji'];
        if (sel != null && PERSONAJE(C[p.mano[sel]].tipo)) return [H(p.mano[sel]).turbo ? 'pant-libre' : 'pant-vacia'];
        if (p.turnos === 1) return ['fin'];
        if (enMano(s, 'lumi-shibuya') && s.fase === 'jugar') return ['mano:lumi-shibuya'];
        const j = p.pant.findIndex((x, i) => x && puedeAtacar(s, 'yo', i)); if (j >= 0) return ['yo:' + j];
        return ['fin'];
      },
    },
    {
      titulo: 'Choques', kana: 'しょうとつ',
      intro: 'Ahora yo también pongo personajes: las Amenazas de la red, lo que me perseguía en el 98. Cuando atacas a un personaje CHOCAN: si tu PODER es igual o mayor que su GUARDIA, el mío cae. ¡Y al mismo tiempo al revés! Pueden caer los dos.',
      armar() {
        const s = base(['tienda-akihabara', 'gyoza-keiko'], [], [], ['mitocondria-rebelde', 'navegador-enemigo', 'pasos-pasillo'], 3, 1, 3);
        s.P.yo.pant = [unidad('lumi-arcade', true), unidad('lumi-koenji', true), null];
        s.P.riv.pant = [unidad('navegador-enemigo', true), unidad('pasos-pasillo', true), null];
        s.sinMazoVacio = true; return s;
      },
      consejo(s) {
        const p = s.P.yo, a = enPant(s, 'lumi-arcade'), k = enPant(s, 'lumi-koenji');
        if (p.turnos === s.t0 && enMano(s, 'gyoza-keiko') && a === 0 && s.P.riv.pant[0]) return 'Mira los números de abajo de cada carta: PODER (izquierda) y GUARDIA (derecha). Lumi en el arcade tiene 3 de poder y +1 cuando ataca a un personaje: 4 ≥ 3 de guardia del Navegador. Pero él tiene 2 de poder y ella 2 de guardia… ¿Y si antes le das Gyoza de Keiko (+1 / +1)?';
        if (sel != null && C[p.mano[sel]].tipo === 'recuerdo') return 'Toca a uno de TUS personajes para darle el Recuerdo.';
        if (enMano(s, 'tienda-akihabara') && s.fase === 'jugar') return 'La pantalla 3 no tiene a nadie enfrente. Antes de atacar, juega «La tienda de Akihabara» ahí: tiene TURBO.';
        if (k >= 0 && puedeAtacar(s, 'yo', k) && s.P.riv.pant[k]) return 'Ahora a atacar. Lumi en Koenji (2 de poder) contra Pasos en el pasillo (1 de guardia): lo vence. Pero él tiene 4 de poder… caen los dos. ¡A veces vale la pena cambiar uno por uno!';
        if (p.pant.some((x, i) => x && puedeAtacar(s, 'yo', i))) return 'Toca a tus personajes que brillan para atacar.';
        return 'Toca «Terminar turno». Ojo: en mi turno yo también ataco.';
      },
      foco(s) {
        const p = s.P.yo;
        if (sel != null) return C[p.mano[sel]].tipo === 'recuerdo' ? ['yo-ocupada'] : ['pant-libre'];
        if (s.fase === 'jugar' && enMano(s, 'gyoza-keiko') && enPant(s, 'lumi-arcade') === 0) return ['mano:gyoza-keiko'];
        if (s.fase === 'jugar' && enMano(s, 'tienda-akihabara')) return ['mano:tienda-akihabara'];
        const i = p.pant.findIndex((x, j) => x && puedeAtacar(s, 'yo', j)); if (i >= 0) return ['yo:' + i];
        return ['fin'];
      },
    },
    {
      titulo: 'Recuerdos y Señales', kana: 'おもいで',
      intro: 'Hay cartas que no son personajes. Los RECUERDOS DEL 98 (mis cosas) se usan una vez y se van a la Papelera. Las SEÑALES DE LA RED van a tu RADIO y se quedan ayudándote. Esta vez solo tienes 1 pila… pero las fresas del viernes te dan 2 más.',
      armar() {
        const s = base(['fresas', 'city-pop-en-bucle', 'lumi-shibuya', 'control-gris'], [], [], ['revista-trucos'], 3, 1, 1);
        s.P.yo.pant = [unidad('lumi-koenji', true), null, null];
        s.P.riv.pant = [unidad('navegador-enemigo', true), unidad('tormenta-1142', true), null];
        s.P.riv.pant[1].escudo = true;
        s.sinMazoVacio = true; s.rivalPasa = true; return s;
      },
      consejo(s) {
        const p = s.P.yo;
        if (enMano(s, 'fresas')) return 'Toca «Fresas del viernes»: cuesta 0 y te da 2 pilas extra este turno.';
        if (enMano(s, 'city-pop-en-bucle')) return 'Ahora pon «City pop en bucle» en tu Radio: tus personajes de energía 1 tienen +1 de poder mientras suene.';
        if (sel != null && C[p.mano[sel]].tipo === 'recuerdo') return 'Toca a uno de tus personajes.';
        if (enMano(s, 'lumi-shibuya') && s.fase === 'jugar') return 'Antes de atacar: la pantalla 3 está libre y sin nadie enfrente. ¡Juega ahí a Lumi cruza Shibuya, con Turbo! (Con el city pop también tiene +1.)';
        const k = enPant(s, 'lumi-koenji');
        if (k >= 0 && puedeAtacar(s, 'yo', k) && s.P.riv.pant[k]) return 'Ahora a atacar. Con el city pop, Lumi en Koenji tiene 3 de poder: justo la guardia del Navegador. (La Tormenta de las 11:42 tiene ESCUDO: la primera vez que iba a caer, no cae; mejor no la ataques.)';
        if (p.pant.some((x, i) => x && puedeAtacar(s, 'yo', i))) return 'Ataca directo con quien no tenga a nadie enfrente.';
        return 'Toca «Terminar turno».';
      },
      foco(s) {
        const p = s.P.yo;
        if (sel != null) return C[p.mano[sel]].tipo === 'recuerdo' ? ['yo-ocupada'] : PERSONAJE(C[p.mano[sel]].tipo) ? ['pant-libre'] : [];
        if (enMano(s, 'fresas')) return ['mano:fresas'];
        if (enMano(s, 'city-pop-en-bucle')) return ['mano:city-pop-en-bucle'];
        if (enMano(s, 'lumi-shibuya') && s.fase === 'jugar') return ['mano:lumi-shibuya'];
        const k = enPant(s, 'lumi-koenji'); if (k >= 0 && puedeAtacar(s, 'yo', k)) return ['yo:' + k];
        const j = p.pant.findIndex((x, i) => x && puedeAtacar(s, 'yo', i) && !s.P.riv.pant[i]); if (j >= 0) return ['yo:' + j];
        return ['fin'];
      },
    },
    {
      titulo: 'Combo Lumi', kana: 'コンボ',
      intro: 'Mi favorita: el COMBO LUMI. Si ya jugaste otra carta de Lumi en este mismo turno, la carta con Combo Lumi recibe su bono y además TURBO. El orden importa: primero una Lumi, luego la del combo.',
      armar() {
        const s = base(['lumi-todai', 'lumi-koenji'], [], [], [], 3, 1, 3);
        s.P.riv.pant = [unidad('navegador-enemigo', true), unidad('pasos-pasillo', true), null];
        s.sinMazoVacio = true; s.rivalPasa = true; return s;
      },
      consejo(s) {
        const p = s.P.yo;
        if (sel != null) return 'Toca una pantalla vacía. Para atacar directo, elige la que no tiene a nadie enfrente.';
        if (enMano(s, 'lumi-todai') && enMano(s, 'lumi-koenji')) return 'Tienes 3 pilas. Lumi en Todai tiene «Combo Lumi: +1 de poder». Juega PRIMERO a Lumi en Koenji (1 pila), y después a Lumi en Todai (2 pilas).';
        if (enMano(s, 'lumi-todai') && s.combo > 0) return '¡Ya jugaste una Lumi! Ahora Lumi en Todai entra con Combo: +1 de poder y Turbo. Ponla en la pantalla 3, la que no tiene a nadie enfrente.';
        const t = enPant(s, 'lumi-todai');
        if (t >= 0 && puedeAtacar(s, 'yo', t) && s.P.riv.pant[t]) return '¡Combo, tiene Turbo! Pero quedó frente a un personaje: si ataca, chocan y no quitas ficha. Toca «Otra vez» y ponla en la pantalla que no tiene a nadie enfrente.';
        if (t >= 0 && puedeAtacar(s, 'yo', t)) return '¡Combo! Tiene Turbo: tócala para atacar ya.';
        if (t >= 0 && !s.P.yo.pant[t].ataco && p.turnos === s.t0) return 'Uy, sin combo no tiene Turbo: tendrá que esperar a tu siguiente turno. Toca «Terminar turno» o «Otra vez».';
        return 'Toca «Terminar turno».';
      },
      foco(s) {
        const p = s.P.yo;
        if (sel != null) return [p.mano[sel] === 'lumi-todai' ? 'pant-libre' : 'pant-vacia'];
        if (enMano(s, 'lumi-koenji') && enMano(s, 'lumi-todai')) return ['mano:lumi-koenji'];
        if (enMano(s, 'lumi-todai') && s.combo > 0) return ['mano:lumi-todai'];
        const t = p.pant.findIndex((x, i) => x && puedeAtacar(s, 'yo', i) && !s.P.riv.pant[i]); if (t >= 0) return ['yo:' + t];
        return ['fin'];
      },
    },
    {
      titulo: 'Partida de práctica', kana: 'しあい',
      intro: '¡Ya sabes todo lo básico! Ahora una partida de verdad contra mí, con 4 fichas cada quien y mazos de práctica. Yo no te voy a dejar ganar tan fácil… Cuando tengas dudas, toca una carta de tu mano y te digo qué hace.',
      armar() {
        const tuyo = barajar(mazo([['lumi-koenji', 2], ['lumi-viernes-fresas', 2], ['lumi-todai', 2], ['lumi-shibuya', 2], ['lumi-arcade', 2],
          'lumi-cabina-fotos', 'lumi-y-luna', ['luna-la-gata', 2], ['haruko', 2], ['tienda-akihabara', 2], ['fresas', 2], ['control-gris', 2],
          ['gyoza-keiko', 2], 'beeper-plateado', 'city-pop-en-bucle', 'guitarra-vecino']));
        const suyo = barajar(mazo([['navegador-enemigo', 3], ['pasos-pasillo', 3], ['mitocondria-rebelde', 3], ['lumi-koenji', 2], ['haruko', 2],
          'tormenta-1142', ['fresas', 2], ['control-gris', 2], ['gyoza-keiko', 2], 'revista-trucos', ['luna-la-gata', 2]]));
        const primero = Math.random() < .5 ? 'yo' : 'riv';
        const s = base(tuyo.splice(0, primero === 'yo' ? 5 : 6), tuyo, suyo.splice(0, primero === 'riv' ? 5 : 6), suyo, 4, 4);
        s.primero = primero; return s;
      },
      consejo(s) {
        if (s.turno !== 'yo') return 'Es mi turno… déjame pensar.';
        if (s.P.yo.turnos === 1) return s.primero === 'yo' ? 'Empiezas tú (por eso no robas este turno). Pon personajes en tus pantallas.' : 'Empecé yo, así que tú robaste 6 y tienes 1 pila extra en este primer turno.';
        return 'Toca una carta de tu mano para ver qué hace. Personajes que brillan = pueden atacar.';
      },
      foco: s => s.turno === 'yo' && !s.P.yo.mano.some(id => C[id].energia <= s.P.yo.pilas) && !s.P.yo.pant.some((x, i) => x && puedeAtacar(s, 'yo', i)) ? ['fin'] : [],
    },
  ];
  function base(manoYo, mazoYo, manoRiv, mazoRiv, fichasYo, fichasRiv, turnoInicial = 1) {
    const s = { P: { yo: lado(fichasYo, mazoYo, manoYo), riv: lado(fichasRiv, mazoRiv, manoRiv) }, primero: 'yo', turno: 'yo', combo: 0, t0: turnoInicial };
    s.P.yo.turnos = turnoInicial - 1; s.P.riv.turnos = turnoInicial - 1;
    return s;
  }

  /* ── IA de Lumi (sencilla: juega lo más caro que pueda y ataca si le conviene) ── */
  async function turnoLumi() {
    const s = S, q = 'riv', p = s.P.riv;
    empezarTurno(s, q); pintar(); await espera(PAUSA_MS);
    if (ganador(s)) return fin();
    if (!s.rivalPasa) {
      for (let vuelta = 0; vuelta < 8; vuelta++) {
        const ops = p.mano.map((id, m) => ({ id, m })).filter(o => C[o.id].energia <= p.pilas).sort((a, b) => C[b.id].energia - C[a.id].energia);
        let hecho = false;
        for (const o of ops) {
          const c = C[o.id];
          if (o.id === 'fresas') { if (p.mano.some(x => x !== 'fresas' && C[x].energia > p.pilas && C[x].energia <= p.pilas + 2)) { jugar(s, q, o.m); hecho = true; } }
          else if (PERSONAJE(c.tipo)) {
            const libres = [0, 1, 2].filter(i => !p.pant[i]);
            if (!libres.length) continue;
            const pu = unidad(o.id); const pp = C[o.id].poder, gg = C[o.id].guardia;
            const score = i => { const f = s.P.yo.pant[i]; if (!f) return 2; return (pp >= guardia(s, 'yo', f) ? 3 : 0) - (poder(s, 'yo', f) >= gg ? 2 : 0); };
            libres.sort((a, b) => score(b) - score(a)); void pu;
            jugar(s, q, o.m, libres[0]); hecho = true;
          } else if (H(o.id).blanco) {
            const u = p.pant.find(Boolean); if (u) { jugar(s, q, o.m, u.uid); hecho = true; }
          } else if (c.tipo === 'recuerdo' || c.tipo === 'senal') { jugar(s, q, o.m); hecho = true; }
          if (hecho) { decir(`Juego «${c.nombre}».`); break; }
        }
        pintar(); if (!hecho) break; await espera(PAUSA_MS);
        if (ganador(s)) return fin();
      }
      for (let i = 0; i < 3; i++) {
        if (!puedeAtacar(s, q, i)) continue;
        const u = p.pant[i], f = s.P.yo.pant[i];
        let vale = !f;
        if (f) { const mata = poder(s, q, u, true) >= guardia(s, 'yo', f) && !f.escudo; const muere = poder(s, 'yo', f) >= guardia(s, q, u) && !u.escudo; vale = mata && (!muere || C[f.id].energia >= C[u.id].energia); }
        if (!vale) continue;
        await animarAtaque(q, i);
        if (ganador(s)) return fin();
      }
    } else decir('Paso mi turno… ¡es tu momento!');
    terminarTurno(s, q);
    empezarTurno(s, 'yo'); pintar();
    if (ganador(s)) return fin();
  }

  /* ── 4. pantalla ── */
  function cartaHTML(q, i) {
    const u = S.P[q].pant[i];
    if (!u) return `<button type="button" class="tu-hueco" data-q="${q}" data-i="${i}" aria-label="Pantalla ${i + 1} vacía"><span>${i + 1}</span></button>`;
    const c = C[u.id], pd = poder(S, q, u, false), gd = guardia(S, q, u), listo = q === 'yo' && puedeAtacar(S, 'yo', i);
    return `<button type="button" class="tu-u ${listo ? 'listo' : ''}" data-q="${q}" data-i="${i}" data-uid="${u.uid}" aria-label="${e(c.nombre)}, poder ${pd}, guardia ${gd}">
      <img src="${img(u.id)}" alt="">
      <span class="tu-pod ${pd > c.poder ? 'mas' : pd < c.poder ? 'menos' : ''}">${pd}</span><span class="tu-gua ${gd > c.guardia ? 'mas' : gd < c.guardia ? 'menos' : ''}">${gd}</span>
      ${u.escudo ? '<span class="tu-esc" title="Escudo">🛡</span>' : ''}${u.pausa ? '<span class="tu-zz" title="Pausa">zz</span>' : ''}
      ${q === 'yo' && u.nuevo && !listo && S.turno === 'yo' ? '<span class="tu-zz" title="Acaba de entrar">nuevo</span>' : ''}</button>`;
  }
  function pintar() {
    if (!S) return;
    const yo = S.P.yo, rv = S.P.riv;
    $('tu-fichas-riv').innerHTML = '◆'.repeat(Math.max(0, rv.fichas)) + '<i>' + '◇'.repeat(Math.max(0, (S.fichasRivIni || rv.fichas) - Math.max(0, rv.fichas))) + '</i>';
    $('tu-fichas-yo').innerHTML = '◆'.repeat(Math.max(0, yo.fichas)) + '<i>' + '◇'.repeat(Math.max(0, (S.fichasYoIni || yo.fichas) - Math.max(0, yo.fichas))) + '</i>';
    $('tu-info-riv').textContent = `Mano ${rv.mano.length} · Mazo ${rv.mazo.length}`;
    $('tu-info-yo').textContent = `Mazo ${yo.mazo.length} · Papelera ${yo.papelera.length}`;
    $('tu-pilas').innerHTML = S.turno === 'yo' ? `<b>${yo.pilas}</b> ${yo.pilas === 1 ? 'pila' : 'pilas'}` : '—';
    $('tu-turno').textContent = S.turno === 'yo' ? `Tu turno ${yo.turnos}` : 'Turno de Lumi';
    $('tu-pant-riv').innerHTML = [0, 1, 2].map(i => cartaHTML('riv', i)).join('');
    $('tu-pant-yo').innerHTML = [0, 1, 2].map(i => cartaHTML('yo', i)).join('');
    const radio = (q) => S.P[q].radio ? `<img src="${img(S.P[q].radio)}" alt="${e(C[S.P[q].radio].nombre)}" title="${e(C[S.P[q].radio].nombre + ': ' + C[S.P[q].radio].habilidad)}">` : '<span>Radio</span>';
    $('tu-radio-yo').innerHTML = radio('yo'); $('tu-radio-riv').innerHTML = radio('riv');
    $('tu-mano').innerHTML = yo.mano.map((id, m) => {
      const ok = S.turno === 'yo' && S.fase === 'jugar' && C[id].energia <= yo.pilas;
      return `<button type="button" class="tu-m ${ok ? 'ok' : ''} ${sel === m ? 'sel' : ''}" data-m="${m}" data-id="${id}" aria-label="${e(C[id].nombre)}, cuesta ${C[id].energia}"><img src="${img(id)}" alt=""></button>`;
    }).join('');
    $('tu-fin').disabled = S.turno !== 'yo' || ocupado;
    if (L) $('tu-dice').textContent = sel != null ? detalle(yo.mano[sel]) + ' ' + L.consejo(S) : L.consejo(S);
    focos();
  }
  function detalle(id) {
    const c = C[id], t = { lumi: 'Lumi', recuerdo: 'Recuerdo del 98: se usa y se va', amenaza: 'Amenaza', senal: 'Señal de la red: va a tu Radio', aliado: 'Aliado' }[c.tipo];
    return `«${c.nombre}» (${t}; cuesta ${c.energia}${PERSONAJE(c.tipo) ? `; poder ${c.poder}, guardia ${c.guardia}` : ''}): ${c.habilidad}`;
  }
  function focos() {
    document.querySelectorAll('.foco').forEach(x => x.classList.remove('foco'));
    if (!L || S.turno !== 'yo' || ocupado) return;
    for (const f of L.foco(S) || []) {
      if (f === 'fin') $('tu-fin').classList.add('foco');
      else if (f === 'pant-vacia') document.querySelectorAll('#tu-pant-yo .tu-hueco').forEach(x => x.classList.add('foco'));
      else if (f === 'pant-libre') {   // vacía Y sin nadie enfrente (para atacar directo); si no hay, cualquier vacía
        const h = [...document.querySelectorAll('#tu-pant-yo .tu-hueco')], libres = h.filter(x => !S.P.riv.pant[+x.dataset.i]);
        (libres.length ? libres : h).forEach(x => x.classList.add('foco'));
      }
      else if (f === 'yo-ocupada') document.querySelectorAll('#tu-pant-yo .tu-u').forEach(x => x.classList.add('foco'));
      else if (f.startsWith('mano:')) { const x = document.querySelector(`#tu-mano [data-id="${f.slice(5)}"]`); if (x) x.classList.add('foco'); }
      else if (f.startsWith('yo:')) { const x = document.querySelector(`#tu-pant-yo [data-i="${f.slice(3)}"]`); if (x) x.classList.add('foco'); }
    }
  }
  function decir(t) { $('tu-dice').textContent = t; }
  function aviso(q, t) {
    const x = document.createElement('div'); x.className = 'tu-flota ' + q; x.textContent = t;
    $('tu-mesa').appendChild(x); setTimeout(() => x.remove(), 1500);
  }
  async function animarAtaque(q, i) {
    ocupado = true;
    const el = document.querySelector(`#tu-pant-${q} [data-i="${i}"]`);
    if (el) { el.classList.add(q === 'yo' ? 'ataca-arriba' : 'ataca-abajo'); await espera(320); }
    const r = atacar(S, q, i);
    if (r) {
      if (r.directo) aviso(otro(q), `−${r.directo} ${r.directo === 1 ? 'ficha' : 'fichas'}`);
      else {
        aviso(q, `${r.nombre1}: ${r.pa} de poder contra ${r.gf} de guardia${r.cae2 ? ' → ¡cae!' : r.esc2 ? ' → ¡Escudo!' : ' → no cae'}`);
        if (r.cae1) setTimeout(() => aviso(otro(q), `${r.nombre2} también la vence (${r.pf} ≥ ${r.ga})`), 500);
      }
    }
    await espera(380); ocupado = false; pintar();
    return r;
  }

  /* toques */
  $('tu-mano').onclick = ev => {
    const b = ev.target.closest('.tu-m'); if (!b || S.turno !== 'yo' || ocupado) return;
    const m = +b.dataset.m, id = S.P.yo.mano[m], c = C[id];
    if (sel === m) { sel = null; pintar(); return; }
    if (S.fase === 'atacar') { sel = null; pintar(); decir(detalle(id) + ' Ya atacaste: este turno ya no puedes jugar cartas (primero se juega y luego se ataca).'); return; }
    if (c.energia > S.P.yo.pilas) { sel = null; pintar(); decir(detalle(id) + ` No te alcanzan las pilas (tienes ${S.P.yo.pilas}).`); return; }
    if (PERSONAJE(c.tipo) || H(id).blanco) {
      if (H(id).blanco && !S.P.yo.pant.some(Boolean)) { decir(detalle(id) + ' Necesitas un personaje en tus pantallas.'); return; }
      sel = m; pintar(); return;
    }
    jugar(S, 'yo', m); sel = null; aviso('yo', c.nombre); pintar(); revisar();
  };
  $('tu-pant-yo').onclick = async ev => {
    const b = ev.target.closest('[data-i]'); if (!b || S.turno !== 'yo' || ocupado) return;
    const i = +b.dataset.i;
    if (sel != null) {
      const id = S.P.yo.mano[sel], c = C[id];
      if (PERSONAJE(c.tipo) && !S.P.yo.pant[i]) { jugar(S, 'yo', sel, i); sel = null; pintar(); return revisar(); }
      if (H(id).blanco && S.P.yo.pant[i]) { jugar(S, 'yo', sel, S.P.yo.pant[i].uid); sel = null; aviso('yo', c.nombre); pintar(); return revisar(); }
      return decir(PERSONAJE(c.tipo) ? 'Esa pantalla ya está ocupada: elige una vacía (o toca la carta otra vez para soltarla).' : 'Este Recuerdo se le da a uno de tus personajes: toca uno (o toca la carta otra vez para soltarla).');
    }
    if (S.P.yo.pant[i]) {
      if (puedeAtacar(S, 'yo', i)) { await animarAtaque('yo', i); return revisar(); }
      const u = S.P.yo.pant[i];
      decir(detalle(u.id) + (u.ataco ? ' Ya atacó este turno.' : u.nuevo ? ' Acaba de entrar: ataca en tu siguiente turno.' : ''));
    }
  };
  $('tu-pant-riv').onclick = ev => { const b = ev.target.closest('.tu-u'); if (b) decir(detalle(S.P.riv.pant[+b.dataset.i].id)); };
  $('tu-fin').onclick = async () => {
    if (S.turno !== 'yo' || ocupado) return;
    sel = null; terminarTurno(S, 'yo'); ocupado = true; pintar();
    await turnoLumi(); ocupado = false; pintar();
  };
  $('tu-otra').onclick = () => empezar(LECCIONES.indexOf(L));
  $('tu-salir').onclick = () => { $('tu-juego').hidden = true; $('tu-menu').hidden = false; menu(); };

  function revisar() { if (ganador(S)) fin(); }
  async function fin() {
    const g = ganador(S), n = LECCIONES.indexOf(L);
    ocupado = true; pintar();
    if (g === 'yo') {
      const hechas = progreso(); if (!hechas.includes(n)) { hechas.push(n); localStorage.setItem(CLAVE, JSON.stringify(hechas)); }
      let extra = '';
      if (n === LECCIONES.length - 1) extra = await premio();
      ventana('¡GAME OVER para Lumi!', (n < LECCIONES.length - 1 ? '¡Lo hiciste muy bien! Sigue con la siguiente lección.' : '¡Me ganaste! Ya sabes jugar Lumichan Card Game.') + extra,
        n < LECCIONES.length - 1 ? [['Siguiente lección', () => empezar(n + 1)], ['Lecciones', () => $('tu-salir').click()]] : [['Retar a Lumi de verdad', () => { location.href = 'cartas/duelo.html'; }], ['Ir a mis cartas', () => { location.href = 'cartas/'; }]]);
    } else {
      ventana('GAME OVER', 'Esta vez gané yo. ¡Inténtalo otra vez!', [['Otra vez', () => empezar(n)], ['Lecciones', () => $('tu-salir').click()]]);
    }
  }
  async function premio() {
    const tok = window.Vincular && Vincular.token();
    if (!tok) return ' Vincula tu cuenta en la página de cartas y vuelve a ganar esta partida para recibir un sobre gratis.';
    try {
      const r = await fetch(API + '/cartas/tutorial', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: tok }) });
      const j = await r.json();
      if (!r.ok || j.error) return ' ' + (j.error || '');
      return j.dado ? ' 🎁 ¡Te regalé un SOBRE GRATIS! Ábrelo en tus cartas.' : ' (El sobre de regalo ya lo habías recibido.)';
    } catch (_) { return ' No pude darte el sobre de regalo ahorita: vuelve a intentarlo más tarde.'; }
  }
  function ventana(titulo, texto, botones) {
    $('tu-v-t').textContent = titulo; $('tu-v-p').textContent = texto;
    $('tu-v-b').innerHTML = ''; botones.forEach(([t, f], i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'boton' + (i ? ' chico' : ''); b.textContent = t; b.onclick = () => { $('tu-ventana').hidden = true; f(); }; $('tu-v-b').appendChild(b); });
    $('tu-ventana').hidden = false;
  }

  const progreso = () => { try { return JSON.parse(localStorage.getItem(CLAVE)) || []; } catch (_) { return []; } };
  function menu() {
    const h = progreso();
    $('tu-lista').innerHTML = LECCIONES.map((l, i) => `<button type="button" class="papel tu-lec ${h.includes(i) ? 'hecha' : ''}" data-n="${i}">
      <span class="tu-num">${i + 1}</span><b>${e(l.titulo)}</b><small>${l.kana}</small><i>${h.includes(i) ? '✓ Ganada' : i === LECCIONES.length - 1 ? 'Premio: 1 sobre gratis' : 'Lección guiada'}</i></button>`).join('');
  }
  $('tu-lista').onclick = ev => { const b = ev.target.closest('[data-n]'); if (b) empezar(+b.dataset.n); };
  function empezar(n) {
    L = LECCIONES[n]; sel = null; ocupado = false; S = L.armar();
    S.fichasYoIni = S.P.yo.fichas; S.fichasRivIni = S.P.riv.fichas;
    $('tu-menu').hidden = true; $('tu-juego').hidden = false; $('tu-ventana').hidden = true;
    $('tu-titulo').textContent = `Lección ${n + 1} · ${L.titulo}`;
    if (S.primero === 'riv') { S.turno = 'riv'; ventana(L.titulo, L.intro, [['¡A jugar!', async () => { ocupado = true; await turnoLumi(); ocupado = false; pintar(); }]]); pintar(); return; }
    empezarTurno(S, 'yo'); pintar();
    ventana(L.titulo, L.intro, [['¡A jugar!', () => pintar()]]);
    window.scrollTo({ top: $('tu-juego').offsetTop - 10, behavior: 'smooth' });
  }

  (async () => {
    const d = await (await fetch('cartas/serie-1.json', { cache: 'no-cache' })).json();
    C = Object.fromEntries(d.cartas.map(c => [c.id, c]));
    menu();
  })();
})();
