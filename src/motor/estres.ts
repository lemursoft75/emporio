// Estrés de quien manda: el dueño, la dirección, las gerencias, las jefaturas y los supervisores de cada local.
import { avisar, type Empresa, type Estado } from './motor'
import { apoyo } from './corporativo'
import { OFICINA } from './datos'
import * as R from './rh'
import type { Ejecutivo, Empleado, Puesto } from './rh'

/** Desde aquí contagia su mal humor; desde GRAVE, el negocio peligra. */
export const ALTO = 85, GRAVE = 95
const INICIO = 25, RITMO = 0.03
export const de = (x?: { estres?: number }) => x?.estres ?? INICIO
const tope = (v: number) => Math.max(0, Math.min(100, v))
export const sumar = (x: { estres?: number }, v: number) => { x.estres = tope(de(x) + v) }
const mias = (g: Estado) => g.emp.filter(e => e.co === 0)
const enc = (g: Estado, e: Empresa) => g.rh.gente.find(q => q.emp === e.id && q.oficio === 'encargado')
/** Alguien muy hábil carga con más sin agotarse. */
const aguante = (hab: number) => 0.6 + hab / 125

// ---------- De dónde viene ----------
const aCargo = (g: Estado, e: Empresa) => R.areas(e).some(p => R.cubierto(g, p))
const planta = (e: Empresa) => e.tipo === 'taller' || e.tipo === 'fabrica' || e.tipo === 'granja'
/** Lo que pesa dirigir todo sin repartirlo. */
export function cargaDueno(g: Estado) {
  let v = 5 * R.vacantes(g).length, faltan = 0
  for (const e of mias(g)) {
    v += !enc(g, e) ? (g.rh.dueno === e.id ? 8 : 11) : aCargo(g, e) || R.cubierto(g, `reg:${e.ci}`) ? 1.2 : 3
    if (R.enEmpresa(g, e).length < R.necesita(g, e)) faltan++
  }
  return v + Math.min(12, 3 * faltan)
}
export const metaDueno = (g: Estado) => tope(15 + cargaDueno(g) * (g.rh.ej.dg ? 0.35 : 1) + (100 - g.rh.dir.energia) * 0.25)
/** Trabajo total de un departamento, antes de repartirlo entre sus niveles. */
function trabajo(g: Estado, p: Puesto) {
  const es = mias(g), n = es.length, t = es.reduce((a, e) => a + (e.tipo !== 'tienda' ? 0 : e.sup ? 3 : 1), 0), b = R.base(p), f = es.filter(planta).length
  // En compañías muy grandes el trabajo se organiza mejor y crece más despacio.
  const suave = (v: number) => (v > 60 ? 60 + (v - 60) * 0.55 : v)
  if (b === 'dg') return cargaDueno(g) * 0.9
  if (b.startsWith('reg:')) return suave(10 + 6 * es.filter(e => e.ci === b.slice(4)).length)
  return suave(({ comercial: 10 + 3.6 * t, operaciones: 10 + 2 * t + 7 * (n - t) - (R.cubierto(g, 'produccion') ? 5 * f : 0), produccion: 10 + 7 * f, marketing: 10 + 1.6 * t, ti: 10 + 1.4 * n, auditoria: 10 + 1.6 * n, rh: 10 + 0.8 * g.rh.gente.length, finanzas: 12 + 2.2 * n, compras: 10 + 2.6 * t, logistica: 10 + 2.2 * n, control: 10 + 2 * n } as Record<string, number>)[b] ?? 20)
}
const niveles = (g: Estado, p: Puesto) => [R.base(p), ...R.apoyos(p)].filter(q => g.rh.ej[q]).length
/** Parte de su trabajo que le quita cada auxiliar. */
export const AUX = 0.07
/** Auxiliares que necesita una gerencia según su carga, de uno a cinco. */
export function auxIdeal(g: Estado, p: Puesto) {
  if (R.nivel(p) !== 1) return 0
  return Math.max(1, Math.min(R.AUX_MAX, Math.ceil((trabajo(g, p) * [1, 1, 0.6, 0.42][niveles(g, p)]) / 11)))
}
export function metaPuesto(g: Estado, p: Puesto, e: Ejecutivo) {
  const pago = e.sueldo / Math.max(1, R.sueldoMercado(g, p, e.hab)), parte = [1, 1, 0.6, 0.42][niveles(g, p)]
  return tope(18 + (trabajo(g, p) * (1 - OFICINA.carga * apoyo(g)) * parte * (1 - AUX * Math.min(auxIdeal(g, p), R.auxDe(g, p).length))) / aguante(e.hab) + Math.max(-12, Math.min(20, (1 - pago) * 60)))
}
export function metaSupervisor(g: Estado, e: Empresa, q: Empleado) {
  // En un supermercado se reparten el piso entre quienes supervisan.
  const varios = e.sup ? Math.max(1, R.enEmpresa(g, e).filter(x => x.oficio === 'encargado').length) : 1
  const n = R.necesita(g, e) / varios, falta = Math.max(0, n - R.enEmpresa(g, e).length / varios), pago = q.sueldo / R.sueldoOficio(g, 'encargado', e.ci)
  return tope(20 + (6 + 7 * n + 14 * falta) * (aCargo(g, e) ? 0.8 : 1) / aguante(q.hab) + Math.max(-8, Math.min(15, (1 - pago) * 40)) + Math.max(0, 50 - g.rh.clima) * 0.3)
}

// ---------- Qué provoca ----------
const exceso = (x?: { estres?: number }) => Math.max(0, de(x) - ALTO)
/** Rendimiento de toda la compañía según el estrés del dueño. A partir de 95 %, empeora cada día que pasa. */
export const contagio = (g: Estado) => 1 - exceso(g.rh.dir) * 0.006 - Math.min(0.4, g.rh.grave * 0.0035)
/** Puntos de clima laboral que se pierden por el mal humor de los mandos. */
export const malHumor = (g: Estado) => 1.5 * exceso(g.rh.dir) + Math.min(15, R.ejes(g).reduce((a, e) => a + exceso(e) * 0.3, 0))
/** Una persona agotada pierde hasta la mitad de su habilidad. */
export const lucidez = (e: { estres?: number }) => 1 - exceso(e) / 30
export const supervisa = (g: Estado, e: Empresa) => { const q = enc(g, e); return q ? 1 - exceso(q) * 0.008 : 1 }

// ---------- Día a día ----------
export type Quien = 'dir' | Puesto
export const persona = (g: Estado, q: Quien) => (q === 'dir' ? g.rh.dir : g.rh.ej[q])
export function dia(g: Estado) {
  const r = g.rh, d = r.dir, antes = de(d)
  d.estres = tope(antes + (metaDueno(g) - antes) * RITMO + 0.5 * r.casos.filter(c => !c.libre).length)
  r.grave = d.estres >= GRAVE ? r.grave + 1 : Math.max(0, r.grave - 3)
  if (antes < GRAVE && d.estres >= GRAVE) { avisar(g, 'Tu estrés pasó de 95 %. Si no delegas, cada día venderás menos y el negocio puede quebrar.', 'mal'); alertar(g, 'dir', true) }
  else if (d.estres >= ALTO) alertar(g, 'dir')
  for (const p of Object.keys(r.ej) as Puesto[]) { const e = r.ej[p]!; e.estres = tope(de(e) + (metaPuesto(g, p, e) - de(e)) * RITMO); if (e.estres >= ALTO) alertar(g, p) }
  // Los supervisores son muchos: basta con ponerlos al día cada tres días.
  if (g.dia % 3 === 0) for (const q of r.gente) if (q.oficio === 'encargado') {
    const e = g.emp.find(x => x.id === q.emp); if (!e) continue
    const a = de(q); q.estres = tope(a + (metaSupervisor(g, e, q) - a) * RITMO * 3)
    if (a < ALTO && q.estres >= ALTO) avisar(g, `${q.nombre}, supervisor de ${e.nombre}, pasó de 85 % de estrés. Revisa su caso en Equipo.`, 'mal')
  }
  r.alertas = r.alertas.filter(q => de(persona(g, q)) >= ALTO - 5 && persona(g, q))
}
/** Pide una decisión; si se deja pasar, vuelve a pedirla a los tres meses. */
function alertar(g: Estado, q: Quien, ya = false) {
  const x = persona(g, q)!; if (!ya && x.alerta !== undefined && g.dia - x.alerta < 90) return
  x.alerta = g.dia; if (!g.rh.alertas.includes(q)) g.rh.alertas.push(q)
}
/** Cierre de mes: quien lleva cuatro meses al límite se va. */
export function cierre(g: Estado) {
  for (const p of Object.keys(g.rh.ej) as Puesto[]) {
    const e = g.rh.ej[p]!; e.agotado = de(e) >= GRAVE ? (e.agotado ?? 0) + 1 : 0
    if (e.agotado >= 4) { avisar(g, `${e.nombre} dejó la ${R.datosPuesto(p).nombre} por agotamiento.`, 'mal'); delete g.rh.ej[p]; g.rh.clima = Math.max(0, g.rh.clima - 5); R.buscar(g, p) }
  }
}

// ---------- Qué hacer ----------
const pesos = (v: number) => '$' + Math.round(v).toLocaleString('es-MX')
/** Un aumento da ánimo una vez cada tres meses; después solo cuenta ganar mejor. */
export function aumento(g: Estado, x: Ejecutivo | Empleado, parte = 0.1) {
  x.sueldo = Math.round((x.sueldo * (1 + parte)) / 50) * 50
  const anima = x.subida === undefined || g.dia - x.subida >= 90; if (anima) { sumar(x, -120 * parte); x.subida = g.dia } return anima
}
/** Qué pesa más: el trabajo, la habilidad o el sueldo. */
export function causa(g: Estado, p: Puesto): { id: 'sueldo' | 'habilidad' | 'carga' | 'racha'; t: string } {
  const e = g.rh.ej[p]!, meta = metaPuesto(g, p, e), pago = e.sueldo / R.sueldoMercado(g, p, e.hab)
  if (meta < 60) return { id: 'racha', t: 'Ha sido una racha de problemas. Su trabajo normal es manejable y debería bajar solo.' }
  if (pago < 0.93) return { id: 'sueldo', t: 'Gana menos que en otras compañías y eso le pesa.' }
  if (e.hab < 50 && niveles(g, p) > 1) return { id: 'habilidad', t: 'Ya tiene en quién apoyarse y aun así no puede. Es probable que el puesto le quede grande.' }
  if (e.hab < 50) return { id: 'habilidad', t: 'Le falta habilidad para esta carga. Puedes capacitar, darle apoyo o buscar a alguien más.' }
  return { id: 'carga', t: 'Tiene habilidad, pero es demasiado trabajo para una sola persona.' }
}
export interface Salida { id: string; nombre: string; efecto: string; no?: string; /** lo hace y cuenta el resultado */ hacer?: () => string; /** abre ese puesto para elegir a alguien */ ver?: Puesto }
/** El departamento que más le quitaría de encima al dueño. */
export function dondeDelegar(g: Estado): Puesto {
  const n: Record<string, number> = { comercial: 0.5 + mias(g).filter(e => e.tipo === 'tienda').length, produccion: 2 * mias(g).filter(planta).length, operaciones: 2 * mias(g).filter(e => e.tipo !== 'tienda' && !planta(e)).length }
  for (const x of g.rh.resueltos) if (x.dia > g.dia - 360 && x.quien === g.rh.dir.nombre) { const k = x.tipo === 'proveedor' ? 'compras' : x.tipo === 'equipo' ? 'operaciones' : 'comercial'; n[k] = (n[k] ?? 0) + 1 }
  return (Object.keys(n).filter(k => n[k] > 0 && !g.rh.ej[`jef:${k}` as Puesto]).sort((a, b) => n[b] - n[a])[0] ?? 'rh') as Puesto
}
export function salidas(g: Estado, q: Quien): Salida[] {
  const l: Salida[] = [], r = g.rh, caja = g.co[0].caja
  const nuevo = (p: Puesto, efecto: string) => { const k = R.sueldoMercado(g, p, 55); l.push({ id: 'nuevo:' + p, nombre: `${r.ej[R.base(p)] || R.nivel(p) ? 'Crear' : 'Contratar'} la ${R.datosPuesto(p).nombre}`, efecto: `${efecto} Cerca de ${pesos(k)} al mes.`, ver: p, no: caja < k ? 'No te alcanza para su primer sueldo.' : undefined }) }
  if (q === 'dir') {
    const sin = mias(g).filter(e => !enc(g, e) && R.enEmpresa(g, e).length)
    if (sin.length) l.push({ id: 'supervisor', nombre: sin.length === 1 ? `Ascender a alguien en ${sin[0].nombre}` : `Ascender supervisores en ${sin.length} locales`, efecto: 'La persona más hábil de cada local podrá atender los problemas que le delegues. Gana un poco más.', hacer: () => { for (const e of sin) R.ascender(g, R.enEmpresa(g, e).sort((a, b) => b.hab - a.hab)[0]); return sin.length === 1 ? `${enc(g, sin[0])!.nombre} supervisa ${sin[0].nombre}.` : `Ya hay supervisores en ${sin.length} locales más.` } })
    if (r.presi && !r.ej.dg) nuevo('dg', 'Lleva la operación diaria y te deja la presidencia.')
    const v = R.pendientes(g)[0]; if (v) nuevo(v, R.datosPuesto(v).texto)
    const p = dondeDelegar(g); if (v !== p && !r.ej[`jef:${p}`]) nuevo(`jef:${p}`, 'Podrás delegarle los problemas operativos de esa área.')
    if (r.dir.energia < 65 && R.sueldoDirector(g) < R.sueldoSugerido(g) * 0.9) l.push({ id: 'sueldo', nombre: 'Pagarte el sueldo sugerido', efecto: `Cobrar poco también te desgasta. Son ${pesos(R.sueldoSugerido(g))} al mes.`, hacer: () => { r.dir.auto = true; return 'Ahora cobras el sueldo sugerido.' } })
    return l
  }
  const e = r.ej[q]; if (!e) return l
  l.push({ id: 'aumento', nombre: 'Subirle el sueldo 10 %', efecto: `Pasa a ${pesos(e.sueldo * 1.1)} al mes. ${e.subida !== undefined && g.dia - e.subida < 90 ? 'Ya le subiste hace poco: ahora casi no se notará.' : 'Le quita presión, pero no trabajo.'}`, hacer: () => (aumento(g, e) ? `${e.nombre} agradece el aumento y se siente mejor.` : `${e.nombre} gana más, pero sigue con la misma presión.`) })
  const ap = q === 'dg' ? R.pendientes(g)[0] ?? (['comercial', 'operaciones'] as Puesto[]).filter(p => !R.cubierto(g, p)).map(p => `jef:${p}` as Puesto)[0] : R.apoyos(q).find(p => !r.ej[p])
  if (R.auxDe(g, q).length < auxIdeal(g, q)) l.push({ id: 'auxiliar', nombre: 'Contratar un auxiliar', efecto: `Le quita cerca de ${Math.round(AUX * 100)} % de su trabajo. Cuesta ${pesos(R.altaAux(g))} de entrada y ${pesos(R.costoAux(g))} al mes.`, no: caja < R.altaAux(g) ? 'No te alcanza.' : undefined, hacer: () => { const a = R.contratarAux(g, q); return a ? `${a.nombre} ya le ayuda a ${e.nombre}.` : 'No se pudo contratar.' } })
  if (ap) nuevo(ap, 'Reparte su trabajo.')
  if (e.hab < R.HAB_MAX) { const k = R.costoCurso(g, e); l.push({ id: 'curso', nombre: 'Capacitar', efecto: `Cuesta ${pesos(k)} y suma ${R.puntosCurso(g, q as Puesto)} puntos de habilidad, hoy ${e.hab}.`, no: caja < k ? 'No te alcanza.' : undefined, hacer: () => { R.capacitar(g, q); return `${e.nombre} ya tiene habilidad ${e.hab}.` } }) }
  const k = R.liquidacion(e); l.push({ id: 'despedir', nombre: 'Despedir y buscar a alguien más', efecto: `Cuesta ${pesos(k)} y baja un poco el clima.`, no: caja < k ? 'No te alcanza para liquidar.' : undefined, hacer: () => { R.despedir(g, q); return `${e.nombre} ya no trabaja aquí. Ya hay candidatos para su puesto.` } })
  return l
}
/** Crea el puesto si hace falta y contrata al candidato de en medio. */
export function contratarEn(g: Estado, p: Puesto) {
  if (!R.crearPuesto(g, p)) return null
  const c = r3(g, p); if (!c || g.co[0].caja < c.pide * 3) return null
  return R.contratar(g, p, 1) ? c : null
}
const r3 = (g: Estado, p: Puesto) => { if ((g.rh.cand[p]?.length ?? 0) < 2) R.buscar(g, p); return g.rh.cand[p]![1] }
/** Lo que haría un buen administrador con quien rebasó el límite. Devuelve qué hizo, o null. */
export function resolver(g: Estado, q: Quien): string | null {
  if (!persona(g, q)) return null
  const l = salidas(g, q).filter(s => !s.no), haz = (id: string) => l.find(s => s.id === id)?.hacer?.(), crea = l.find(s => s.ver)?.ver
  if (q === 'dir') { const s = haz('supervisor') ?? haz('sueldo'); if (s) return s }
  else { const c = causa(g, q).id; if (c === 'racha') return null; if (c === 'sueldo') return haz('aumento') ?? null; const a = haz('auxiliar'); if (a) return a; if (c === 'habilidad' && !crea) return haz('despedir') ?? null }
  if (crea) { const c = contratarEn(g, crea); if (c) return `${c.nombre} toma la ${R.datosPuesto(crea).nombre}.` }
  return q === 'dir' ? null : haz('curso') ?? null
}
/** Para simulaciones: atiende a todos los que pidieron ayuda. */
export function atender(g: Estado) { for (const q of g.rh.alertas.splice(0)) resolver(g, q) }
