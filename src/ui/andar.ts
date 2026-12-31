// Cómo se mueve la gente dentro de un local. No toca la partida ni su azar.
import type { Lado, Lugar, Punto } from './lugares'

export function camino(l: Lugar, de: string, a: string): string[] {
  const viene = new Map<string, string | null>([[de, null]]), cola = [de]
  while (cola.length) { const n = cola.shift()!; if (n === a) break; for (const s of l.lineas) { const [p, q] = s.split(' '), y = p === n ? q : q === n ? p : ''; if (y && !viene.has(y)) { viene.set(y, n); cola.push(y) } } }
  const r: string[] = []; for (let n: string | null = a; n; n = viene.get(n) ?? null) r.unshift(n); return r[0] === de ? r : []
}
/** `quieto` no se mueve; `dirige` sale de su oficina y vuelve; `cliente` entra, compra y se va; `bolsa` ya pagó y va a la salida; los demás recorren sus metas. */
export interface Quien { id: string; papel: string; /** hacia dónde mira el dibujo de frente */ mira: Lado; /** su lugar fijo */ en?: Punto; /** hacia dónde mira en su lugar */ lado?: Lado; /** la caja que atiende */ abre?: string }
interface Actor { x: number; y: number; nodo: string; ruta: string[]; meta?: string; dir: Lado; al: Lado; espera: number; vueltas: number; ve: number; paso: number; v: number; sube: boolean; /** en su escritorio */ sentado: boolean; /** aparece o desaparece hacia ese lugar */ salta?: 'sale' | 'vuelve' }
const dado = Math.random
export class Escena {
  actores = new Map<string, Actor>()
  constructor(public l: Lugar) {}
  private libre(l: [string, Lado][]) { const o = new Set([...this.actores.values()].map(a => a.meta)), f = l.filter(([n]) => !o.has(n)); return (f.length ? f : l)[Math.floor(dado() * (f.length || l.length))] }
  /** Agrega a quien llega y quita a quien se fue; los demás siguen donde iban. */
  pon(l: Quien[]) {
    const ids = new Set(l.map(q => q.id)); for (const k of this.actores.keys()) if (!ids.has(k)) this.actores.delete(k)
    for (const q of l) { const fijo = !!q.en && (q.papel === 'quieto' || q.papel === 'dirige'), ya = this.actores.get(q.id)
      if (ya && !(q.papel === 'quieto' && (ya.x !== q.en![0] || ya.y !== q.en![1]))) continue
      const [n, d]: [string, Lado] = fijo ? ['', q.lado ?? q.mira] : this.libre(this.l.metas[q.papel]), [x, y] = fijo ? q.en! : this.l.nodos[n]
      this.actores.set(q.id, { x, y, nodo: n, ruta: [], meta: n || undefined, dir: d, al: d, espera: (q.papel === 'dirige' ? 4 + dado() * 25 : 0.5 + dado() * 5), vueltas: 1 + Math.floor(dado() * 2), ve: 1, paso: dado() * 6, v: this.l.alto * (0.36 + dado() * 0.12), sube: false, sentado: fijo }) }
  }
  private ve(a: Actor, [n, d]: [string, Lado]) { a.meta = n; a.al = d; a.ruta = camino(this.l, a.nodo, n).slice(1) }
  private cerca([x, y]: Punto) { const d = (n: string) => Math.hypot(this.l.nodos[n][0] - x, this.l.nodos[n][1] - y); return this.l.metas.pasea.map(m => m[0]).sort((a, b) => d(a) - d(b))[0] }
  private cobro(l: Quien[]): [string, Lado][] { const abre = l.flatMap(q => q.abre ?? []); return (this.l.cajas ? (abre.length ? abre : this.l.cajas) : l.some(p => p.id === 'molesto') ? ['fila'] : ['caja', 'fila']).map(n => [n, -1]) }
  avanza(l: Quien[], dt: number) {
    for (const q of l) { const a = this.actores.get(q.id); if (!a || q.papel === 'quieto') continue
      if (a.salta) {
        a.ve = Math.max(0, a.ve - 3 * dt); if (a.ve > 0) continue
        if (a.salta === 'sale') { a.nodo = a.meta = this.cerca(q.en!); [a.x, a.y] = this.l.nodos[a.nodo]; a.sentado = false; a.vueltas = 1 + Math.floor(dado() * 3); a.espera = 0.2 }
        else { [a.x, a.y] = q.en!; a.nodo = ''; a.meta = undefined; a.sentado = true; a.sube = false; a.dir = q.lado ?? q.mira; a.espera = 15 + dado() * 25 }
        a.salta = undefined; continue
      }
      if (a.ruta.length) {
        const [x, y] = this.l.nodos[a.ruta[0]], dx = x - a.x, dy = y - a.y, d = Math.hypot(dx, dy), k = a.v * (q.papel === 'barre' ? 0.6 : 1) * dt
        a.paso += dt * 9; if (Math.abs(dx) > 8) a.dir = dx > 0 ? 1 : -1; if (Math.abs(dy) > 8) a.sube = dy < 0
        if (d <= k) { a.x = x; a.y = y; a.nodo = a.ruta.shift()!; if (!a.ruta.length) { a.dir = a.al; a.sube = false; a.espera = q.papel === 'cliente' || q.papel === 'bolsa' ? 2.5 + dado() * 4 : q.papel === 'surte' ? 5 + dado() * 6 : q.papel === 'barre' ? 0.8 + dado() * 2 : 3 + dado() * 6 } } else { a.x += (dx / d) * k; a.y += (dy / d) * k }
      } else if ((a.espera -= dt) <= 0) {
        if (q.papel === 'dirige') {
          if (a.sentado) { if (l.filter(p => { const o = this.actores.get(p.id); return p.papel === 'dirige' && (!o?.sentado || o.salta === 'sale') }).length < 3) a.salta = 'sale'; else a.espera = 5 + dado() * 10 }
          else if (a.vueltas-- > 0) this.ve(a, this.libre(this.l.metas.pasea))
          else { const n = this.cerca(q.en!); if (a.nodo === n) a.salta = 'vuelve'; else this.ve(a, [n, a.dir]) }
        }
        else if (q.papel === 'bolsa') {
          if (a.meta !== 'puerta') this.ve(a, ['puerta', 1])
          else { const [n, d] = this.libre(this.cobro(l)); a.nodo = a.meta = n; [a.x, a.y] = this.l.nodos[n]; a.dir = a.al = d; a.espera = 1 + dado() * 3; continue }
        }
        else if (q.papel !== 'cliente') { this.ve(a, this.libre(this.l.metas[q.papel])); if (!a.ruta.length) a.espera = 2 + dado() * 4 }
        else if (a.meta === 'puerta') { a.vueltas = 1 + Math.floor(dado() * 2); this.ve(a, this.libre(this.l.metas.cliente)) }
        else if (this.l.cajas?.includes(a.meta!) || a.meta === 'caja' || a.meta === 'fila') this.ve(a, ['puerta', -1])
        else if (a.vueltas-- > 0) this.ve(a, this.libre(this.l.metas.cliente))
        else this.ve(a, this.libre(this.cobro(l)))
      }
      // Los clientes salen por el frente y al rato entra otro.
      const fuera = (q.papel === 'cliente' || q.papel === 'bolsa') && a.meta === 'puerta' && !a.ruta.length; a.ve = Math.max(0, Math.min(1, a.ve + (fuera ? -2.5 : 2.5) * dt))
    }
  }
}
