/* Entreno Running · funciona sin conexión. Sube VERSION al publicar cambios. */
var VERSION='entreno-v3';
var CORE=['./','index.html','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png',
  'audio/cuenta_corre.mp3','audio/cuenta_ultima.mp3','audio/cuenta_anda.mp3','audio/cuenta_fin.mp3','audio/mitad.mp3'];
self.addEventListener('install',function(e){
  e.waitUntil(caches.open(VERSION).then(function(c){return c.addAll(CORE)}).then(function(){return self.skipWaiting()}));
});
self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(ks){
    return Promise.all(ks.filter(function(k){return k!==VERSION}).map(function(k){return caches.delete(k)}));
  }).then(function(){return self.clients.claim()}));
});
self.addEventListener('fetch',function(e){
  var r=e.request,u=new URL(r.url);
  if(r.method!=='GET')return;
  if(/\.supabase\.co$/.test(u.hostname))return; /* la sincronización va directa */
  if(r.mode==='navigate'||u.pathname.slice(-1)==='/'||/index\.html$/.test(u.pathname)){
    /* la página: primero red (para ver las novedades), si no hay red, la copia */
    e.respondWith(fetch(r).then(function(res){
      var cp=res.clone();caches.open(VERSION).then(function(c){c.put('index.html',cp)});return res;
    }).catch(function(){return caches.match('index.html')}));
    return;
  }
  /* el resto: copia al instante y se actualiza detrás */
  e.respondWith(caches.match(r).then(function(hit){
    var net=fetch(r).then(function(res){
      if(res&&(res.ok||res.type==='opaque')){var cp=res.clone();caches.open(VERSION).then(function(c){c.put(r,cp)})}
      return res;
    }).catch(function(){return hit});
    return hit||net;
  }));
});
