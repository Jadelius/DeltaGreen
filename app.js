// ============================================================
//  CONFIGURACIÓN: cambia aquí la contraseña de la web
// ============================================================
const CLAVE = "cambiame";
// ============================================================

const puerta = document.getElementById("puerta");
const contenido = document.getElementById("contenido");
const form = document.getElementById("form-clave");
const inputClave = document.getElementById("clave");
const error = document.getElementById("error");
const btnPista = document.getElementById("btn-pista");
const panelConversacion = document.getElementById("conversacion");
const contEntradas = document.getElementById("entradas");

function abrir() {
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
  if (inputClave.value === CLAVE) {
    guardarSesion();
    abrir();
  } else {
    error.hidden = false;
    inputClave.select();
  }
});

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

function pintarDiario() {
  contEntradas.textContent = "";
  const entradas = Array.isArray(window.DIARIO) ? window.DIARIO : [];

  if (!entradas.length) {
    const vacio = document.createElement("p");
    vacio.className = "vacio";
    vacio.textContent = "Todavía no hay entradas. Añádelas en data/diario.js.";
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
