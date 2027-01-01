import { useEffect, useRef, useState, type RefObject } from 'react'

export const MAX = 4, PASO = 1.6
export const entre = (z: number) => (z < 1.05 ? 1 : Math.min(MAX, z))
/** Posición del desplazamiento para que el punto bajo los dedos siga ahí al cambiar de tamaño. */
export const enfoca = (scroll: number, foco: number, de: number, a: number) => Math.max(0, ((scroll + foco) * a) / de - foco)

/** Acerca un dibujo con dos dedos, doble toque, la rueda con Ctrl o botones; con un dedo o el ratón se recorre. */
export function useZoom(caja: RefObject<HTMLDivElement | null>, dentro: RefObject<HTMLDivElement | null>) {
  const z = useRef(1), [nivel, setNivel] = useState(1)
  const pon = (a: number, fx?: number, fy?: number) => {
    const c = caja.current, d = dentro.current; if (!c || !d) return
    const de = z.current, n = entre(a), x = fx ?? c.clientWidth / 2, y = fy ?? c.clientHeight / 2; if (n === de) return
    // La ventana conserva su alto: lo que crece es el dibujo.
    if (de === 1) c.style.height = `${c.clientHeight}px`
    const sx = enfoca(c.scrollLeft, x, de, n), sy = enfoca(c.scrollTop, y, de, n)
    z.current = n; d.style.width = `${n * 100}%`; if (n === 1) c.style.height = ''; c.scrollLeft = sx; c.scrollTop = sy; setNivel(n)
  }
  useEffect(() => {
    const c = caja.current; if (!c) return
    let sep = 0, toque = 0, tx = 0, ty = 0, movio = false, raton: { x: number; y: number; l: number; t: number } | null = null, arrastro = false
    const en = (x: number, y: number) => { const r = c.getBoundingClientRect(); return [x - r.left, y - r.top] as const }
    const dos = (t: TouchList) => ({ d: Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY), x: (t[0].clientX + t[1].clientX) / 2, y: (t[0].clientY + t[1].clientY) / 2 })
    const empieza = (e: TouchEvent) => { movio = e.touches.length > 1; if (e.touches.length === 2) sep = dos(e.touches).d; else { const t = e.touches[0]; if (Math.hypot(t.clientX - tx, t.clientY - ty) > 30) toque = 0; tx = t.clientX; ty = t.clientY } }
    const mueve = (e: TouchEvent) => {
      if (e.touches.length !== 2) { const t = e.touches[0]; if (Math.hypot(t.clientX - tx, t.clientY - ty) > 10) movio = true; return }
      e.preventDefault(); const p = dos(e.touches), [x, y] = en(p.x, p.y); if (sep) pon(Math.max(1, Math.min(MAX, z.current * (p.d / sep))), x, y); sep = p.d
    }
    const acaba = (e: TouchEvent) => {
      if (e.touches.length < 2) sep = 0; if (e.touches.length || movio) { toque = 0; return }
      const ya = e.timeStamp; if (toque && ya - toque < 320) { e.preventDefault(); toque = 0; const [x, y] = en(tx, ty); pon(z.current > 1 ? 1 : 2.5, x, y) } else toque = ya
    }
    const rueda = (e: WheelEvent) => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); const [x, y] = en(e.clientX, e.clientY); pon(Math.max(1, z.current * Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * 0.006)), x, y) }
    const doble = (e: MouseEvent) => { const [x, y] = en(e.clientX, e.clientY); pon(z.current > 1 ? 1 : 2.5, x, y) }
    const baja = (e: PointerEvent) => { if (e.pointerType === 'mouse' && e.button === 0 && z.current > 1) { raton = { x: e.clientX, y: e.clientY, l: c.scrollLeft, t: c.scrollTop }; arrastro = false } }
    const jala = (e: PointerEvent) => { if (!raton) return; const a = e.clientX - raton.x, b = e.clientY - raton.y; if (Math.hypot(a, b) > 5) arrastro = true; c.scrollLeft = raton.l - a; c.scrollTop = raton.t - b }
    const suelta = () => { raton = null }
    // Arrastrar no cuenta como tocar a alguien.
    const clic = (e: MouseEvent) => { if (arrastro) { e.stopPropagation(); e.preventDefault(); arrastro = false } }
    const no = (e: Event) => e.preventDefault()
    c.addEventListener('touchstart', empieza, { passive: true }); c.addEventListener('touchmove', mueve, { passive: false }); c.addEventListener('touchend', acaba, { passive: false }); c.addEventListener('touchcancel', () => { sep = 0; toque = 0 })
    c.addEventListener('wheel', rueda, { passive: false }); c.addEventListener('dblclick', doble); c.addEventListener('pointerdown', baja); c.addEventListener('click', clic, true); c.addEventListener('gesturestart', no)
    addEventListener('pointermove', jala); addEventListener('pointerup', suelta)
    // Al girar el teléfono cambia el tamaño: se empieza completo otra vez.
    const gira = () => { if (z.current > 1) pon(1) }; let ancho = innerWidth; const cambia = () => { if (innerWidth !== ancho) { ancho = innerWidth; gira() } }; addEventListener('resize', cambia)
    return () => { removeEventListener('pointermove', jala); removeEventListener('pointerup', suelta); removeEventListener('resize', cambia) }
  }, [])
  return { nivel, acerca: () => pon(z.current * PASO), aleja: () => pon(Math.max(1, z.current / PASO)) }
}
