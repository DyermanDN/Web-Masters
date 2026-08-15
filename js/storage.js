/**
 * Storage — OISO Becas
 * Abstracción sobre localStorage para manejar estado de la app
 */

const KEYS = {
  LEAD:        'oiso_lead',
  ANSWERS:     'oiso_answers',
  START_TIME:  'oiso_start_time',
  USERS:       'oiso_users',
  TOTAL_USERS: 'oiso_total_users',
  VIOLATIONS:  'oiso_violations',
  RESULT:      'oiso_last_result',
  PROGRAM:     'oiso_program'       // área + país elegidos
};

const Storage = {

  /* ── Lead (datos del postulante) ─────────────────────────── */
  saveLead(data) {
    localStorage.setItem(KEYS.LEAD, JSON.stringify(data));
  },

  getLead() {
    try {
      return JSON.parse(localStorage.getItem(KEYS.LEAD)) || null;
    } catch { return null; }
  },

  clearLead() {
    localStorage.removeItem(KEYS.LEAD);
  },

  /* ── Respuestas del examen ───────────────────────────────── */
  saveAnswers(answers) {
    localStorage.setItem(KEYS.ANSWERS, JSON.stringify(answers));
  },

  getAnswers() {
    try {
      return JSON.parse(localStorage.getItem(KEYS.ANSWERS)) || {};
    } catch { return {}; }
  },

  clearAnswers() {
    localStorage.removeItem(KEYS.ANSWERS);
    localStorage.removeItem(KEYS.START_TIME);
    localStorage.removeItem(KEYS.VIOLATIONS);
  },

  /* ── Tiempo de inicio ────────────────────────────────────── */
  saveStartTime(ts) {
    localStorage.setItem(KEYS.START_TIME, ts.toString());
  },

  getStartTime() {
    const v = localStorage.getItem(KEYS.START_TIME);
    return v ? parseInt(v, 10) : null;
  },

  /* ── Infracciones (cambios de pestaña/ventana) ───────────── */
  saveViolations(count) {
    localStorage.setItem(KEYS.VIOLATIONS, count.toString());
  },

  getViolations() {
    return parseInt(localStorage.getItem(KEYS.VIOLATIONS) || '0', 10);
  },

  incrementViolations() {
    const v = this.getViolations() + 1;
    this.saveViolations(v);
    return v;
  },

  /* ── Registro de usuarios completados ────────────────────── */
  saveResult(resultData) {
    // Guarda el resultado del examen actual
    localStorage.setItem(KEYS.RESULT, JSON.stringify(resultData));

    // Agrega al historial global
    const users = this.getAllUsers();
    users.push({ ...resultData, timestamp: new Date().toISOString() });
    localStorage.setItem(KEYS.USERS, JSON.stringify(users));

    // Incrementa contador total
    const total = this.getTotalUsers() + 1;
    localStorage.setItem(KEYS.TOTAL_USERS, total.toString());

    return total; // retorna el número de usuario actual (para verificar sorteo)
  },

  getLastResult() {
    try {
      return JSON.parse(localStorage.getItem(KEYS.RESULT)) || null;
    } catch { return null; }
  },

  getAllUsers() {
    try {
      return JSON.parse(localStorage.getItem(KEYS.USERS)) || [];
    } catch { return []; }
  },

  getTotalUsers() {
    return parseInt(localStorage.getItem(KEYS.TOTAL_USERS) || '0', 10);
  },

  /* ── Limpiar sesión actual (sin borrar historial) ─────────── */
  clearSession() {
    this.clearLead();
    this.clearAnswers();
  },

  /* ── Sorteo: verificar si el usuario #N ganó ─────────────── */
  isLotteryWinner(userNumber) {
    return userNumber > 0 && userNumber % 50 === 0;
  },

  /* ── Programa elegido (área + país de destino) ───────────── */
  saveProgram(data) {
    // data: { areaId, areaLabel, areaIcon, countryCode, countryLabel, countryFlag }
    localStorage.setItem(KEYS.PROGRAM, JSON.stringify(data));
  },

  getProgram() {
    try {
      return JSON.parse(localStorage.getItem(KEYS.PROGRAM)) || null;
    } catch { return null; }
  },

  clearProgram() {
    localStorage.removeItem(KEYS.PROGRAM);
  }
};
