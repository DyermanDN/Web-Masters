const authForm=document.getElementById('auth-form');
const firstNameInput=document.getElementById('first-name');
const lastNameInput=document.getElementById('last-name');
const countryInput=document.getElementById('country');
const phoneInput=document.getElementById('phone');
const emailInput=document.getElementById('email');
const passwordInput=document.getElementById('password');
const confirmInput=document.getElementById('confirm-password');
const codeInput=document.getElementById('code');
const identityFields=document.getElementById('identity-fields');
const contactFields=document.getElementById('contact-fields');
const passwordField=document.getElementById('password-field');
const confirmField=document.getElementById('confirm-field');
const codeField=document.getElementById('code-field');
const title=document.getElementById('form-title');
const copy=document.getElementById('form-copy');
const fineCopy=document.getElementById('fine-copy');
const submitButton=document.getElementById('submit-button');
const alternativeButton=document.getElementById('alternative-button');
const message=document.getElementById('message');
const socialArea=document.getElementById('social-area');
const googleButton=document.getElementById('google-button');
const googleLabel=document.getElementById('google-label');
const googleNote=document.getElementById('google-note');
const signupProgress=document.getElementById('signup-progress');
const consentWrap=document.getElementById('contact-consent-wrap');
const consentInput=document.getElementById('contact-consent');
const tabs=[...document.querySelectorAll('.tab')];

let mode='login';
let codeSent=false;

async function enterPortal(){
  location.href=await SupabaseAPI.isAdmin()?'admin.html':'dashboard.html';
}

function showMessage(text,type){
  message.textContent=text;
  message.className='message '+type+' show';
}

function clearMessage(){
  message.textContent='';
  message.className='message';
}

function setBusy(busy){
  submitButton.disabled=busy;
  googleButton.disabled=busy||googleButton.dataset.available==='false';
  tabs.forEach(tab=>tab.disabled=busy);
}

function renderMode(){
  const isLogin=mode==='login';
  const isSignup=mode==='signup';
  const isCode=mode==='code';

  tabs.forEach(tab=>{
    const active=tab.dataset.mode===mode;
    tab.classList.toggle('active',active);
    tab.setAttribute('aria-selected',String(active));
  });

  socialArea.hidden=isCode;
  identityFields.hidden=!isSignup;
  contactFields.hidden=!isSignup;
  signupProgress.hidden=!isSignup;
  consentWrap.hidden=!isSignup;
  passwordField.hidden=isCode;
  confirmField.hidden=!isSignup;
  codeField.hidden=!(isCode&&codeSent);
  alternativeButton.hidden=isSignup;

  firstNameInput.required=isSignup;
  lastNameInput.required=isSignup;
  countryInput.required=isSignup;
  phoneInput.required=isSignup;
  passwordInput.required=!isCode;
  confirmInput.required=isSignup;
  codeInput.required=isCode&&codeSent;
  emailInput.readOnly=isCode&&codeSent;
  passwordInput.autocomplete=isSignup?'new-password':'current-password';

  if(isLogin){
    title.textContent='Bienvenido nuevamente';
    copy.textContent='Ingresa con tu correo y contraseña para continuar tu postulación.';
    submitButton.textContent='Ingresar →';
    alternativeButton.textContent='¿Olvidaste tu contraseña? Entra con un código';
    googleLabel.textContent='Continuar con Google';
    fineCopy.textContent='El código de recuperación solo funciona si tu cuenta ya fue creada.';
  }else if(isSignup){
    title.textContent='Regístrate para rendir la evaluación';
    copy.textContent='Necesitas una cuenta para proteger tu intento, guardar tu resultado y continuar tu postulación.';
    submitButton.textContent='Registrarme y continuar →';
    googleLabel.textContent='Crear cuenta con Google';
    fineCopy.textContent='Después del registro entrarás al dashboard, donde podrás iniciar la evaluación.';
  }else{
    title.textContent=codeSent?'Escribe el código':'Recupera el acceso';
    copy.textContent=codeSent
      ?'Enviamos un código de acceso al correo de tu cuenta.'
      :'Si olvidaste tu contraseña, solicita un código para entrar a una cuenta existente.';
    submitButton.textContent=codeSent?'Verificar y entrar →':'Enviar código →';
    alternativeButton.textContent=codeSent?'Usar otro correo':'Volver a ingresar con contraseña';
    fineCopy.textContent='Este código no crea cuentas nuevas. Solo recupera el acceso a una cuenta registrada.';
  }
}

function setMode(nextMode){
  mode=nextMode;
  codeSent=false;
  emailInput.readOnly=false;
  codeInput.value='';
  clearMessage();
  renderMode();
}

tabs.forEach(tab=>tab.addEventListener('click',()=>setMode(tab.dataset.mode)));

alternativeButton.addEventListener('click',()=>{
  if(mode!=='code'){
    setMode('code');
  }else if(codeSent){
    codeSent=false;
    emailInput.readOnly=false;
    codeInput.value='';
    clearMessage();
    renderMode();
    emailInput.focus();
  }else{
    setMode('login');
  }
});

function signupContactIsValid(){
  if(!countryInput.value){
    showMessage('Selecciona tu país de residencia.','error');
    countryInput.focus();
    return false;
  }
  if(!/^[0-9+ ()-]{7,30}$/.test(phoneInput.value.trim())){
    showMessage('Ingresa un número de WhatsApp válido e incluye el código de país.','error');
    phoneInput.focus();
    return false;
  }
  if(!consentInput.checked){
    showMessage('Confirma que podemos contactarte sobre el avance de tu postulaci�n.','error');
    consentInput.focus();
    return false;
  }
  return true;
}

googleButton.addEventListener('click',async()=>{
  if(googleButton.dataset.available==='false')return;
  clearMessage();
  if(mode==='signup'&&!signupContactIsValid())return;
  setBusy(true);
  try{
    if(mode==='signup'){
      sessionStorage.setItem('oiso_pending_signup_contact',JSON.stringify({
        country:countryInput.value,
        phone:phoneInput.value.trim()
      }));
    }
    await SupabaseAPI.signInWithGoogle();
  }catch(error){
    sessionStorage.removeItem('oiso_pending_signup_contact');
    showMessage(error.message,'error');
    setBusy(false);
  }
});

authForm.addEventListener('submit',async event=>{
  event.preventDefault();
  clearMessage();

  const email=emailInput.value.trim();
  const password=passwordInput.value;
  const firstName=firstNameInput.value.trim();
  const lastName=lastNameInput.value.trim();
  const country=countryInput.value;
  const phone=phoneInput.value.trim();

  if(!emailInput.validity.valid){
    showMessage('Ingresa un correo electrónico válido.','error');
    emailInput.focus();
    return;
  }

  if(mode==='signup'&&(firstName.length<2||lastName.length<2)){
    showMessage('Completa tus nombres y apellidos.','error');
    (firstName.length<2?firstNameInput:lastNameInput).focus();
    return;
  }

  if(mode==='signup'&&!signupContactIsValid())return;

  if(mode!=='code'&&password.length<8){
    showMessage('La contraseña debe tener al menos 8 caracteres.','error');
    passwordInput.focus();
    return;
  }

  if(mode==='signup'&&password!==confirmInput.value){
    showMessage('Las contraseñas no coinciden.','error');
    confirmInput.focus();
    return;
  }

  if(mode==='code'&&codeSent&&!/^[0-9]{6,10}$/.test(codeInput.value.trim())){
    showMessage('Escribe el código completo que recibiste por correo.','error');
    codeInput.focus();
    return;
  }

  setBusy(true);
  try{
    if(mode==='login'){
      await SupabaseAPI.signInWithPassword(email,password);
      await enterPortal();
      return;
    }

    if(mode==='signup'){
      const data=await SupabaseAPI.signUpWithPassword(email,password,{firstName,lastName,country,phone});
      if(data.session){
        location.href='dashboard.html';
      }else{
        showMessage('Cuenta creada. Revisa tu correo y confirma tu dirección para poder ingresar.','ok');
      }
      return;
    }

    if(!codeSent){
      await SupabaseAPI.sendEmailCode(email);
      codeSent=true;
      renderMode();
      showMessage('Código enviado. Revisa tu correo e ingrésalo aquí.','ok');
      codeInput.focus();
    }else{
      await SupabaseAPI.verifyEmailCode(email,codeInput.value);
      await enterPortal();
    }
  }catch(error){
    showMessage(error.message||'No pudimos completar el acceso. Inténtalo nuevamente.','error');
  }finally{
    setBusy(false);
  }
});

async function initLogin(){
  try{
    const session=await SupabaseAPI.getSession();
    if(session){
      const pendingContact=sessionStorage.getItem('oiso_pending_signup_contact');
      if(pendingContact){
        const contact=JSON.parse(pendingContact);
        await SupabaseAPI.completeSignupContact(contact.country,contact.phone);
        sessionStorage.removeItem('oiso_pending_signup_contact');
        await enterPortal();
        return;
      }
      // Sesion activa — mostrar aviso con boton de cerrar sesion
      const email=session.user&&session.user.email?session.user.email:'';
      showMessage('Sesion activa: '+email+'. <a href="dashboard.html" style="font-weight:600;text-decoration:underline">Ir al portal</a>','ok');
      const logoutBtn=document.createElement('button');
      logoutBtn.textContent='Cerrar sesion y entrar con otra cuenta';
      logoutBtn.className='submit';
      logoutBtn.style.cssText='margin-top:12px;background:#64748b;width:100%';
      logoutBtn.addEventListener('click',async()=>{
        logoutBtn.disabled=true;
        logoutBtn.textContent='Cerrando...';
        await SupabaseAPI.signOut();
        location.reload();
      });
      message.after(logoutBtn);
      return;
    }
    const providers=await SupabaseAPI.getAuthProviders();
    if(providers.google===false){
      googleButton.dataset.available='false';
      googleButton.disabled=true;
      googleNote.classList.add('show');
    }
  }catch{
    showMessage('No pudimos conectar con el sistema de acceso. Recarga la pagina.','error');
  }
}

if(new URLSearchParams(location.search).get('mode')==='signup')mode='signup';
renderMode();
initLogin();
