import { API_BASE, authToken, captureTokenFromHash, forgetSession, hasToken, logout, refreshToken, startLogin } from './auth.js?v=0.2.10';
captureTokenFromHash();
/* SCaD NEWS v0.2.10 · instalación PWA; reproducción delegada al monitor TVD. */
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
 el('login').hidden=true;el('identity').hidden=false;el('panelAccess').hidden=d.accesos?.panel!==true;el('aporteForm').querySelector('fieldset').disabled=aporteBusy;el('logout').hidden=false;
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
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&!el('promptDialog').open)verify();});
window.addEventListener('storage',e=>{if(e.key==='mrd.sys.token')verify();});
verify();

const aporteForm=el('aporteForm');
let lastPayload='', requestId='';
aporteForm.addEventListener('submit',async e=>{
 e.preventDefault();if(reportMedia.length){el('aporteStatus').textContent='Retira los adjuntos locales antes de enviar. Su almacenamiento todavía no está habilitado.';return;}if(aporteBusy||aporteForm.querySelector('fieldset').disabled)return;
 const f=new FormData(aporteForm), status=el('aporteStatus');
 const data={title:String(f.get('title')||'').trim(),contenido:String(f.get('contenido')||'').trim(),comentarios:String(f.get('comentarios')||'').trim(),enlace:String(f.get('enlace')||'').trim(),consentimiento:true};
 if(!data.title||(!data.contenido&&!data.enlace)||!data.consentimiento){status.textContent='Completa el título y la redacción o liga.';return;}
 const serialized=JSON.stringify(data);if(serialized!==lastPayload){requestId=crypto.randomUUID();lastPayload=serialized;}
 aporteBusy=true;aporteForm.querySelector('fieldset').disabled=true;status.textContent='Enviando…';
 try{await refreshToken();const token=authToken();if(!token)throw Error('AUTH_REQUIRED');
 const r=await fetch(API_BASE+'/mrdReporte',{method:'POST',credentials:'omit',cache:'no-store',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({...data,requestId})});
 const d=await r.json();if(!r.ok||d.ok!==true||typeof d.folio!=='string')throw Error(d.code||'RECEPTION_ERROR');
 status.textContent='Reporte recibido. Folio: '+d.folio;aporteForm.reset();lastPayload='';requestId='';
 }catch(err){status.textContent='No se confirmó la recepción. '+(err.message==='REPORTS_SUSPENDED'?'El envío de reportes está suspendido para tu cuenta.':'Reintenta sin modificar los datos.');}
 finally{aporteBusy=false;await verify();}
});

const reportMedia=[];
const mediaInput=el('reportFiles');
const mediaPreview=el('mediaPreview');let previewUrl=null;
function closeMediaPreview(){el('mediaPreviewBody').replaceChildren();if(previewUrl){URL.revokeObjectURL(previewUrl);previewUrl=null;}}
mediaPreview.addEventListener('close',closeMediaPreview);el('mediaPreviewClose').onclick=()=>mediaPreview.close();
function previewMedia(f){closeMediaPreview();previewUrl=URL.createObjectURL(f);const host=el('mediaPreviewBody');el('mediaPreviewTitle').textContent=f.name;let node;
if(f.type.startsWith('image/')){node=document.createElement('img');node.alt=f.name;}
else if(f.type.startsWith('video/')){node=document.createElement('video');node.controls=true;node.playsInline=true;}
else if(f.type.startsWith('audio/')){node=document.createElement('audio');node.controls=true;}
else if(f.type==='application/pdf'||/\.pdf$/i.test(f.name)){node=document.createElement('iframe');node.title=f.name;}
if(node){node.src=previewUrl;host.append(node);}
else{const p=document.createElement('p');p.textContent='Este formato requiere una aplicación externa para visualizarse.';host.append(p);}
const link=document.createElement('a');link.href=previewUrl;link.download=f.name;link.textContent='Descargar archivo';host.append(link);mediaPreview.showModal();}
function mediaIcon(label,path,cls){const b=document.createElement('button');b.type='button';b.className='report-media-icon '+cls;b.title=label;b.setAttribute('aria-label',label);b.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+path+'</svg>';return b;}
function renderMedia(){const host=el('reportAttachments');host.replaceChildren();reportMedia.forEach((f,i)=>{const row=document.createElement('div');row.className='report-media-row';const label=document.createElement('span');label.className='report-media-name';label.textContent=f.name+' · '+Math.ceil(f.size/1024)+' KB';const view=mediaIcon('Previsualizar '+f.name,'<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>','view');view.onclick=()=>previewMedia(f);const remove=mediaIcon('Eliminar '+f.name,'<path d="M3 6h18M8 6V3h8v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/>','remove');remove.onclick=()=>{reportMedia.splice(i,1);renderMedia();};row.append(label,view,remove);host.append(row);});}
document.querySelectorAll('[data-media]').forEach(b=>b.onclick=()=>{mediaInput.accept=b.dataset.media;mediaInput.click();});
mediaInput.onchange=()=>{reportMedia.push(...mediaInput.files);mediaInput.value='';renderMedia();};
const prompt=el('promptDialog'),pt=el('promptText');let playing=false,frame=0,last=0,pos=0,stream=null,rec=null,chunks=[],closing=false;
function tick(t){if(!playing)return;if(last)pos+=Math.min(t-last,100)*Number(el('promptSpeed').value)/1000;last=t;pt.scrollTop=pos;if(pt.scrollTop>=pt.scrollHeight-pt.clientHeight){pause();return;}frame=requestAnimationFrame(tick);}
function promptIcon(){const b=el('promptPlay');b.setAttribute('aria-label',playing?'Pausar':'Reproducir');b.querySelector('path').setAttribute('d',playing?'M6 5h4v14H6z M14 5h4v14h-4z':'M8 5v14l12-7z');}function pause(){playing=false;cancelAnimationFrame(frame);last=0;promptIcon();}
el('promptOpen').onclick=()=>{pt.textContent=aporteForm.elements.contenido.value;if(!pt.textContent.trim()){el('aporteStatus').textContent='Escribe la redacción antes de abrir el teleprompter.';return;}pos=0;pt.scrollTop=0;el('promptStatus').textContent='';closing=false;prompt.showModal();};
el('promptPlay').onclick=()=>{if(playing)pause();else{playing=true;promptIcon();last=0;pos=pt.scrollTop;frame=requestAnimationFrame(tick);}};
el('promptReset').onclick=()=>{pos=0;pt.scrollTop=0;};
el('promptSize').oninput=e=>pt.style.fontSize=e.target.value+'px';
function release(){el('promptRecord').disabled=true;if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;el('promptCamera').srcObject=null;el('promptCamera').hidden=true;el('promptAudio').disabled=false;el('promptVideo').disabled=false;el('promptStop').disabled=true;el('promptFlip').disabled=false;}
let facing='environment';let preparedVideo=false, preparing=false, recordClock=0, recordStart=0;
function clockStop(){clearInterval(recordClock);recordClock=0;el('promptRecIndicator').hidden=true;}
async function record(video,start=false){
 if(preparing||rec)return;
 if(stream&&preparedVideo!==video){release();}
 if(!stream){
 preparing=true;el('promptFlip').disabled=true;el('promptAudio').disabled=true;el('promptVideo').disabled=true;
 try{if(!navigator.mediaDevices||!window.MediaRecorder)throw Error('unsupported');
 try{stream=await navigator.mediaDevices.getUserMedia({audio:true,video:video?{facingMode:{exact:facing},width:{ideal:1280},height:{ideal:720}}:false});}catch(e){if(!video||!['OverconstrainedError','NotFoundError'].includes(e.name))throw e;const devices=await navigator.mediaDevices.enumerateDevices();if(devices.filter(d=>d.kind==='videoinput').length>1)throw e;stream=await navigator.mediaDevices.getUserMedia({audio:true,video:{facingMode:{ideal:facing}}});}
 if(!prompt.open){release();return;}
 preparedVideo=video;
 if(video){const camera=el('promptCamera');camera.srcObject=null;camera.load();camera.srcObject=stream;camera.hidden=false;await camera.play();if(!prompt.open){release();return;}}
 el('promptStatus').textContent=video?('Cámara '+(stream.getVideoTracks()[0]?.getSettings().facingMode==='environment'?'trasera':stream.getVideoTracks()[0]?.getSettings().facingMode==='user'?'frontal':'lista')+'. Pulsa el círculo rojo para grabar.'):'Micrófono listo. Pulsa el círculo rojo para grabar.';
 el('promptAudio').disabled=false;el('promptVideo').disabled=false;el('promptRecord').disabled=false;return;
 }catch(e){release();el('promptStatus').textContent='No fue posible preparar el dispositivo: '+(e.name||'Error');return;}finally{preparing=false;el('promptFlip').disabled=!!rec;}
 }
 if(!start)return;
 try{
 chunks=[];rec=new MediaRecorder(stream);rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
 rec.onstop=()=>{clockStop();const mime=rec.mimeType||(video?'video/webm':'audio/webm');const ext=mime.includes('mp4')?(video?'mp4':'m4a'):mime.includes('ogg')?'ogg':'webm';if(chunks.length){reportMedia.push(new File(chunks,'reporte-'+Date.now()+'.'+ext,{type:mime}));renderMedia();el('promptStatus').textContent='Grabación agregada localmente.';}else el('promptStatus').textContent='No se generó una grabación.';rec=null;release();};
 rec.onerror=()=>{clockStop();el('promptStatus').textContent='Error de grabación.';if(rec&&rec.state!=='inactive')rec.stop();else{rec=null;release();}};
 rec.start();el('promptRecord').disabled=true;el('promptRecIndicator').hidden=false;el('promptFlip').disabled=true;el('promptAudio').disabled=true;el('promptVideo').disabled=true;el('promptStop').disabled=false;recordStart=Date.now();const update=()=>{const sec=Math.floor((Date.now()-recordStart)/1000);el('promptRecTime').textContent=String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0');el('promptStatus').textContent='Grabando. Pulsa el cuadrado para detener.';};update();recordClock=setInterval(update,1000);
 }catch(e){rec=null;clockStop();release();el('promptStatus').textContent='No fue posible iniciar la grabación: '+(e.name||'Error');}
}
el('promptRecord').onclick=()=>{if(stream)record(preparedVideo,true);};el('promptAudio').onclick=()=>record(false);el('promptVideo').onclick=()=>record(true);el('promptStop').onclick=()=>{if(rec&&rec.state!=='inactive')rec.stop();};
el('promptClose').onclick=()=>prompt.close();prompt.addEventListener('close',()=>{pause();if(rec&&rec.state!=='inactive')rec.stop();else release();});
const syncIdentity=()=>{el('reportName').textContent=el('accountName').textContent;const a=el('avatar');el('reportAvatar').hidden=a.hidden||!a.getAttribute('src');if(!el('reportAvatar').hidden)el('reportAvatar').src=a.src;};new MutationObserver(syncIdentity).observe(el('identity'),{subtree:true,childList:true,attributes:true});syncIdentity();

el('promptFlip').onclick=async()=>{if(preparing||rec)return;facing=facing==='user'?'environment':'user';if(stream&&preparedVideo){release();await record(true);}else el('promptStatus').textContent=facing==='user'?'Cámara frontal seleccionada.':'Cámara trasera seleccionada.';};
