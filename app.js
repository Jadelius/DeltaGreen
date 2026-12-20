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
  pintarConversacion();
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

/* ---------- Pista de audio ---------- */

btnPista.addEventListener("click", () => {
  const abierto = btnPista.getAttribute("aria-expanded") === "true";
  btnPista.setAttribute("aria-expanded", String(!abierto));
  panelConversacion.hidden = abierto;
});

function pintarConversacion() {
  panelConversacion.textContent = "";
  const lineas = Array.isArray(window.CONVERSACION) ? window.CONVERSACION : [];
  const primero = lineas.length ? lineas[0].quien : null;

  lineas.forEach((l) => {
    const div = document.createElement("div");
    div.className = "linea" + (l.quien !== primero ? " derecha" : "");
    const quien = document.createElement("span");
    quien.className = "quien";
    quien.textContent = l.quien;
    const texto = document.createElement("span");
    texto.className = "texto";
    texto.textContent = l.texto;
    div.append(quien, texto);
    panelConversacion.appendChild(div);
  });
}

/* ---------- Diario (cuadernillo) ---------- */

const tapa = document.getElementById("tapa");
const abiertoEl = document.getElementById("abierto");
const hoja = document.getElementById("hoja");
const btnAnt = document.getElementById("btn-ant");
const btnSig = document.getElementById("btn-sig");
const btnCerrar = document.getElementById("btn-cerrar");
const indicador = document.getElementById("indicador");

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
    indicador.textContent = "";
    btnAnt.disabled = true;
    btnSig.disabled = true;
    return;
  }

  const e = lista[pagina];
  const art = document.createElement("article");
  art.className = "entrada";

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

  indicador.textContent = (pagina + 1) + " / " + lista.length;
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
