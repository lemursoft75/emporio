import { useEffect, useRef } from 'react'
import * as M from '../motor/motor'
import type { Estado, Empresa } from '../motor/motor'

const A = 40, B = 20 // medio ancho y medio alto de la casilla
const FACHADAS = ['#f7c948', '#ef6f5e', '#38b6b0', '#f4a3c0', '#7c9cf0', '#fbf3df']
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
function ventanas(c: C, x: number, y: number, k: number, pisos: number, alto: number) {
  const a = A * k, b = B * k
  for (let f = 0; f < pisos; f++) for (let i = 0; i < 3; i++) {
    const t = 0.14 + i * 0.29, w = 0.16, yy = -f * alto - alto * 0.3
    const l = (u: number, v: number): [number, number] => [x - a + a * u, y + b * u + v], r = (u: number, v: number): [number, number] => [x + a - a * u, y + b * u + v]
    poli(c, 'rgba(28,31,58,.62)', ...l(t, yy), ...l(t + w, yy), ...l(t + w, yy - alto * 0.45), ...l(t, yy - alto * 0.45))
    poli(c, 'rgba(255,226,140,.8)', ...r(t, yy), ...r(t + w, yy), ...r(t + w, yy - alto * 0.45), ...r(t, yy - alto * 0.45))
  }
}
function arbol(c: C, x: number, y: number, s: number) {
  c.fillStyle = 'rgba(20,50,40,.2)'; c.beginPath(); c.ellipse(x + 4 * s, y + 1, 8 * s, 4 * s, 0, 0, 7); c.fill()
  c.fillStyle = '#7b4a2c'; c.fillRect(x - 1.2 * s, y - 8 * s, 2.4 * s, 8 * s)
  c.fillStyle = '#2f8a57'; c.beginPath(); c.arc(x, y - 13 * s, 7 * s, 0, 7); c.fill()
  c.fillStyle = '#58b06f'; c.beginPath(); c.arc(x - 2 * s, y - 15 * s, 4.2 * s, 0, 7); c.fill()
}
/** Toldo a rayas sobre las dos caras de la planta baja. */
function toldo(c: C, x: number, y: number, k: number, alto: number, color: string) {
  const a = A * k, b = B * k
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) {
    const u = i / 6, v = (i + 1) / 6, px = (t: number) => x + s * a * (1 - t), py = (t: number) => y + b * t
    poli(c, i % 2 ? '#fff' : s < 0 ? color : tono(color, -0.2), px(u), py(u) - alto, px(v), py(v) - alto, px(v) + s * 5, py(v) - alto + 11, px(u) + s * 5, py(u) - alto + 11)
  }
}
function empresa(c: C, x: number, y: number, e: Empresa, color: string) {
  if (e.tipo === 'tienda') {
    caja(c, x, y, 0.82, 26, '#fff7e8', '#f4e3c4'); const a = A * 0.82, b = B * 0.82
    toldo(c, x, y, 0.82, 20, color)
    poli(c, '#2b2f55', x - a * 0.62, y + b * 0.38, x - a * 0.4, y + b * 0.6, x - a * 0.4, y + b * 0.6 - 11, x - a * 0.62, y + b * 0.38 - 11)
  } else if (e.tipo === 'fabrica') {
    caja(c, x, y, 0.88, 22, '#c9cfdd', '#aab2c6'); const a = A * 0.88, b = B * 0.88
    for (let i = 0; i < 3; i++) { const u = i / 3, v = (i + 1) / 3
      poli(c, tono(color, i % 2 ? 0.1 : 0), x - a + a * u, y + b * u - 22, x - a + a * v, y + b * v - 22, x - a + a * u, y + b * u - 36)
      poli(c, tono(color, 0.45), x - a + a * u, y + b * u - 36, x - a + a * v, y + b * v - 22, x + a * v, y - b + b * v - 22, x + a * u, y - b + b * u - 36) }
    caja(c, x + 14, y - 14, 0.14, 62, '#b5533c', '#3a2430')
    c.fillStyle = 'rgba(255,255,255,.75)'; for (const [dx, dy, r] of [[17, -82, 5], [23, -91, 7], [32, -101, 9]]) { c.beginPath(); c.arc(x + dx, y + dy, r, 0, 7); c.fill() }
  } else {
    for (let i = 0; i < 6; i++) { const t = -0.75 + i * 0.28; poli(c, i % 2 ? '#e9c04c' : '#8fb94a', x + A * (t - 0.12) * 0.9, y + B * (t + 0.12) * 0.9 - 9, x + A * (t + 0.02) * 0.9, y + B * (t + 0.26) * 0.9 - 9, x + A * (t + 0.5) * 0.7, y + B * (t - 0.3) * 0.7 - 9, x + A * (t + 0.4) * 0.7, y + B * (t - 0.4) * 0.7 - 9) }
    caja(c, x - 6, y - 5, 0.4, 20, color, color)
    poli(c, '#fff3dc', x - 6 - 16, y - 25, x - 6, y - 17, x - 14, y - 38)
    poli(c, tono(color, -0.3), x - 14, y - 38, x - 6, y - 17, x + 10, y - 25, x + 2, y - 46)
    caja(c, x + 18, y - 4, 0.14, 26, '#dfe5ee', '#fff')
  }
}
/** Transforma casilla → mundo. */
const mx = (x: number, y: number) => (x - y) * A, my = (x: number, y: number) => (x + y) * B

export function dibujar(c: C, g: Estado, sel: { x: number; y: number } | null, z: number) {
  for (let s = 0; s < M.N * 2 - 1; s++) for (let x = 0; x < M.N; x++) {
    const y = s - x; if (y < 0 || y >= M.N) continue
    const t = g.mapa[M.idx(x, y)], X = mx(x, y), Y = my(x, y), e = g.emp.find(f => f.x === x && f.y === y)
    if (t.t === 'agua') { rombo(c, X, Y, 1.02, AGUA[g.ciudad]?.[(x + y) % 2] ?? '#38adcf'); if ((x * 7 + y * 3) % 5 === 0) { c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(X - 12, Y); c.quadraticCurveTo(X - 6, Y - 4, X, Y); c.quadraticCurveTo(X + 6, Y + 4, X + 12, Y); c.stroke() }
      if ((x === 17 && y === 7)) { caja(c, X, Y, 0.55, 12, '#d8402f', '#8a94ad'); caja(c, X - 6, Y - 12, 0.16, 12, '#f7c948'); caja(c, X + 8, Y - 12, 0.16, 10, '#38b6b0') } continue }
    if (t.t === 'selva') { rombo(c, X, Y, 1.02, '#5fa85a'); arbol(c, X - 13, Y + 2, 1.15); arbol(c, X + 13, Y, 0.95); if (t.c % 2) arbol(c, X, Y + 11, 1.25); continue }
    if (t.t === 'via') {
      rombo(c, X, Y, 1.02, '#a9adbd')
      c.strokeStyle = '#eceef5'; c.lineWidth = 1.5; c.setLineDash([7, 7]); c.beginPath()
      const h = y % 4 === 0 && y < 13, v = x % 4 === 0
      if (h && !(v && y < 13)) { c.moveTo(X - A / 2, Y - B / 2); c.lineTo(X + A / 2, Y + B / 2) } else if (v && !h) { c.moveTo(X + A / 2, Y - B / 2); c.lineTo(X - A / 2, Y + B / 2) }
      c.stroke(); c.setLineDash([]); continue
    }
    if (t.t === 'campo') { rombo(c, X, Y, 1.02, '#a8cf6a'); if (!e) { rombo(c, X, Y, 0.88, t.c % 3 ? '#b6d97b' : '#9fc75f'); if (t.c === 1) arbol(c, X + 8, Y + 4, 0.9) } }
    else rombo(c, X, Y, 1.02, t.t === 'parque' ? '#8cc56a' : '#e4dccb')
    if (t.t === 'parque') { arbol(c, X - 14, Y + 1, 1); arbol(c, X + 12, Y - 3, 0.85); arbol(c, X + 2, Y + 11, 1.1) }
    if (t.t === 'edificio') { const p = t.h, col = FACHADAS[t.c]; poli(c, 'rgba(28,31,58,.16)', X, Y + B * 0.8, X + A * 1.250, Y + 4, X + A * 0.8, Y - 4)
      caja(c, X, Y, 0.78, p * 13 + 5, col, p < 3 ? '#cf6a43' : tono(col, 0.45)); ventanas(c, X, Y, 0.78, p, 13)
      if (p >= 4) caja(c, X + 6, Y - p * 13 - 5, 0.2, 7, '#dfe5ee') }
    if (t.t === 'edificio' && !e && M.seRenta(g, x, y)) { const xx = X - A * 0.39, yy = Y + B * 0.39 - 5; poli(c, '#fff', xx - 13, yy - 13, xx + 13, yy, xx + 13, yy + 11, xx - 13, yy - 2); poli(c, '#d81b63', xx - 9, yy - 7, xx + 9, yy + 2, xx + 9, yy + 6, xx - 9, yy - 3) ; const zz = Y - t.h * 13 - 14; poli(c, M.yaListo(g, x, y) ? '#0b7a55' : '#d81b63', X - 6, zz, X + 6, zz, X, zz + 11); const li = M.yaListo(g, x, y); c.fillStyle = li ? '#0b7a55' : '#d81b63'; c.beginPath(); c.roundRect(X - 17, zz - 16, 34, 17, 5); c.fill(); c.fillStyle = '#fff'; c.font = '700 11px "Figtree Variable",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(li ? 'Lista' : 'Renta', X, zz - 7) }
    if (t.t === 'puerto') { caja(c, X, Y, 0.9, 6, '#8a94ad'); caja(c, X - 12, Y - 6, 0.3, 12, '#e5246f'); caja(c, X + 10, Y - 8, 0.3, 12, '#2436a8'); caja(c, X, Y, 0.3, 12, '#f7c948') }
    if (t.t === 'lote' && !e) { rombo(c, X, Y, 0.86, '#cfe3a5'); c.strokeStyle = '#7ea04e'; c.lineWidth = 1.5; c.setLineDash([5, 4]); c.beginPath(); c.moveTo(X, Y - B * 0.8); c.lineTo(X + A * 0.8, Y); c.lineTo(X, Y + B * 0.8); c.lineTo(X - A * 0.8, Y); c.closePath(); c.stroke(); c.setLineDash([])
      c.fillStyle = '#7b4a2c'; c.fillRect(X - 1, Y - 14, 2, 14); c.fillStyle = '#fff'; c.fillRect(X - 9, Y - 23, 18, 11); c.fillStyle = '#2436a8'; c.fillRect(X - 6, Y - 19, 12, 2.5) }
    if (e && t.t === 'edificio') toldo(c, X, Y, 0.78, 17, g.co[e.co].color)
    else if (e) { rombo(c, X, Y, 0.98, tono(g.co[e.co].color, 0.62)); empresa(c, X, Y, e, g.co[e.co].color) }
    if (sel && sel.x === x && sel.y === y) { c.strokeStyle = '#e5246f'; c.lineWidth = 4; c.beginPath(); c.moveTo(X, Y - B); c.lineTo(X + A, Y); c.lineTo(X, Y + B); c.lineTo(X - A, Y); c.closePath(); c.stroke() }
  }
  // Rótulos de las empresas, siempre legibles
  const f = Math.max(11, 13 / z); c.font = `700 ${f}px "Figtree Variable",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'
  if (z <= 0.55) return
  const elegida = (e: Empresa) => (sel && sel.x === e.x && sel.y === e.y ? 0 : 1 + e.co), puestos: number[][] = []
  for (const e of [...g.emp].sort((p, q) => elegida(p) - elegida(q))) {
    const X = mx(e.x, e.y), Y = my(e.x, e.y) + B + f * 0.4, w = c.measureText(e.nombre).width + f
    if (puestos.some(([a, b, v]) => Math.abs(a - X) < (v + w) / 2 && Math.abs(b - Y) < f * 1.5)) continue
    puestos.push([X, Y, w])
    c.fillStyle = e.co ? '#7a3d00' : '#b01252'; c.beginPath(); c.roundRect(X - w / 2, Y - f * 0.75, w, f * 1.5, f * 0.7); c.fill(); c.fillStyle = '#fff'; c.fillText(e.nombre, X, Y + 0.5)
  }
}

export function Mapa({ g, tic, sel, tocar }: { g: Estado; tic: number; sel: { x: number; y: number } | null; tocar: (x: number, y: number) => void }) {
  const ref = useRef<HTMLCanvasElement>(null), v = useRef({ x: mx(8, 7), y: my(8, 7), z: 0, w: 0, h: 0 }), pide = useRef(() => {}), antes = useRef<{ x: number; y: number } | null>(null), datos = useRef({ g, sel, tocar })
  datos.current = { g, sel, tocar }
  useEffect(() => {
    const cv = ref.current!, c = cv.getContext('2d')!; let cuadro = 0
    const pinta = () => {
      cuadro = 0; const { x, y, z, w, h } = v.current, r = cv.width / w
      c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#9ddbe8'; c.fillRect(0, 0, cv.width, cv.height)
      c.setTransform(r * z, 0, 0, r * z, r * (w / 2 - x * z), r * (h / 2 - y * z)); dibujar(c, datos.current.g, datos.current.sel, z)
    }
    pide.current = () => { if (!cuadro) cuadro = requestAnimationFrame(pinta) }
    const ro = new ResizeObserver(() => {
      const w = cv.clientWidth, h = cv.clientHeight, r = Math.min(2, devicePixelRatio || 1); if (!w) return
      cv.width = w * r; cv.height = h * r; const s = v.current; s.w = w; s.h = h; if (!s.z) s.z = Math.max(0.62, Math.min(1.2, w / 1000)); pinta()
    }); ro.observe(cv)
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
        let x = Math.round((X / A + Y / B) / 2), y = Math.round((Y / B - X / A) / 2)
        // Si tocan la fachada de una empresa, cuenta como tocar la empresa.
        for (const e2 of datos.current.g.emp) { const dx = Math.abs(X - mx(e2.x, e2.y)), dy = my(e2.x, e2.y) - Y; if (dx < A * 0.6 && dy > 0 && dy < 34) { x = e2.x; y = e2.y } }
        // Los edificios altos tapan lo que hay detrás: gana el que está al frente.
        const m = datos.current.g.mapa
        for (let i = 5; i > 0; i--) { const a = x + i, b2 = y + i; if (a >= M.N || b2 >= M.N) continue; const q = m[M.idx(a, b2)]; if (q.t === 'edificio' && Math.abs(X - mx(a, b2)) < A * 0.76 && my(a, b2) - Y < q.h * 13 + 5) { x = a; y = b2; break } }
        if (x >= 0 && y >= 0 && x < M.N && y < M.N) datos.current.tocar(x, y)
      }
    }
    const rueda = (e: WheelEvent) => { e.preventDefault(); const p = pos(e); zoom(Math.exp(-e.deltaY * 0.0015), p.x, p.y) }
    cv.addEventListener('pointerdown', baja); cv.addEventListener('pointermove', mueve); cv.addEventListener('pointerup', sube); cv.addEventListener('pointercancel', sube); cv.addEventListener('wheel', rueda, { passive: false })
    return () => { ro.disconnect(); cancelAnimationFrame(cuadro) }
  }, [])
  // En móvil la hoja tapa el 70 % inferior: centra la casilla elegida en la parte visible.
  useEffect(() => {
    const s = v.current; if (!s.z || s.w > 760) return
    if (!sel) { if (antes.current) { Object.assign(s, antes.current); antes.current = null; pide.current() } return }
    antes.current ??= { x: s.x, y: s.y }
    s.x = mx(sel.x, sel.y); s.y = my(sel.x, sel.y) + (s.h * 0.32) / s.z; pide.current()
  }, [sel?.x, sel?.y])
  useEffect(() => { pide.current() }, [g, g.emp.length, sel, tic])
  return <canvas ref={ref} className="mapa" role="img" aria-label="Mapa de la ciudad. También puedes gestionar tus empresas desde la pestaña Empresas." />
}
