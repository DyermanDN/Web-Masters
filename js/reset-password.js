const form=document.getElementById('reset-form');
const password=document.getElementById('password');
const confirmPassword=document.getElementById('confirm-password');
const button=document.getElementById('save-button');
const message=document.getElementById('message');

function showMessage(text,type){
  message.textContent=text;
  message.className='message '+type+' show';
}

form.addEventListener('submit',async event=>{
  event.preventDefault();
  if(password.value.length<8){
    showMessage('La contraseña debe tener al menos 8 caracteres.','error');
    return;
  }
  if(password.value!==confirmPassword.value){
    showMessage('Las contraseñas no coinciden.','error');
    return;
  }
  button.disabled=true;
  try{
    const session=await SupabaseAPI.getSession();
    if(!session)throw new Error('Este enlace ya venció. Solicita uno nuevo desde el ingreso.');
    await SupabaseAPI.updatePassword(password.value);
    showMessage('Contraseña guardada. Entrando a tu dashboard…','ok');
    setTimeout(()=>{location.href='dashboard.html'},900);
  }catch(error){
    showMessage(error.message||'No pudimos guardar la contraseña.','error');
    button.disabled=false;
  }
});

SupabaseAPI.getSession().then(session=>{
  if(!session)showMessage('Abre esta página desde el enlace que enviamos a tu correo.','error');
}).catch(()=>showMessage('No pudimos validar el enlace.','error'));