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

function sonidoError() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === "suspended") audioCtx.resume();
    const t = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(170, t);
    osc.frequency.exponentialRampToValueAtTime(90, t + 0.35);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(t);
    osc.stop(t + 0.42);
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
  pintarDiario();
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

/* ---------- Diario ---------- */

function pintarDiario() {
  contEntradas.textContent = "";
  const entradas = Array.isArray(window.DIARIO) ? window.DIARIO : [];

  if (!entradas.length) {
    const vacio = document.createElement("p");
    vacio.className = "vacio";
    vacio.textContent = "Todavía no hay entradas. Añádelas en diario.js.";
    contEntradas.appendChild(vacio);
    return;
  }

  entradas.forEach((e) => {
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
  });
}

if (haySesion()) abrir();
