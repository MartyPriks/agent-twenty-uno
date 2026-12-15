// Garde l'app sous la main hors connexion (les données, elles, viennent toujours du tableau).
const CACHE = "agent-v5"
const FICHIERS = ["./", "index.html", "style.css", "build/main.js", "manifest.webmanifest", "icones/icone-192.png", "icones/avatar-martin.png", "icones/avatar-nino.png", "mascotte.glb", "mascotte.json"]

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS.map((f) => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting()))
})
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((cles) => Promise.all(cles.filter((c) => c !== CACHE).map((c) => caches.delete(c)))).then(() => self.clients.claim()))
})
// Réseau d'abord, en demandant toujours au site s'il y a plus récent (sinon le navigateur garde l'ancienne version 10 minutes) ; cache si pas de réseau. Jamais pour le tableau.
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url)
  if (e.request.method !== "GET" || url.origin !== location.origin) return
  e.respondWith(
    fetch(e.request, { cache: "no-cache" })
      .then((r) => {
        const copie = r.clone()
        caches.open(CACHE).then((c) => c.put(e.request, copie))
        return r
      })
      .catch(() => caches.match(e.request)),
  )
})
