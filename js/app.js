import { API_BASE, authToken, captureTokenFromHash, forgetSession, hasToken, logout, refreshToken, startLogin } from './auth.js?v=0.2.2';
captureTokenFromHash();
/* SCaD NEWS v0.2.2 · instalación PWA; reproducción delegada al monitor TVD. */
(function(){
  'use strict';
  var button=document.getElementById('install'),dialog=document.getElementById('installDialog'),pending=null;
  var standalone=matchMedia('(display-mode: standalone)');
  function refresh(){button.hidden=standalone.matches||navigator.standalone===true;}
  window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();pending=e;refresh();});
  window.addEventListener('appinstalled',function(){pending=null;refresh();});
  if(standalone.addEventListener)standalone.addEventListener('change',refresh);
  button.addEventListener('click',async function(){
    if(!pending){dialog.showModal();return;}
    var p=pending;pending=null;button.disabled=true;
    try{await p.prompt();await p.userChoice;}catch(e){dialog.showModal();}finally{button.disabled=false;refresh();}
  });
  document.getElementById('closeInstall').onclick=function(){dialog.close();};
  refresh();
  var menu=document.getElementById('publicMenu'),publicDialogs=['contacto','privacidad','condiciones','aportaciones'];
  function showPublic(id){
    if(publicDialogs.indexOf(id)<0)return;
    if(id==='aportaciones'&&!document.body.classList.contains('session-active')){document.getElementById('reportMenu').open=true;menu.open=false;history.replaceState(null,'',location.pathname+location.search);return;}
    document.getElementById('reportMenu').open=false;
    menu.open=false;
    publicDialogs.forEach(function(key){var d=document.getElementById(key);if(d.open&&key!==id)d.close();});
    var target=document.getElementById(id);
    if(id==='contacto'){document.getElementById('editorialConsent').checked=false;document.getElementById('sendMaterial').disabled=true;}
    if(!target.open)target.showModal();
    target.scrollTop=0;
  }
  menu.querySelector('[data-dialog="contacto"]').addEventListener('click',function(){showPublic('contacto');});
  document.addEventListener('click',function(e){
    if(menu.open&&!menu.contains(e.target))menu.open=false;
    var link=e.target.closest('a[href^="#"]');
    if(link&&publicDialogs.includes(link.hash.substring(1))){
      e.preventDefault();
      if(location.hash===link.hash)showPublic(link.hash.substring(1));else location.hash=link.hash;
    }
  });
  function openHash(){var id=location.hash.slice(1);if(publicDialogs.includes(id))showPublic(id);}
  window.addEventListener('hashchange',openHash);
  publicDialogs.forEach(function(id){
    var d=document.getElementById(id);
    d.querySelector('.close-dialog').addEventListener('click',function(){d.close();});
    d.addEventListener('close',function(){if(location.hash==='#'+id)history.replaceState(null,'',location.pathname+location.search);});
  });
  var consent=document.getElementById('editorialConsent'),send=document.getElementById('sendMaterial');
  consent.addEventListener('change',function(){send.disabled=!consent.checked;});
  send.addEventListener('click',function(){
    if(!consent.checked)return;
    var subject='SCaD NEWS · Envío de información';
    var body='Confirmo que he leído la Política de privacidad y acepto las Condiciones de servicio de SCaD NEWS (17/12/2026).\nhttps://news.scad.mx/#privacidad\nhttps://news.scad.mx/#condiciones\n\nInformación: \n';
    location.href='mailto:noticias.foro.informativo@gmail.com?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
  });
  openHash();
  if('serviceWorker' in navigator)window.addEventListener('load',function(){navigator.serviceWorker.register('./service-worker.js').catch(function(e){console.warn('SCaD NEWS: service worker no disponible',e);});});
})();
const el=id=>document.getElementById(id);
let checking=false, aporteBusy=false;
function signedOut(){document.body.classList.remove('session-active');el('reportGuest').hidden=false;el('reportMember').hidden=true;el('accountEmail').hidden=true;el('accountEmail').textContent='';el('profilePending').hidden=true;el('aporteForm').querySelector('fieldset').disabled=true;el('login').hidden=false;el('identity').hidden=true;el('panelAccess').hidden=true;el('logout').hidden=true;el('avatar').removeAttribute('src');el('avatar').hidden=true;el('accountName').textContent='';}
async function verify(){
 if(checking)return;checking=true;el('retrySession').hidden=true;el('sessionStatus').textContent='';
 signedOut();
 try{
 if(!hasToken())return;
 el('login').hidden=true;el('sessionStatus').textContent='Verificando sesión…';
 await refreshToken();
 let token=authToken();
 if(!token){if(!hasToken())return signedOut();throw Error('token');}
 const context=t=>fetch(API_BASE+'/mrdPwaContext',{cache:'no-store',credentials:'omit',headers:{Authorization:'Bearer '+t}});
 let r=await context(token);
 if(r.status===401){await refreshToken({force:true});token=authToken();if(token)r=await context(token);}
 if(r.status===401||r.status===403){forgetSession();return signedOut();}
 const d=await r.json();if(!r.ok||!d.ok||!d.nombreVisible)throw Error('context');
 document.body.classList.add('session-active');el('reportGuest').hidden=true;el('reportMember').hidden=false;el('accountEmail').textContent=String(d.email||d.correo||'');el('accountEmail').hidden=!el('accountEmail').textContent;el('profilePending').hidden=false;el('accountName').textContent=String(d.nombreVisible);
 el('initials').textContent=String(d.nombreVisible).trim().split(/\s+/).slice(0,2).map(s=>s[0]).join('').toUpperCase();
 el('initials').hidden=false;
 const avatar=d.avatarUrl||d.avatar||d.fotoPerfil;
 if(typeof avatar==='string'){try{const u=new URL(avatar);if(u.protocol==='https:'){el('avatar').onload=()=>{el('avatar').hidden=false;el('initials').hidden=true;};el('avatar').onerror=()=>{el('avatar').hidden=true;el('initials').hidden=false;};el('avatar').src=u.href;}}catch(_){}}
 el('login').hidden=true;el('identity').hidden=false;el('panelAccess').hidden=d.accesos?.panel!==true;el('aporteForm').querySelector('fieldset').disabled=d.accesos?.panel!==true||aporteBusy;el('logout').hidden=false;
 }catch(_){signedOut();el('sessionStatus').textContent='No fue posible verificar la sesión.';el('retrySession').hidden=false;}
 finally{checking=false;if(el('retrySession').hidden)el('sessionStatus').textContent='';}
}
const reportMenu=el('reportMenu');
el('reportAction').onclick=()=>{if(document.body.classList.contains('session-active')){reportMenu.open=false;location.hash='aportaciones';if(!el('aportaciones').open)el('aportaciones').showModal();}else reportMenu.open=!reportMenu.open;};
document.querySelector('[data-report-login]').onclick=()=>el('login').click();
document.addEventListener('click',e=>{if(!e.target.closest('.report-split'))reportMenu.open=false;});
reportMenu.addEventListener('toggle',()=>{if(reportMenu.open)el('publicMenu').open=false;});
el('publicMenu').addEventListener('toggle',()=>{if(el('publicMenu').open)reportMenu.open=false;});
el('login').onclick=()=>{if(!startLogin())el('sessionStatus').textContent='Espera unos minutos antes de volver a iniciar sesión.';};
el('logout').onclick=()=>{signedOut();logout();};
el('retrySession').onclick=verify;
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')verify();});
window.addEventListener('storage',e=>{if(e.key==='mrd.sys.token')verify();});
verify();

const aporteForm=el('aporteForm');
let lastPayload='', requestId='';
aporteForm.addEventListener('submit',async e=>{
 e.preventDefault();if(aporteBusy||aporteForm.querySelector('fieldset').disabled)return;
 const f=new FormData(aporteForm), status=el('aporteStatus');
 const data={title:String(f.get('title')||'').trim(),contenido:String(f.get('contenido')||'').trim(),ubicacion:String(f.get('ubicacion')||'').trim(),enlace:String(f.get('enlace')||'').trim(),consentimiento:f.get('consentimiento')==='on'};
 if(!data.title||(!data.contenido&&!data.enlace)||!data.consentimiento){status.textContent='Completa el título, contenido o liga y consentimiento.';return;}
 const serialized=JSON.stringify(data);if(serialized!==lastPayload){requestId=crypto.randomUUID();lastPayload=serialized;}
 aporteBusy=true;aporteForm.querySelector('fieldset').disabled=true;status.textContent='Enviando…';
 try{await refreshToken();const token=authToken();if(!token)throw Error('AUTH_REQUIRED');
 const r=await fetch(API_BASE+'/mrdAportacion',{method:'POST',credentials:'omit',cache:'no-store',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({...data,requestId})});
 const d=await r.json();if(!r.ok||d.ok!==true||typeof d.folio!=='string')throw Error(d.code||'RECEPTION_ERROR');
 status.textContent='Reporte recibido. Folio: '+d.folio;aporteForm.reset();lastPayload='';requestId='';
 }catch(err){status.textContent='No se confirmó la recepción. '+(err.message==='PILOT_ONLY'?'Acceso reservado al administrador principal.':'Reintenta sin modificar los datos.');}
 finally{aporteBusy=false;await verify();}
});
