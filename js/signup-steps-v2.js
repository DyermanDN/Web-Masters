(function () {
  let step = 1;
  let method = 'password';
  const emailField = emailInput.closest('.field');
  const back = document.createElement('button');
  back.type = 'button';
  back.className = 'signup-back alternative';
  back.textContent = '\u2190 Volver a los datos de la cuenta';
  back.hidden = true;
  submitButton.insertAdjacentElement('afterend', back);

  function paint() {
    const signup = mode === 'signup';
    if (!signup) {
      step = 1;
      method = 'password';
      back.hidden = true;
      return;
    }
    const contact = step === 2;
    identityFields.hidden = contact || method === 'google';
    contactFields.hidden = !contact;
    consentWrap.hidden = !contact;
    emailField.hidden = contact;
    passwordField.hidden = contact || method === 'google';
    confirmField.hidden = contact || method === 'google';
    socialArea.hidden = contact;
    back.hidden = !contact;
    signupProgress.querySelectorAll('span').forEach((item, index) => item.classList.toggle('active', index < step));
    title.textContent = contact ? 'Completa tus datos de contacto' : 'Crea tu cuenta';
    copy.textContent = contact
      ? 'Selecciona tu pa\u00eds y agregaremos autom\u00e1ticamente el prefijo de WhatsApp.'
      : 'Usa Google o crea una contrase\u00f1a para guardar tu evaluaci\u00f3n y cada avance.';
    submitButton.textContent = contact
      ? (method === 'google' ? 'Continuar con Google \u2192' : 'Crear cuenta y continuar \u2192')
      : 'Continuar \u2192';
  }

  function validAccount() {
    const firstName = firstNameInput.value.trim();
    const lastName = lastNameInput.value.trim();
    const password = passwordInput.value;
    if (firstName.length < 2 || lastName.length < 2) {
      showMessage('Completa tus nombres y apellidos.','error');
      (firstName.length < 2 ? firstNameInput : lastNameInput).focus();
      return false;
    }
    if (!emailInput.validity.valid) {
      showMessage('Ingresa un correo electr\u00f3nico v\u00e1lido.','error');
      emailInput.focus();
      return false;
    }
    if (password.length < 8 || !/[A-Z\u00c1\u00c9\u00cd\u00d3\u00da\u00d1]/.test(password) || !/[0-9]/.test(password)) {
      showMessage('Crea una contrase\u00f1a de 8 caracteres como m\u00ednimo, con una may\u00fascula y un n\u00famero.','error');
      passwordInput.focus();
      return false;
    }
    if (password !== confirmInput.value) {
      showMessage('Las contrase\u00f1as no coinciden.','error');
      confirmInput.focus();
      return false;
    }
    return true;
  }

  authForm.addEventListener('submit', async event => {
    if (mode !== 'signup') return;
    if (step === 1) {
      event.preventDefault();
      event.stopImmediatePropagation();
      clearMessage();
      if (!validAccount()) return;
      step = 2;
      paint();
      countryInput.focus();
      return;
    }
    if (method === 'google') {
      event.preventDefault();
      event.stopImmediatePropagation();
      clearMessage();
      if (!signupContactIsValid()) return;
      setBusy(true);
      try {
        sessionStorage.setItem('oiso_pending_signup_contact', JSON.stringify({
          country: countryInput.value,
          phone: phoneInput.value.trim()
        }));
        await SupabaseAPI.signInWithGoogle();
      } catch (error) {
        sessionStorage.removeItem('oiso_pending_signup_contact');
        showMessage(error.message, 'error');
        setBusy(false);
      }
    }
  }, true);

  googleButton.addEventListener('click', event => {
    if (mode !== 'signup' || step !== 1) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    method = 'google';
    step = 2;
    clearMessage();
    paint();
    countryInput.focus();
  }, true);

  back.addEventListener('click', () => {
    step = 1;
    method = 'password';
    clearMessage();
    paint();
  });
  tabs.forEach(tab => tab.addEventListener('click', () => setTimeout(paint, 0)));
  paint();
})();
