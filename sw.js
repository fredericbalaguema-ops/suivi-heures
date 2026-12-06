// =====================================================
// SERVICE WORKER : fait fonctionner l'appli sans réseau
// =====================================================

// Changez ce nom à chaque nouvelle version de l'appli.
// L'ancien cache est alors supprimé et les téléphones récupèrent les nouveaux fichiers.
const VERSION = "suivi-heures-v5";

// Les fichiers gardés en mémoire pour le mode hors ligne
const FICHIERS = [
  "./", "./index.html", "./style.css", "./app.js",
  "./manifest.webmanifest", "./icon-192.png", "./icon-512.png"
];

// Installation : on range les fichiers dans le cache
self.addEventListener("install", function (evenement) {
  evenement.waitUntil(
    caches.open(VERSION).then(function (cache) { return cache.addAll(FICHIERS); })
  );
  self.skipWaiting();   // la nouvelle version prend la place tout de suite
});

// Activation : on supprime les caches des anciennes versions
self.addEventListener("activate", function (evenement) {
  evenement.waitUntil(
    caches.keys().then(function (noms) {
      return Promise.all(noms.filter(function (nom) { return nom !== VERSION; })
                             .map(function (nom) { return caches.delete(nom); }));
    }).then(function () { return self.clients.claim(); })
  );
});

// Chaque demande : on essaie le réseau d'abord (pour avoir la dernière version),
// et si le réseau est absent on utilise la copie gardée.
self.addEventListener("fetch", function (evenement) {
  const demande = evenement.request;
  const meme_site = new URL(demande.url).origin === self.location.origin;
  if (demande.method !== "GET" || !meme_site) { return; }   // on ne touche qu'aux fichiers de l'appli

  evenement.respondWith(
    fetch(demande).then(function (reponse) {
      const copie = reponse.clone();
      caches.open(VERSION).then(function (cache) { cache.put(demande, copie); });
      return reponse;
    }).catch(function () {
      return caches.match(demande, { ignoreSearch: true }).then(function (gardee) {
        return gardee || caches.match("./index.html");
      });
    })
  );
});
