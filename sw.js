/* RéviDS : service worker de la version web (PWA iPhone). Met toute l'appli en cache pour un usage 100 % hors ligne.
   Les données (quiz, fiches, notes) ne sont jamais dans ce cache : localStorage / IndexedDB de l'appareil
   (version publique), ou serveur + IndexedDB (version perso, requêtes vers un autre domaine : jamais interceptées).
   À chaque modification de l'appli : augmenter VERSION, sinon les téléphones gardent l'ancienne version. */
const VERSION = "revids-v9";
const FILES = [
  "./",
  "index.html",
  "app.css",
  "app.js",
  "config.js",
  "commun/jeu.js",
  "commun/boutique.js",
  "cadres.css",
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

// Réseau d'abord (la dernière version dès que le serveur répond, en moins de 3 s), copie en cache pour le hors ligne.
// Avant (v1 à v7) : cache d'abord, une nouvelle version ne s'affichait qu'après plusieurs ouvertures.
// Une page demandée (navigation) reçoit index.html, même hors ligne.
const DELAI = 3000;
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  const cle = req.mode === "navigate" ? "index.html" : req;
  e.respondWith((async () => {
    const cache = await caches.open(VERSION);
    try {
      const r = await Promise.race([fetch(req, { cache: "no-cache" }), new Promise((_, non) => setTimeout(() => non(new Error("lent")), DELAI))]);
      if (r && r.ok && r.type === "basic") cache.put(cle, r.clone()).catch(() => {});
      return r;
    } catch (err) {
      const c = await caches.match(cle, { ignoreSearch: true });
      return c || Response.error();
    }
  })());
});
