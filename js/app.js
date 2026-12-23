import { API_BASE, authToken, captureTokenFromHash, forgetSession, hasToken, logout, refreshToken, startLogin } from './auth.js?v=0.2.19';
import { createSequence } from './sequence.js?v=0.2.19';
captureTokenFromHash();
/* SCaD NEWS v0.2.19 · instalación PWA; reproducción delegada al monitor TVD. */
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
    if(menu.open&&!menu.contains(e.target)&&!document.getElementById('identity').contains(e.target))menu.open=false;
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
const publicMenu=el('publicMenu'),identity=el('identity');
identity.addEventListener('click',()=>{publicMenu.open=!publicMenu.open;identity.setAttribute('aria-expanded',String(publicMenu.open));});
publicMenu.addEventListener('toggle',()=>{identity.setAttribute('aria-expanded',String(publicMenu.open));if(publicMenu.open)reportMenu.open=false;});
el('login').onclick=()=>{if(!startLogin())el('sessionStatus').textContent='Espera unos minutos antes de volver a iniciar sesión.';};
el('logout').onclick=()=>{signedOut();logout();};
el('retrySession').onclick=verify;
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&!el('promptDialog').open&&!aporteBusy)verify();});
window.addEventListener('storage',e=>{if(e.key==='mrd.sys.token')verify();});
verify();

const aporteForm=el('aporteForm');
let lastPayload='', requestId='';
const fileIds=new WeakMap();
const CHUNK=262144;
async function reportCall(data){
 await refreshToken();const token=authToken();if(!token)throw Error('AUTH_REQUIRED');
 const send=t=>fetch(API_BASE+'/mrdReporte',{method:'POST',credentials:'omit',cache:'no-store',headers:{Authorization:'Bearer '+t,'Content-Type':'application/json'},body:JSON.stringify(data)});
 let r=await send(token),d=await r.json();
 if(r.status===401||d.code==='AUTH_REQUIRED'){await refreshToken({force:true});const renewed=authToken();if(renewed){r=await send(renewed);d=await r.json();}}
 if(!r.ok||d.ok!==true)throw Error((d.code||'RECEPTION_ERROR')+(d.code==='AUTH_REQUIRED'?' · HTTP '+r.status+' · '+(data.operacion||'registro'):''));return d;
}
function mediaType(f){return (f.type||({mp3:'audio/mpeg',m4a:'audio/mp4',wav:'audio/wav',mp4:'video/mp4',mov:'video/quicktime',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',heic:'image/heic',webp:'image/webp',webm:'video/webm',pdf:'application/pdf',txt:'text/plain',aac:'audio/aac',ogg:'audio/ogg'}[f.name.split('.').pop().toLowerCase()])||'application/octet-stream').split(';')[0];}
async function uploadFile(f,id,req,status,index,total){
 const base={requestId:req,fileId:id};
 const prep=()=>reportCall({...base,operacion:'preparar',nombre:f.name,pesoBytes:f.size,mimeType:mediaType(f)});
 let d=await prep(),offset=d.offset;
 while(offset<f.size){
  if(!Number.isSafeInteger(offset)||offset<0||offset%CHUNK)throw Error('DRIVE_OFFSET_INVALIDO');
  status.textContent='Adjunto '+index+'/'+total+' · '+f.name+' · '+Math.floor(offset/f.size*100)+'%';
  const bytes=new Uint8Array(await f.slice(offset,offset+CHUNK).arrayBuffer());let raw='';
  for(let i=0;i<bytes.length;i+=8192)raw+=String.fromCharCode(...bytes.subarray(i,i+8192));
  try{d=await reportCall({...base,operacion:'fragmento',offset,data:btoa(raw)});}
  catch(e){if(e.message!=='DRIVE_SESION_EXPIRADA')throw e;d=await prep();}
  if(d.offset===offset)throw Error('DRIVE_SIN_AVANCE');offset=d.offset;
 }
 if(offset!==f.size)throw Error('DRIVE_OFFSET_INVALIDO');
 status.textContent='Verificando adjunto '+index+'/'+total+'…';
}
aporteForm.addEventListener('submit',async e=>{
 e.preventDefault();if(aporteBusy||aporteForm.querySelector('fieldset').disabled)return;if(sequence.locked()){el('aporteStatus').textContent='Espera a que finalice la grabación de la secuencia.';return;}
 const f=new FormData(aporteForm),status=el('aporteStatus'),media=[...reportMedia];
 const data={title:String(f.get('title')||'').trim(),contenido:String(f.get('contenido')||'').trim(),comentarios:String(f.get('comentarios')||'').trim(),enlace:String(f.get('enlace')||'').trim(),consentimiento:true};
 if(!data.title||(!data.contenido&&!data.enlace&&!media.length)){status.textContent='Completa el título y agrega redacción, liga o adjuntos.';return;}
 if(media.length>10||media.some(f=>!f.size||f.size>100*1024*1024||f.name.length>180||!/\.(jpg|jpeg|png|webp|heic|mp4|mov|webm|m4a|mp3|wav|aac|ogg|pdf|docx|xlsx|txt)$/i.test(f.name))){status.textContent='Máximo 10 archivos compatibles, de hasta 100 MB cada uno.';return;}
 const ids=media.map(f=>{if(!fileIds.has(f))fileIds.set(f,crypto.randomUUID());return fileIds.get(f);});
 const serialized=JSON.stringify({...data,adjuntos:ids});if(serialized!==lastPayload){requestId=crypto.randomUUID();lastPayload=serialized;}
 aporteBusy=true;aporteForm.querySelector('fieldset').disabled=true;status.textContent='Preparando envío…';
 try{
 for(let i=0;i<media.length;i++)await uploadFile(media[i],ids[i],requestId,status,i+1,media.length);
 status.textContent='Registrando reporte…';
 const d=await reportCall({...data,requestId,adjuntos:ids});if(typeof d.folio!=='string')throw Error('RECEPTION_ERROR');
 status.textContent='Reporte recibido. Folio: '+d.folio;if(media.length){const received=document.createElement('dialog');const heading=document.createElement('h3');heading.textContent='Reporte recibido';const folio=document.createElement('p');folio.textContent=d.folio;received.append(heading,folio);const urls=[];for(const f of media){const a=document.createElement('a');const u=URL.createObjectURL(f);urls.push(u);a.href=u;a.download=f.name;a.textContent='Descargar '+f.name;a.style.display='block';received.append(a);}const close=document.createElement('button');close.type='button';close.className='button secondary';close.textContent='Cerrar';close.onclick=()=>received.close();received.append(close);received.addEventListener('close',()=>{urls.forEach(u=>URL.revokeObjectURL(u));received.remove();});document.body.append(received);received.showModal();}aporteForm.reset();clearPromptRequirement();clearRecordingResult();syncPromptAvailability();sequence.clear();reportMedia.length=0;renderMedia();lastPayload='';requestId='';
 }catch(err){status.textContent='No se confirmó la recepción. '+(err.message==='REPORTS_SUSPENDED'?'El envío está suspendido para tu cuenta.':err.message==='DRIVE_VIDEO_PENDIENTE'?'Drive está procesando el video. Reintenta sin modificar el reporte.':err.message==='DRIVE_VIDEO_EXCEDE_3_MIN'?'El video supera 3 minutos.': 'Reintenta sin modificar los datos. ('+err.message+')');}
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
if(node instanceof HTMLMediaElement){node.setAttribute('controlsList','nodownload');node.disablePictureInPicture=true;}host.oncontextmenu=e=>e.preventDefault();mediaPreview.showModal();}
function mediaIcon(label,path,cls){const b=document.createElement('button');b.type='button';b.className='report-media-icon '+cls;b.title=label;b.setAttribute('aria-label',label);b.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+path+'</svg>';return b;}
function renderMedia(){const host=el('reportAttachments');host.replaceChildren();reportMedia.forEach((f,i)=>{const row=document.createElement('div');row.className='report-media-row';const label=document.createElement('span');label.className='report-media-name';label.textContent=f.name+' · '+Math.ceil(f.size/1024)+' KB';const view=mediaIcon('Previsualizar '+f.name,'<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>','view');view.onclick=()=>previewMedia(f);const remove=mediaIcon('Eliminar '+f.name,'<path d="M3 6h18M8 6V3h8v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/>','remove');remove.onclick=()=>{reportMedia.splice(i,1);renderMedia();};row.append(label,view,remove);host.append(row);});}
const captureDialog=document.createElement('dialog');
captureDialog.setAttribute('aria-label','Captura multimedia');
captureDialog.innerHTML='<div class="media-preview-header"><strong>Captura multimedia</strong><button type="button" data-close aria-label="Cerrar">✕</button></div><video autoplay muted playsinline style="width:100%;max-height:55dvh;object-fit:contain;background:#111"></video><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><button type="button" class="button secondary" data-capture>Capturar</button><button type="button" class="button secondary" data-import>Importar archivo</button></div><p role="status"></p>';
document.body.append(captureDialog);
const captureVideo=captureDialog.querySelector('video'),captureButton=captureDialog.querySelector('[data-capture]'),captureStatus=captureDialog.querySelector('[role=status]');
let captureStream=null,captureRecorder=null,captureKind='',captureGeneration=0,captureTimer=0;
function stopCapture(){captureGeneration++;clearTimeout(captureTimer);if(captureRecorder&&captureRecorder.state!=='inactive')captureRecorder.stop();captureStream?.getTracks().forEach(t=>t.stop());captureStream=null;captureVideo.srcObject=null;}
captureDialog.querySelector('[data-close]').onclick=()=>captureDialog.close();
captureDialog.addEventListener('close',stopCapture);
captureDialog.querySelector('[data-import]').onclick=()=>{if(captureRecorder)return;mediaInput.accept=captureKind;captureDialog.close();mediaInput.click();};
async function openCapture(kind){if(captureRecorder)return;captureKind=kind;captureStatus.textContent='Preparando cámara…';captureButton.disabled=true;captureButton.textContent=kind==='image/*'?'Tomar foto':'Grabar video';captureDialog.showModal();const gen=++captureGeneration;try{const st=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}},audio:kind==='video/*'});if(gen!==captureGeneration||!captureDialog.open){st.getTracks().forEach(t=>t.stop());return;}captureStream=st;captureVideo.srcObject=st;await captureVideo.play();if(gen!==captureGeneration)return;captureButton.disabled=false;captureStatus.textContent='';}catch(e){captureStatus.textContent='No fue posible activar la cámara. Puedes importar un archivo.';}}
captureButton.onclick=()=>{if(!captureStream)return;if(captureKind==='image/*'){const c=document.createElement('canvas');c.width=captureVideo.videoWidth;c.height=captureVideo.videoHeight;if(!c.width||!c.height)return;c.getContext('2d').drawImage(captureVideo,0,0);captureButton.disabled=true;const gen=captureGeneration;c.toBlob(b=>{if(gen!==captureGeneration)return;if(b){reportMedia.push(new File([b],'foto-'+Date.now()+'.jpg',{type:'image/jpeg'}));renderMedia();captureDialog.close();}else captureButton.disabled=false;},'image/jpeg',.92);return;}if(captureRecorder){if(captureRecorder.state!=='inactive')captureRecorder.stop();return;}try{const recorder=new MediaRecorder(captureStream),parts=[];captureRecorder=recorder;recorder.ondataavailable=e=>{if(e.data.size)parts.push(e.data);};recorder.onstop=()=>{clearTimeout(captureTimer);captureRecorder=null;if(parts.length){const mime=recorder.mimeType||'video/webm';reportMedia.push(new File(parts,'video-'+Date.now()+(mime.includes('mp4')?'.mp4':'.webm'),{type:mime}));renderMedia();}if(captureDialog.open)captureDialog.close();};recorder.start();captureButton.textContent='Detener';captureStatus.textContent='Grabando…';captureTimer=setTimeout(()=>{if(recorder.state!=='inactive')recorder.stop();},180000);}catch(e){captureRecorder=null;captureStatus.textContent='No fue posible grabar el video.';}};
document.querySelectorAll('[data-media]').forEach(b=>b.onclick=()=>{if(['image/*','video/*'].includes(b.dataset.media)){openCapture(b.dataset.media);return;}mediaInput.accept=b.dataset.media;mediaInput.click();});
mediaInput.onchange=()=>{reportMedia.push(...mediaInput.files);mediaInput.value='';renderMedia();};
const prompt=el('promptDialog'),pt=el('promptText');let playing=false,frame=0,last=0,pos=0,stream=null,rec=null,chunks=[],closing=false;
let cueGeneration=0,cueTimer=0;
function clearPromptCue(){cueGeneration++;clearTimeout(cueTimer);el('promptCue').hidden=true;el('promptCue').textContent='';}
async function recordingCountdown(valid){clearPromptCue();const generation=cueGeneration,cue=el('promptCue');cue.classList.remove('finished');try{for(const n of [3,2,1]){if(generation!==cueGeneration||!valid()||document.hidden)return false;cue.textContent=String(n);cue.hidden=false;await new Promise(resolve=>setTimeout(resolve,1000));}return generation===cueGeneration&&valid()&&!document.hidden;}finally{if(generation===cueGeneration)clearPromptCue();}}
function recordingFinished(){clearPromptCue();const text='Grabación finalizada. Archivo agregado al reporte.';const result=el('promptResult');result.hidden=false;result.textContent=text;if(prompt.open){const cue=el('promptCue');cue.classList.add('finished');cue.textContent='Grabación finalizada';cue.hidden=false;cueTimer=setTimeout(clearPromptCue,2200);}}
function clearRecordingResult(){const result=el('promptResult');result.hidden=true;result.textContent='';}
function tick(t){if(!playing)return;if(last)pos+=Math.min(t-last,100)*Number(el('promptSpeed').value)/1000;last=t;pt.scrollTop=pos;if(pt.scrollTop>=pt.scrollHeight-pt.clientHeight){pause();return;}frame=requestAnimationFrame(tick);}
function promptIcon(){const b=el('promptPlay');b.setAttribute('aria-label',playing?'Pausar':'Reproducir');b.querySelector('path').setAttribute('d',playing?'M6 5h4v14H6z M14 5h4v14h-4z':'M8 5v14l12-7z');}function pause(){playing=false;cancelAnimationFrame(frame);last=0;promptIcon();}
const promptOpen=el('promptOpen'),promptRequirement=el('promptRequirement'),reportDraft=aporteForm.elements.contenido;
function clearPromptRequirement(){promptRequirement.hidden=true;promptRequirement.textContent='';}
function syncPromptAvailability(){const ready=Boolean(reportDraft.value.trim());promptOpen.setAttribute('aria-disabled',String(!ready));if(ready)clearPromptRequirement();return ready;}
reportDraft.addEventListener('input',syncPromptAvailability);
el('aportaciones').addEventListener('close',()=>{clearPromptRequirement();syncPromptAvailability();});
syncPromptAvailability();
promptOpen.onclick=()=>{if(sequence.locked()||mixStarting||rec){promptRequirement.hidden=false;promptRequirement.textContent='Espera a que finalice la grabación de la secuencia.';return;}if(!syncPromptAvailability()){promptRequirement.hidden=false;promptRequirement.textContent='Escribe la redacción del reporte para utilizar el Teleprompter.';return;}pt.textContent=reportDraft.value;pos=0;pt.scrollTop=0;el('promptStatus').textContent='';closing=false;promptMode='direct';updatePromptMode();prompt.showModal();};
el('promptPlay').onclick=()=>{if(playing)pause();else{playing=true;promptIcon();last=0;pos=pt.scrollTop;frame=requestAnimationFrame(tick);}};
el('promptReset').onclick=()=>{pos=0;pt.scrollTop=0;};
el('promptSize').oninput=e=>pt.style.fontSize=e.target.value+'px';
function release(){disposeMix();if(promptMode==='direct'){el('promptDirectMode').disabled=false;el('promptSequenceMode').disabled=false;}el('promptRecord').disabled=true;if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;el('promptCamera').srcObject=null;el('promptCamera').hidden=true;el('promptAudio').disabled=false;el('promptVideo').disabled=false;el('promptStop').disabled=true;el('promptFlip').disabled=false;}
let mixFile=null,mixBuffer=null,mixGraph=null,mixLoading=false,mixStarting=false;
const mixPanel=el('promptMixer');
el('promptMixToggle').onclick=()=>{mixPanel.hidden=!mixPanel.hidden;};el('mixClose').onclick=()=>mixPanel.hidden=true;
el('mixChoose').onclick=()=>el('mixFile').click();
el('mixFile').onchange=async()=>{const f=el('mixFile').files[0];el('mixFile').value='';if(!f||rec||sequence.locked()||mixStarting)return;mixLoading=true;el('mixStatus').textContent='Preparando audio…';let ctx;try{if(f.size>30*1024*1024)throw Error('Máximo 30 MB');if(!f.size)throw Error('Archivo vacío o no descargado');const AC=window.AudioContext||window.webkitAudioContext;if(!AC)throw Error('Audio no compatible');ctx=new AC();const buffer=await ctx.decodeAudioData(await f.arrayBuffer());mixFile=f;mixBuffer=buffer;el('mixName').textContent=f.name;el('mixStatus').textContent='Fondo listo.';}catch(e){el('mixStatus').textContent='No se pudo decodificar '+f.name+'. Selecciona un audio compatible (MP3, M4A, WAV o AAC). '+(e.message||'');}finally{if(ctx)ctx.close().catch(()=>{});mixLoading=false;}};
el('mixRemove').onclick=()=>{if(rec||sequence.locked()||mixStarting||mixLoading)return;mixFile=null;mixBuffer=null;el('mixName').textContent='Sin fondo musical';el('mixStatus').textContent='';};
function mixLevels(){const m=Number(el('mixMic').value)/100,b=Number(el('mixMusic').value)/100;el('mixMicValue').textContent=Math.round(m*100)+'%';el('mixMusicValue').textContent=Math.round(b*100)+'%';if(mixGraph)mixGraph.micGain.gain.setTargetAtTime(m,mixGraph.ctx.currentTime,.03);}
el('mixMic').oninput=()=>{mixLevels();sequence.updateLevels();};el('mixMusic').oninput=mixLevels;
function lockMix(lock){for(const id of ['mixChoose','mixRemove','mixLoop','mixFade'])el(id).disabled=lock;}
function disposeMix(){const g=mixGraph;mixGraph=null;if(g){clearInterval(g.timer);try{g.source?.stop();}catch(_){}g.dest.stream.getTracks().forEach(t=>t.stop());g.ctx.close().catch(()=>{});}lockMix(false);}
async function mixedStream(video){if(!mixBuffer&&Number(el('mixMic').value)===100)return stream;const AC=window.AudioContext||window.webkitAudioContext;if(!AC)throw Error('Mezcla no compatible');const ctx=new AC();try{await ctx.resume();if(ctx.state!=='running')throw Error('Audio suspendido');const dest=ctx.createMediaStreamDestination(),mic=ctx.createMediaStreamSource(stream),micGain=ctx.createGain(),analyser=ctx.createAnalyser(),musicGain=ctx.createGain(),fade=ctx.createGain(),compressor=ctx.createDynamicsCompressor();analyser.fftSize=512;mic.connect(micGain);micGain.connect(analyser);analyser.connect(compressor);musicGain.connect(fade);fade.connect(compressor);compressor.connect(dest);micGain.gain.value=Number(el('mixMic').value)/100;musicGain.gain.value=Number(el('mixMusic').value)/100;fade.gain.value=1;let source=null;if(mixBuffer){source=ctx.createBufferSource();source.buffer=mixBuffer;source.loop=el('mixLoop').checked;source.connect(musicGain);}const g={ctx,dest,micGain,musicGain,fade,source,timer:0};mixGraph=g;const samples=new Float32Array(analyser.fftSize);g.timer=setInterval(()=>{analyser.getFloatTimeDomainData(samples);let sum=0;for(const x of samples)sum+=x*x;const speaking=Math.sqrt(sum/samples.length)>.025;musicGain.gain.setTargetAtTime(Number(el('mixMusic').value)/100*(el('mixDuck').checked&&speaking?.25:1),ctx.currentTime,speaking?.06:.3);},60);return new MediaStream([...video?stream.getVideoTracks():[],...dest.stream.getAudioTracks()]);}catch(e){if(mixGraph)disposeMix();else ctx.close().catch(()=>{});throw e;}}
function startMix(){const g=mixGraph;if(!g?.source)return;if(el('mixFade').checked){g.fade.gain.setValueAtTime(0,g.ctx.currentTime);g.fade.gain.linearRampToValueAtTime(1,g.ctx.currentTime+.35);}g.source.start();}
let stopping=false;
function stopRecording(){if(!rec||rec.state==='inactive'||stopping)return;stopping=true;el('promptStop').disabled=true;const r=rec,g=mixGraph;if(g?.source&&el('mixFade').checked){g.fade.gain.cancelScheduledValues(g.ctx.currentTime);g.fade.gain.setTargetAtTime(0,g.ctx.currentTime,.08);setTimeout(()=>{if(r.state!=='inactive')r.stop();},350);}else r.stop();}
let facing='environment';let preparedVideo=false, preparing=false, recordClock=0, recordStart=0;
function clockStop(){clearInterval(recordClock);recordClock=0;el('promptRecIndicator').hidden=true;}
async function record(video,start=false){
 if(preparing||rec||mixStarting||sequence.locked())return;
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
 if(mixLoading){el('promptStatus').textContent='Espera a que termine la preparación del audio.';return;}
 mixStarting=true;lockMix(true);el('promptDirectMode').disabled=true;el('promptSequenceMode').disabled=true;el('promptRecord').disabled=true;el('promptAudio').disabled=true;el('promptVideo').disabled=true;el('promptFlip').disabled=true;clearRecordingResult();stopping=false;
 try{
 const output=await mixedStream(video);if(!prompt.open||!stream)throw Error('Grabación cancelada');if(!await recordingCountdown(()=>prompt.open&&!!stream&&mixStarting))throw Error('Grabación cancelada');chunks=[];let failed=false;rec=new MediaRecorder(output);rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
 rec.onstop=()=>{clockStop();const mime=rec.mimeType||(video?'video/webm':'audio/webm');const ext=mime.includes('mp4')?(video?'mp4':'m4a'):mime.includes('ogg')?'ogg':'webm';if(chunks.length&&!failed){reportMedia.push(new File(chunks,'reporte-'+Date.now()+'.'+ext,{type:mime}));renderMedia();el('promptStatus').textContent='Grabación finalizada. Archivo agregado al reporte.';recordingFinished();}else el('promptStatus').textContent='No se generó una grabación.';rec=null;release();};
 rec.onerror=()=>{failed=true;clockStop();el('promptStatus').textContent='Error de grabación.';if(rec&&rec.state!=='inactive')rec.stop();else{rec=null;release();}};
 rec.start();startMix();el('promptRecord').disabled=true;el('promptRecIndicator').hidden=false;el('promptFlip').disabled=true;el('promptAudio').disabled=true;el('promptVideo').disabled=true;el('promptStop').disabled=false;recordStart=Date.now();const update=()=>{const sec=Math.floor((Date.now()-recordStart)/1000);el('promptRecTime').textContent=String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0');el('promptStatus').textContent='Grabando. Pulsa el cuadrado para detener.';};update();recordClock=setInterval(update,1000);
 }catch(e){rec=null;clockStop();release();el('promptStatus').textContent='No fue posible iniciar la grabación: '+(e.name||'Error');}finally{mixStarting=false;}
}
el('promptRecord').onclick=()=>{if(promptMode==='sequence'){if(!sequence.ready()){const hint=el('seqRecordRequirement');hint.hidden=false;hint.textContent=sequence.reason()||'Espera a que finalice la grabación.';return;}if(mixLoading){el('seqStatus').textContent='Espera a que termine la preparación del audio.';return;}sequence.start();}else if(stream)record(preparedVideo,true);};el('promptAudio').onclick=()=>record(false);el('promptVideo').onclick=()=>record(true);el('promptStop').onclick=()=>{if(promptMode==='sequence')sequence.stop();else stopRecording();};
el('promptClose').onclick=()=>prompt.close();prompt.addEventListener('close',()=>{clearPromptCue();mixPanel.hidden=true;pause();if(promptMode==='sequence')sequence.close();else if(rec&&rec.state!=='inactive')rec.stop();else release();});
const syncIdentity=()=>{el('reportName').textContent=el('accountName').textContent;const a=el('avatar');el('reportAvatar').hidden=a.hidden||!a.getAttribute('src');if(!el('reportAvatar').hidden)el('reportAvatar').src=a.src;};new MutationObserver(syncIdentity).observe(el('identity'),{subtree:true,childList:true,attributes:true});syncIdentity();

let promptMode='direct';
const sequence=createSequence({el,getAttachments:()=>reportMedia,getMusic:()=>mixBuffer,addOutput:f=>{reportMedia.push(f);renderMedia();},onCountdown:valid=>{clearRecordingResult();return recordingCountdown(valid);},onFinished:recordingFinished,onState:syncSequenceControls,onClock:seconds=>{el('promptRecIndicator').hidden=seconds===null;if(seconds!==null){const sec=Math.floor(seconds);el('promptRecTime').textContent=String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0');}},isOpen:()=>prompt.open});
function syncSequenceControls(){if(promptMode!=='sequence')return;const busy=sequence.locked();el('promptDirectMode').disabled=busy;el('promptSequenceMode').disabled=busy;el('promptRecord').disabled=busy;el('promptRecord').setAttribute('aria-disabled',String(!sequence.ready()));el('promptRecord').setAttribute('aria-describedby','seqRecordRequirement');if(sequence.ready()){el('seqRecordRequirement').hidden=true;el('seqRecordRequirement').textContent='';}el('promptStop').disabled=!sequence.recording()||sequence.stopping();lockMix(busy);}
function updatePromptMode(){const seq=promptMode==='sequence';prompt.classList.toggle('sequence-mode',seq);el('promptDirectMode').setAttribute('aria-pressed',String(!seq));el('promptSequenceMode').setAttribute('aria-pressed',String(seq));for(const id of ['promptAudio','promptVideo','promptFlip'])el(id).hidden=seq;sequence.setActive(seq);if(seq){el('promptStatus').textContent='';syncSequenceControls();}else{el('promptDirectMode').disabled=false;el('promptSequenceMode').disabled=false;el('promptRecord').removeAttribute('aria-disabled');el('promptRecord').removeAttribute('aria-describedby');el('seqRecordRequirement').hidden=true;el('seqRecordRequirement').textContent='';el('promptRecord').disabled=!stream||!!rec;el('promptStop').disabled=!rec;}}
function choosePromptMode(mode){if(mode===promptMode)return;if(preparing||rec||mixStarting||sequence.locked()){el('promptStatus').textContent='Detén la grabación antes de cambiar el modo.';return;}if(mode==='sequence')release();promptMode=mode;updatePromptMode();}
el('promptDirectMode').onclick=()=>choosePromptMode('direct');el('promptSequenceMode').onclick=()=>choosePromptMode('sequence');
el('promptFlip').onclick=async()=>{if(preparing||rec)return;facing=facing==='user'?'environment':'user';if(stream&&preparedVideo){release();await record(true);}else el('promptStatus').textContent=facing==='user'?'Cámara frontal seleccionada.':'Cámara trasera seleccionada.';};
