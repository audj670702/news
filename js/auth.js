// SCaD NEWS · SYS/MRD v0.1.2. Identity only from validated server response.
const API='https://www.scad.mx/_functions', AUTH='https://www.scad.mx/sys-autenticacion', KEY='mrd.sys.token';
let volatile='', generation=0;
const get=()=>{try{return localStorage.getItem(KEY)||volatile;}catch{return volatile;}};
const set=t=>{volatile=t;try{t?localStorage.setItem(KEY,t):localStorage.removeItem(KEY);}catch{}};
const $=id=>document.getElementById(id);
function capture(){
  const u=new URL(location.href), returned=new URLSearchParams(u.hash.slice(1)).get('t');
  if(u.searchParams.get('logoutDone')==='1')set('');
  if(returned){set(returned);u.hash='';}
  for(const key of ['memberId','enteOperador','codigoContexto','logoutDone','t'])u.searchParams.delete(key);
  history.replaceState(null,'',u.pathname+u.search+u.hash);
}
function go(logout=false){
  const u=new URL(AUTH);
  u.searchParams.set('app','MRD');u.searchParams.set('returnUrl',location.origin+location.pathname);
  if(logout)u.searchParams.set('logout','1');
  location.assign(u.href);
}
async function request(name,token,method='GET'){
  const headers={Authorization:'Bearer '+token};
  if(method==='POST')headers['Content-Type']='application/json';
  const r=await fetch(API+'/'+name,{method,headers,credentials:'omit',cache:'no-store',mode:'cors',...(method==='POST'?{body:'{}'}:{})});
  return {status:r.status,ok:r.ok,data:await r.json().catch(()=>null)};
}
function avatar(el,profile){
  el.replaceChildren();
  const fallback=()=>{el.textContent=(profile.nombreVisible||'U').trim().split(/\s+/).slice(0,2).map(s=>s[0]||'').join('').toUpperCase();};
  fallback();
  if(typeof profile.avatar==='string'&&profile.avatar.startsWith('https://static.wixstatic.com/')){
    const img=document.createElement('img');img.alt='';img.referrerPolicy='no-referrer';img.addEventListener('error',fallback,{once:true});img.src=profile.avatar;el.replaceChildren(img);
  }
}
export function initAccount({setMenu,menuPanel}){
  capture();let signed=false;
  const main=$('accountMain'),status=$('accountStatus');
  function render(profile=null,message=''){
    signed=!!profile;
    $('loginFace').hidden=signed;$('accountFace').hidden=!signed;
    $('identityMenu').hidden=!signed;$('staffActions').hidden=!signed;
    $('logout').hidden=!signed&&!get();$('staffDivider').hidden=!signed&&!get();
    for(const link of menuPanel.querySelectorAll('[data-access]'))link.hidden=!signed||profile.accesos?.[link.dataset.access]!==true;
    if(profile){
      $('accountName').textContent=profile.nombreVisible||'Usuario';$('menuName').textContent=profile.nombreVisible||'Usuario';
      $('menuEmail').textContent=profile.email||'';avatar($('accountAvatar'),profile);avatar($('menuAvatar'),profile);
    }else{$('accountName').textContent='';$('menuName').textContent='';$('menuEmail').textContent='';}
    main.setAttribute('aria-label',signed?'Cuenta y menú de usuario':'Iniciar sesión');
    status.textContent=message;status.hidden=!message;
  }
  async function verify(){
    const ticket=++generation, token=get();
    if(!token){render();return;}
    try{
      let result=await request('mrdPwaContext',token);
      if(ticket!==generation)return;
      if(result.status===401){
        const fresh=await request('mrdTokenRefresh',token,'POST');
        if(ticket!==generation)return;
        if(fresh.status===401){set('');render(null,'Sesión vencida. Inicia sesión.');return;}
        if(!fresh.ok||!fresh.data?.ok||typeof fresh.data.token!=='string')throw Error('REFRESH');
        set(fresh.data.token);
        result=await request('mrdPwaContext',fresh.data.token);
      }
      if(ticket!==generation)return;
      if(result.status===401){set('');render(null,'Sesión no autorizada.');return;}
      if(!result.ok||result.data?.ok!==true||result.data.version!=='MRD_SESION_v0.0.3'||result.data.codigoContexto!=='EO019-MRD-FOROINF'||!result.data.accesos)throw Error('CONTEXT');
      render(result.data);
    }catch{if(ticket===generation)render(null,'No se pudo verificar la sesión MRD. Reintenta al conectarte.');}
  }
  main.onclick=()=>{if(signed)setMenu(menuPanel.hidden);else go();};
  $('logout').onclick=()=>{generation++;set('');render();go(true);};
  window.addEventListener('storage',e=>{if(e.key===KEY){volatile='';render();verify();}});
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')verify();});
  window.addEventListener('pageshow',e=>{if(e.persisted)verify();});
  verify();
}
