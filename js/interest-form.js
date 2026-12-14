// Interest registration for Oficinas / Comercial (oficinas.html, comercial.html).
// These leads do not go to Sinco: they are appended to a Google Sheet through
// a Google Apps Script web app (see docs/google-sheets-leads.gs for the setup).
// The form says which project it is: <form data-interes="Oficinas">
(function () {
  const form = document.querySelector("[data-interest-form]");
  if (!form) return;

  // URL of the deployed Apps Script web app (ends in /exec)
  const SHEET_URL = "";

  // How the thank-you message names each project
  const QUE = { Oficinas: "las oficinas", Comercial: "los locales comerciales" };

  const nombre = form.querySelector("#nombre");
  const correo = form.querySelector("#email");
  const telefono = form.querySelector("#telefono");
  const proposito = form.querySelector("#proposito");
  const trampa = form.querySelector("#empresa_web"); // honeypot, hidden from people
  const boton = form.querySelector(".intro__submit");

  const regexNombre = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ' .-]{3,80}$/;
  const regexCorreo = /^[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9.-]{1,185}\.[A-Za-z]{2,}$/;
  const regexTelefono = /^[0-9]{10}$/;
  const regexUtm = /^[A-Za-z0-9 _.+-]{1,100}$/;

  const opcionesProposito = Array.from(proposito.options).map((o) => o.value).filter(Boolean);

  const limpiarTexto = (valor) =>
    String(valor || "")
      .replace(/<[^>]*>/g, "")
      .replace(/[\u0000-\u001F\u007F<>"'`{}\\;=]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  const limpiarUtm = (valor) => {
    const limpio = limpiarTexto(valor);
    return regexUtm.test(limpio) ? limpio : "";
  };

  const query = new URLSearchParams(location.search);

  const estado = document.createElement("p");
  estado.className = "intro__form-status";
  estado.setAttribute("role", "alert");
  estado.hidden = true;
  boton.insertAdjacentElement("afterend", estado);
  const textoBoton = boton.textContent.trim();

  function mostrarEstado(texto) {
    estado.textContent = texto;
    estado.hidden = !texto;
  }

  function validarCampo(campo, ok, mensaje) {
    campo.setCustomValidity(ok ? "" : mensaje);
  }
  function validarNombre() {
    const v = nombre.value.replace(/\s+/g, " ").trim();
    validarCampo(nombre, v === "" || regexNombre.test(v), "El nombre solo puede contener letras y espacios (mínimo 3).");
  }
  function validarCorreo() {
    const v = correo.value.trim();
    validarCampo(correo, v === "" || (v.length <= 254 && regexCorreo.test(v)), "Ingresa un correo válido.");
  }
  function validarTelefono() {
    const v = telefono.value.trim();
    validarCampo(telefono, v === "" || regexTelefono.test(v), "El teléfono debe tener 10 dígitos, solo números.");
  }
  nombre.addEventListener("input", validarNombre);
  correo.addEventListener("input", validarCorreo);
  telefono.addEventListener("input", () => {
    const soloDigitos = telefono.value.replace(/\D/g, "").slice(0, 10);
    if (soloDigitos !== telefono.value) telefono.value = soloDigitos;
    validarTelefono();
  });

  // Replaces the form fields with the thank-you message
  function mostrarGracias(primerNombre) {
    const fieldset = form.querySelector(".intro__fieldset");
    fieldset.innerHTML = "";
    const titulo = document.createElement("p");
    titulo.className = "interest-form__done-title";
    titulo.textContent = "¡Gracias" + (primerNombre ? ", " + primerNombre : "") + "!";
    const texto = document.createElement("p");
    texto.className = "interest-form__done-text";
    texto.textContent =
      "Recibimos tu registro. Te contactaremos apenas tengamos más información de " +
      (QUE[form.dataset.interes] || "este proyecto") +
      " en Estación 77.";
    fieldset.append(titulo, texto);
  }

  let enviando = false;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (enviando) return;

    validarNombre();
    validarCorreo();
    validarTelefono();
    if (!form.reportValidity()) return;

    const valorNombre = limpiarTexto(nombre.value);
    const valorProposito = opcionesProposito.includes(proposito.value) ? proposito.value : "";
    if (!valorProposito) {
      mostrarEstado("Revisa las opciones seleccionadas e intenta de nuevo.");
      return;
    }
    const primerNombre = valorNombre.split(" ")[0];

    // Bots fill every field: pretend it worked and send nothing
    if (trampa && trampa.value) {
      mostrarGracias(primerNombre);
      return;
    }
    if (!SHEET_URL) {
      console.log("interest-form: falta configurar SHEET_URL");
      mostrarEstado("No fue posible enviar el formulario, intenta de nuevo.");
      return;
    }

    enviando = true;
    boton.disabled = true;
    boton.textContent = "Enviando…";
    mostrarEstado("");

    try {
      // text/plain + no-cors: a "simple" request Apps Script accepts without
      // a CORS preflight. The response is opaque, so a network error is the
      // only failure we can see.
      await fetch(SHEET_URL, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          interes: form.dataset.interes,
          nombre: valorNombre,
          correo: correo.value.trim().toLowerCase(),
          telefono: telefono.value.trim(),
          proposito: valorProposito,
          utm_source: limpiarUtm(query.get("utm_source")),
          utm_medium: limpiarUtm(query.get("utm_medium")),
          utm_campaign: limpiarUtm(query.get("utm_campaign")),
          pagina: location.pathname,
        }),
      });
      mostrarGracias(primerNombre);
    } catch (error) {
      console.log(error);
      mostrarEstado("No fue posible enviar el formulario, intenta de nuevo.");
      boton.disabled = false;
      boton.textContent = textoBoton;
      enviando = false;
    }
  });
})();
