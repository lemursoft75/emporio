// Selección de personal: con alguien a cargo de Recursos Humanos, las vacantes se cubren solas.
// Las direcciones las decide el dueño. Ascender a alguien de casa a una gerencia o dirección pide su visto bueno.
import { paraPuesto, subir, type Opcion } from './ascensos'
import { esApoyo } from './corporativo'
import { auxIdeal, de } from './estres'
import { avisar, type Estado } from './motor'
import * as R from './rh'
import type { Puesto } from './rh'

/** Cada cuántos días revisa RH, cuánto tarda en cubrir un mando, la habilidad mínima para proponer a alguien, y los días que respeta un «no». */
export const RH = { cada: 5, tarda: 10, minimo: 50, /** estrés desde el que una gerencia recibe auxiliares */ carga: 60, espera: 360, entre: 20 }
const esDireccion = (p: Puesto) => R.nivel(p) === 0
/** Quién lleva Recursos Humanos, del nivel más alto al más bajo. */
export const quien = (g: Estado) => (g.rh.ej.rh ?? g.rh.ej['ger:rh'] ?? g.rh.ej['jef:rh'])?.nombre ?? 'Recursos Humanos'
/** Siempre queda en caja media nómina mensual. */
const colchon = (g: Estado) => (R.nominaDireccion(g) + g.emp.reduce((a, e) => a + (e.co === 0 ? R.nominaEmpresa(g, e) : 0), 0)) / 2
export const alcanza = (g: Estado, k = 0) => g.co[0].caja >= colchon(g) + k
/** Gente de casa lista para el puesto. */
export const prospectos = (g: Estado, p: Puesto): Opcion[] => paraPuesto(g, p).filter(o => o.q.hab >= RH.minimo).slice(0, 3)
const vacante = (g: Estado, p: Puesto) => R.disponible(g, p) && !g.rh.ej[p]
const enEspera = (g: Estado, p: Puesto) => { const d = g.rh.niega?.[p]; return d !== undefined && g.dia - d < RH.espera }
/** Propuestas que siguen en pie, con sus prospectos. */
export const propuesta = (g: Estado) => { g.rh.propone = (g.rh.propone ?? []).filter(p => vacante(g, p) && prospectos(g, p).length > 0); return g.rh.propone[0] as Puesto | undefined }
function proponer(g: Estado, p: Puesto) { const l = (g.rh.propone ??= []); if (!l.includes(p)) { l.push(p); g.rh.propuso = g.dia } }
/** Contrata al mejor candidato de fuera. */
function deFuera(g: Estado, p: Puesto) {
  if (!g.rh.cand[p]?.length) R.buscar(g, p)
  const l = g.rh.cand[p]!, i = l.reduce((m, c, k) => (c.hab > l[m].hab ? k : m), 0)
  return alcanza(g, l[i].pide * 2) && R.contratar(g, p, i) ? g.rh.ej[p]! : null
}
export function dia(g: Estado) {
  if (!R.cubreRH(g)) { if (g.rh.propone?.length) g.rh.propone = []; return }
  if (g.dia % RH.cada) return
  const hizo: string[] = [], mias = g.emp.filter(e => e.co === 0)
  let n = 0; const donde = new Set<string>()
  for (const e of mias) for (let k = R.necesita(g, e) - R.enEmpresa(g, e).length; k > 0 && alcanza(g, R.costoVacante(g) + R.costoAlta(g)); k--) { R.reclutar(g, e); n++; donde.add(e.nombre) }
  if (n) hizo.push(`contrató a ${n === 1 ? '1 persona' : `${n} personas`} para ${donde.size > 2 ? `${donde.size} negocios` : [...donde].join(' y ')}`)
  // Mandos de cada negocio: siempre sube alguien de ahí mismo.
  let m = 0
  for (const e of mias) if (!esApoyo(e) && R.enEmpresa(g, e).length) {
    if (R.incompleta(g, e)) { const x = R.ponerJefe(g, e); m += +!!x.jefe + +!!x.supervisor }
    else if (!R.conMando(g, e)) { R.ascender(g, R.enEmpresa(g, e).sort((a, b) => b.hab - a.hab)[0]); m++ }
  }
  if (m) hizo.push(`cubrió ${m === 1 ? 'un mando' : `${m} mandos`} en tus negocios`)
  // Jefaturas y gerencias que ya existen. Se da unos días, por si el dueño prefiere resolverlo.
  const libres = (g.rh.libres ??= {}), cargos = g.rh.creados.filter(p => vacante(g, p))
  for (const p of Object.keys(libres) as Puesto[]) if (!cargos.includes(p)) delete libres[p]
  for (const p of cargos.sort((a, b) => R.nivel(a) - R.nivel(b))) {
    if (g.dia - (libres[p] ??= g.dia) < RH.tarda || enEspera(g, p)) continue
    const l = prospectos(g, p), gerencia = R.nivel(p) === 1
    if (l.length && gerencia) { proponer(g, p); continue }
    const e = l.length ? subir(g, l[0].q, p) : deFuera(g, p); if (e) hizo.push(`${l.length ? 'ascendió' : 'contrató'} a ${e.nombre} en la ${R.datosPuesto(p).nombre}`)
  }
  let a = 0; for (const p of Object.keys(g.rh.ej) as Puesto[]) if (de(g.rh.ej[p]) >= RH.carga) for (let k = auxIdeal(g, p) - R.auxDe(g, p).length; k > 0 && alcanza(g, R.costoVacante(g) + R.costoAlta(g)) && R.contratarAux(g, p); k--) a++
  if (a) hizo.push(`contrató a ${a === 1 ? '1 auxiliar' : `${a} auxiliares`}`)
  if (hizo.length) avisar(g, `${quien(g)}, de Recursos Humanos, ${hizo.length > 1 ? `${hizo.slice(0, -1).join(', ')} y ${hizo.at(-1)}` : hizo[0]}.`, 'info')
  // Direcciones: solo propone. Una a la vez y sin insistir.
  if (!g.rh.propone?.length && g.dia - (g.rh.propuso ?? -99) >= RH.entre) { const p = [...g.rh.abiertos, ...(R.disponible(g, 'dg') ? ['dg' as Puesto] : [])].find(x => esDireccion(x) && vacante(g, x) && !enEspera(g, x) && prospectos(g, x).length); if (p) proponer(g, p) }
}
const quita = (g: Estado, p: Puesto) => { g.rh.propone = (g.rh.propone ?? []).filter(x => x !== p) }
/** El dueño da el visto bueno. */
export function aprobar(g: Estado, p: Puesto, o: Opcion) { const e = subir(g, o.q, p); quita(g, p); return e ? `${e.nombre} ya ocupa la ${R.datosPuesto(p).nombre}.` : 'Ya no se pudo: cambió la situación.' }
/** Para una gerencia, RH contrata a alguien de fuera. */
export function buscarFuera(g: Estado, p: Puesto) { const e = esDireccion(p) ? null : deFuera(g, p); quita(g, p); return e ? `${e.nombre} entra a la ${R.datosPuesto(p).nombre}.` : 'Por ahora no alcanza la caja. Recursos Humanos lo volverá a intentar.' }
/** Se queda vacante, y RH no vuelve a tocar el tema en un año. */
export function dejar(g: Estado, p: Puesto) { (g.rh.niega ??= {})[p] = g.dia; quita(g, p); return `La ${R.datosPuesto(p).nombre} sigue vacante. Puedes cubrirla cuando quieras desde Equipo.` }
