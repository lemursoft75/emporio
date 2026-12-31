// Campaña: misiones con inicio, meta y límite propios.
import * as M from './motor'
import type { Estado } from './motor'
import * as R from './rh'

export interface EnMision { id: string; /** cómo terminó */ fin?: 'bien' | 'mal'; /** por qué se perdió */ motivo?: string; /** pidió otro préstamo */ pidio?: boolean; /** cumplida, a tiempo, reto */ estrellas?: [boolean, boolean, boolean] }
export interface Meta { txt: string; va: string; ok: boolean }
export interface Mision {
  id: string; nombre: string; ciudad: string; /** qué pasa al empezar */ historia: string; meta: string; final: string
  /** meses para cumplirla y para la segunda estrella */ limite: number; pronto: number
  /** ayuda si se atora */ pista: string
  reto: string; logrado: (g: Estado) => boolean
  /** parte del capital que es propio */ propio: number
  prepara?: (g: Estado) => void
  metas: (g: Estado) => Meta[]
  /** algo que la termina antes del límite */ pierde?: (g: Estado) => string | null
}
const ganados = (g: Estado, ok: (h: M.Mes) => boolean) => { let n = 0; for (const h of [...g.co[0].hist].reverse()) { if (!ok(h)) break; n++ } return n }
const sinDespidos = (g: Estado) => !g.rh.bajas.some(b => b.motivo === 'despido' || b.motivo === 'causa')
export const SUELDO_MIN = 10_000
export const ROJOS = 15

export const CAMPANA: Mision[] = [
  {
    id: 'cortina', nombre: 'La primera cortina', ciudad: 'merida', propio: 1, limite: 24, pronto: 9,
    historia: 'Juntaste 500 mil pesos trabajando para otros. Hoy vas a levantar tu propia cortina en Mérida, y en tu casa ya preguntan cuándo va a dar dinero.',
    meta: 'Cierra 6 meses seguidos con ganancia, pagándote al menos 10 mil pesos al mes.',
    final: 'La tienda se paga sola y tú también cobras. En la colonia ya te dicen «el de la tienda»: ahora eres el patrón.',
    pista: 'Renta un local con mucho paso y surte lo que más se vende. Contrata solo a quien haga falta: con una tienda, tú también atiendes.',
    reto: 'No despidas a nadie.', logrado: sinDespidos,
    metas: g => { const n = ganados(g, h => h.neta > 0 && h.l.ejecutivos >= SUELDO_MIN); return [{ txt: 'Meses seguidos con ganancia y con tu sueldo pagado', va: `${Math.min(6, n)} de 6`, ok: n >= 6 }] },
  },
  {
    id: 'fiado', nombre: 'Todo fiado', ciudad: 'merida', propio: 0, limite: 60, pronto: 30,
    historia: 'El banco te prestó los 500 mil completos. Cada peso de la caja tiene dueño, y ese dueño cobra puntual el último día del mes.',
    meta: `Liquida el crédito con una tienda que gane, sin pasar ${ROJOS} días seguidos en números rojos.`,
    final: 'Firmaste el último pago. El gerente del banco te ofreció otro crédito y, por primera vez, pudiste decirle que no.',
    pista: 'Los primeros 6 meses solo pagas interés: guarda ese dinero. Cuando te sobre caja, adelanta pagos en Finanzas y pagarás menos interés.',
    reto: 'No pidas ningún otro préstamo.', logrado: g => !g.mision?.pidio,
    metas: g => { const t = M.tiendasDe(g, 0).filter(M.rentable).length; return [
      { txt: 'Crédito liquidado', va: g.credito ? `debes ${Math.round(g.credito.saldo).toLocaleString('es-MX')}` : 'pagado', ok: !g.credito },
      { txt: 'Una tienda con ganancias', va: t ? 'sí' : 'todavía no', ok: t > 0 }] },
    pierde: g => (g.co[0].rojo > ROJOS ? `Pasaste más de ${ROJOS} días seguidos en números rojos y el banco se quedó con todo.` : null),
  },
  {
    id: 'herencia', nombre: 'La herencia del tío', ciudad: 'villahermosa', propio: 1, limite: 18, pronto: 10,
    historia: 'Tu tío te dejó su tienda en Villahermosa. No te contó que debe dinero, que los precios espantan a la gente y que sus empleados ya no le hablaban.',
    meta: 'Cierra 3 meses seguidos con ganancia y sube el clima laboral a 70.',
    final: 'La tienda volvió a llenarse y los empleados hasta organizaron una taquiza. Tu tío habría pedido fiado para ir.',
    pista: 'Primero los precios: ponlos en automático o bájalos a lo que cobra el mercado. Luego el clima: en Equipo, una política de sueldos competitiva lo sube poco a poco.',
    reto: 'No despidas a nadie.', logrado: sinDespidos, prepara: herencia,
    metas: g => { const n = ganados(g, h => h.neta > 0), c = Math.round(g.rh.clima); return [
      { txt: 'Meses seguidos con ganancia', va: `${Math.min(3, n)} de 3`, ok: n >= 3 }, { txt: 'Clima laboral de 70', va: `va en ${c}`, ok: g.rh.clima >= 70 }] },
  },
]
export const misionDe = (g: Estado) => CAMPANA.find(m => m.id === g.mision?.id)

/** Cómo la dejó el tío: precios sobre lo normal, personal de más y deudas. */
export const CAOS = { precio: 1.7, gente: 3, caja: 180_000, deuda: 120_000 }
/** Tienda ya abierta, con deuda, precios altos, equipo gastado y gente molesta. */
function herencia(g: Estado) {
  const c = g.co[0]; c.caja = 5e6
  const s = M.sitio(g, 'tienda')!, e = M.construir(g, 0, 'tienda', s.x, s.y, M.surtido(g))!
  e.dep = e.obra * 0.45; e.nombre = 'Abarrotes El Tío'
  for (const u of e.u) if (u?.t === 'venta') { u.modo = 'manual'; u.precio = M.redondear(u.precio * CAOS.precio) }
  R.contratarVarios(g, e, CAOS.gente); for (const q of g.rh.gente) { q.desde = -900; q.sueldo = Math.round(q.sueldo * 0.9 / 50) * 50 }
  g.rh.clima = 22; c.caja = CAOS.caja; c.deuda = CAOS.deuda
  // Los movimientos del arranque no son de este mes: el libro empieza limpio y cuadrado.
  c.l = M.libro0(); c.capexMes = c.deudaMes = c.socioMes = 0; c.retenidas = 0; g.avisos = []
  const b = M.balance(g, 0); c.capital = b.patrimonio; c.cajaIni = b.caja; c.invIni = b.inv
}

export function empezar(id: string, nombre: string, semilla: number, director = 'Dirección general', foto = 0): Estado {
  const m = CAMPANA.find(q => q.id === id)!, g = M.nuevaPartida(m.ciudad, nombre, semilla, director, foto, m.propio)
  m.prepara?.(g); g.mision = { id }; return g
}
/** Se llama cada día. Al terminar deja el resultado en `g.mision.fin`. */
export function revisar(g: Estado) {
  const e = g.mision, m = misionDe(g); if (!e || !m || e.fin) return
  if (g.fin) { e.fin = 'mal'; e.motivo = 'Quebraste: pasaste 60 días con la caja en negativo.'; return }
  const no = m.pierde?.(g); if (no) { e.fin = 'mal'; e.motivo = no; return }
  if (m.metas(g).every(q => q.ok)) { e.fin = 'bien'; e.estrellas = [true, g.dia <= m.pronto * 30, m.logrado(g)]; return }
  if (g.dia >= m.limite * 30) { e.fin = 'mal'; e.motivo = `Se acabaron los ${m.limite} meses.` }
}
export const contar = (e?: readonly boolean[]) => (e ?? []).filter(Boolean).length
export type Avance = Record<string, [boolean, boolean, boolean]>
/** Conserva las estrellas ganadas en intentos anteriores. */
export const sumar = (a: Avance, g: Estado): Avance => { const e = g.mision?.estrellas; if (!e) return a; const v = a[g.mision!.id] ?? [false, false, false]; return { ...a, [g.mision!.id]: [v[0] || e[0], v[1] || e[1], v[2] || e[2]] } }
export const abierta = (a: Avance, i: number) => i === 0 || contar(a[CAMPANA[i - 1].id]) > 0
