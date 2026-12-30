import { useEffect, useRef } from 'react'
import * as M from '../motor/motor'
import type { Estado, Empresa } from '../motor/motor'
import { srcLogo } from './Logo'

const A = 40, B = 18 // medio ancho y medio alto de la casilla
const tono = (h: string, f: number) => {
  const n = parseInt(h.slice(1), 16), c = (v: number) => Math.max(0, Math.min(255, Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f)))
  return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`
}
const AGUA: Record<string, string[]> = { cancun: ['#35c4cf', '#2ab7c6'], campeche: ['#4aa7b8', '#419dae'], villahermosa: ['#8a9a62', '#80915a'] }
type C = CanvasRenderingContext2D
const poli = (c: C, col: string, ...p: number[]) => { c.fillStyle = col; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fill() }
const rombo = (c: C, x: number, y: number, k: number, col: string) => poli(c, col, x, y - B * k, x + A * k, y, x, y + B * k, x - A * k, y)
/** Caja isométrica con luz desde la izquierda. */
function caja(c: C, x: number, y: number, k: number, h: number, col: string, techo = tono(col, 0.35)) {
  const a = A * k, b = B * k
  poli(c, col, x - a, y, x, y + b, x, y + b - h, x - a, y - h)
  poli(c, tono(col, -0.24), x + a, y, x, y + b, x, y + b - h, x + a, y - h)
  poli(c, techo, x, y - b - h, x + a, y - h, x, y + b - h, x - a, y - h)
}
function arbol(c: C, x: number, y: number, s: number) {
  c.fillStyle = 'rgba(20,40,25,.28)'; c.beginPath(); c.ellipse(x + 4 * s, y + 1, 9 * s, 4 * s, 0, 0, 7); c.fill()
  c.fillStyle = '#5b4230'; c.fillRect(x - 1.2 * s, y - 8 * s, 2.4 * s, 8 * s)
  for (const [dx, dy, r, col] of [[0, -11, 7, '#2c5a2f'], [-4, -13, 5, '#3b7038'], [4, -14, 5, '#35683a'], [-1, -17, 5, '#4f8743'], [-3, -18, 2.6, '#6c9f52'], [3, -15, 2, '#5d944a']] as [number, number, number, string][]) { c.fillStyle = col; c.beginPath(); c.arc(x + dx * s, y + dy * s, r * s, 0, 7); c.fill() }
}
// Edificios: sprites recortados con arte/recortar.py
const SP: Record<string, HTMLImageElement> = {}, listas = new Set<() => void>()
for (const [ruta, url] of Object.entries(import.meta.glob(['../arte/*.webp', '!../arte/portada.webp'], { eager: true, query: '?inline', import: 'default' }) as Record<string, string>)) {
  const n = ruta.split('/').pop()!.replace('.webp', ''); 
  const i = new Image(); i.onload = () => listas.forEach(f => f()); i.src = url; SP[n] = i
}
const logos: Record<string, HTMLImageElement> = {}
function dibujoLogo(g: Estado) {
  const u = srcLogo(g.logo); if (!u) return null
  if (!logos[u]) { const i = new Image(); i.onload = () => listas.forEach(f => f()); i.src = u; logos[u] = i }
  return logos[u].naturalWidth ? logos[u] : null
}
/** El dibujo original tiene el ángulo más bajo que el mapa: se estira un poco a lo alto. */
const ESTIRA = 1.15
const altoDe = (n: string, ancho: number) => (SP[n]?.naturalWidth ? (SP[n].naturalHeight / SP[n].naturalWidth) * ancho * ESTIRA : 0)
function sprite(c: C, n: string, x: number, y: number, k: number) {
  const w = 2 * A * k, h = altoDe(n, w); if (h) c.drawImage(SP[n], x - w / 2, y + B * k + 2 - h, w, h)
}
const MERIDA = [[0, 2, 3, 5, 6, 7, 8].map(i => 'casa' + i), ['colonial', 'casa1', 'casa4'], ['azotea'], ['torre']]
/** Dibujos de cada ciudad según la altura del edificio: hasta 2 pisos, 3, 4 y 5 o más. */
const CASAS: Record<string, string[][]> = {
  merida: MERIDA,
  campeche: [[2, 4, 8, 3, 5, 7], [0, 6, 1], [0, 1, 6, 3], [1, 5, 7, 0]].map(f => f.map(i => 'campeche' + i)),
  cancun: [[3, 5, 7, 2], [0, 6, 8], [4, 8, 1], [1, 4]].map(f => f.map(i => 'cancun' + i)),
  villahermosa: [[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => 'villahermosa' + i), ...MERIDA.slice(1)],
}
const casa = (g: Estado, t: M.Casilla, x: number, y: number) => { const f = (CASAS[g.ciudad] ?? MERIDA)[Math.max(0, Math.min(5, t.h) - 2)]; return f[(t.c + x * 5 + y * 3) % f.length] }
const TALLERES: Record<string, string> = { granos: 'empacadora', botanas: 'botanas', pan: 'panaderia' }
const local = (e: Empresa) => e.tipo === 'tienda' ? (e.co ? 'rival' : 'tienda') : e.tipo === 'taller' ? TALLERES[e.u.find(u => u?.t === 'produccion' && u.p)?.p ?? ''] ?? 'empacadora' : e.tipo
const KE = 0.9, KC = 0.97
/** Bodega con andenes y camionetas. */
function cedis(c: C, x: number, y: number) {
  caja(c, x, y - 4, 0.8, 26, '#e9edf5', '#c9d1e2')
  const a = A * 0.8, b = B * 0.8
  poli(c, '#e5246f', x - a, y - 25, x, y + b - 25, x, y + b - 30, x - a, y - 30); poli(c, '#b01252', x + a, y - 25, x, y + b - 25, x, y + b - 30, x + a, y - 30)
  for (const t of [0.2, 0.5, 0.8]) { const X = x + a * t, Y = y - 4 + b * (1 - t); poli(c, '#3a4468', X - 4, Y + 1.8, X + 4, Y - 1.8, X + 4, Y - 13.8, X - 4, Y - 10.2) }
  for (const [dx, dy, col] of [[12, 13, '#2436a8'], [27, 6, '#f7c948']] as [number, number, string][]) { caja(c, x + dx, y + dy, 0.15, 9, '#ffffff'); caja(c, x + dx + 5, y + dy + 2.5, 0.09, 6, col) }
}
/** Torre de cristal con el color de la compañía. */
function oficina(c: C, x: number, y: number) {
  caja(c, x, y, 0.8, 7, '#d8dce8'); caja(c, x, y - 7, 0.6, 58, '#5c8fd6', '#dfe6f2')
  const a = A * 0.6, b = B * 0.6; c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1.2; c.beginPath()
  for (let h = 9; h < 58; h += 9) { c.moveTo(x - a, y - 7 - h); c.lineTo(x, y + b - 7 - h); c.lineTo(x + a, y - 7 - h) }
  for (const t of [1 / 3, 2 / 3]) for (const s of [-1, 1]) { c.moveTo(x + s * a * t, y - 7 + b * (1 - t)); c.lineTo(x + s * a * t, y - 65 + b * (1 - t)) }
  c.stroke(); caja(c, x, y - 65, 0.28, 7, '#e5246f')
}
const alto = (e: Empresa) => e.tipo === 'cedis' ? 48 : e.tipo === 'oficina' ? 92 : altoDe(local(e), 2 * A * KE)
function empresa(c: C, x: number, y: number, e: Empresa) {
  if (e.tipo === 'cedis') return cedis(c, x, y)
  if (e.tipo === 'oficina') return oficina(c, x, y)
  sprite(c, local(e), x, y, KE)
  if (e.tipo === 'fabrica') { c.fillStyle = 'rgba(245,245,248,.7)'; for (const [dx, dy, r] of [[-10, -57, 3], [0, -62, 4], [6, -70, 6]]) { c.beginPath(); c.arc(x + dx, y + dy, r, 0, 7); c.fill() } }
}
/** Emblema de cada ciudad, sobre el agua: casillas de ancho, de largo y dónde termina. */
const EMBLEMA: Record<string, [number, number]> = { campeche: [5.28, 14.9], cancun: [2.47, 12.6], villahermosa: [2.49, 12.6] }

/** Transforma casilla → mundo. */
const mx = (x: number, y: number) => (x - y) * A, my = (x: number, y: number) => (x + y) * B

export function dibujar(c: C, g: Estado, sel: { x: number; y: number } | null, z: number, muestra = false) {
  c.imageSmoothingQuality = 'high'
  const em = EMBLEMA[g.ciudad], capa = em ? 15 + Math.floor(em[1]) : -1
  for (let y = 0; y < M.N; y++) for (let x = 0; x < M.N; x++) if (g.mapa[M.idx(x, y)].t === 'agua') agua(c, g, x, y)
  for (let s = 0; s < M.N * 2 - 1; s++) { fila(c, g, sel, s, muestra); if (s === capa && em) {
    const w = (2 + em[0]) * A, h = altoDe(g.ciudad, w); if (h) c.drawImage(SP[g.ciudad], (15.5 - em[1]) * A, (17.5 + em[1]) * B + 3 - h, w, h)
  } }
  rotulos(c, g, sel, z)
}
function agua(c: C, g: Estado, x: number, y: number) {
  const X = mx(x, y), Y = my(x, y)
  rombo(c, X, Y, 1.02, AGUA[g.ciudad]?.[(x + y) % 2] ?? '#38adcf'); if ((x * 7 + y * 3) % 5 === 0) { c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(X - 12, Y); c.quadraticCurveTo(X - 6, Y - 4, X, Y); c.quadraticCurveTo(X + 6, Y + 4, X + 12, Y); c.stroke() }
      if ((x === 17 && y === 7)) { caja(c, X, Y, 0.55, 12, '#d8402f', '#8a94ad'); caja(c, X - 6, Y - 12, 0.16, 12, '#f7c948'); caja(c, X + 8, Y - 12, 0.16, 10, '#38b6b0') } 
}
function fila(c: C, g: Estado, sel: { x: number; y: number } | null, s: number, muestra: boolean) {
  for (let x = 0; x < M.N; x++) {
    const y = s - x; if (y < 0 || y >= M.N) continue
    const t = g.mapa[M.idx(x, y)], X = mx(x, y), Y = my(x, y), e = g.emp.find(f => f.ci === g.ciudad && f.x === x && f.y === y)
    if (t.t === 'agua') continue
    if (t.t === 'selva') { rombo(c, X, Y, 1.02, '#4c7a3c'); arbol(c, X - 13, Y + 2, 1.15); arbol(c, X + 13, Y, 0.95); if (t.c % 2) arbol(c, X, Y + 11, 1.25); continue }
    if (t.t === 'via') {
      rombo(c, X, Y, 1.02, '#85868a')
      c.strokeStyle = '#d9d6cc'; c.lineWidth = 1.5; c.setLineDash([7, 7]); c.beginPath()
      const h = y % 4 === 0 && y < 13, v = x % 4 === 0
      if (h && !(v && y < 13)) { c.moveTo(X - A / 2, Y - B / 2); c.lineTo(X + A / 2, Y + B / 2) } else if (v && !h) { c.moveTo(X + A / 2, Y - B / 2); c.lineTo(X - A / 2, Y + B / 2) }
      c.stroke(); c.setLineDash([]); continue
    }
    if (t.t === 'campo') { rombo(c, X, Y, 1.02, '#8fae55'); if (!e) { rombo(c, X, Y, 0.88, t.c % 3 ? '#9dba63' : '#86a64d'); if (t.c === 1) arbol(c, X + 8, Y + 4, 0.9) } }
    else rombo(c, X, Y, 1.02, t.t === 'parque' ? '#7da254' : '#b5b1a8')
    if (t.t === 'parque') { arbol(c, X - 14, Y + 1, 1); arbol(c, X + 12, Y - 3, 0.85); arbol(c, X + 2, Y + 11, 1.1) }
    if (t.t === 'edificio' && !e) sprite(c, casa(g, t, x, y), X, Y, KC)
    if (!muestra && t.t === 'edificio' && !e && M.seRenta(g, x, y)) { const zz = Y + B - altoDe(casa(g, t, x, y), 2 * A * KC) - 10; poli(c, M.yaListo(g, x, y) ? '#0b7a55' : '#d81b63', X - 6, zz, X + 6, zz, X, zz + 11); const li = M.yaListo(g, x, y); c.fillStyle = li ? '#0b7a55' : '#d81b63'; c.beginPath(); c.roundRect(X - 17, zz - 16, 34, 17, 5); c.fill(); c.fillStyle = '#fff'; c.font = '700 11px "Figtree Variable",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(li ? 'Lista' : 'Renta', X, zz - 7) }
    if (t.t === 'puerto') { caja(c, X, Y, 0.9, 6, '#8a94ad'); caja(c, X - 12, Y - 6, 0.3, 12, '#e5246f'); caja(c, X + 10, Y - 8, 0.3, 12, '#2436a8'); caja(c, X, Y, 0.3, 12, '#f7c948') }
    if (t.t === 'lote' && !e) { rombo(c, X, Y, 0.86, '#b9ae84'); c.strokeStyle = '#857a50'; c.lineWidth = 1.5; c.setLineDash([5, 4]); c.beginPath(); c.moveTo(X, Y - B * 0.8); c.lineTo(X + A * 0.8, Y); c.lineTo(X, Y + B * 0.8); c.lineTo(X - A * 0.8, Y); c.closePath(); c.stroke(); c.setLineDash([])
      if (!muestra) { c.fillStyle = '#7b4a2c'; c.fillRect(X - 1, Y - 14, 2, 14); c.fillStyle = '#fff'; c.fillRect(X - 9, Y - 23, 18, 11); c.fillStyle = '#2436a8'; c.fillRect(X - 6, Y - 19, 12, 2.5) } }
    if (e) { rombo(c, X, Y, 1.02, g.co[e.co].color); empresa(c, X, Y, e) }
    if (sel && sel.x === x && sel.y === y) { c.strokeStyle = '#e5246f'; c.lineWidth = 4; c.beginPath(); c.moveTo(X, Y - B); c.lineTo(X + A, Y); c.lineTo(X, Y + B); c.lineTo(X - A, Y); c.closePath(); c.stroke() }
  }
}
let rotulosVistos: number[][] = []
function rotulos(c: C, g: Estado, sel: { x: number; y: number } | null, z: number) {
  // Rótulos de las empresas, siempre legibles
  const f = Math.max(11, 13 / z); c.font = `700 ${f}px "Figtree Variable",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'
  rotulosVistos = []; if (z <= 0.55) return
  const elegida = (e: Empresa) => (sel && sel.x === e.x && sel.y === e.y ? 0 : 1 + e.co), puestos: number[][] = [], logo = dibujoLogo(g)
  for (const e of M.locales(g).sort((p, q) => elegida(p) - elegida(q))) {
    const X = mx(e.x, e.y), Y = my(e.x, e.y) + B + f * 0.4, l = e.co === 0 && logo ? f * 1.7 : 0, w = c.measureText(e.nombre).width + f + l * 0.8
    if (puestos.some(([a, b, v]) => Math.abs(a - X) < (v + w) / 2 && Math.abs(b - Y) < f * 1.5)) continue
    puestos.push([X, Y, w]); rotulosVistos.push([X, Y, w, f * 1.5, e.x, e.y])
    c.fillStyle = e.co ? '#7a3d00' : '#b01252'; c.beginPath(); c.roundRect(X - w / 2, Y - f * 0.75, w, f * 1.5, f * 0.7); c.fill(); c.fillStyle = '#fff'; c.fillText(e.nombre, X + l * 0.4, Y + 0.5)
    if (l) { const cx = X - w / 2 + l * 0.35; c.beginPath(); c.arc(cx, Y, l * 0.62, 0, 7); c.fill(); c.strokeStyle = '#b01252'; c.lineWidth = f * 0.12; c.stroke(); c.drawImage(logo!, cx - l * 0.4, Y - l * 0.4, l * 0.8, l * 0.8) }
  }
}

/** Qué casilla se ve en ese punto: primero los rótulos, luego los edificios de adelante hacia atrás y al final el suelo. */
export function tocado(g: Estado, X: number, Y: number) {
  for (const [a, b, w, alto, x, y] of rotulosVistos) if (Math.abs(a - X) < w / 2 && Math.abs(b - Y) < alto / 2) return { x, y }
  for (let s = M.N * 2 - 2; s >= 0; s--) for (let x = Math.max(0, s - M.N + 1); x <= Math.min(s, M.N - 1); x++) {
    const y = s - x, dx = Math.abs(X - mx(x, y)); if (dx > A * 0.7) continue
    const t = g.mapa[M.idx(x, y)], e = g.emp.find(f => f.ci === g.ciudad && f.x === x && f.y === y); if (!e && t.t !== 'edificio') continue
    const k = e ? KE : KC, pie = my(x, y) + B * k * (1 - dx / A), techo = my(x, y) + B * k - (e ? alto(e) : altoDe(casa(g, t, x, y), 2 * A * k)) * 0.78
    if (Y <= pie && Y >= techo) return { x, y }
  }
  return { x: Math.round((X / A + Y / B) / 2), y: Math.round((Y / B - X / A) / 2) }
}

/** Con `muestra` enseña la ciudad entera, sin letreros: es el mapa de la pantalla de inicio. */
export function Mapa({ g, tic, sel, tocar, muestra = false }: { muestra?: boolean; g: Estado; tic: number; sel: { x: number; y: number } | null; tocar: (x: number, y: number) => void }) {
  const ref = useRef<HTMLCanvasElement>(null), v = useRef({ x: mx(8, 7), y: my(8, 7), z: 0, w: 0, h: 0 }), pide = useRef(() => {}), antes = useRef<{ x: number; y: number } | null>(null), datos = useRef({ g, sel, tocar })
  datos.current = { g, sel, tocar }
  useEffect(() => {
    const cv = ref.current!, c = cv.getContext('2d')!; let cuadro = 0
    const pinta = () => {
      cuadro = 0; const { x, y, z, w, h } = v.current, r = cv.width / w
      c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#9ddbe8'; c.fillRect(0, 0, cv.width, cv.height)
      c.setTransform(r * z, 0, 0, r * z, r * (w / 2 - x * z), r * (h / 2 - y * z)); dibujar(c, datos.current.g, datos.current.sel, z, muestra)
    }
    pide.current = () => { if (!cuadro) cuadro = requestAnimationFrame(pinta) }
    const ro = new ResizeObserver(() => {
      const w = cv.clientWidth, h = cv.clientHeight, r = Math.min(2, devicePixelRatio || 1); if (!w) return
      cv.width = w * r; cv.height = h * r; const s = v.current; s.w = w; s.h = h; if (muestra) { s.z = Math.max(0.42, Math.min(w / 1100, h / 620)); s.x = mx(10, 8); s.y = my(10, 8) } else if (!s.z) s.z = Math.max(0.62, Math.min(1.2, w / 1000)); pinta()
    }); ro.observe(cv); const lista = () => pide.current(); listas.add(lista)
    document.fonts?.ready.then(() => pide.current())
    const dedos = new Map<number, { x: number; y: number }>(); let mov = 0, sep = 0
    const zoom = (k: number, px: number, py: number) => { const s = v.current, z = Math.max(0.35, Math.min(2.5, s.z * k)), dx = px - s.w / 2, dy = py - s.h / 2; s.x += dx / s.z - dx / z; s.y += dy / s.z - dy / z; s.z = z; pide.current() }
    const pos = (e: PointerEvent | WheelEvent) => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top } }
    const baja = (e: PointerEvent) => { cv.setPointerCapture(e.pointerId); dedos.set(e.pointerId, pos(e)); if (dedos.size === 1) mov = 0; sep = 0 }
    const mueve = (e: PointerEvent) => {
      const a = dedos.get(e.pointerId); if (!a) return; const b = pos(e), s = v.current; dedos.set(e.pointerId, b)
      if (dedos.size === 1) { mov += Math.abs(b.x - a.x) + Math.abs(b.y - a.y); if (mov > 8) { s.x = Math.max(-700, Math.min(760, s.x - (b.x - a.x) / s.z)); s.y = Math.max(-40, Math.min(740, s.y - (b.y - a.y) / s.z)); pide.current() } }
      else { mov = 99; const [p, q] = [...dedos.values()], d = Math.hypot(p.x - q.x, p.y - q.y); if (sep) zoom(d / sep, (p.x + q.x) / 2, (p.y + q.y) / 2); sep = d }
    }
    const sube = (e: PointerEvent) => {
      const b = pos(e), estaba = dedos.delete(e.pointerId); sep = 0
      if (estaba && e.type === 'pointerup' && mov <= 8 && !dedos.size) {
        const s = v.current, X = (b.x - s.w / 2) / s.z + s.x, Y = (b.y - s.h / 2) / s.z + s.y
        const { x, y } = tocado(datos.current.g, X, Y)
        if (x >= 0 && y >= 0 && x < M.N && y < M.N) datos.current.tocar(x, y)
      }
    }
    const rueda = (e: WheelEvent) => { e.preventDefault(); const p = pos(e); zoom(Math.exp(-e.deltaY * 0.0015), p.x, p.y) }
    cv.addEventListener('pointerdown', baja); cv.addEventListener('pointermove', mueve); cv.addEventListener('pointerup', sube); cv.addEventListener('pointercancel', sube); cv.addEventListener('wheel', rueda, { passive: false })
    return () => { ro.disconnect(); listas.delete(lista); cancelAnimationFrame(cuadro) }
  }, [])
  // En móvil la hoja tapa el 70 % inferior: centra la casilla elegida en la parte visible.
  useEffect(() => {
    const s = v.current; if (!s.z || s.w > 760) return
    if (!sel) { if (antes.current) { Object.assign(s, antes.current); antes.current = null; pide.current() } return }
    antes.current ??= { x: s.x, y: s.y }
    s.x = mx(sel.x, sel.y); s.y = my(sel.x, sel.y) + (s.h * 0.32) / s.z; pide.current()
  }, [sel?.x, sel?.y])
  useEffect(() => { pide.current() }, [g, g.ciudad, g.emp.length, g.logo, sel, tic])
  return <canvas ref={ref} className="mapa" role="img" aria-label="Mapa de la ciudad. También puedes gestionar tus empresas desde la pestaña Empresas." />
}
