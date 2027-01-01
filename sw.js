// Offline-Modus: Die ganze App wird bei der Installation gespeichert und immer aus EINEM Stand
// ausgeliefert. Neue Versionen lädt der Browser im Hintergrund, sie gelten ab dem nächsten Start.
const PREFIX = 'skyo-shell-';
const CACHE = PREFIX + '__BUILD__'; // setzt .github/workflows/deploy.yml
const FILES = [
  './', './manifest.webmanifest', './css/app.css',
  './js/app.js', './js/logic.js', './js/sayings.js', './js/scenes.js', './js/sound.js', './js/icons.js', './js/native.js', './js/photo.js', './js/fx.js', './js/share.js', './js/wheel.js', './js/version.js',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png',
];

self.addEventListener('install', (e) => {
  // addAll bricht ab, wenn eine Datei fehlt – dann läuft die alte Version einfach weiter
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  // Nur EIGENE Caches löschen: Unter werkdoc.github.io teilen sich alle Apps den Speicher
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE)
    .then((c) => c.match(request.mode === 'navigate' ? './' : request, { ignoreSearch: true }))
    .then((hit) => hit || fetch(request)));
});
