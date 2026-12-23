// SCaD NEWS v0.2.19 · compositor audiovisual local.
export function createSequence({el,getAttachments,getMusic,addOutput,onCountdown,onFinished,onState,onClock,isOpen}){
 const canvas=el('seqCanvas'),ctx=canvas.getContext('2d'),panel=el('seqPanel'),status=el('seqStatus'),list=el('seqList'),sourceHost=el('seqMediaHost');
 const resources=[];let selected=0,active=false,loading=false,starting=false,recorder=null,stopping=false,run=null,video=null,frame=0,videoEpoch=0,switching=false,segmentStarted=0,previewPlaying=false,serial=0,clearPending=false;
 const MAX=180,LIMIT=179.5,MAX_FILE=100*1024*1024;
 const reason=()=>loading?'Espera la preparación de los recursos.':!resources.length?'Agrega una fotografía, imagen o video para grabar la secuencia.':getAttachments().length>=10?'El reporte admite 10 adjuntos. Libera un espacio antes de grabar.':el('seqAdvance').value==='auto'&&resources.reduce((total,r)=>total+durationOf(r),0)>MAX?'Reduce la duración total de la secuencia a 3 minutos.':!window.MediaRecorder||!canvas.captureStream||!navigator.mediaDevices?.getUserMedia||!(window.AudioContext||window.webkitAudioContext)?'Este navegador no admite la grabación de secuencias.':'';
 const ready=()=>!starting&&!recorder&&!reason();
 const locked=()=>starting||!!recorder||stopping;
 const inform=s=>{status.textContent=s;};
 const durationOf=r=>r.kind==='video'?r.end-r.start:r.duration;
 const isVisual=f=>/^image\//i.test(f.type)||/^video\//i.test(f.type)||/\.(jpe?g|png|webp|gif|heic|mp4|mov|webm|m4v)$/i.test(f.name);
 const isVideo=f=>/^video\//i.test(f.type)||/\.(mp4|mov|webm|m4v)$/i.test(f.name);
 function waitMedia(node,event,valid){return new Promise((resolve,reject)=>{if(valid()){resolve();return;}let timer;const done=()=>{clean();resolve();},fail=()=>{clean();reject(Error('No fue posible leer el recurso'));},clean=()=>{clearTimeout(timer);node.removeEventListener(event,done);node.removeEventListener('error',fail);};node.addEventListener(event,done,{once:true});node.addEventListener('error',fail,{once:true});timer=setTimeout(fail,12000);});}
 async function loadResource(file){
  if(!isVisual(file)||!file.size||file.size>MAX_FILE)throw Error('Selecciona una imagen o video de hasta 100 MB.');
  const url=URL.createObjectURL(file);try{
   if(isVideo(file)){const v=document.createElement('video');v.preload='metadata';v.playsInline=true;v.muted=true;v.src=url;try{await waitMedia(v,'loadedmetadata',()=>v.readyState>=1);if(!Number.isFinite(v.duration)||v.duration<=0)throw Error('Duración no disponible');return {file,url,kind:'video',natural:v.duration,start:0,end:Math.min(MAX,v.duration)};}finally{v.removeAttribute('src');v.load();}}
   const img=new Image();img.src=url;await waitMedia(img,'load',()=>img.complete&&img.naturalWidth>0);return {file,url,kind:/^foto[-_]/i.test(file.name)?'photo':'image',img,duration:5};
  }catch(e){URL.revokeObjectURL(url);throw e;}
 }
 function draw(node){if(!ctx)return;const w=node?.videoWidth||node?.naturalWidth||0,h=node?.videoHeight||node?.naturalHeight||0;if(!w||!h)return;const k=Math.min(canvas.width/w,canvas.height/h);ctx.fillStyle='#080a0d';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(node,(canvas.width-w*k)/2,(canvas.height-h*k)/2,w*k,h*k);}
 function blank(){if(ctx){ctx.fillStyle='#080a0d';ctx.fillRect(0,0,canvas.width,canvas.height);}}
 function newVideo(){const v=document.createElement('video');v.preload='auto';v.playsInline=true;v.setAttribute('playsinline','');v.muted=true;v.disablePictureInPicture=true;sourceHost.replaceChildren(v);return v;}
 function disposeVideo(){videoEpoch++;if(video){video.pause();video.removeAttribute('src');video.load();video.remove();video=null;}switching=false;}
 function setControls(){
  const busy=locked(),r=resources[selected],n=resources.length,editable=!busy&&!loading;
  el('seqAdd').disabled=!editable;el('seqFromReport').disabled=!editable;el('seqAdvance').disabled=busy;
  el('seqEditor').hidden=!r;el('seqKindWrap').hidden=!r||r.kind==='video';el('seqDurationWrap').hidden=!r||r.kind==='video';el('seqTrimWrap').hidden=!r||r.kind!=='video';
  if(r){el('seqKind').value=r.kind;el('seqDuration').value=r.duration||5;if(r.kind==='video'){el('seqStart').max=r.natural.toFixed(3);el('seqEnd').max=r.natural.toFixed(3);el('seqStart').value=Number(r.start.toFixed(2));el('seqEnd').value=Number(r.end.toFixed(2));}}
  for(const id of ['seqKind','seqDuration','seqStart','seqEnd','seqRemove'])el(id).disabled=!editable;
  el('seqLeft').disabled=!editable||selected<=0;el('seqRight').disabled=!editable||selected>=n-1;
  el('seqPrev').disabled=starting||stopping||selected<=0;el('seqNext').disabled=starting||stopping||selected>=n-1;
  el('seqPreview').disabled=busy||!r||r.kind!=='video';el('seqPreview').textContent=previewPlaying?'Pausar video':'Previsualizar video';
  el('seqCount').textContent=n?(selected+1)+' / '+n+' · '+Math.round(resources.reduce((t,r)=>t+durationOf(r),0))+' s':'Sin recursos';onState?.();
 }
 function render(){list.replaceChildren();resources.forEach((r,i)=>{const b=document.createElement('button');b.type='button';b.className='seq-item'+(i===selected?' selected':'');b.setAttribute('aria-pressed',String(i===selected));b.setAttribute('aria-label',(i+1)+'. '+r.file.name);b.disabled=starting||stopping;
 const thumb=document.createElement('div');thumb.className='seq-thumb';if(r.kind!=='video'){const img=document.createElement('img');img.src=r.url;img.alt='';thumb.append(img);}else{const icon=document.createElement('span');icon.textContent='▶';thumb.append(icon);}
 const name=document.createElement('span');name.className='seq-name';name.textContent=r.file.name;const meta=document.createElement('small');meta.textContent=(r.kind==='video'?'Video':r.kind==='photo'?'Foto':'Imagen')+' · '+durationOf(r).toFixed(1)+' s';b.append(thumb,name,meta);b.onclick=()=>select(i);list.append(b);});setControls();}
 function refreshAttachments(){const sel=el('seqFromReport');sel.replaceChildren(new Option('Usar adjunto del reporte',''));getAttachments().forEach((f,i)=>{if(isVisual(f))sel.append(new Option(f.name,String(i)));});}
 async function addMany(files){if(locked()||loading)return;loading=true;setControls();const errors=[],generation=serial;let firstNew=-1;try{for(const f of files){if(resources.length>=10){errors.push('Máximo 10 recursos por secuencia.');break;}try{const r=await loadResource(f);if(generation!==serial){URL.revokeObjectURL(r.url);break;}if(firstNew<0)firstNew=resources.length;resources.push(r);}catch(e){errors.push(f.name+': '+e.message);}}if(firstNew>=0&&active&&generation===serial)await select(firstNew);if(generation===serial)inform(errors.join(' · '));}finally{loading=false;render();}}
 async function show(index,play=false){
  const r=resources[index],epoch=++videoEpoch;switching=true;previewPlaying=false;if(video)video.pause();
  if(!r){blank();switching=false;return;}
  if(r.kind!=='video'){draw(r.img);switching=false;segmentStarted=performance.now();return;}
  try{
   if(!video)video=newVideo();
   if(video.src!==r.url){video.src=r.url;await waitMedia(video,'loadedmetadata',()=>video.readyState>=1);}
   if(epoch!==videoEpoch)return;
   if(Math.abs(video.currentTime-r.start)>.02){video.currentTime=r.start;await waitMedia(video,'seeked',()=>!video.seeking);}
   if(epoch!==videoEpoch)return;
   if(play){await video.play();if(epoch!==videoEpoch)return;previewPlaying=!run;}
   else if(video.readyState<2){await waitMedia(video,'loadeddata',()=>video.readyState>=2);}
   if(epoch!==videoEpoch)return;draw(video);segmentStarted=performance.now();
  }catch(e){if(epoch!==videoEpoch)return;blank();inform('No fue posible reproducir '+r.file.name+'. '+e.message);if(run){run.failed=true;stop();}}
  finally{if(epoch===videoEpoch){switching=false;setControls();}}
 }
 async function select(i){if(i<0||i>=resources.length||starting||stopping)return;selected=i;render();if(active)await show(i,!!run);}
 function loop(t){if(!active){frame=0;return;}frame=requestAnimationFrame(loop);const r=resources[selected];if(!r||switching)return;
  if(r.kind==='video'&&video){if(video.readyState>=2)draw(video);if(video.currentTime>=r.end-.03||video.ended){video.pause();if(previewPlaying){previewPlaying=false;setControls();}}}
  if(run&&recorder?.state==='recording'&&!stopping){if(r.kind!=='video')draw(r.img);const elapsed=(t-run.started)/1000;onClock?.(elapsed);if(elapsed>=LIMIT){stop();return;}
   if(el('seqAdvance').value==='auto'&&(r.kind==='video'?(video?.ended||video?.currentTime>=r.end-.03):(t-segmentStarted)/1000>=r.duration)){if(selected+1<resources.length)select(selected+1);else stop();}
  }
 }
 function setActive(value){if(locked())return false;active=value;panel.hidden=!value;canvas.hidden=!value;el('mixOriginalWrap').hidden=!value;if(value){if(!frame)frame=requestAnimationFrame(loop);refreshAttachments();render();if(resources.length)show(selected);else blank();}else{cancelAnimationFrame(frame);frame=0;disposeVideo();previewPlaying=false;}return true;}
 function remove(){if(locked()||loading||!resources[selected])return;disposeVideo();URL.revokeObjectURL(resources.splice(selected,1)[0].url);selected=Math.max(0,Math.min(selected,resources.length-1));render();if(resources.length)show(selected);else blank();}
 function move(delta){if(locked()||loading)return;const index=selected+delta;if(index<0||index>=resources.length)return;[resources[selected],resources[index]]=[resources[index],resources[selected]];selected=index;render();}
 function updateTrim(){const r=resources[selected];if(!r||r.kind!=='video'||locked())return;const start=Number(el('seqStart').value),end=Number(el('seqEnd').value);if(!Number.isFinite(start)||!Number.isFinite(end)||start<0||end>r.natural+.01||end<=start||end-start>MAX){inform('Indica inicio y fin válidos, con un máximo de 180 s.');setControls();return;}r.start=start;r.end=Math.min(end,r.natural);inform('');render();show(selected);}
 function updateLevels(){if(!run)return;const t=run.ac.currentTime;run.micGain.gain.setTargetAtTime(Number(el('mixMic').value)/100,t,.04);run.originalGain.gain.setTargetAtTime(Number(el('mixOriginal').value)/100,t,.04);}
 function cleanup(){const g=run;run=null;recorder=null;starting=false;stopping=false;disposeVideo();if(g){clearInterval(g.mixTimer);clearTimeout(g.limitTimer);try{g.music?.stop();}catch(_){}g.input?.getTracks().forEach(t=>t.stop());g.output?.getTracks().forEach(t=>t.stop());g.ac?.close().catch(()=>{});}onClock?.(null);if(clearPending){clearPending=false;clear();return;}render();if(active&&isOpen()&&resources.length)show(selected);}
 function stop(){if(starting&&!recorder){if(run)run.cancelled=true;return;}if(!recorder||recorder.state==='inactive'||stopping)return;stopping=true;setControls();video?.pause();const r=recorder;if(run?.music&&el('mixFade').checked){run.musicGain.gain.setTargetAtTime(0,run.ac.currentTime,.06);setTimeout(()=>{if(r.state!=='inactive')r.stop();},220);}else r.stop();}
 async function start(){
  if(!ready()){inform(reason()||'Espera a que termine la grabación.');return;}
  if(!window.MediaRecorder||!canvas.captureStream||!navigator.mediaDevices?.getUserMedia||!(window.AudioContext||window.webkitAudioContext)){inform('Este navegador no admite la grabación de secuencias. Usa un navegador compatible.');return;}
  if(getAttachments().length>=10){inform('El reporte admite 10 adjuntos. Libera un espacio antes de grabar.');return;}
  const AC=window.AudioContext||window.webkitAudioContext;starting=true;setControls();inform('Preparando micrófono y secuencia…');disposeVideo();
  const g={ac:null,input:null,output:null,music:null,mixTimer:0,limitTimer:0,started:0,cancelled:false,failed:false};run=g;
  try{
   g.ac=new AC();await g.ac.resume();g.input=await navigator.mediaDevices.getUserMedia({audio:true,video:false});if(g.cancelled||!isOpen())throw Error('Grabación cancelada');
   const ac=g.ac,dest=ac.createMediaStreamDestination(),limiter=ac.createDynamicsCompressor(),mic=ac.createMediaStreamSource(g.input),analyser=ac.createAnalyser();g.micGain=ac.createGain();g.originalGain=ac.createGain();g.musicGain=ac.createGain();analyser.fftSize=512;
   mic.connect(g.micGain);g.micGain.connect(analyser);analyser.connect(limiter);g.originalGain.connect(limiter);g.musicGain.connect(limiter);limiter.connect(dest);
   video=newVideo();const original=ac.createMediaElementSource(video);original.connect(g.originalGain);video.muted=false;updateLevels();
   const music=getMusic();if(music){g.music=ac.createBufferSource();g.music.buffer=music;g.music.loop=el('mixLoop').checked;g.music.connect(g.musicGain);g.musicGain.gain.value=Number(el('mixMusic').value)/100;}
   const visual=canvas.captureStream(25);g.output=new MediaStream([...visual.getVideoTracks(),...dest.stream.getAudioTracks()]);const opts={videoBitsPerSecond:2400000,audioBitsPerSecond:96000};const preferred=['video/mp4','video/webm;codecs=vp8,opus','video/webm'].find(m=>MediaRecorder.isTypeSupported?.(m));if(preferred)opts.mimeType=preferred;
   selected=0;render();await show(0,false);if(g.cancelled||g.failed||!isOpen())throw Error('No fue posible preparar la secuencia');
   if(onCountdown&&!await onCountdown(()=>!g.cancelled&&isOpen()&&run===g))throw Error('Grabación cancelada');
   const r=new MediaRecorder(g.output,opts),parts=[];let size=0;recorder=r;r.ondataavailable=e=>{if(e.data.size){parts.push(e.data);size+=e.data.size;if(size>MAX_FILE)stop();}};r.onerror=()=>{g.failed=true;inform('La grabación no pudo completarse.');stop();};
   r.onstop=()=>{const mime=r.mimeType||preferred||'video/webm';const output=new File(parts,'secuencia-'+Date.now()+(mime.includes('mp4')?'.mp4':'.webm'),{type:mime});if(!g.failed&&output.size&&output.size<=MAX_FILE&&getAttachments().length<10){addOutput(output);inform('Grabación finalizada. Video de secuencia agregado al reporte.');onFinished?.();}else inform('No se agregó el video: grabación incompleta o límite de archivos excedido.');cleanup();};
   g.started=performance.now();segmentStarted=g.started;r.start(1000);if(g.music){if(el('mixFade').checked){g.musicGain.gain.setValueAtTime(0,ac.currentTime);g.musicGain.gain.linearRampToValueAtTime(Number(el('mixMusic').value)/100,ac.currentTime+.35);}g.music.start();}
   if(resources[0].kind==='video'){try{await video.play();}catch(e){g.failed=true;inform('El navegador bloqueó la reproducción del video.');stop();return;}segmentStarted=performance.now();}
   if(run!==g||stopping)return;
   const samples=new Float32Array(analyser.fftSize);g.mixTimer=setInterval(()=>{if(!run||stopping)return;analyser.getFloatTimeDomainData(samples);let sum=0;for(const x of samples)sum+=x*x;const duck=el('mixDuck').checked&&Math.sqrt(sum/samples.length)>.025;g.musicGain.gain.setTargetAtTime(Number(el('mixMusic').value)/100*(duck?.25:1),ac.currentTime,.08);},70);g.limitTimer=setTimeout(stop,LIMIT*1000);
   starting=false;inform('Grabando secuencia. Pulsa detener para finalizar.');setControls();
  }catch(e){inform('No fue posible iniciar la secuencia: '+e.message);cleanup();}
 }
 function close(){if(starting||recorder)stop();else disposeVideo();cancelAnimationFrame(frame);frame=0;active=false;previewPlaying=false;canvas.hidden=true;panel.hidden=true;el('mixOriginalWrap').hidden=true;}
 function clear(){if(locked()){clearPending=true;stop();return;}serial++;disposeVideo();for(const r of resources)URL.revokeObjectURL(r.url);resources.length=0;selected=0;inform('');render();blank();}
 el('seqAdd').onclick=()=>el('seqFiles').click();el('seqFiles').onchange=e=>{const files=Array.from(e.target.files);e.target.value='';addMany(files);};
 el('seqFromReport').onchange=e=>{const raw=e.target.value;e.target.value='';if(raw!==''){const f=getAttachments()[Number(raw)];if(f)addMany([f]);}};
 el('seqKind').onchange=e=>{const r=resources[selected];if(r&&r.kind!=='video'&&!locked()){r.kind=e.target.value;render();}};
 el('seqDuration').onchange=e=>{const r=resources[selected];if(r&&r.kind!=='video'&&!locked()){r.duration=Math.max(1,Math.min(MAX,Number(e.target.value)||5));render();}};
 el('seqAdvance').onchange=()=>{setControls();if(reason())inform(reason());else inform('');};el('seqStart').onchange=updateTrim;el('seqEnd').onchange=updateTrim;el('seqPrev').onclick=()=>select(selected-1);el('seqNext').onclick=()=>select(selected+1);
 el('seqLeft').onclick=()=>move(-1);el('seqRight').onclick=()=>move(1);el('seqRemove').onclick=remove;el('seqPreview').onclick=()=>{if(previewPlaying){video?.pause();previewPlaying=false;setControls();}else show(selected,true);};
 el('mixOriginal').oninput=()=>{el('mixOriginalValue').value=el('mixOriginal').value+'%';updateLevels();};
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&locked())stop();});
 blank();
 return {setActive,refreshAttachments,ready,reason,locked,recording:()=>!!recorder,starting:()=>starting,stopping:()=>stopping,start,stop,close,clear,updateLevels,refresh:render,hasResources:()=>resources.length>0};
}
