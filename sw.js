// Always open the published game. Never keep a second copy of its assets or save.
self.addEventListener("fetch",event=>{
  if(event.request.mode!=="navigate")return;
  event.respondWith(fetch(event.request,{cache:"no-cache"}).catch(()=>new Response(
    `<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <title>BlackFox</title><style>body{background:#0c1622;color:#fff;text-align:center;margin:32vh 6vw 0;font:16px system-ui}h1,a{color:#ffd590}a{display:inline-block;padding:16px}</style>
    <h1>BlackFox</h1><p>Для запуска игры нужен интернет.</p><a href="./">Попробовать снова</a></html>`,
    {headers:{"Content-Type":"text/html; charset=utf-8"}})));
});
