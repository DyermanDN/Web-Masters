const LEADS_SHEET = 'Leads';
const HEADERS = [
  'Fecha de registro', 'Nombres', 'Apellidos', 'Correo', 'País', 'Teléfono',
  'Área', 'Programa', 'País de destino', 'Token de acceso', 'Estado'
];

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const payload = JSON.parse((e.postData && e.postData.contents) || '{}');
    if (payload.action === 'verifyAccess') {
      return verifyAccess_(payload);
    }
    if (payload.action !== 'register') {
      return json_({ ok: false, code: 'INVALID_ACTION', message: 'Acción no válida.' });
    }

    const lead = payload.lead || {};
    const program = payload.program || {};
    const email = normalizeEmail_(lead.correo);
    if (!isValidEmail_(email)) {
      return json_({ ok: false, code: 'INVALID_EMAIL', message: 'Ingresa un correo electrónico válido.' });
    }
    if (!String(lead.nombres || '').trim() || !String(lead.apellidos || '').trim()) {
      return json_({ ok: false, code: 'INVALID_DATA', message: 'Completa tus nombres y apellidos.' });
    }

    lock.waitLock(10000);
    const sheet = getLeadsSheet_();
    const lastRow = sheet.getLastRow();
    if (lastRow > 1) {
      const emails = sheet.getRange(2, 4, lastRow - 1, 1).getDisplayValues();
      const exists = emails.some(function(row) { return normalizeEmail_(row[0]) === email; });
      if (exists) {
        return json_({
          ok: false,
          code: 'EMAIL_EXISTS',
          message: 'Este correo ya participó en la evaluación. Usa un correo diferente si necesitas registrar a otra persona.'
        });
      }
    }

    const accessToken = Utilities.getUuid();
    sheet.appendRow([
      new Date(), clean_(lead.nombres), clean_(lead.apellidos), email,
      clean_(lead.pais), clean_(lead.telefono), clean_(program.areaId),
      clean_(program.areaLabel), clean_(program.countryLabel), accessToken, 'REGISTRADO'
    ]);
    SpreadsheetApp.flush();
    return json_({ ok: true, accessToken: accessToken });
  } catch (error) {
    return json_({ ok: false, code: 'SERVER_ERROR', message: 'No pudimos registrar tus datos. Inténtalo nuevamente.' });
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
}

function verifyAccess_(payload) {
  const email = normalizeEmail_(payload.email);
  const token = String(payload.accessToken || '').trim();
  if (!email || !token) return json_({ ok: false, code: 'ACCESS_DENIED', message: 'Acceso no autorizado.' });
  const sheet = getLeadsSheet_();
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return json_({ ok: false, code: 'ACCESS_DENIED', message: 'Acceso no autorizado.' });
  const rows = sheet.getRange(2, 4, lastRow - 1, 7).getDisplayValues();
  const allowed = rows.some(function(row) {
    return normalizeEmail_(row[0]) === email && String(row[6]).trim() === token;
  });
  return allowed
    ? json_({ ok: true })
    : json_({ ok: false, code: 'ACCESS_DENIED', message: 'No encontramos una autorización válida para este examen.' });
}

function getLeadsSheet_() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = spreadsheet.getSheetByName(LEADS_SHEET);
  if (!sheet) sheet = spreadsheet.insertSheet(LEADS_SHEET);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold').setBackground('#0CC2CC').setFontColor('#ffffff');
    sheet.getRange('A:A').setNumberFormat('yyyy-mm-dd hh:mm:ss');
  }
  return sheet;
}

function normalizeEmail_(value) {
  return String(value || '').trim().toLowerCase();
}

function isValidEmail_(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 254;
}

function clean_(value) {
  const text = String(value || '').trim();
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}

function json_(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}
