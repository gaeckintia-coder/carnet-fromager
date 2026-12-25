// Mon Carnet Fromager – marche sans Internet (même principe qu'OviLink, Jack 25/12/2026).
// La page est gardée dans le téléphone. Avec du réseau, on prend la dernière version mise sur GitHub (au plus 2,5 s d'attente) ;
// sans réseau, on ouvre la copie gardée. Les données du carnet ne passent jamais par ici (elles restent dans le téléphone et Firebase).
const CACHE='carnet-v2';
const BASE=['./','./index.html','./sync-fromagerie.js','./manifest.webmanifest','./icone-192.png','./icone-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(BASE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.indexOf('carnet-')===0&&n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim()))});
function reseauDabord(e,url,cle){ const net=fetch(url,{cache:'no-cache'}).then(rep=>{ if(rep&&rep.ok){const c=rep.clone(); caches.open(CACHE).then(k=>k.put(cle,c))} return rep});
  e.waitUntil(net.catch(()=>{}));
  return new Promise(res=>{ let fait=false; const garde=()=>caches.match(cle).then(m=>m||caches.match('./'));
    const t=setTimeout(()=>garde().then(m=>{ if(m&&!fait){fait=true; res(m)} }),1200);   // Jack 25/12 soir : 2,5 s → 1,2 s (ouverture lente avec peu de réseau)
    net.then(r=>{ if(!fait){fait=true; clearTimeout(t); res(r)} }).catch(()=>garde().then(m=>{ if(!fait){fait=true; clearTimeout(t); res(m||Response.error())} })) }) }
// Jack 25/12 soir : le module en ligne s'ouvre depuis la copie gardée (sans attendre le réseau) ; la nouvelle version
// se télécharge en arrière-plan et sert à l'ouverture suivante. Il est lu en tête de page : l'attendre bloquait l'écran (blanc).
function copieDabord(e,url,cle){ const net=fetch(url,{cache:'no-cache'}).then(rep=>{ if(rep&&rep.ok){const c=rep.clone(); caches.open(CACHE).then(k=>k.put(cle,c))} return rep});
  e.waitUntil(net.catch(()=>{}));
  return caches.match(cle).then(m=>m||net) }
self.addEventListener('fetch',e=>{const r=e.request; if(r.method!=='GET') return;
  const u=new URL(r.url);
  if(u.origin===location.origin&&/\/sync-fromagerie\.js$/.test(u.pathname)){ e.respondWith(copieDabord(e,u.href,'./sync-fromagerie.js')); return}
  if(r.mode==='navigate'||(u.origin===location.origin&&/\/carnet-fromager\/(index\.html)?$/.test(u.pathname))){ e.respondWith(reseauDabord(e,u.href,'./index.html')); return}
  // icônes, manifeste, Firebase, bibliothèques : la copie gardée d'abord, sinon le réseau (et on garde une copie)
  e.respondWith(caches.match(r).then(m=>m||fetch(r).then(rep=>{ if(rep&&(rep.ok||rep.type==='opaque')){const c=rep.clone(); caches.open(CACHE).then(k=>k.put(r,c))} return rep}).catch(()=>m)))});
