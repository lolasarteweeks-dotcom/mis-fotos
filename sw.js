// Mis fotos: responde a la página con lo guardado en el espacio privado de GitHub. Aquí no hay fotos ni claves escritas.
const PR=self.location.hostname==='localhost',DU=PR?'prueba':self.location.hostname.split('.')[0],API=(PR?self.location.origin+'/api':'https://api.github.com')+'/repos/'+DU+'/mis-fotos-datos/';
const FIJO='app-4',DAT='datos',MIN='mini',FOT='foto',MAXF=600,BASE=new URL('./',self.location).pathname;
self.addEventListener('install',e=>e.waitUntil(caches.open(FIJO).then(c=>c.addAll(['./','manifest.webmanifest','icono-180.png','icono-512.png'])).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(l=>Promise.all(l.filter(x=>x.startsWith('app-')&&x!==FIJO).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
const js=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
const lee=async k=>{const r=await(await caches.open(DAT)).match('/'+k);return r?r.json():null},guarda=async(k,v)=>(await caches.open(DAT)).put('/'+k,js(v));
class Llave extends Error{}
async function gh(p,o={}){
 const t=await lee('clave');if(!t)throw new Llave();
 const r=await fetch((API+p).replace(/\/$/,''),{...o,cache:'no-store',headers:{Accept:'application/vnd.github.raw+json','X-GitHub-Api-Version':'2022-11-28',...o.headers,Authorization:'Bearer '+t}});
 if(r.status===401)throw new Llave();return r;
}
const ruta=p=>'contents/'+p.split('/').map(encodeURIComponent).join('/')+'?ref=main';
let IX=null;
async function indice(){return IX||(IX=await lee('indice'))}
async function datos(){
 const t0=Date.now();let ix=await indice(),red=true,L=await lee('cambios')||{};
 try{
  const r=await gh(ruta('indice.json'));if(r.status===404)throw new Error('vacio');if(!r.ok)throw new Error(r.status);ix=IX=await r.json();await guarda('indice',ix);
  const c=await gh(ruta('cambios'),{headers:{Accept:'application/vnd.github+json'}}),l=c.ok?(await c.json()).filter(x=>x.name.endsWith('.json')).map(x=>x.name):[];if(!c.ok&&c.status!==404)throw new Error(c.status);
  const N={};for(const n of l){if(L[n])N[n]=L[n];else{const q=await gh(ruta('cambios/'+n));if(q.ok)N[n]=await q.json()}}
  for(const n in L)if(!N[n]&&Date.parse(L[n].cuando)>ix.ts*1000)N[n]=L[n];const L2=await lee('cambios')||{};for(const n in L2)if(!N[n]&&Date.parse(L2[n].cuando)>=t0)N[n]=L2[n];L=N;await guarda('cambios',L);
 }catch(e){if(e instanceof Llave)return js({clave:1},401);red=false;if(!ix)return js({error:e.message},503)}
 const C={},ET=ix.etiquetas.slice();let n=0;Object.keys(L).sort().forEach(k=>{const j=L[k];Object.assign(C,j.fotos||{});n+=Object.keys(j.fotos||{}).length;(j.etiquetas||[]).forEach(x=>ET.includes(x)||ET.push(x))});
 return js({version:2,fotos:ix.fotos,cambios:C,etiquetas:ET,grupos:{},estado:{app:1,red,ts:ix.ts,pend:Object.keys(C).length,quitar:ix.quitar||0,emb:ix.emb||'',sin:(ix.sin||[]).length}});
}
async function cambios(req){
 try{
  const j=await req.json();j.cuando=new Date().toISOString();const n=j.cuando.replace(/[:.]/g,'-')+'-'+Math.random().toString(36).slice(2,6)+'.json',b=new TextEncoder().encode(JSON.stringify(j));let s='';b.forEach(x=>s+=String.fromCharCode(x));
  for(let i=0;i<5;i++){const r=await gh('contents/cambios/'+n,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:'cambios',branch:'main',content:btoa(s)})});
   if(r.ok){const L=await lee('cambios')||{};L[n]=j;await guarda('cambios',L);return js({ok:true})}if(r.status!==409&&r.status!==422)break;await new Promise(z=>setTimeout(z,600*(i+1)))}
 }catch(e){if(e instanceof Llave)return js({clave:1},401)}
 return js({},503);
}
// todas las miniaturas pequeñas juntas, para «Organizar»: una sola descarga que se queda guardada
async function embudo(n){const c=await caches.open(MIN),u='/embudo/'+n;let r=await c.match(u);if(r)return r;
 try{r=await gh(ruta('embudo.'+n.split('.')[1]));if(!r.ok)return new Response('',{status:404});const o=new Response(await r.blob());for(const q of await c.keys())if(new URL(q.url).pathname.startsWith('/embudo/')&&!q.url.includes(n.split('.')[0]))await c.delete(q);await c.put(u,o.clone());return o}catch(e){return new Response('',{status:503})}}
const PK=new Map(),BJ=new Map();
async function paquete(n){
 if(PK.has(n)){const b=PK.get(n);PK.delete(n);PK.set(n,b);return b}if(BJ.has(n))return BJ.get(n);
 const p=(async()=>{const u='/mini/'+n,c=await caches.open(MIN);let r=await c.match(u);if(!r){r=await gh(ruta('mini/'+String(n).padStart(4,'0')+'.bin'));if(!r.ok)throw new Error('mini');await c.put(u,r.clone())}
  const b=await r.arrayBuffer();PK.set(n,b);while(PK.size>12)PK.delete(PK.keys().next().value);return b})();BJ.set(n,p);try{return await p}finally{BJ.delete(n)}
}
async function mini(k){const ix=await indice(),m=ix&&ix.mini[k];if(!m)return new Response('',{status:404});try{const b=await paquete(m[0]);return new Response(b.slice(m[1],m[1]+m[2]),{headers:{'Content-Type':'image/jpeg'}})}catch(e){return new Response('',{status:503})}}
async function foto(k){
 const ix=await indice(),x=ix&&ix.fotos.find(f=>f.k===k);if(!x||x.t==='v')return new Response('',{status:404});const c=await caches.open(FOT),u='/foto/'+k+(x.v?'-'+x.v:'');let r=await c.match(u);if(r)return r;
 try{r=await gh(ruta('foto/'+k+'.jpg'));if(!r.ok)return new Response('',{status:404});const o=new Response(await r.blob(),{headers:{'Content-Type':'image/jpeg'}});await c.put(u,o.clone());const l=await c.keys();if(l.length>MAXF)await Promise.all(l.slice(0,50).map(q=>c.delete(q)));return o}catch(e){return new Response('',{status:503})}}
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);if(u.origin!==self.location.origin||!u.pathname.startsWith(BASE)||u.pathname.startsWith('/api/'))return;const p=u.pathname.slice(BASE.length);
 if(p==='datos')return e.respondWith(datos());if(p==='cambios'&&e.request.method==='POST')return e.respondWith(cambios(e.request));
 if(p.startsWith('embudo/'))return e.respondWith(embudo(p.slice(7)));if(p.startsWith('m/'))return e.respondWith(mini(p.slice(2)));if(p.startsWith('f/'))return e.respondWith(foto(p.slice(2)));
 if(p===''||p==='index.html')return e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok){const c=r.clone();caches.open(FIJO).then(x=>x.put('./',c))}return r}).catch(()=>caches.match('./')));
 e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)));
});
self.addEventListener('message',e=>{const f=async()=>{
 if(e.data.clave!==undefined){await guarda('clave',e.data.clave);let r=0;try{r=(await gh('')).status}catch(x){r=x instanceof Llave?401:0}if(r!==200)await(await caches.open(DAT)).delete('/clave');e.ports[0].postMessage(r)}
 if(e.data.salir){IX=null;PK.clear();for(const k of[DAT,MIN,FOT])await caches.delete(k);e.ports[0].postMessage(1)}};e.waitUntil(f())});
