// Cambia la versión en cada publicación para que los iPhone descarguen los archivos nuevos.
const CACHE = 'nuevalibreta-6';
const ARCHIVOS = ['./', 'app.js', 'tema.js', 'logic.js', 'iconos.js', 'cripto.js', 'nube.js', 'style.css', 'manifest.webmanifest', 'icono-180.png', 'icono-192.png'];

self.addEventListener('install', (e) => e.waitUntil(
  caches.open(CACHE).then((c) => c.addAll(ARCHIVOS.map((u) => new Request(u, { cache: 'reload' }))))));

self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('nuevalibreta-') && k !== CACHE).map((k) => caches.delete(k))))));

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.open(CACHE)
    .then((c) => c.match(e.request.mode === 'navigate' ? './' : e.request))
    .then((r) => r || fetch(e.request)));
});
