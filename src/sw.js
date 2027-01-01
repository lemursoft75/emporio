// Deja Emporio guardado en el dispositivo para abrirlo sin conexión. `vite.config.ts` pone las versiones y lo copia a dist.
const JUEGO = 'emporio-juego-__JUEGO__', MEDIOS = 'emporio-medios-__MEDIOS__'
/** Dibujos: cada nombre lleva su huella, así que lo guardado sirve para siempre y solo se baja lo nuevo. */
const DIBUJOS = 'emporio-dibujos', LISTA = '__DIBUJOS__', VERSION = '__VERSION__'
const BASE = ['./', './manifest.webmanifest', './icono-192.png', './icono-512.png', './icono-mascara.png', './apple-touch-icon.png'], GRANDES = ['./musica.mp3', './inicio.mp4', './posada-chica.mp4', './posada-grande.mp4']
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(JUEGO).then(c => c.addAll(BASE.map(u => new Request(u, { cache: 'no-cache' }))))) })
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('emporio-') && k !== JUEGO && k !== MEDIOS && k !== DIBUJOS).map(k => caches.delete(k)))).then(() => self.clients.claim())))
async function guardaDibujos(version) {
  const c = await caches.open(DIBUJOS), hay = new Set((await c.keys()).map(r => r.url)), quiero = LISTA.map(u => new URL(u, self.registration.scope).href), faltan = quiero.filter(u => !hay.has(u))
  await Promise.all([0, 1, 2, 3, 4, 5].map(async () => { for (let u; (u = faltan.shift());) await c.add(u) }))
  // Lo viejo se borra solo cuando la página abierta ya es de esta versión.
  if (version === VERSION) await Promise.all([...hay].filter(u => !quiero.includes(u)).map(u => c.delete(u)))
}
// Primero los dibujos; la música y los videos se guardan después, para no retrasar el juego.
self.addEventListener('message', e => {
  if (e.data?.guarda === undefined) return
  e.waitUntil(guardaDibujos(e.data.guarda).then(() => caches.open(MEDIOS)).then(c => Promise.all(GRANDES.map(async u => { if (!(await c.match(u))) await c.add(u) }))).then(() => e.source?.postMessage('lista'), () => { /* se intenta la próxima vez */ }))
})
/** Con internet se abre la versión más nueva; sin internet, lenta o con el sitio caído, la guardada. */
async function pagina(e) {
  const c = await caches.open(JUEGO), copia = await c.match('./')
  const red = fetch(e.request.url, { cache: 'no-cache' }).then(async r => { if (r.ok && !r.redirected) await c.put('./', r.clone()); return r })
  if (!copia) return red
  e.waitUntil(red.catch(() => {}))
  const r = await Promise.race([red.catch(() => null), new Promise(s => setTimeout(s, 4000, null))])
  return r && r.ok ? r : copia
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url)
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return
  const resto = u.href.slice(self.registration.scope.length).split(/[?#]/)[0]
  if (e.request.mode === 'navigate') { if (resto === '' || resto === 'index.html') e.respondWith(pagina(e)); return }
  if (!e.request.headers.has('range')) e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)))
})
