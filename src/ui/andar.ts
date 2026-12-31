// Cómo se mueve la gente dentro de la tienda. Todo en puntos del dibujo original; no toca la partida ni su azar.
export type Punto = [x: number, y: number]
export const NODOS = {
  puerta: [880, 1590], centro: [880, 1420], caja: [735, 1305], fila: [805, 1372], izq: [705, 1190], refri: [655, 1045], tras: [840, 942], boca: [895, 1285],
  pasillo: [940, 1205], pasillo2: [1090, 1125], fondo: [1180, 1040], granos: [1140, 968], vuelta: [1300, 1088], pan: [1395, 1122], canastas: [1490, 1165], vitrina: [1592, 1262],
  fruta: [1010, 1490], frente: [700, 1440], mando: [590, 1398], esquina: [1070, 1575],
} satisfies Record<string, Punto>
export type Nodo = keyof typeof NODOS
const LINEAS: [Nodo, Nodo][] = [['puerta', 'centro'], ['centro', 'caja'], ['centro', 'fila'], ['fila', 'caja'], ['caja', 'izq'], ['izq', 'refri'], ['refri', 'tras'], ['centro', 'boca'], ['caja', 'boca'], ['boca', 'pasillo'], ['pasillo', 'pasillo2'], ['pasillo2', 'fondo'], ['fondo', 'granos'], ['fondo', 'vuelta'], ['vuelta', 'pan'], ['pan', 'canastas'], ['canastas', 'vitrina'], ['centro', 'fruta'], ['centro', 'frente'], ['frente', 'mando'], ['puerta', 'fruta'], ['puerta', 'esquina'], ['fruta', 'esquina'], ['puerta', 'frente']]
/** Contorno de lo que puede tapar a alguien. Quien pisa más arriba que `z` queda detrás. */
export const MUEBLES: { z: number; p: Punto[] }[] = [
  { z: 1060, p: [[742, 1146], [744, 940], [764, 922], [988, 815], [1030, 828], [1087, 868], [1086, 1040], [1060, 1068], [857, 1184]] },
  { z: 1240, p: [[967, 1260], [971, 1062], [998, 1045], [1190, 948], [1235, 936], [1325, 988], [1322, 1165], [1290, 1192], [1085, 1309]] },
  { z: 1310, p: [[1097, 1435], [1125, 1345], [1165, 1326], [1180, 1322], [1180, 1262], [1262, 1213], [1310, 1180], [1368, 1160], [1412, 1148], [1476, 1178], [1532, 1207], [1532, 1312], [1405, 1395], [1300, 1440], [1220, 1470], [1165, 1460]] },
  { z: 3000, p: [[1199, 712], [1217, 757], [1266, 735], [1262, 775], [1240, 797], [1258, 850], [1256, 880], [1243, 878], [1215, 842], [1210, 895], [1198, 898], [1192, 842], [1160, 878], [1142, 880], [1150, 838], [1166, 797], [1134, 775], [1134, 738], [1182, 757]] },
]
export function camino(de: Nodo, a: Nodo): Nodo[] {
  const viene = new Map<Nodo, Nodo | null>([[de, null]]), cola = [de]
  while (cola.length) { const n = cola.shift()!; if (n === a) break; for (const [p, q] of LINEAS) for (const [x, y] of [[p, q], [q, p]] as const) if (x === n && !viene.has(y)) { viene.set(y, n); cola.push(y) } }
  const r: Nodo[] = []; for (let n: Nodo | null = a; n; n = viene.get(n) ?? null) r.unshift(n); return r[0] === de ? r : []
}

export type Papel = 'quieto' | 'cliente' | 'surte' | 'barre' | 'manda'
/** A dónde va cada quien y hacia dónde mira al llegar (-1 izquierda, 1 derecha). */
const METAS: Record<Exclude<Papel, 'quieto'>, [Nodo, -1 | 1][]> = {
  cliente: [['refri', -1], ['tras', -1], ['pasillo', -1], ['pasillo2', -1], ['granos', 1], ['pan', 1], ['vitrina', -1], ['fruta', 1], ['izq', 1], ['boca', 1]],
  surte: [['izq', 1], ['boca', 1], ['pasillo2', 1], ['pan', 1], ['refri', -1], ['granos', 1]],
  barre: [['frente', 1], ['puerta', 1], ['esquina', -1], ['centro', 1], ['mando', 1], ['fruta', -1]],
  manda: [['mando', -1], ['centro', 1], ['pasillo', 1], ['izq', 1], ['fruta', 1], ['pan', 1]],
}
export interface Quien { id: string; papel: Papel; /** hacia dónde mira el dibujo */ mira: -1 | 1; en?: Punto }
interface Actor { x: number; y: number; nodo: Nodo; ruta: Nodo[]; meta?: Nodo; dir: -1 | 1; al: -1 | 1; espera: number; vueltas: number; ve: number; paso: number; v: number }
const VEL = 105, dado = Math.random
export class Escena {
  actores = new Map<string, Actor>()
  private libre(l: [Nodo, -1 | 1][]) { const o = new Set([...this.actores.values()].map(a => a.meta)), f = l.filter(([n]) => !o.has(n)); return (f.length ? f : l)[Math.floor(dado() * (f.length || l.length))] }
  /** Agrega a quien llega y quita a quien se fue; los demás siguen donde iban. */
  pon(l: Quien[]) {
    const ids = new Set(l.map(q => q.id)); for (const k of this.actores.keys()) if (!ids.has(k)) this.actores.delete(k)
    for (const q of l) { if (this.actores.has(q.id)) continue
      const [n, d] = q.papel === 'quieto' ? (['caja', q.mira] as [Nodo, -1 | 1]) : this.libre(METAS[q.papel]), [x, y] = q.en ?? NODOS[n]
      this.actores.set(q.id, { x, y, nodo: n, ruta: [], meta: q.papel === 'quieto' ? undefined : n, dir: d, al: d, espera: 0.5 + dado() * 5, vueltas: 1 + Math.floor(dado() * 2), ve: 1, paso: dado() * 6, v: VEL * (0.85 + dado() * 0.3) }) }
  }
  private ve(a: Actor, [n, d]: [Nodo, -1 | 1]) { a.meta = n; a.al = d; a.ruta = camino(a.nodo, n).slice(1) }
  avanza(l: Quien[], dt: number) {
    for (const q of l) { const a = this.actores.get(q.id); if (!a || q.papel === 'quieto') continue
      if (a.ruta.length) {
        const [x, y] = NODOS[a.ruta[0]], dx = x - a.x, dy = y - a.y, d = Math.hypot(dx, dy), k = a.v * (q.papel === 'barre' ? 0.6 : 1) * dt
        // De lado se avanza más que hacia el fondo, como manda la vista desde arriba.
        a.paso += dt * 9; if (Math.abs(dx) > 8) a.dir = dx > 0 ? 1 : -1
        if (d <= k) { a.x = x; a.y = y; a.nodo = a.ruta.shift()!; if (!a.ruta.length) { a.dir = a.al; a.espera = q.papel === 'cliente' ? (a.meta === 'caja' || a.meta === 'fila' ? 3 : 2.5) + dado() * 4 : q.papel === 'surte' ? 5 + dado() * 6 : q.papel === 'barre' ? 0.8 + dado() * 2 : 3 + dado() * 5 } } else { a.x += (dx / d) * k; a.y += (dy / d) * k }
      } else if ((a.espera -= dt) <= 0) {
        if (q.papel !== 'cliente') { this.ve(a, this.libre(METAS[q.papel])); if (!a.ruta.length) a.espera = 1 }
        else if (a.meta === 'puerta') { a.vueltas = 1 + Math.floor(dado() * 2); this.ve(a, this.libre(METAS.cliente)) }
        else if (a.meta === 'caja' || a.meta === 'fila') this.ve(a, ['puerta', -1])
        else if (a.vueltas-- > 0) this.ve(a, this.libre(METAS.cliente))
        else this.ve(a, this.libre(l.some(p => p.papel === 'quieto' && p.id === 'molesto') ? [['fila', -1]] : [['caja', -1], ['fila', -1]]))
      }
      // Los clientes salen por el frente y al rato entra otro.
      const fuera = q.papel === 'cliente' && a.meta === 'puerta' && !a.ruta.length; a.ve = Math.max(0, Math.min(1, a.ve + (fuera ? -2.5 : 2.5) * dt))
    }
  }
}
