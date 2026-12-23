const CACHE='ironwatch-v2.1',SHELL_CACHE='ironwatch-shell',D3_CACHE='ironwatch-3d';
const FILES=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','icon-maskable.png','apple-touch-icon.png'];
// каждый файл кэшируется отдельно: если какой-то не загрузился, остальные всё равно сохраняются
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>Promise.all(FILES.map(u=>fetch(new Request(u,{cache:'reload'})).then(r=>{if(r.ok)return c.put(u,r)}).catch(()=>{})))).then(()=>caches.match('index.html')).then(r=>{if(!r)throw new Error('index.html не загрузился')}));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE&&x!==SHELL_CACHE&&x!==D3_CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
const timeout=ms=>new Promise((_,rej)=>setTimeout(()=>rej('timeout'),ms));
// любая сохранённая копия главной страницы, даже если адрес открыт с другим регистром букв
async function anyPage(req){
  const tries=[req,'index.html','./'];for(const t of tries){const r=await caches.match(t,{ignoreSearch:true});if(r)return r}
  for(const name of await caches.keys()){const c=await caches.open(name);for(const k of await c.keys()){const p=new URL(k.url).pathname.toLowerCase();if(p.endsWith('/index.html')||p.endsWith('/'))return c.match(k)}}
  return new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="background:#0A0E13;color:#EDF1F5;font:16px system-ui;padding:32px"><h2>Iron Watch</h2><p>Приложение ещё не сохранено в памяти телефона.</p><p>Открой его один раз с интернетом и подожди 10 секунд. Потом оно будет работать без сети.</p><p style="color:#8693A4">Твои тренировки при этом не пропали.</p>',{headers:{'Content-Type':'text/html; charset=utf-8'}});
}
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET'||new URL(req.url).origin!==location.origin)return;
  if(new URL(req.url).pathname.includes('/3d/'))return; // 3D-анимациями управляет само приложение
  const page=req.mode==='navigate'||req.url.endsWith('.html')||req.url.endsWith('/');
  if(page){
    // свежая страница из сети, если интернет есть; без связи – из памяти телефона
    e.respondWith(Promise.race([fetch(req,{cache:'no-store'}),timeout(4000)]).then(res=>{
      if(res&&res.ok){const c=res.clone(),c2=res.clone();caches.open(CACHE).then(x=>x.put('index.html',c));caches.open(SHELL_CACHE).then(x=>x.put('index.html',c2));return res}
      return anyPage(req)}).catch(()=>anyPage(req)));
    return;
  }
  e.respondWith(caches.match(req,{ignoreSearch:true}).then(r=>r||fetch(req).then(res=>{if(res.ok){const c=res.clone();caches.open(CACHE).then(x=>x.put(req,c))}return res}).catch(()=>new Response('',{status:504}))));
});
