/* L'appli marche sans réseau ; une nouvelle version remplace l'ancienne d'un bloc */
const V='cave-37ec66d5af',F=["./", "figtree-latin-400-normal.woff2", "figtree-latin-500-normal.woff2", "figtree-latin-600-normal.woff2", "figtree-latin-700-normal.woff2", "figtree-latin-800-normal.woff2", "icone-180.png", "icone-192.png", "icone-512.png", "installer.html", "manifest.webmanifest", "telephone.js"];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(L=>Promise.all(L.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
 if(e.request.mode==='navigate'&&!/\/(index\.html|installer\.html)?$/.test(u.pathname))return;const page=e.request.mode==='navigate'&&!u.pathname.endsWith('installer.html');e.respondWith(caches.open(V).then(c=>c.match(page?'./':e.request,{ignoreSearch:true})).then(x=>x||fetch(e.request)))});
