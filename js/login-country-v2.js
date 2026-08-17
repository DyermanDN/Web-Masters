(function () {
  const country = document.getElementById('country');
  const phone = document.getElementById('phone');
  const flag = document.getElementById('country-flag');
  const help = document.getElementById('phone-help');
  const consent = document.getElementById('contact-consent');
  if (!country || !phone) return;

  function selectedOption() {
    return country.options[country.selectedIndex] || null;
  }

  function digits(value) {
    return String(value || '').replace(/\D/g, '');
  }

  function formatLocal(value) {
    return value.replace(/(\d{3})(?=\d)/g, '$1 ').trim();
  }

  function applyCountry(preserveNumber) {
    const option = selectedOption();
    const nextDial = option?.dataset.dial || '';
    const nextFlag = option?.dataset.flag || '\ud83c\udf0e';
    const previousDial = country.dataset.dial || '';
    let currentDigits = digits(phone.value);
    const previousDigits = digits(previousDial);

    if (preserveNumber && previousDigits && currentDigits.startsWith(previousDigits)) {
      currentDigits = currentDigits.slice(previousDigits.length);
    } else if (!preserveNumber) {
      currentDigits = '';
    }

    country.dataset.dial = nextDial;
    if (flag) flag.textContent = nextFlag;
    phone.disabled = !nextDial;
    phone.placeholder = nextDial ? 'Ej. 999 999 999' : 'Primero selecciona tu pa\u00eds';
    phone.value = nextDial ? `${nextDial}${currentDigits ? ` ${formatLocal(currentDigits)}` : ' '}` : '';
    if (help) help.textContent = nextDial
      ? `Usaremos ${nextDial} como prefijo internacional.`
      : 'Selecciona tu pa\u00eds para completar el prefijo autom\u00e1ticamente.';
  }

  country.addEventListener('change', () => {
    applyCountry(true);
    if (!phone.disabled) phone.focus();
  });

  phone.addEventListener('input', () => {
    const dial = country.dataset.dial || '';
    if (!dial) return;
    const dialDigits = digits(dial);
    let valueDigits = digits(phone.value);
    if (valueDigits.startsWith(dialDigits)) valueDigits = valueDigits.slice(dialDigits.length);
    phone.value = `${dial}${valueDigits ? ` ${formatLocal(valueDigits.slice(0, 15 - dialDigits.length))}` : ' '}`;
  });

  window.signupContactIsValid = function () {
    const option = selectedOption();
    const dial = option?.dataset.dial || '';
    if (!country.value || !dial) {
      showMessage('Selecciona tu pa\u00eds de residencia.','error');
      country.focus();
      return false;
    }

    const allDigits = digits(phone.value);
    const dialDigits = digits(dial);
    const localDigits = allDigits.startsWith(dialDigits) ? allDigits.slice(dialDigits.length) : '';
    if (localDigits.length < 6 || allDigits.length > 15) {
      showMessage('Escribe un n\u00famero de WhatsApp v\u00e1lido. El prefijo del pa\u00eds ya est\u00e1 incluido.','error');
      phone.focus();
      return false;
    }

    phone.value = `${dial} ${formatLocal(localDigits)}`;
    if (!consent?.checked) {
      showMessage('Confirma el uso de tus datos para gestionar tu postulaci\u00f3n.','error');
      consent?.focus();
      return false;
    }
    return true;
  };

  applyCountry(false);
})();
