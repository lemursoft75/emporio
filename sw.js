// Deja Emporio guardado en el dispositivo para abrirlo sin conexión. `vite.config.ts` pone las versiones y lo copia a dist.
const JUEGO = 'emporio-juego-0490cf194b', MEDIOS = 'emporio-medios-05fb95dd7a'
const BASE = ['./', './manifest.webmanifest', './icono-192.png', './icono-512.png', './icono-mascara.png', './apple-touch-icon.png'], GRANDES = ['./musica.mp3', './inicio.mp4']
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(JUEGO).then(c => c.addAll(BASE.map(u => new Request(u, { cache: 'no-cache' }))))) })
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('emporio-') && k !== JUEGO && k !== MEDIOS).map(k => caches.delete(k)))).then(() => self.clients.claim())))
// La música y el video se guardan después, para no retrasar el juego.
self.addEventListener('message', e => {
  if (e.data !== 'guarda') return
  e.waitUntil(caches.open(MEDIOS).then(c => Promise.all(GRANDES.map(async u => { if (!(await c.match(u))) await c.add(u) }))).then(() => e.source?.postMessage('lista'), () => { /* se intenta la próxima vez */ }))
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
