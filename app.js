// ============================================================
//  CONFIGURACIÓN
//  CLAVE: la contraseña de la web (no distingue mayúsculas)
//  MAX_INTENTOS: cuántos puntos rojos se muestran
// ============================================================
const CLAVE = "Dry Quint";
const MAX_INTENTOS = 3;
// ============================================================

const puerta = document.getElementById("puerta");
const contenido = document.getElementById("contenido");
const form = document.getElementById("form-clave");
const inputClave = document.getElementById("clave");
const estado = document.getElementById("estado");
const puntos = document.querySelectorAll(".intentos span");
const btnPista = document.getElementById("btn-pista");
const panelConversacion = document.getElementById("conversacion");
const contEntradas = document.getElementById("entradas");

const OCULTO = "•";
let real = "";       // lo que se ha escrito de verdad
let mostrado = "";   // lo que se ve en el campo
let fallos = 0;
let audioCtx = null;

/* ---------- Campo de contraseña: solo se ve la última letra ---------- */

function pintarCampo() {
  const n = real.length;
  mostrado = n ? OCULTO.repeat(n - 1) + real[n - 1] : "";
  inputClave.value = mostrado;
  inputClave.setSelectionRange(mostrado.length, mostrado.length);
}

inputClave.addEventListener("input", () => {
  const nuevo = inputClave.value;
  let prefijo = 0;
  while (prefijo < nuevo.length && prefijo < mostrado.length && nuevo[prefijo] === mostrado[prefijo]) {
    prefijo++;
  }
  real = real.slice(0, prefijo) + nuevo.slice(prefijo);
  pintarCampo();
});

["click", "focus", "keyup"].forEach((tipo) => {
  inputClave.addEventListener(tipo, () => {
    inputClave.setSelectionRange(mostrado.length, mostrado.length);
  });
});

/* ---------- Intentos fallidos y sonido ---------- */

function getAudio() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === "suspended") audioCtx.resume();
    return audioCtx;
  } catch (e) { return null; }
}

function bufferRuido(ctx, seg) {
  const n = Math.floor(ctx.sampleRate * seg);
  const buf = ctx.createBuffer(1, n, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  return buf;
}

function sonidoError() {
  try {
    const ctx = getAudio();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(170, t);
    osc.frequency.exponentialRampToValueAtTime(90, t + 0.35);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.42);
  } catch (e) { /* sin sonido */ }
}

// Roce de papel al pasar página
function sonidoPagina() {
  try {
    const ctx = getAudio();
    if (!ctx) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = bufferRuido(ctx, 0.35);
    const filtro = ctx.createBiquadFilter();
    filtro.type = "bandpass";
    filtro.Q.value = 0.8;
    filtro.frequency.setValueAtTime(1200, t);
    filtro.frequency.exponentialRampToValueAtTime(4200, t + 0.25);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.35, t + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
    src.connect(filtro);
    filtro.connect(gain);
    gain.connect(ctx.destination);
    src.start(t);
    src.stop(t + 0.35);
  } catch (e) { /* sin sonido */ }
}

// Tapa del cuaderno al abrir o cerrar: golpe sordo y roce grave
function sonidoTapa() {
  try {
    const ctx = getAudio();
    if (!ctx) return;
    const t = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = bufferRuido(ctx, 0.5);
    const filtro = ctx.createBiquadFilter();
    filtro.type = "bandpass";
    filtro.Q.value = 0.7;
    filtro.frequency.setValueAtTime(300, t);
    filtro.frequency.exponentialRampToValueAtTime(1200, t + 0.4);
    const g1 = ctx.createGain();
    g1.gain.setValueAtTime(0.0001, t);
    g1.gain.exponentialRampToValueAtTime(0.3, t + 0.08);
    g1.gain.exponentialRampToValueAtTime(0.0001, t + 0.48);
    src.connect(filtro);
    filtro.connect(g1);
    g1.connect(ctx.destination);
    src.start(t);
    src.stop(t + 0.5);

    const osc = ctx.createOscillator();
    const g2 = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(110, t);
    osc.frequency.exponentialRampToValueAtTime(55, t + 0.15);
    g2.gain.setValueAtTime(0.0001, t);
    g2.gain.exponentialRampToValueAtTime(0.35, t + 0.01);
    g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    osc.connect(g2);
    g2.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.2);
  } catch (e) { /* sin sonido */ }
}

function fallar() {
  fallos = Math.min(fallos + 1, MAX_INTENTOS);
  puntos.forEach((p, i) => p.classList.toggle("lleno", i < fallos));
  estado.textContent = "Contraseña incorrecta. Intentos fallidos: " + fallos + " de " + MAX_INTENTOS + ".";
  sonidoError();
  real = "";
  pintarCampo();
  inputClave.focus();
}

/* ---------- Entrada ---------- */

function normalizar(t) {
  return t.trim().toLowerCase();
}

function abrir() {
  document.documentElement.classList.remove("en-puerta");
  document.body.classList.remove("en-puerta");
  puerta.hidden = true;
  contenido.hidden = false;
  prepararDiario();
}

function guardarSesion() {
  try { sessionStorage.setItem("acceso", "1"); } catch (e) { /* sin almacenamiento */ }
}

function haySesion() {
  try { return sessionStorage.getItem("acceso") === "1"; } catch (e) { return false; }
}

form.addEventListener("submit", (ev) => {
  ev.preventDefault();
  if (normalizar(real) === normalizar(CLAVE)) {
    real = "";
    pintarCampo();
    guardarSesion();
    abrir();
  } else {
    fallar();
  }
});

/* ---------- Pista de audio: la conversación sale poco a poco ---------- */

let tokenConv = 0;
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

function crearLinea(l, primero) {
  const div = document.createElement("div");
  div.className = "linea" + (l.quien !== primero ? " derecha" : "");
  const quien = document.createElement("span");
  quien.className = "quien";
  quien.textContent = l.quien;
  const texto = document.createElement("span");
  texto.className = "texto";
  const visible = document.createElement("span");
  visible.className = "v";
  const oculto = document.createElement("span");
  oculto.className = "o";
  oculto.textContent = l.texto;
  texto.append(visible, oculto);
  div.append(quien, texto);
  return { div, visible, oculto };
}

function cancelarConversacion() {
  tokenConv++;
  btnPista.classList.remove("hablando");
}

async function reproducirConversacion() {
  const miToken = ++tokenConv;
  panelConversacion.textContent = "";
  const lineas = Array.isArray(window.CONVERSACION) ? window.CONVERSACION : [];
  const primero = lineas.length ? lineas[0].quien : null;

  if (sinMovimiento()) {
    lineas.forEach((l) => {
      const c = crearLinea(l, primero);
      c.visible.textContent = l.texto;
      c.oculto.textContent = "";
      panelConversacion.appendChild(c.div);
    });
    return;
  }

  btnPista.classList.add("hablando");
  await esperar(500);

  for (const l of lineas) {
    if (miToken !== tokenConv) return;
    const c = crearLinea(l, primero);
    panelConversacion.appendChild(c.div);
    for (let k = 1; k <= l.texto.length; k++) {
      if (miToken !== tokenConv) return;
      c.visible.textContent = l.texto.slice(0, k);
      c.oculto.textContent = l.texto.slice(k);
      await esperar(38);
    }
    await esperar(1000);
  }

  if (miToken === tokenConv) btnPista.classList.remove("hablando");
}

btnPista.addEventListener("click", () => {
  const abierto = btnPista.getAttribute("aria-expanded") === "true";
  if (abierto) {
    cancelarConversacion();
    btnPista.setAttribute("aria-expanded", "false");
    panelConversacion.hidden = true;
  } else {
    btnPista.setAttribute("aria-expanded", "true");
    panelConversacion.hidden = false;
    reproducirConversacion();
  }
});

/* ---------- Decoraciones de las páginas (garabatos, sangre...) ---------- */
const DECO = {
  garabato1: { estilo: "right:5cqw;bottom:8cqw;width:28cqw;", svg: "<svg viewBox=\"0 0 100 60\"><path d=\"M53.2 30.7 L54.0 31.7 L54.0 32.1 L51.9 31.4 L54.2 32.5 L53.5 31.6 L51.5 32.5 L50.7 33.8 L48.0 33.0 L47.5 35.0 L47.5 32.7 L46.2 32.3 L44.5 31.7 L41.7 33.1 L41.4 30.3 L43.0 31.0 L40.9 30.1 L41.8 28.1 L41.5 27.6 L44.0 26.5 L46.0 23.7 L46.4 22.5 L47.9 21.7 L50.6 23.0 L52.2 23.3 L55.5 22.7 L59.1 23.9 L59.7 25.1 L62.5 25.3 L64.4 26.8 L64.5 31.0 L62.5 32.7 L62.9 34.1 L60.6 34.5 L59.3 38.7 L56.9 39.6 L56.1 41.2 L51.3 40.2 L48.3 41.6 L43.6 41.3 L42.1 40.9 L36.8 39.9 L34.2 36.5 L33.4 36.1 L31.1 33.8 L30.9 29.5 L30.3 26.4 L30.6 23.7 L34.1 23.6 L35.2 18.7 L40.9 18.2 L43.1 15.9 L48.0 16.7 L52.2 15.4 L55.7 17.2 L60.1 17.0 L66.5 17.7 L69.7 22.2 L72.2 24.4 L72.7 26.5 L73.7 31.0 L73.9 33.3 L74.6 37.7 L72.2 39.8 L67.4 43.4 L63.2 44.4 L58.0 45.7 L52.5 49.1 L48.4 48.3 L41.4 46.9 L34.7 45.4 L31.6 45.0 L26.2 42.0 L23.9 38.4 L21.4 34.8 L19.5 30.6 L19.6 25.8 L22.6 22.3 L24.2 19.2 L29.3 14.9 L32.7 12.0 L39.3 10.4 L46.5 9.6 L53.9 9.3 L59.9 9.6 L67.5 11.8 L72.4 14.4 L78.9 17.3 L83.1 22.0 L84.4 25.3 L84.6 30.9 L86.3 34.8 L83.7 40.3 L80.3 43.2 L75.5 48.2 L69.1 51.0 L62.0 54.3\" fill=\"none\" stroke=\"#1f2a44\" stroke-opacity=\".6\" stroke-width=\"1.15\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M8 52l10-8m-3 10l9-12\" fill=\"none\" stroke=\"#1f2a44\" stroke-opacity=\".6\" stroke-width=\"1.15\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>" },
  garabato2: { estilo: "left:15cqw;bottom:6cqw;width:42cqw;", svg: "<svg viewBox=\"0 0 100 60\"><path d=\"M3.9 13.3 L11.0 45.5 L15.5 13.0 L20.3 46.1 L27.4 10.5 L31.5 43.6 L37.3 10.3 L44.8 40.4 L51.4 8.4 L56.2 47.3 L60.5 19.9 L67.3 40.6 L72.1 17.2 L77.3 45.5 L84.3 9.9 L90.3 47.6 L96.0 12.1\" fill=\"none\" stroke=\"#1f2a44\" stroke-opacity=\".6\" stroke-width=\"1.15\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M80 6l4 9 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z\" fill=\"none\" stroke=\"#1f2a44\" stroke-opacity=\".6\" stroke-width=\"1.15\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>" },
  tachon: { estilo: "right:6cqw;bottom:5cqw;width:24cqw;", svg: "<svg viewBox=\"0 0 100 60\"><path d=\"M8.7 7.8 L91.5 11.2 L7.4 21.3 L92.8 27.7 L6.6 34.4 L92.0 41.3 L5.4 47.7 L97.0 55.9\" fill=\"none\" stroke=\"#1f2a44\" stroke-opacity=\".6\" stroke-width=\"1.15\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>" },
  cafe: { estilo: "left:12cqw;bottom:5cqw;width:30cqw;", svg: "<svg viewBox=\"0 0 100 100\"><circle cx=\"50\" cy=\"50\" r=\"36\" fill=\"#8a5a2b\" fill-opacity=\".07\" stroke=\"#6b4423\" stroke-opacity=\".4\" stroke-width=\"3.2\" stroke-dasharray=\"205 22\"/><circle cx=\"52\" cy=\"49\" r=\"33\" fill=\"none\" stroke=\"#6b4423\" stroke-opacity=\".16\" stroke-width=\"1.5\"/><circle cx=\"92\" cy=\"22\" r=\"2.2\" fill=\"#6b4423\" fill-opacity=\".35\"/></svg>" },
  sangre1: { estilo: "top:-9cqw;right:-9cqw;width:40cqw;", svg: "<svg viewBox=\"0 0 100 100\"><g fill=\"#7a1010\" fill-opacity=\".8\"><path d=\"M76.2 42.0Q87.2 44.0 76.2 48.0Q65.3 51.9 65.1 54.7Q64.9 57.4 65.3 66.9Q65.6 76.4 59.1 68.4Q52.5 60.3 50.5 60.9Q48.5 61.5 42.4 65.2Q36.3 68.9 37.4 61.9Q38.4 54.8 38.2 52.9Q37.9 51.0 25.0 47.0Q12.1 43.0 23.0 41.0Q34.0 39.1 35.8 38.1Q37.6 37.1 36.9 29.7Q36.3 22.2 42.3 26.4Q48.4 30.5 50.3 28.8Q52.3 27.1 60.4 18.1Q68.5 9.1 65.7 22.0Q62.9 35.0 64.1 37.5Q65.3 40.0 76.2 42.0z\"/><circle cx=\"60.0\" cy=\"69.9\" r=\"2.4\"/><circle cx=\"53.2\" cy=\"79.3\" r=\"1.2\"/><circle cx=\"84.0\" cy=\"39.3\" r=\"2.2\"/><circle cx=\"52.5\" cy=\"14.7\" r=\"2.1\"/><circle cx=\"71.8\" cy=\"67.1\" r=\"2.3\"/><circle cx=\"60.6\" cy=\"79.3\" r=\"2.4\"/><circle cx=\"25.4\" cy=\"61.7\" r=\"1.6\"/><circle cx=\"23.1\" cy=\"69.4\" r=\"1.5\"/><path d=\"M50 60c1 8 0 14 1 22 1 3 4 3 4 0-1-8 0-14-1-22z\"/></g></svg>" },
  gotas: { estilo: "top:0;right:5cqw;width:15cqw;", svg: "<svg viewBox=\"0 0 60 70\"><path d=\"M8 0V26q0 5 4 5t4-5V0z\" fill=\"#7a1010\" fill-opacity=\".8\"/><path d=\"M26 0V44q0 6 4.5 6t4.5-6V0z\" fill=\"#7a1010\" fill-opacity=\".8\"/><path d=\"M44 0V18q0 4 3.5 4t3.5-4V0z\" fill=\"#7a1010\" fill-opacity=\".8\"/><circle cx=\"30\" cy=\"62\" r=\"3\" fill=\"#7a1010\" fill-opacity=\".75\"/></svg>" },
  mancha: { estilo: "bottom:2cqw;left:6cqw;width:78cqw;", svg: "<svg viewBox=\"0 0 120 90\"><g fill=\"#7a1010\" fill-opacity=\".8\"><path d=\"M108.8 28.2Q117.8 31.5 99.8 35.2Q81.8 39.0 78.8 40.9Q75.8 42.7 79.4 54.0Q83.0 65.3 75.5 58.9Q67.9 52.5 65.5 53.3Q63.1 54.2 59.0 71.2Q54.9 88.3 54.3 69.5Q53.6 50.8 51.4 49.7Q49.1 48.7 31.1 56.9Q13.1 65.2 28.5 52.1Q44.0 39.1 39.4 37.0Q34.9 35.0 23.4 29.2Q11.9 23.5 26.6 23.0Q41.3 22.5 43.1 20.0Q45.0 17.5 42.1 3.0Q39.2 -11.4 48.8 0.7Q58.3 12.8 59.9 15.3Q61.4 17.7 71.7 5.7Q82.0 -6.3 78.6 4.1Q75.2 14.6 77.2 18.3Q79.2 22.0 89.5 23.5Q99.8 24.9 108.8 28.2z\"/><circle cx=\"35.8\" cy=\"64.5\" r=\"1.0\"/><circle cx=\"62.9\" cy=\"1.8\" r=\"2.0\"/><circle cx=\"48.3\" cy=\"-3.7\" r=\"2.3\"/><circle cx=\"26.8\" cy=\"33.2\" r=\"1.1\"/><circle cx=\"24.8\" cy=\"27.6\" r=\"0.9\"/><circle cx=\"89.4\" cy=\"13.6\" r=\"2.1\"/><circle cx=\"66.3\" cy=\"67.0\" r=\"0.8\"/><circle cx=\"41.3\" cy=\"62.1\" r=\"1.6\"/><circle cx=\"32.4\" cy=\"60.9\" r=\"2.4\"/><circle cx=\"75.8\" cy=\"65.1\" r=\"1.1\"/><path d=\"M44 52c1 8 0 14 1 24 1 3 4 3 4 0-1-9 0-15-1-24zM74 50c1 6 0 10 1 16 1 3 4 3 4 0-1-6 0-10-1-16z\"/></g></svg>" }
};

/* ---------- Diario (cuadernillo) ---------- */

const tapa = document.getElementById("tapa");
const abiertoEl = document.getElementById("abierto");
const hoja = document.getElementById("hoja");
const btnAnt = document.getElementById("btn-ant");
const btnSig = document.getElementById("btn-sig");
const btnCerrar = document.getElementById("btn-cerrar");
const decoEl = document.getElementById("deco");
const numEl = document.getElementById("num");

let pagina = 0;
let girando = false;

function sinMovimiento() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function listaPaginas() {
  return Array.isArray(window.DIARIO) ? window.DIARIO : [];
}

function pintarPagina() {
  contEntradas.textContent = "";
  const lista = listaPaginas();

  if (!lista.length) {
    const vacio = document.createElement("p");
    vacio.className = "vacio";
    vacio.textContent = "Todavía no hay páginas. Añádelas en diario.js.";
    contEntradas.appendChild(vacio);
    numEl.textContent = "";
    decoEl.textContent = "";
    btnAnt.disabled = true;
    btnSig.disabled = true;
    return;
  }

  const e = lista[pagina];
  const art = document.createElement("article");
  art.className = "entrada" + (e.grande ? " grande" : "");

  if (e.fecha) {
    const f = document.createElement("p");
    f.className = "fecha";
    f.textContent = e.fecha;
    art.appendChild(f);
  }
  if (e.titulo) {
    const h = document.createElement("h2");
    h.textContent = e.titulo;
    art.appendChild(h);
  }
  String(e.texto || "").split("\n").forEach((par) => {
    const p = document.createElement("p");
    p.className = "parrafo";
    p.textContent = par;
    art.appendChild(p);
  });
  contEntradas.appendChild(art);

  numEl.textContent = e.numero || "";
  decoEl.innerHTML = (e.deco || []).map((k) => {
    const d = DECO[k];
    return d ? '<div class="d" style="' + d.estilo + '">' + d.svg + "</div>" : "";
  }).join("");
  btnAnt.disabled = pagina === 0;
  btnSig.disabled = pagina === lista.length - 1;
}

function entrarHoja() {
  if (sinMovimiento()) return;
  hoja.classList.add("entra");
  setTimeout(() => hoja.classList.remove("entra"), 200);
}

function abrirCuaderno() {
  sonidoTapa();
  tapa.hidden = true;
  abiertoEl.hidden = false;
  pintarPagina();
  entrarHoja();
  if (!btnSig.disabled) btnSig.focus({ preventScroll: true });
}

function cerrarCuaderno() {
  sonidoTapa();
  abiertoEl.hidden = true;
  tapa.hidden = false;
  tapa.focus({ preventScroll: true });
}

function cambiarPagina(delta) {
  const lista = listaPaginas();
  const nueva = pagina + delta;
  if (girando || nueva < 0 || nueva >= lista.length) return;

  sonidoPagina();

  const mostrarNueva = () => {
    pagina = nueva;
    pintarPagina();
    if (hoja.getBoundingClientRect().top < 0) {
      hoja.scrollIntoView({ block: "start", behavior: sinMovimiento() ? "auto" : "smooth" });
    }
  };

  if (sinMovimiento()) {
    mostrarNueva();
    return;
  }

  girando = true;
  const clase = delta > 0 ? "sale-sig" : "sale-ant";
  hoja.classList.add(clase);
  setTimeout(() => {
    mostrarNueva();
    hoja.classList.remove(clase);
    entrarHoja();
    girando = false;
  }, 220);
}

function prepararDiario() {
  pagina = 0;
  girando = false;
  abiertoEl.hidden = true;
  tapa.hidden = false;
}

tapa.addEventListener("click", abrirCuaderno);
btnCerrar.addEventListener("click", cerrarCuaderno);
btnAnt.addEventListener("click", () => cambiarPagina(-1));
btnSig.addEventListener("click", () => cambiarPagina(1));

document.addEventListener("keydown", (ev) => {
  if (contenido.hidden || abiertoEl.hidden) return;
  if (ev.key === "ArrowRight") cambiarPagina(1);
  else if (ev.key === "ArrowLeft") cambiarPagina(-1);
});

if (haySesion()) abrir();
