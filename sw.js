// Prefa Scorer service worker: network-first με cache fallback για offline λειτουργία
const CACHE = 'prefa-v1';
const ASSETS = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(ASSETS).catch(() => {})) // αγνόησε αρχεία που λείπουν (π.χ. τοπικά)
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  // Ήχοι για φιρφίρια (φάκελος sounds/): ποτέ από cache, ώστε χωρίς σύνδεση να παίζουν οι ενσωματωμένες προεπιλογές
  if (new URL(e.request.url).pathname.includes('/sounds/')) return;
  // Ραδιόφωνο/stream: ποτέ μέσω service worker (άπειρη ροή, δεν γίνεται cache)
  if (e.request.destination === 'audio' || e.request.destination === 'video' || e.request.headers.has('range') || /radiojar\.com$|^api\.radiofrance\.fr$|^wdvx\.streamguys1\.com$|^www\.ertecho\.gr$|^0\.peerjs\.com$|zeno\.fm$|^stream\.newageradio\.gr$|^i4\.streams\.ovh$|^api\.frequence3\.net$|^api\.radioking\.io$|^eu9\.fastcast4u\.com$|^webinternetradios\.eu$|^uk3\.internet-radio\.com$/.test(new URL(e.request.url).hostname)) return;   // + API «τώρα παίζει» (όνομα τραγουδιού)
  // Network-first: πάντα φρέσκια έκδοση όταν υπάρχει σύνδεση, cache όταν είμαστε offline
  e.respondWith(
    fetch(e.request)
      .then((r) => {
        const copy = r.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
        return r;
      })
      .catch(() =>
        caches.match(e.request, { ignoreSearch: true })
          .then((r) => r || caches.match('./index.html'))
      )
  );
});
