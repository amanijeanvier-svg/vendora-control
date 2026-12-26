/* VENDORA AI — service worker minimal.
   Règles de sécurité : on ne met JAMAIS en cache les requêtes vers un autre site
   (Supabase, bibliothèques) ni les requêtes non-GET : les données commerciales
   (commandes, stock, clients) viennent toujours du serveur. */
const CACHE = "vendora-shell-v22";
const SHELL = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "vendora-abonnement.js", "vendora-config.js", "vendora-grades.js", "vendora-grades.css", "vendora-theme.js", "vendora-dark.css", "vendora-identity.css", "vendora-stats.js", "vendora-stats.css", "vbot.js", "vbot.css", "vbot-guide.js", "vbot-events.js", "vbot-coach.js", "vbot-vendora.js", "vbot-vendora.css", "vbot-perso.js", "vbot-perso.css", "vbot-intelligence-core.js", "vbot-intelligence.js", "vbot-intelligence.css", "vendora-assistant.js", "vendora-studio.js", "vendora-studio.css", "vendora-categories.js"];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => Promise.all(SHELL.map(url => cache.add(url).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;       // Supabase, CDN : jamais touchés
  if (url.pathname.endsWith("/sw.js")) return;

  if (request.mode === "navigate") {
    // Page : le réseau d'abord (les mises à jour arrivent tout de suite), cache si hors ligne.
    event.respondWith(
      fetch(request).then(response => {
        if (response.ok) { const copy = response.clone(); caches.open(CACHE).then(c => c.put("index.html", copy)); }
        return response;
      }).catch(() => caches.match("index.html").then(r => r || caches.match("./")))
    );
    return;
  }

  // Scripts et styles de l'application : le réseau d'abord, pour ne jamais rester sur une ancienne version.
  if (request.destination === "script" || request.destination === "style") {
    event.respondWith(
      fetch(request).then(response => {
        if (response.ok) { const copy = response.clone(); caches.open(CACHE).then(c => c.put(request, copy)); }
        return response;
      }).catch(() => caches.match(request))
    );
    return;
  }

  // Icônes et manifeste : cache avec mise à jour en arrière-plan.
  event.respondWith(
    caches.match(request).then(cached => {
      const network = fetch(request).then(response => {
        if (response.ok) { const copy = response.clone(); caches.open(CACHE).then(c => c.put(request, copy)); }
        return response;
      }).catch(() => cached);
      return cached || network;
    })
  );
});
