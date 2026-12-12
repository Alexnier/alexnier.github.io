/* ALEXNIER · VINCULA TU CUENTA (12 dic 2026; Alex: «un sistema de vinculación en la página»). Liga ESTE navegador a tu cuenta del
   canal para que nadie use tu nombre: tus monedas, y después tus cartas y sobres. Quien comprueba que eres tú es YouTube o Twitch.
   Cómo funciona (el bot: integrations/vincular.py en LumiNightDrive, ver su encabezado):
   1. «Vincular mi cuenta» pide un código de 6 números (API/vincular) y una llave secreta del navegador (token, localStorage
      «alexnier-token»; nunca se muestra). El código vence a los 10 min (lo dice el bot en «vence»).
   2. El fan comprueba que es él: comentando el código en cualquier video del canal (Lumi revisa los comentarios cada ~45 s), o con
      «!vincular 123456» en el chat de un directo, o con el botón «Entrar con Twitch» (solo si el bot tiene TWITCH_CLIENT_ID).
   3. Esta página pregunta cada POLL_MS si ya quedó (API/vincular/estado) y muestra «Vinculado como Fulano».
   «Cerrar sesión» cierra solo este navegador; «!desvincular» en el chat los cierra todos.
   Uso en una página: <div id="vinc"></div> + <script src="vincular.js?v=1"></script> ANTES del script de la página (sin defer, para que window.Vincular ya exista). Las demás partes leen
   window.Vincular: .token() (llave o ''), .nombre() (nombre vinculado o ''), .cambio(fn) (avisa al vincular o cerrar).
   Opciones (aquí): API, CANAL_URL (a dónde lleva «Ir a mis videos»), POLL_MS. Quién manda en las cuentas: el bot. */
(() => {
  const API = 'https://lumichan.tail13f4d9.ts.net/canal/fan', CANAL_URL = 'https://www.youtube.com/@Alexnier/videos', POLL_MS = 5000;
  const $ = id => document.getElementById(id);
  const e = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const pedir = (ruta, datos) => fetch(API + ruta, datos ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(datos) } : { cache: 'no-store' })
    .then(async r => { const j = await r.json().catch(() => ({})); if (!r.ok || j.error) throw new Error(j.error || 'No se pudo.'); return j; });
  let token = localStorage.getItem('alexnier-token') || '', nombre = '', avisos = [], reloj = null, conf = null;
  const avisar = () => avisos.forEach(f => { try { f(nombre); } catch (_) {} });
  window.Vincular = { token: () => (nombre ? token : ''), nombre: () => nombre, cambio: f => avisos.push(f) };

  const css = document.createElement('style');
  css.textContent = `.vinc-cod{display:inline-block;font:400 clamp(2.4rem,9vw,3.4rem)/1 var(--f-titulo);letter-spacing:.12em;color:#fff;background:var(--tinta);
    border:4px solid var(--tinta);border-radius:12px;padding:.18em .4em .1em;box-shadow:5px 5px 0 var(--marca);margin:6px 0 10px;user-select:all}
   .vinc-pasos{margin:4px 0 8px 1.2em}.vinc-pasos li{margin:4px 0}.vinc-ojo{font-weight:700;color:#8a1035}
   .vinc-ok{font-weight:700}.vinc-tw{background:#6441a5}`;
  document.head.appendChild(css);

  async function config() { if (!conf) { try { conf = await pedir('/vincular/config'); } catch (_) { conf = {}; } } return conf; }

  function pintar(html) { const c = $('vinc'); if (c) c.innerHTML = html; }

  function listo(r) {
    nombre = r.nombre || ''; clearInterval(reloj);
    pintar(`<p class="vinc-ok">✓ Vinculado como <b>${e(nombre)}</b>${r.monedas != null ? ` · ${Number(r.monedas).toLocaleString('es-MX')} monedas` : ''}
      <button class="enlace" type="button" id="vinc-x">cerrar sesión</button></p>
      <p class="nota404">Si alguien más vinculó tu cuenta, escribe <b>!desvincular</b> en el chat de un directo.</p>`);
    if ($('vinc-x')) $('vinc-x').onclick = async () => { await pedir('/vincular/salir', { token }).catch(() => {}); localStorage.removeItem('alexnier-token'); token = ''; nombre = ''; sinVincular(); avisar(); };
    avisar();
  }

  async function sinVincular(msg) {
    const c = await config();
    pintar(`<p class="nota404">${msg ? e(msg) + ' ' : ''}Vincula tu cuenta de YouTube para ganar hasta <b>300 monedas al día</b> y guardar lo tuyo.
      Nadie más podrá usar tu nombre.</p>
      <button class="boton chico" type="button" id="vinc-b">Vincular mi cuenta</button>
      ${c.twitch_client_id ? '<button class="boton chico vinc-tw" type="button" id="vinc-tw">Entrar con Twitch</button>' : ''}`);
    if ($('vinc-b')) $('vinc-b').onclick = codigo;   // páginas sin «Tu cuenta» (cartas/tutorial.html) solo usan el token
    if ($('vinc-tw')) $('vinc-tw').onclick = () => twitchIr(c.twitch_client_id);
  }

  async function codigo() {
    let r;
    try { r = await pedir('/vincular', {}); } catch (err) { return sinVincular(err.message); }
    token = r.token; localStorage.setItem('alexnier-token', token);
    const hasta = Date.now() + r.vence * 1000;
    pintar(`<p>Tu código:</p><div class="vinc-cod">${e(r.codigo)}</div>
      <ol class="vinc-pasos"><li><b>Coméntalo</b> en cualquier video de mi canal (solo el número sirve). <a href="${CANAL_URL}" target="_blank" rel="noopener">Ir a mis videos ↗</a></li>
      <li>O, si estoy en directo, escríbelo en el chat: <b>!vincular ${e(r.codigo)}</b></li></ol>
      <p class="nota404" id="vinc-t">Esperando… (Lumi revisa los comentarios cada minuto)</p>
      <p class="nota404 vinc-ojo">Nunca escribas un código que te pase otra persona: le darías tu cuenta.</p>
      <button class="enlace" type="button" id="vinc-c">cancelar</button>`);
    $('vinc-c').onclick = () => { clearInterval(reloj); localStorage.removeItem('alexnier-token'); token = ''; sinVincular(); };
    clearInterval(reloj);
    reloj = setInterval(async () => {
      const falta = Math.round((hasta - Date.now()) / 1000);
      if (falta <= 0) { clearInterval(reloj); return sinVincular('Tu código venció.'); }
      const t = $('vinc-t'); if (t) t.textContent = `Esperando… vence en ${Math.floor(falta / 60)}:${String(falta % 60).padStart(2, '0')} (Lumi revisa los comentarios cada minuto)`;
      try { const s = await pedir('/vincular/estado?token=' + encodeURIComponent(token)); if (s.vinculado) listo(s); } catch (_) {}
    }, POLL_MS);
  }

  /* Twitch: «Entrar con Twitch» (flujo de token implícito: Twitch regresa a esta misma página con #access_token=…) */
  function twitchIr(cid) {
    const estado = crypto.getRandomValues(new Uint32Array(2)).join('-'); sessionStorage.setItem('vinc-tw', estado);
    if (!token) { token = crypto.getRandomValues(new Uint32Array(8)).join(''); localStorage.setItem('alexnier-token', token); }
    const vuelta = location.origin + location.pathname;
    location.href = 'https://id.twitch.tv/oauth2/authorize?' + new URLSearchParams({ client_id: cid, redirect_uri: vuelta, response_type: 'token', scope: '', state: estado });
  }
  async function twitchVuelta() {
    const h = new URLSearchParams(location.hash.slice(1));
    if (!h.get('access_token')) return false;
    history.replaceState(null, '', location.pathname + location.search);
    if (h.get('state') !== sessionStorage.getItem('vinc-tw') || !token) return false;
    try { const r = await pedir('/vincular/twitch', { token, access_token: h.get('access_token') }); listo(r); return true; }
    catch (err) { sinVincular(err.message); return true; }
  }

  async function arrancar() {
    if (await twitchVuelta()) return;
    if (!token) return sinVincular();
    try { const s = await pedir('/vincular/estado?token=' + encodeURIComponent(token)); s.vinculado ? listo(s) : sinVincular(); }
    catch (_) { pintar('<p class="nota404">La vinculación no cargó. Lumi debe estar dormida; intenta más tarde.</p>'); }
  }
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', arrancar) : arrancar();
})();
