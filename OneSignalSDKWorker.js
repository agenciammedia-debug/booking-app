// Recuerda qué aviso se tocó: a veces el iPhone abre Booking en su inicio y pierde a dónde iba. Booking lo lee y lleva a esa pantalla
const AVISO = '/booking-app/__aviso';
self.addEventListener('notificationclick', e => {
  try {
    const n = e.notification.data || {}, b = (n.actionButtons || []).find(x => e.action && x.actionId === e.action);
    const u = (b && b.launchURL) || n.launchURL || n.url || '';
    if (u.indexOf(self.location.origin + "/booking-app/") === 0) e.waitUntil(caches.open('aviso').then(c => c.put(AVISO, new Response(JSON.stringify({ u: u, t: Date.now() })))));
  } catch (x) {}
});

importScripts("https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js");

const CACHE_APP = 'booking-v1';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

// Ya abrió la pantalla del aviso: no se vuelve a llevar ahí
const yaAbrio = async url => {
  const c = await caches.open('aviso'), r = await c.match(AVISO);
  if (r && (await r.json()).u === url) await c.delete(AVISO);
};

// Solo páginas de la app: red primero, copia guardada si no hay internet
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || req.mode !== 'navigate') return;
  e.waitUntil(yaAbrio(req.url).catch(() => {}));
  const u = new URL(req.url); u.search = '';
  const clave = u.toString();
  e.respondWith(
    fetch(req)
      .then(res => {
        const copia = res.clone();
        caches.open(CACHE_APP).then(c => c.put(clave, copia));
        return res;
      })
      .catch(() => caches.match(clave))
  );
});
