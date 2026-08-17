(function () {
  document.querySelectorAll('#password, #confirm-password').forEach(input => {
    if (input.closest('.password-control')) return;
    const wrap = document.createElement('div');
    wrap.className = 'password-control';
    input.parentNode.insertBefore(wrap, input);
    wrap.append(input);
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'password-toggle';
    toggle.textContent = 'Ver';
    toggle.setAttribute('aria-label', 'Mostrar contrase\u00f1a');
    toggle.addEventListener('click', () => {
      const visible = input.type === 'text';
      input.type = visible ? 'password' : 'text';
      toggle.textContent = visible ? 'Ver' : 'Ocultar';
      toggle.setAttribute('aria-label', visible ? 'Mostrar contrase\u00f1a' : 'Ocultar contrase\u00f1a');
    });
    wrap.append(toggle);
  });

  const password = document.getElementById('password');
  const field = document.getElementById('password-field');
  if (!password || !field) return;
  const strength = document.createElement('div');
  strength.className = 'password-strength';
  strength.hidden = true;
  strength.innerHTML = '<i></i><span>8 caracteres, una may\u00fascula y un n\u00famero.</span>';
  field.append(strength);

  function updateStrength() {
    const signup = document.getElementById('signup-tab')?.getAttribute('aria-selected') === 'true';
    strength.hidden = !signup;
    const value = password.value;
    const score = [value.length >= 8, /[A-Z\u00c1\u00c9\u00cd\u00d3\u00da\u00d1]/.test(value), /[0-9]/.test(value)].filter(Boolean).length;
    strength.dataset.score = String(score);
    strength.querySelector('span').textContent = score === 3
      ? 'Contrase\u00f1a segura.'
      : '8 caracteres, una may\u00fascula y un n\u00famero.';
  }
  password.addEventListener('input', updateStrength);
  document.querySelectorAll('.tab').forEach(tab => tab.addEventListener('click', () => setTimeout(updateStrength, 0)));
  updateStrength();
})();
