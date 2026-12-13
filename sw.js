/* RéviDS : service worker de la version web (PWA iPhone). Met toute l'appli en cache pour un usage 100 % hors ligne.
   Les données (quiz, fiches, notes) ne sont jamais dans ce cache : localStorage / IndexedDB de l'appareil
   (version publique), ou serveur + IndexedDB (version perso, requêtes vers un autre domaine : jamais interceptées).
   À chaque modification de l'appli : augmenter VERSION, sinon les téléphones gardent l'ancienne version. */
const VERSION = "revids-v6";
const FILES = [
  "./",
  "index.html",
  "app.css",
  "app.js",
  "config.js",
  "commun/jeu.js",
  "manifest.webmanifest",
  "icons/icon-180.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "fonts/bricolage-500.woff2",
  "fonts/bricolage-700.woff2",
  "fonts/bricolage-800.woff2",
  "fonts/atkinson-400.woff2",
  "fonts/atkinson-700.woff2"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith("revids-") && k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Cache d'abord ; une page demandée (navigation) reçoit toujours index.html, même hors ligne
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  if (req.mode === "navigate") {
    e.respondWith(caches.match("index.html").then(r => r || fetch(req)));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(r => r || fetch(req)));
});
