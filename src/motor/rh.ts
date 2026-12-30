// Recursos humanos: organigrama, sueldos y clima laboral de la compañía del jugador.
import { avisar, azar, ciudad, gastoDiario, type Empresa, type Estado } from './motor'

export type Puesto = 'operaciones' | 'comercial' | 'rh' | 'finanzas'
export interface Ejecutivo { nombre: string; foto: number; hab: number; sueldo: number; desde: number; quejas: number }
export interface Candidato { nombre: string; hab: number; pide: number }
export interface Equipo {
  dir: { nombre: string; foto: number }
  ej: Partial<Record<Puesto, Ejecutivo>>; cand: Partial<Record<Puesto, Candidato[]>>
  politica: number; clima: number; auto: boolean; abiertos: Puesto[]
}
/** `desde`: cuántas empresas necesitas para que se abra el puesto. */
export const PUESTOS: { id: Puesto; nombre: string; corto: string; desde: number; base: number; texto: string }[] = [
  { id: 'operaciones', nombre: 'Dirección de Operaciones', corto: 'Operaciones', desde: 2, base: 9000, texto: 'Baja los gastos diarios y sube la calidad de fábricas y granjas.' },
  { id: 'comercial', nombre: 'Dirección Comercial', corto: 'Comercial', desde: 3, base: 9000, texto: 'Atrae más clientes a tus tiendas y hace rendir la publicidad.' },
  { id: 'rh', nombre: 'Dirección de Recursos Humanos', corto: 'Personal', desde: 4, base: 7000, texto: 'Mejora el clima laboral y ordena la nómina.' },
  { id: 'finanzas', nombre: 'Dirección de Finanzas', corto: 'Finanzas', desde: 6, base: 8500, texto: 'Consigue crédito más barato y un límite más alto.' },
]
export const POLITICAS = [{ v: 0.9, n: 'Austera' }, { v: 1, n: 'De mercado' }, { v: 1.12, n: 'Competitiva' }, { v: 1.25, n: 'Generosa' }]
export const RETRATOS = 5
export const HAB_MAX = 95

export const equipoNuevo = (nombre: string, foto: number): Equipo => ({ dir: { nombre, foto }, ej: {}, cand: {}, politica: 1, clima: 60, auto: true, abiertos: [] })
const mias = (g: Estado) => g.emp.filter(e => e.co === 0)
export const vacantes = (g: Estado) => g.rh.abiertos.filter(p => !g.rh.ej[p])

export function efectos(g: Estado, co: number) {
  if (co !== 0) return { op: 1, calidad: 0, atrae: 1, anuncios: 1, interes: 1, credito: 0.6 }
  const r = g.rh, h = (p: Puesto) => (r.ej[p]?.hab ?? 0) / 100, animo = (r.clima - 60) / 100
  return {
    // 65 % del gasto diario son salarios; cada dirección vacante cuesta desorden.
    op: (0.35 + 0.65 * r.politica * (1 - 0.06 * h('rh'))) * (1 - 0.13 * h('operaciones')) * (1 + 0.03 * vacantes(g).length),
    calidad: 9 * h('operaciones') + 10 * animo,
    atrae: (1 + 0.16 * h('comercial')) * (1 + 0.35 * animo), anuncios: 1 + 0.4 * h('comercial'),
    interes: 1 - 0.3 * h('finanzas'), credito: 0.6 + 0.2 * h('finanzas'),
  }
}

// ---------- Personal y sueldos ----------
export const personal = (e: Empresa) => ({ tienda: 5, fabrica: 14, granja: 7 })[e.tipo] + e.u.reduce((a, u) => a + (u ? 1 + 2 * u.nv : 0), 0)
export const plantillaTotal = (g: Estado) => mias(g).reduce((a, e) => a + personal(e), 0) + 1 + Object.keys(g.rh.ej).length
export const nominaEmpresa = (g: Estado, e: Empresa) => gastoDiario(g, e) * 30 * 0.65
/** Los sueldos de dirección crecen con el tamaño del negocio. */
const tamano = (g: Estado) => (0.8 + 0.08 * mias(g).length) * g.pl * ciudad(g).salarios
export const sueldoMercado = (g: Estado, p: Puesto, hab: number) => Math.round((PUESTOS.find(q => q.id === p)!.base * (0.5 + hab / 100) * tamano(g)) / 100) * 100
export const sueldoDirector = (g: Estado) => (mias(g).length ? Math.round((8000 * tamano(g)) / 100) * 100 : 0)
export const nominaDireccion = (g: Estado) => sueldoDirector(g) + Object.values(g.rh.ej).reduce((a, e) => a + e.sueldo, 0)

// ---------- Contratación ----------
const NOMBRES = ['Andrés', 'Mateo', 'Rodrigo', 'Emilio', 'Gerardo', 'Iván', 'Joaquín', 'Marcos', 'Óscar', 'Raúl', 'Sergio', 'Tomás']
const GERENTES = ['Lucía', 'Andrés', 'Ximena', 'Mateo', 'Rosa', 'Emilio', 'Itzel', 'Gerardo', 'Carmen', 'Iván', 'Nayeli', 'Tomás', 'Paola', 'Marcos', 'Jimena']
const APELLIDOS = ['Canul', 'Pech', 'Dzul', 'Cámara', 'Peniche', 'Chan', 'Herrera', 'Góngora', 'Ku', 'Medina', 'Solís', 'Uc', 'Zapata', 'Balam', 'Rosado', 'Montes', 'Cauich']
export const gerente = (e: Empresa) => `${GERENTES[(e.id * 7) % GERENTES.length]} ${APELLIDOS[(e.id * 5) % APELLIDOS.length]}`
export function buscar(g: Estado, p: Puesto) {
  const de = (a: string[]) => a[Math.floor(azar(g) * a.length)]
  g.rh.cand[p] = [0, 1, 2].map(k => {
    const hab = Math.round(32 + k * 16 + azar(g) * 16)
    return { nombre: `${de(NOMBRES)} ${de(APELLIDOS)}`, hab, pide: Math.round((sueldoMercado(g, p, hab) * (0.94 + azar(g) * 0.14)) / 100) * 100 }
  })
}
export const costoBusqueda = (g: Estado) => Math.round(30 * g.pl) * 100
export function otrosCandidatos(g: Estado, p: Puesto) {
  const k = costoBusqueda(g); if (g.co[0].caja < k) return false
  pagar(g, k); buscar(g, p); return true
}
const pagar = (g: Estado, m: number) => { g.co[0].caja -= m; g.co[0].l.ejecutivos += m }
export function contratar(g: Estado, p: Puesto, i: number) {
  const c = g.rh.cand[p]?.[i]; if (!c || g.rh.ej[p] || !g.rh.abiertos.includes(p)) return false
  const usados = [g.rh.dir.foto, ...Object.values(g.rh.ej).map(e => e.foto)]
  const foto = Array.from({ length: RETRATOS }, (_, k) => k).find(k => !usados.includes(k)) ?? 0
  g.rh.ej[p] = { nombre: c.nombre, foto, hab: c.hab, sueldo: c.pide, desde: g.dia, quejas: 0 }
  delete g.rh.cand[p]; return true
}
/** Asigna un retrato; si alguien más lo tiene, lo intercambian. */
export function ponerFoto(g: Estado, quien: 'dir' | Puesto, foto: number) {
  const yo = quien === 'dir' ? g.rh.dir : g.rh.ej[quien]; if (!yo) return
  const otro = [g.rh.dir, ...Object.values(g.rh.ej)].find(o => o !== yo && o.foto === foto)
  if (otro) otro.foto = yo.foto
  yo.foto = foto
}
export const costoCurso = (g: Estado, e: Ejecutivo) => Math.round((e.sueldo * 1.5) / 100) * 100
export function capacitar(g: Estado, p: Puesto) {
  const e = g.rh.ej[p]; if (!e || e.hab >= HAB_MAX) return false
  const k = costoCurso(g, e); if (g.co[0].caja < k) return false
  pagar(g, k); e.hab = Math.min(HAB_MAX, e.hab + 6); return true
}
export const igualar = (g: Estado, p: Puesto) => { const e = g.rh.ej[p]; if (e) { e.sueldo = Math.max(e.sueldo, sueldoMercado(g, p, e.hab)); e.quejas = 0 } }
export const liquidacion = (e: Ejecutivo) => e.sueldo * 3
export function despedir(g: Estado, p: Puesto) {
  const e = g.rh.ej[p]; if (!e) return
  pagar(g, liquidacion(e)); delete g.rh.ej[p]; g.rh.clima = Math.max(0, g.rh.clima - 4); buscar(g, p)
}
export const climaMeta = (g: Estado) => Math.max(5, Math.min(100, 60 + (g.rh.politica - 1) * 130 + 0.2 * (g.rh.ej.rh?.hab ?? 0) - 6 * vacantes(g).length))

// ---------- Cierre de mes ----------
export function abrirPuestos(g: Estado) {
  const n = mias(g).length
  for (const p of PUESTOS) if (n >= p.desde && !g.rh.abiertos.includes(p.id)) {
    g.rh.abiertos.push(p.id); buscar(g, p.id)
    avisar(g, `Tu negocio creció: ya necesitas una ${p.nombre}. Hay candidatos en Equipo.`, 'info')
  }
}
export function cierre(g: Estado) {
  const r = g.rh; r.clima += (climaMeta(g) - r.clima) * 0.25
  for (const p of PUESTOS) {
    const e = r.ej[p.id]; if (!e) continue
    const m = sueldoMercado(g, p.id, e.hab)
    if (r.auto) { if (g.dia % 90 === 0) igualar(g, p.id); e.quejas = 0; continue }
    e.quejas = e.sueldo < m * 0.88 ? e.quejas + 1 : 0
    if (e.quejas === 1) avisar(g, `${e.nombre} pide un aumento: en otra compañía le pagarían más.`, 'mal')
    if (e.quejas >= 4) { avisar(g, `${e.nombre} renunció a la ${p.nombre} por su sueldo.`, 'mal'); delete r.ej[p.id]; r.clima = Math.max(0, r.clima - 5); buscar(g, p.id) }
  }
}
