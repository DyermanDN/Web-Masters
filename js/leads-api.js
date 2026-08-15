/**
 * Registro central de postulantes.
 * Google Sheets es la fuente de verdad para evitar correos duplicados.
 */
const LeadsAPI = (() => {
  const endpoint = () => String(window.OISO_LEADS_ENDPOINT || '').trim();

  async function request(payload) {
    if (!endpoint()) {
      const error = new Error('El registro de postulantes aún no está conectado. Inténtalo nuevamente más tarde.');
      error.code = 'NOT_CONFIGURED';
      throw error;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    try {
      const response = await fetch(endpoint(), {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload),
        signal: controller.signal,
        redirect: 'follow'
      });
      if (!response.ok) throw new Error('No pudimos validar tu registro.');
      const result = await response.json();
      if (!result.ok) {
        const error = new Error(result.message || 'No pudimos completar el registro.');
        error.code = result.code || 'REGISTER_ERROR';
        throw error;
      }
      return result;
    } catch (error) {
      if (error.name === 'AbortError') {
        const timeoutError = new Error('La validación está tardando demasiado. Revisa tu conexión e inténtalo otra vez.');
        timeoutError.code = 'TIMEOUT';
        throw timeoutError;
      }
      throw error;
    } finally {
      clearTimeout(timeout);
    }
  }

  return {
    register(lead, program) {
      return request({ action: 'register', lead, program });
    },
    verifyAccess(email, accessToken) {
      return request({ action: 'verifyAccess', email, accessToken });
    }
  };
})();
