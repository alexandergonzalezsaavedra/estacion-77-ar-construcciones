/**
 * Estación 77 – Oficinas / Comercial interest leads -> Google Sheet.
 *
 * Setup (once):
 * 1. Create a Google Sheet (e.g. "Leads Estación 77 Oficinas y Comercial").
 * 2. In the Sheet: Extensions > Apps Script. Paste this whole file, save.
 * 3. Deploy > New deployment > type "Web app":
 *      Execute as: Me
 *      Who has access: Anyone
 *    Authorize when asked and copy the Web app URL (ends in /exec).
 * 4. Paste that URL in js/interest-form.js -> SHEET_URL.
 *
 * Each lead goes to the tab named after the project ("Oficinas" or
 * "Comercial"); the tab and its header row are created on the first lead.
 * After editing this script, use Deploy > Manage deployments > Edit >
 * Version: New version, so the same URL keeps working.
 */

var COLUMNAS = [
  "Fecha",
  "Nombre",
  "Correo",
  "Teléfono",
  "Me interesa para",
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "Página",
];
var PESTANAS = ["Oficinas", "Comercial"];
var REGEX_CORREO = /^[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9.-]{1,185}\.[A-Za-z]{2,}$/;
var REGEX_TELEFONO = /^[0-9]{10}$/;

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var datos = JSON.parse(e.postData.contents);
    var pestana = PESTANAS.indexOf(datos.interes) >= 0 ? datos.interes : null;
    var correo = texto(datos.correo, 254);
    var telefono = texto(datos.telefono, 10);
    if (!pestana || !REGEX_CORREO.test(correo) || !REGEX_TELEFONO.test(telefono)) {
      return respuesta({ ok: false, error: "datos inválidos" });
    }

    lock.waitLock(10000);
    var libro = SpreadsheetApp.getActiveSpreadsheet();
    var hoja = libro.getSheetByName(pestana);
    if (!hoja) {
      hoja = libro.insertSheet(pestana);
      hoja.appendRow(COLUMNAS);
      hoja.setFrozenRows(1);
      hoja.getRange(1, 1, 1, COLUMNAS.length).setFontWeight("bold");
    }

    hoja.appendRow([
      new Date(),
      celda(datos.nombre, 80),
      celda(correo, 254),
      celda(telefono, 10),
      celda(datos.proposito, 40),
      celda(datos.utm_source, 100),
      celda(datos.utm_medium, 100),
      celda(datos.utm_campaign, 100),
      celda(datos.pagina, 100),
    ]);
    return respuesta({ ok: true });
  } catch (error) {
    return respuesta({ ok: false, error: String(error) });
  } finally {
    lock.releaseLock();
  }
}

function texto(valor, max) {
  return String(valor == null ? "" : valor).trim().slice(0, max);
}

// Values starting with = + - @ would be run as formulas: keep them as text
function celda(valor, max) {
  var v = texto(valor, max);
  return /^[=+\-@]/.test(v) ? "'" + v : v;
}

function respuesta(objeto) {
  return ContentService.createTextOutput(JSON.stringify(objeto)).setMimeType(
    ContentService.MimeType.JSON
  );
}
