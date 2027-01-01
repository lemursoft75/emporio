// Cambio de puesto o de departamento, sin ascenso. Antes de confirmar se sabe qué opina la persona:
// si quiere, mejora el ambiente; si no, puede aceptarlo de mala gana o renunciar y demandar.
import * as D from './datos'
import { animo } from './conflictos'
import { anotar } from './bitacora'
import { ciudadId, type Empresa, type Estado } from './motor'
import { oficina } from './corporativo'
import { serie, TOPE } from './perfil'
import * as R from './rh'
import type { Empleado, Puesto } from './rh'
import { quiza, riesgoDemanda } from './romances'

export interface Destino { id: string; grupo: string; nombre: string; oficio: D.Oficio; e?: Empresa; ger?: Puesto; /** cuántas personas faltan ahí */ faltan?: number; /** quien ocupa ese puesto: se cambian entre sí */ con?: Empleado }
export interface Opinion { como: 'gusto' | 'acepta' | 'no'; motivo: string; /** sueldo en el puesto nuevo */ sueldo: number; /** de 0 a 1, si no quiere */ renuncia: number; demanda: number }

const sedeDe = (g: Estado) => oficina(g)?.ci ?? g.sede
const casa = (g: Estado, q: Empleado) => g.emp.find(e => e.id === q.emp)
const ciudad = (g: Estado, q: Empleado) => casa(g, q)?.ci ?? sedeDe(g)
/** Dónde trabaja hoy, en palabras. */
export const lugarDe = (g: Estado, q: Empleado) => { const e = casa(g, q), p = R.gerenciaDe(g, q); return e ? `${D.nombreOficio(q.oficio, e.tipo)}, ${e.nombre}` : p ? `Auxiliar, ${R.datosPuesto(p).nombre}` : 'Sin lugar' }
/** A dónde puede pasar sin mudarse de ciudad. */
export function destinos(g: Estado, q: Empleado): Destino[] {
  const ci = ciudad(g, q), l: Destino[] = []
  for (const e of g.emp) if (e.co === 0 && e.ci === ci && e.tipo !== 'oficina' && e.id !== q.emp) {
    const oficio = q.oficio === 'jefe' && e.tipo === 'tienda' && !R.jefeDe(g, e) && R.enEmpresa(g, e).length + 1 >= D.SUCURSAL.desde ? 'jefe' : R.manda(q) && !R.supervisorDe(g, e) ? 'encargado' : R.oficioDe(e)
    l.push({ id: `e${e.id}`, grupo: 'Negocios', nombre: `${D.nombreOficio(oficio, e.tipo)}, ${e.nombre}`, oficio, e, faltan: Math.max(0, R.necesita(g, e) - R.enEmpresa(g, e).length) })
  }
  const o = oficina(g); if (o && o.ci === ci) for (const x of new Set(R.huecos(g, o))) if (x !== q.oficio) l.push({ id: `o${x}`, grupo: 'Corporativo', nombre: D.OFICIOS[x].nombre, oficio: x, e: o, faltan: R.huecos(g, o).filter(y => y === x).length })
  // Recepción y asistente son de una sola persona: desde el corporativo se intercambia con quien esté.
  if (o && o.ci === ci && (q.oficio === 'aux' || q.emp === o.id)) for (const x of ['recepcion', 'asistente'] as const) { const con = x !== q.oficio && !R.huecos(g, o).includes(x) && R.enEmpresa(g, o).find(y => y.oficio === x); if (con) l.push({ id: `o${x}`, grupo: 'Corporativo', nombre: D.OFICIOS[x].nombre, oficio: x, e: o, con }) }
  if (ci === sedeDe(g)) for (const p of Object.keys(g.rh.ej) as Puesto[]) if (R.cabeAux(g, p) && R.gerenciaDe(g, q) !== p) l.push({ id: p, grupo: 'Auxiliar de gerencia', nombre: R.datosPuesto(p).nombre, oficio: 'aux', ger: p })
  return l
}
/** El puesto que deja esta persona, para quien se intercambia con ella. */
export function suPuesto(g: Estado, q: Empleado): Destino {
  const p = R.gerenciaDe(g, q), e = casa(g, q)
  return p ? { id: p, grupo: 'Auxiliar de gerencia', nombre: R.datosPuesto(p).nombre, oficio: 'aux', ger: p } : { id: `o${q.oficio}`, grupo: 'Corporativo', nombre: D.OFICIOS[q.oficio].nombre, oficio: q.oficio, e }
}
const mercado = (g: Estado, o: D.Oficio, ci: string) => D.OFICIOS[o].sueldo * g.pl * ciudadId(ci).salarios
/** Días en los que otro cambio le cae mal. */
const RECIENTE = 180
/** Qué piensa del cambio. Sale igual aunque se pregunte varias veces; puede cambiar cada trimestre o si cambia el ambiente. */
export function opinion(g: Estado, q: Empleado, d: Destino): Opinion {
  const ci = ciudad(g, q), paga = Math.max(q.sueldo, Math.round((mercado(g, d.oficio, ci) * g.rh.politica) / 50) * 50), sube = paga / q.sueldo - 1, nivel = mercado(g, d.oficio, ci) / mercado(g, q.oficio, ci) - 1
  const gusto = serie(`${q.id}·${d.id}·${Math.floor(g.dia / 90)}`)() * 0.9 - 0.45
  const pesa: [number, string, string][] = [
    [Math.min(0.5, sube * 2.5), 'Va a ganar más.', ''],
    [Math.max(-0.5, Math.min(0, nivel * 1.6)), '', 'Siente que es un puesto menor al que tiene.'],
    [d.oficio === q.oficio ? 0.25 : -0.1, 'Haría el mismo trabajo que ya conoce.', 'Es un trabajo que no conoce.'],
    [(g.rh.clima - 50) / 90, 'Está a gusto en la compañía.', 'El ambiente de trabajo está mal y desconfía.'],
    [(q.tenso ?? 0) > g.dia ? -0.2 : 0, '', 'Anda de malas desde un problema anterior.'],
    [q.cambio !== undefined && g.dia - q.cambio < RECIENTE ? -0.8 : 0, '', 'Lo cambiaste hace poco y quiere estabilidad.'],
    [g.dia - q.desde > 1080 ? -0.1 : 0, '', 'Lleva años en su puesto.'],
    [gusto, 'Tiene ganas de hacer algo distinto.', 'Prefiere quedarse con el equipo que ya conoce.'],
  ]
  const s = pesa.reduce((a, x) => a + x[0], 0), como = s > 0.12 ? 'gusto' : s > -0.25 ? 'acepta' : 'no', lado = como === 'gusto' ? 1 : -1
  const motivo = [...pesa].sort((a, b) => b[0] * lado - a[0] * lado)[0]
  return { como, motivo: motivo[0] * lado > 0 ? motivo[lado > 0 ? 1 : 2] : 'No le entusiasma.', sueldo: paga, renuncia: como === 'no' ? Math.min(0.85, 0.35 + (-0.25 - s) * 0.8) : 0, demanda: riesgoDemanda(g, q) }
}
function coloca(g: Estado, q: Empleado, d: Destino) {
  const r = g.rh
  if (d.ger) { if (q.oficio === 'aux') R.moverAux(g, q, d.ger); else { r.gente.splice(r.gente.indexOf(q), 1); R.ponerAux(g, q, d.ger); delete q.estres; delete q.solo } return }
  if (q.oficio === 'aux') { R.sacarAux(g, q); r.gente.push(q) }
  q.emp = d.e!.id; if (R.manda(q) && !R.manda(d)) { delete q.estres; delete q.solo } q.oficio = d.oficio
}
export interface Resultado { t: string; renuncio: boolean; bien: boolean }
/** Confirma el cambio. Devuelve null si el lugar ya no está disponible. */
export function cambiar(g: Estado, q: Empleado, id: string): Resultado | null {
  const d = destinos(g, q).find(x => x.id === id); if (!d) return null
  const otro = d.con, va = otro && suPuesto(g, q), r = mueve(g, q, d); if (!otro || !va || r.renuncio) return r
  const s = mueve(g, otro, va); return { t: `${r.t} ${s.t}`, renuncio: s.renuncio, bien: r.bien && s.bien }
}
function mueve(g: Estado, q: Empleado, d: Destino): Resultado {
  const o = opinion(g, q, d), de = lugarDe(g, q), emp = q.emp, a = d.e && d.grupo === 'Corporativo' ? `${d.nombre}, ${d.e.nombre}` : d.ger ? `Auxiliar, ${d.nombre}` : d.nombre
  anotar(g, 'Personal', 'puesto', 1, (_, t) => (t === 1 ? 'Un cambio de puesto' : `${t} cambios de puesto`))
  if (R.dado(g) < o.renuncia) {
    const k = R.finiquito(g, q); quiza(g, emp, q); R.salir(g, q, 'renuncia'); animo(g, -3)
    return { t: `${q.nombre} no aceptó el cambio y renunció. Pagaste ${'$' + k.toLocaleString('es-MX')} de finiquito y podría demandarte.`, renuncio: true, bien: false }
  }
  coloca(g, q, d); q.sueldo = o.sueldo; q.cambio = g.dia
  const bien = o.como === 'gusto', res = bien ? 'Aceptó con gusto.' : o.como === 'acepta' ? 'Aceptó de mala gana.' : 'No quería, pero se quedó.'
  if (bien) q.tenso = 0; else q.tenso = g.dia + (o.como === 'acepta' ? 45 : 90)
  animo(g, bien ? 2 : o.como === 'acepta' ? -2 : -4)
  q.hist = [{ dia: g.dia, tit: 'Cambio de puesto', txt: `De ${de} a ${a}.`, res, quien: g.rh.dir.nombre }, ...(q.hist ?? [])].slice(0, TOPE)
  return { t: `${q.nombre} pasa a ${a}. ${bien ? 'Aceptó con gusto y mejora el ambiente.' : `${res} El ambiente baja y rendirá menos unas semanas.`}`, renuncio: false, bien }
}
