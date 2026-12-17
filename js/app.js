/* SCaD NEWS v0.1.0 · instalación PWA; reproducción delegada al monitor TVD. */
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
  if('serviceWorker' in navigator)window.addEventListener('load',function(){navigator.serviceWorker.register('./service-worker.js').catch(function(e){console.warn('SCaD NEWS: service worker no disponible',e);});});
})();