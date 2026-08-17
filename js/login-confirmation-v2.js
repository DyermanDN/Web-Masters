(function () {
  const messageBox = document.getElementById('message');
  const email = document.getElementById('email');
  if (!messageBox || !email) return;

  async function resendConfirmation() {
    const value = email.value.trim().toLowerCase();
    if (!email.validity.valid) {
      showMessage('Escribe el correo de la cuenta que deseas confirmar.','error');
      email.focus();
      return;
    }
    const client = supabase.createClient(window.OISO_SUPABASE_CONFIG.url, window.OISO_SUPABASE_CONFIG.publishableKey);
    const { error } = await client.auth.resend({
      type: 'signup',
      email: value,
      options: { emailRedirectTo: window.location.origin + '/dashboard.html' }
    });
    if (error?.code === 'over_email_send_rate_limit') {
      showMessage('Espera unos minutos antes de solicitar otro correo.','error');
      return;
    }
    if (error) {
      showMessage('No pudimos reenviar la confirmaci\u00f3n. Int\u00e9ntalo nuevamente.','error');
      return;
    }
    showMessage('Correo reenviado. Revisa tu bandeja de entrada y spam.','ok');
  }

  const observer = new MutationObserver(() => {
    const needsConfirmation = messageBox.textContent.includes('confirmar tu correo') || messageBox.textContent.includes('Cuenta creada');
    let button = document.getElementById('resend-confirmation');
    if (!needsConfirmation) {
      button?.remove();
      return;
    }
    if (button) return;
    button = document.createElement('button');
    button.id = 'resend-confirmation';
    button.type = 'button';
    button.className = 'resend-confirmation';
    button.textContent = 'Reenviar correo de confirmaci\u00f3n';
    button.addEventListener('click', resendConfirmation);
    messageBox.insertAdjacentElement('afterend', button);
  });
  observer.observe(messageBox, { childList:true, characterData:true, subtree:true });
})();
