/* SCaD NEWS v0.1.1 · instalación PWA; reproducción delegada al monitor TVD. */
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
  var menu=document.getElementById('publicMenu'),publicDialogs=['contacto','privacidad','condiciones'];
  function showPublic(id){
    if(publicDialogs.indexOf(id)<0)return;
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