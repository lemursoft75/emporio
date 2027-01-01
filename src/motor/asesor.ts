// Consejos según la situación del negocio e indicadores del mes.
import * as IND from './industrial'
import * as COR from './corporativo'
import * as B from './bolsa'
import * as D from './datos'
import * as M from './motor'
import type { Empresa, Estado } from './motor'
import * as R from './rh'
import { alcanza } from './seleccion'
import * as S from './socios'
import * as E from './estres'

export type Modo = 'aprendiz' | 'intermedio' | 'avanzado' | 'experto'
/** `cada`: meses entre consejos. */
export const MODOS: { id: Modo; nombre: string; cada: number; texto: string }[] = [
  { id: 'aprendiz', nombre: 'Aprendiz', cada: 1, texto: 'Consejos cada mes' },
  { id: 'intermedio', nombre: 'Intermedio', cada: 3, texto: 'Consejos cada tres meses' },
  { id: 'avanzado', nombre: 'Avanzado', cada: 6, texto: 'Consejos cada seis meses' },
  { id: 'experto', nombre: 'Experto', cada: 12, texto: 'Consejos al terminar el año' },
]
export const modoDe = (g: Estado) => MODOS.find(m => m.id === g.modo)!
export const tocaConsejo = (g: Estado) => !g.fin && g.dia > 0 && g.dia % (30 * modoDe(g).cada) === 0

export type Destino = { t: 'terreno'; ci: string; x: number; y: number; tipo: D.Tipo; ps: string[] } | { t: 'empresa'; id: number; /** vacantes que se publican al llegar */ vacantes?: number } | { t: 'panel'; panel: 'equipo' | 'finanzas' | 'plaza'; ci?: string }
export interface Consejo {
  id: string; titulo: string; texto: string
  /** qué pasa si lo aceptas; vacío si solo informa */ accion: string
  urgente?: boolean
  /** hace el cambio y cuenta el resultado; null si ya no se puede */ hacer?: () => string | null
  /** lleva a la pantalla donde se decide */ ir?: Destino
}
const pesos = (v: number) => '$' + Math.round(v).toLocaleString('es-MX')
const mias = (g: Estado) => g.emp.filter(e => e.co === 0)
const falta = (g: Estado, e: Empresa) => Math.max(0, R.necesita(g, e) - R.enEmpresa(g, e).length)
const ventasDe = (e: Empresa) => e.u.flatMap(u => (u?.t === 'venta' && u.p ? [u] : []))
/** Pregunta algo que usa el azar sin alterar la partida. */
const sinAzar = <T>(g: Estado, f: () => T): T => { const s = g.semilla; try { return f() } finally { g.semilla = s } }
const lista = (n: string[]) => (n.length > 3 ? `${n.slice(0, 3).join(', ')} y ${n.length - 3} más` : n.join(', '))
const nombre = (p: string) => D.P[p].nombre.toLowerCase()

/** Productos recomendados: un gancho y dos que dejen bien. */
export function mezcla(g: Estado) {
  const ps = sinAzar(g, () => M.surtido(g, D.EN_TIENDA.length)), gancho = ps.find(p => D.P[p].gancho), buenos = ps.filter(p => !D.P[p].gancho).slice(0, 2)
  return [...(gancho ? [gancho] : []), ...buenos]
}
function abrirTienda(g: Estado, ci: string): Destino | undefined {
  return M.en(g, ci, () => { const s = sinAzar(g, () => M.sitio(g, 'tienda')); return s ? { t: 'terreno' as const, ci, x: s.x, y: s.y, tipo: 'tienda' as const, ps: mezcla(g) } : undefined })
}

/** Lecciones del modo Aprendiz para los meses tranquilos. */
const LECCIONES: [string, string][] = [
  ['Cómo mover los precios', 'Toca una tienda, luego una casilla de Ventas, y sube o baja 5 %. Espera un mes y compara la utilidad: vender menos piezas a mejor precio a veces deja más.'],
  ['Deja que un gerente ponga los precios', 'En cada casilla de Ventas puedes marcar que un gerente ajuste el precio cada 10 días. Es útil cuando ya tienes varias tiendas.'],
  ['Mira tu proyección de ventas', 'Arriba ves cuánto llevas vendido y cuánto venderías al cierre. Si la proyección baja dos meses seguidos, revisa precios, personal y temporada.'],
  ['Las ventas cambian con el mes', 'En Mercado está la gráfica de temporada de tu ciudad. Junta dinero en los meses altos para pasar los bajos.'],
  ['Es más barato conservar a la gente', 'Cada renuncia cuesta finiquito y reclutamiento, y despedir cuesta todavía más. En Equipo cuida el clima laboral.'],
  ['La publicidad trabaja despacio', 'Un departamento de Publicidad junto a Ventas construye tu marca poco a poco. Rinde más cuando tienes varias tiendas con el mismo producto.'],
  ['Mejora lo que ya vende bien', 'Si una casilla de Ventas trabaja casi a tope, subirla de nivel puede costar mucho menos que abrir otra tienda.'],
  ['Un taller necesita a quién venderle', 'Con una sola tienda pierde dinero, salvo que también venda a los negocios de la zona. Con tres tiendas propias ya tiene volumen seguro.'],
  ['Deja constancia de los problemas', 'Si alguien se insubordina o falta seguido, levanta un acta. Con tres en un año puedes despedir pagando solo el finiquito. Pero escucha antes: castigar a quien tiene una buena razón enoja a todos.'],
  ['Prepárate para un socio', 'Desde el tercer año puedes buscar uno. Revisa en Finanzas qué números le van a importar.'],
  ['Reinvierte antes de gastar', 'En Finanzas, en Invertir, compara lo que dejan la capacitación, la tecnología o los paneles solares. Ahí también puedes darte un gusto con tu dinero, pero ese gasto no produce nada.'],
  ['Mide tu planta', 'Si tienes un taller o una fábrica, tócalo y abre «Ingeniería de la planta»: ahí ves su cuello de botella, su OEE y lo que cuesta cada unidad.'],
]
export function consejos(g: Estado, max = 3): Consejo[] {
  const r: Consejo[] = [], c = g.co[0], es = mias(g), ts = es.filter(e => e.tipo === 'tienda'), d = g.rh.dir
  const h = c.hist.slice(-3), prom = (f: (m: M.Mes) => number) => (h.length ? h.reduce((a, m) => a + f(m), 0) / h.length : 0)
  const neto = prom(m => m.neta), pago = M.pagoCredito(g), libre = neto + prom(m => m.l.depreciacion) - pago.capital
  const fijos = h.length ? prom(m => m.l.nomina + m.l.renta + m.l.operacion + m.l.central + m.l.ejecutivos) + pago.capital + pago.interes : 45_000 * g.pl
  const tl = es.filter(e => e.tipo === 'taller')
  if (g.inicio === 'taller' && !es.length) {
    const p = M.sede(g).riesgo === 'Alto' ? 'tortilla' : 'botanas', s = M.en(g, g.sede, () => sinAzar(g, () => M.sitio(g, 'taller')))
    if (s) r.push({ id: 'primera', titulo: 'Abre tu taller', texto: `Busqué un local y te propongo este giro: ${D.TALLER[p].nombre.toLowerCase()}: cuesta poco para lo que deja en esta ciudad. Tú trabajas ahí, así que solo te falta contratar a una persona. Guarda dinero para materia prima.`, accion: 'Te llevo al local para que decidas', urgente: true, ir: { t: 'terreno', ci: g.sede, ...s, tipo: 'taller', ps: [p] } })
    return r
  }
  if (!ts.length && !tl.length) {
    const ir = abrirTienda(g, g.sede)
    if (ir) r.push({ id: 'primera', titulo: 'Abre tu primera tienda', texto: `Busqué un local con buen paso de clientes. Te propongo ${ir.t === 'terreno' ? ir.ps.map(nombre).join(', ') : ''}: uno atrae gente y los otros dejan más ganancia. Guarda dinero para mercancía.`, accion: 'Te llevo al local para que decidas', urgente: true, ir })
    return r
  }
  // Dinero en riesgo
  if (c.caja < fijos * 0.6 && (c.caja < 0 || libre < 0 || c.caja < fijos * 0.3)) {
    const hace = Math.ceil((fijos - c.caja) / 1000) * 1000, banco = Math.min(hace, M.disponible(g, 0)), mio = Math.min(hace, Math.floor(d.ahorro))
    const base = `Tienes ${pesos(c.caja)} en caja y tus gastos fijos rondan ${pesos(fijos)} al mes. A los 60 días en negativo quiebras.`
    if (mio >= 5000) r.push({ id: 'aportar', urgente: true, titulo: 'Refuerza la caja con tus ahorros', texto: base, accion: `Metes ${pesos(mio)} de tus ahorros`, hacer: () => { const m = R.aportar(g, mio); return m > 0 ? `Aportaste ${pesos(m)}.` : null } })
    else if (banco >= 10_000) r.push({ id: 'prestamo', urgente: true, titulo: 'Pide un préstamo pequeño', texto: base, accion: `Pides ${pesos(banco)} al banco`, hacer: () => { const m = M.prestamo(g, 0, banco); return m > 0 ? `Recibiste ${pesos(m)}.` : null } })
  }
  const sueldo = R.sueldoDirector(g), sug = R.sueldoSugerido(g)
  if (h.length && libre < 0 && c.caja < fijos * 3 && sueldo > sug * 0.45) {
    const nuevo = Math.round(Math.max(sug * 0.4, sueldo + libre * 1.1) / 500) * 500
    if (nuevo < sueldo) r.push({ id: 'sueldo', urgente: c.caja < fijos, titulo: 'Baja tu sueldo por un tiempo', texto: `El negocio pierde cerca de ${pesos(-libre)} al mes contando tu sueldo de ${pesos(sueldo)}. Cobrar menos unos meses cansa, pero le da aire.`, accion: `Tu sueldo queda en ${pesos(nuevo)}`, hacer: () => { d.auto = false; d.sueldo = nuevo; return `Tu sueldo ahora es de ${pesos(nuevo)}.` } })
  } else if (sueldo < sug * 0.8 && d.energia < 75 && libre > (sug - sueldo) * 1.3) r.push({ id: 'cobrar', titulo: 'Ya puedes pagarte mejor', texto: `Tu energía está en ${Math.round(d.energia)} de 100 por cobrar poco, y el negocio ya alcanza para más.`, accion: `Tu sueldo sube a ${pesos(sug)}`, hacer: () => { d.auto = true; return 'Ahora cobras el sueldo sugerido.' } })
  // Estrés de quien manda
  if (E.de(d) >= E.ALTO - 5) {
    const s = E.salidas(g, 'dir').filter(x => !x.no), a = s.find(x => x.hacer) ?? s[0], p = a?.ver
    if (a && (!p || c.caja > R.sueldoMercado(g, p, 60) * 4)) r.push({ id: 'estres', urgente: true, titulo: 'Tienes que delegar', texto: `Tu estrés va en ${Math.round(E.de(d))} %. Arriba de 85 % contagias tu mal humor, y arriba de 95 % el negocio puede quebrar.`, accion: a.nombre, hacer: () => { if (a.hacer) return a.hacer(); const q = E.contratarEn(g, p!); return q ? `${q.nombre} toma la ${R.datosPuesto(p!).nombre}.` : null } })
  }
  const mal85 = (Object.keys(g.rh.ej) as R.Puesto[]).filter(p => E.de(g.rh.ej[p]) >= E.ALTO).sort((a, b) => E.de(g.rh.ej[b]) - E.de(g.rh.ej[a]))[0]
  if (mal85) r.push({ id: 'estres:' + mal85, urgente: true, titulo: `${g.rh.ej[mal85]!.nombre} ya no puede con su trabajo`, texto: `Su estrés va en ${Math.round(E.de(g.rh.ej[mal85]))} %. ${E.causa(g, mal85).t}`, accion: 'Hago lo que más le ayude: apoyo, sueldo, curso o relevo', hacer: () => E.resolver(g, mal85) ?? 'Por ahora solo hay que esperar a que baje.' })
  // Personal
  const sin = es.filter(e => falta(g, e) > 0), n = sin.reduce((a, e) => a + falta(g, e), 0), cada = R.costoVacante(g) + R.costoAlta(g)
  const yaRH = R.cubreRH(g) && alcanza(g)
  if (!yaRH && n && c.caja > cada * n + 20_000 * g.pl) r.push({ id: 'contratar', urgente: true, titulo: n === 1 ? 'Te falta una persona' : `Te faltan ${n} personas`, texto: `En ${lista(sin.map(e => e.nombre))} no se alcanza a atender o producir todo. Cada persona suma su sueldo cada mes.`, accion: `Publicas ${falta(g, sin[0]) === 1 ? 'la vacante' : `${falta(g, sin[0])} vacantes`} de ${sin[0].nombre} por ${pesos(R.costoVacante(g) * falta(g, sin[0]))} y eliges entre los candidatos`, ir: { t: 'empresa', id: sin[0].id, vacantes: falta(g, sin[0]) }, hacer: () => { const k = sin.reduce((a, e) => a + (g.emp.includes(e) ? R.contratarVarios(g, e, falta(g, e)) : 0), 0); return k ? `Contrataste a ${k} ${k === 1 ? 'persona' : 'personas'}.` : null } })
  const solas = ts.filter(e => !R.conMando(g, e) && R.enEmpresa(g, e).length)
  if (!yaRH && solas.length) r.push({ id: 'encargado', titulo: solas.length === 1 ? `${solas[0].nombre} no tiene supervisor` : `${solas.length} tiendas no tienen supervisor`, texto: 'Sin nadie a cargo se vende 12 % menos y se pierde más mercancía. Asciende a la persona más hábil de cada una; ganará un poco más.', accion: `Asciendes a ${solas.length === 1 ? 'una persona' : solas.length + ' personas'}`, hacer: () => { let k = 0; for (const e of solas) { const q = R.enEmpresa(g, e).sort((a, b) => b.hab - a.hab)[0]; if (q && !R.conMando(g, e)) { R.ascender(g, q); k++ } } return k ? 'Listo: ya hay alguien a cargo.' : null } })
  const sinJefe = ts.filter(e => R.incompleta(g, e) && R.conMando(g, e))
  if (!yaRH && sinJefe.length) r.push({ id: 'sucursal', titulo: sinJefe.length === 1 ? `${sinJefe[0].nombre} necesita jefe de sucursal y supervisor` : `${sinJefe.length} tiendas necesitan jefe de sucursal y supervisor`, texto: 'Con cinco empleados o más, una sola persona no alcanza a dirigir. Mientras falte uno de los dos mandos, ahí se vende 5 % menos y sube la merma.', accion: 'Asciendes a quien supervisa a la jefatura, y la persona más hábil toma la supervisión', hacer: () => { let k = 0; for (const e of sinJefe) { const x = R.ponerJefe(g, e); if (x.jefe || x.supervisor) k++ } return k ? (k === 1 ? 'Listo: la sucursal ya tiene sus dos mandos.' : `Listo: ${k} sucursales ya tienen sus dos mandos.`) : null } })
  const mal = es.find(e => e.u.some((_, i) => M.problema(e, i)))
  if (mal) r.push({ id: 'armado', titulo: `Revisa los departamentos de ${mal.nombre}`, texto: mal.u.map((_, i) => M.problema(mal, i)).find(Boolean)!, accion: 'Te llevo a esa empresa', ir: { t: 'empresa', id: mal.id } })
  // Precios y productos
  const raros = ts.flatMap(e => ventasDe(e).filter(u => u.modo !== 'gerente' && u.s.q > 0).map(u => ({ e, u, s: M.precioSugerido(g, e, u) }))).filter(x => Math.abs(x.u.precio / x.s - 1) > 0.1)
  if (raros.length) { const caro = raros.filter(x => x.u.precio > x.s).length; r.push({ id: 'precios', titulo: raros.length === 1 ? 'Un precio está fuera de lugar' : `${raros.length} precios están fuera de lugar`, texto: `${caro === raros.length ? 'Están más altos de lo que conviene y espantan clientes' : !caro ? 'Están más bajos de lo que conviene y dejas ganancia en la mesa' : 'Unos están muy altos y otros muy bajos'}: ${lista([...new Set(raros.map(x => `${nombre(x.u.p!)} en ${x.e.nombre}`))])}.`, accion: 'Pones el precio sugerido', hacer: () => { for (const x of raros) x.u.precio = M.redondear(M.precioSugerido(g, x.e, x.u)); return 'Precios ajustados.' } }) }
  const floja = ts.find(e => { const v = ventasDe(e); return v.length > 1 && v.reduce((a, u) => a + D.P[u.p!].margen, 0) / v.length < 0.155 })
  if (floja) r.push({ id: 'mezcla', titulo: `${floja.nombre} vende productos que dejan poco`, texto: 'Los productos gancho atraen gente, pero no pagan la renta solos. Cambia uno por pan, embutidos o botanas.', accion: 'Te llevo a esa tienda', ir: { t: 'empresa', id: floja.id } })
  const pierde = ts.find(e => e.hist.length >= 9 && e.hist.slice(-6).every(v => v < 0))
  if (pierde && ts.length > 1) r.push({ id: 'cerrar', titulo: `${pierde.nombre} lleva seis meses perdiendo`, texto: 'Prueba otros productos o precios. Si ya lo intentaste, cerrarla puede costar menos que sostenerla.', accion: 'Te llevo a esa tienda', ir: { t: 'empresa', id: pierde.id } })
  // Equipo
  if (g.rh.gente.length && g.rh.clima < 42 && libre > 0) { const p = R.POLITICAS.find(q => q.v > g.rh.politica); if (p) r.push({ id: 'clima', titulo: 'El ambiente de trabajo está mal', texto: `El clima está en ${Math.round(g.rh.clima)} de 100: la gente rinde menos y renuncia más. Pagar mejor lo arregla poco a poco.`, accion: `Pasas a sueldos «${p.n.toLowerCase()}»`, hacer: () => { R.ponerPolitica(g, p.v); return 'Subiste los sueldos del personal.' } }) }
  const puesto = R.pendientes(g).sort((a, b) => +b.startsWith('reg:') - +a.startsWith('reg:'))[0]
  if (puesto && c.caja > fijos) r.push({ id: 'direccion', titulo: `Falta la ${R.datosPuesto(puesto).nombre}`, texto: R.datosPuesto(puesto).texto, accion: 'Te llevo a ver candidatos', ir: { t: 'panel', panel: 'equipo' } })
  // Lo que viene
  const mes = Math.floor(g.dia / 30) % 12, viene = [1, 2].map(k => M.en(g, g.sede, () => M.temporada(g, (mes + k) % 12))), baja = Math.min(...viene) < 0.92
  // Crecer
  const ci = [...g.abiertas].sort((a, b) => ts.filter(e => e.ci === a).length - ts.filter(e => e.ci === b).length)[0], [cuesta, colchon] = M.en(g, ci, () => [M.costoSucursal(g) + M.reservaBanco(g), 110_000 * M.ciudad(g).inversion * g.pl])
  // Quien empezó con taller se mide por su taller hasta que abre tiendas.
  const base = ts.length ? ts : tl, sanas = base.filter(M.rentable).length, listo = libre > 0 && sanas >= base.length * 0.7 && sanas > 0 && !n && base.filter(e => e.hist.length < 2).length === 0
  const otra = D.CIUDADES.filter(x => !g.abiertas.includes(x.id)).sort((a, b) => D.km(g.sede, a.id) - D.km(g.sede, b.id))[0]
  if (listo && c.caja > cuesta + colchon) {
    if (baja && c.caja < cuesta + colchon * 2.2) r.push({ id: 'espera', titulo: 'Tienes para otra tienda, pero espera', texto: `Vienen meses en que se vende hasta ${Math.round((1 - Math.min(...viene)) * 100)} % menos. Quedarte sin caja justo antes es la forma más común de quebrar.`, accion: 'Guardas el dinero por ahora', hacer: () => 'Bien: abre cuando pase la temporada baja.' })
    else if (otra && g.abiertas.every(id => ts.filter(e => e.ci === id).length >= 5) && M.requisitosPlaza(g, otra.id).every(q => q.ok) && c.caja > M.en(g, otra.id, () => M.costoSucursal(g)) + M.costoPlaza(g, otra.id) + colchon) r.push({ id: 'plaza', titulo: `Es momento de llegar a ${otra.nombre}`, texto: 'Tus ciudades ya tienen varias tiendas tuyas y cada una nueva vende menos. Otra plaza trae clientes nuevos.', accion: 'Te llevo a ver qué necesitas', ir: { t: 'panel', panel: 'plaza', ci: otra.id } })
    else { const ir = abrirTienda(g, ci); if (ir?.t === 'terreno' && !ts.length) { const p = tl[0].u.find(u => u?.t === 'venta' && u.p)?.p; if (p && !D.P[p].soloSuper && !ir.ps.includes(p)) ir.ps[ir.ps.length - 1] = p } if (ir) r.push({ id: 'crecer', titulo: ts.length ? 'Ya puedes abrir otra tienda' : 'Ya puedes abrir tu primera tienda', texto: `${ts.length ? '' : 'Un taller solo tiene tope; una tienda propia vende lo que produces y suma otra ganancia. '}Tienes ${pesos(c.caja)} y abrir cuesta cerca de ${pesos(cuesta)}. Te quedaría un colchón para mercancía y sueldos.`, accion: 'Te llevo a un buen local', ir }) }
  } else if (baja) r.push({ id: 'baja', titulo: 'Se acerca la temporada baja', texto: `Vienen meses con ventas hasta ${Math.round((1 - Math.min(...viene)) * 100)} % menores. Guarda al menos ${pesos(fijos * 2)} y no abras nada todavía.`, accion: '', hacer: () => 'Anotado.' })
  const riesgo = ts.filter(e => !e.seguro && D.CIUDADES.find(x => x.id === e.ci)!.robo > 1.5), seg = D.SEGURIDAD.costo * g.pl
  if (riesgo.length && c.caja > seg + fijos * 1.5) r.push({ id: 'seguridad', titulo: `Protege ${riesgo[0].nombre}`, texto: `Pierde ${(R.merma(g, riesgo[0]) * 100).toFixed(1)} % de la venta en merma y robo. Con cámaras y conteo bajaría a ${(R.merma(g, { ...riesgo[0], seguro: true }) * 100).toFixed(1)} %.`, accion: `Instalas seguridad por ${pesos(seg)}`, hacer: () => (M.asegurar(g, riesgo[0]) ? 'Seguridad instalada.' : null) })
  const tras = ts.find(e => !e.empaca && ventasDe(e).some(u => D.EMPACAR.productos.includes(u.p!))), emp = D.EMPACAR.costo * g.pl
  if (tras && c.caja > emp + fijos * 1.5) r.push({ id: 'trastienda', titulo: `Empaca en la trastienda de ${tras.nombre}`, texto: 'Con selladora, báscula y bolsas, los granos y las botanas te cuestan 5 % menos.', accion: `Compras el equipo por ${pesos(emp)}`, hacer: () => (M.empacar(g, tras) ? 'Ya empacas tus propios productos.' : null) })
  if (S.listo(g) && c.caja > S.costoAsesoria(g) + fijos) r.push({ id: 'socio', titulo: 'Tus números ya atraen a un socio', texto: 'Trae capital y mejores precios con mayoristas, a cambio de una parte de la compañía y de sus ganancias.', accion: 'Te llevo a Finanzas', ir: { t: 'panel', panel: 'finanzas' } })
  if (M.cuantas(g, 0) >= D.GRANDE && listo) {
    const pone = (tipo: 'cedis' | 'oficina', ci: string, resto: { titulo: string; texto: string }) => { const s = M.en(g, ci, () => sinAzar(g, () => M.sitio(g, tipo, tipo === 'oficina'))); if (s && c.caja > M.en(g, ci, () => M.costoTotal(g, tipo, s.x, s.y, [])) + M.reservaBanco(g) + colchon * 2) r.push({ id: tipo, ...resto, accion: 'Te llevo a un buen lugar', ir: { t: 'terreno', ci, x: s.x, y: s.y, tipo, ps: [] } }) }
    const donde = [...g.abiertas].sort((a, b) => ts.filter(e => e.ci === b).length - ts.filter(e => e.ci === a).length)[0], q = COR.cuentasCedis(g, donde)
    if (!es.some(e => e.tipo === 'cedis') && q.ahorro > q.gasto * 1.3) pone('cedis', donde, { titulo: 'Ya te conviene un centro de distribución', texto: `Comprando camiones completos ahorrarías cerca de ${pesos(q.ahorro)} al mes, y operarlo cuesta unos ${pesos(q.gasto)}.` })
    if (!COR.oficina(g) && R.pideOficina(g) && M.cuantas(g, 0) >= 14) pone('oficina', g.sede, { titulo: 'Abre tu oficina corporativa', texto: 'Alivia a tus mandos, baja el gasto central y es el primer paso para cotizar en Bolsa.' })
    if (COR.faltaEspacio(g) && c.caja > COR.costoAmpliar(g) + M.reservaBanco(g) + colchon * 2) r.push({ id: 'ampliar', titulo: 'Amplía tu oficina', texto: 'Ya no caben tus mandos y auxiliares: así ayuda la mitad de lo que podría.', accion: `Pagas ${pesos(COR.costoAmpliar(g))} por ampliarla`, hacer: () => (COR.ampliar(g) ? 'Oficina ampliada. Falta contratar a su personal.' : null) })
    const plaza = g.abiertas.find(id => M.en(g, id, () => M.requisitosSuper(g).every(q => q.ok) && M.entregables(g).length >= D.SUPER.tiendas + 2))
    if (plaza) { const z = M.en(g, plaza, () => { const s = sinAzar(g, () => M.sitio(g, 'tienda', false)); return s && { ...s, q: M.cotizarSuper(g, s.x, s.y, M.entregables(g).slice(0, D.SUPER.tiendas), 0.5), mas: (e => e.deja - e.quita)(M.estimarSuper(g, s.x, s.y, M.entregables(g).slice(0, D.SUPER.tiendas))) - M.entregables(g).slice(0, D.SUPER.tiendas).reduce((a, e) => a + e.hist.slice(-3).reduce((x, v) => x + v, 0) / 3, 0) } }); if (z && z.q.presta && z.mas > z.q.cuota && c.caja > z.q.contado + fijos * 3) r.push({ id: 'super', titulo: 'Ya puedes cambiar cinco tiendas por un supermercado', texto: `Cuesta ${pesos(z.q.total)}: tus cinco tiendas cubren ${pesos(z.q.tiendas)} y puedes pagar la mitad del resto a crédito. Vende todo el surtido en un solo lugar.`, accion: 'Te llevo a un buen terreno', ir: { t: 'terreno', ci: plaza, x: z.x, y: z.y, tipo: 'tienda', ps: [] } }) }
  }
  if (listo) {
    const b = g.bolsa
    if (COR.oficina(g) && !b?.cotiza && (!b?.ruta ? B.paraTransformar(g).every(q => q.ok) && c.caja > B.costoTransformar(g, 'simple') + fijos * 2 : B.paraOfrecer(g).every(q => q.ok))) r.push({ id: 'bolsa', titulo: b?.ruta ? 'Ya puedes salir a Bolsa' : 'Puedes prepararte para la Bolsa', texto: b?.ruta ? 'Cumples todos los requisitos. Decide qué parte de la compañía quieres vender.' : 'Vender acciones trae capital sin deuda, a cambio de cuentas auditadas y de compartir las ganancias.', accion: 'Te llevo a Finanzas', ir: { t: 'panel', panel: 'finanzas' } })
  }
  const taller = D.EN_TALLER.map(p => p.id).find(p => ts.filter(e => ventasDe(e).some(u => u.p === p)).length >= 3 && !es.some(e => e.tipo !== 'tienda' && e.u.some(u => u?.t === 'produccion' && u.p === p)))
  if (taller && listo && c.caja > D.TALLER[taller].inversion * g.pl * M.sede(g).inversion + M.reservaBanco(g) + colchon) { const s = M.en(g, g.sede, () => sinAzar(g, () => M.sitio(g, 'taller'))); if (s) r.push({ id: 'taller', titulo: `Produce tu propio ${nombre(taller)}`, texto: `Al menos tres de tus tiendas lo venden: ya hay volumen para un taller que las surta y venda a vecinos.`, accion: 'Te llevo a un local para el taller', ir: { t: 'terreno', ci: g.sede, ...s, tipo: 'taller', ps: [taller] } }) }
  const lleno = es.find(e => e.tipo === 'taller' && M.en(g, e.ci, () => { const p = e.u.find(u => u?.t === 'produccion' && u.p)?.p; return !!p && !!D.FABRICAS[p] && !es.some(f => f.tipo === 'fabrica' && M.giroDe(f) === M.giroDe(e)) && M.requisitosFabrica(g, p).every(q => q.ok) }))
  if (lleno && listo) {
    const p = lleno.u.find(u => u?.t === 'produccion' && u.p)!.p!, z = M.en(g, lleno.ci, () => { const s = sinAzar(g, () => M.sitio(g, 'fabrica', false)); return s && { ...s, q: M.cotizarFabrica(g, s.x, s.y, p, 0.5) } })
    if (z && z.q.presta && c.caja > z.q.contado + z.q.arranque + M.reservaBanco(g) + colchon) r.push({ id: 'fabrica', titulo: `${lleno.nombre} ya no se da abasto`, texto: `Lleva más de un año, gana dinero y vende casi todo lo que puede producir. Una fábrica cuesta ${pesos(z.q.total)} y el banco te presta hasta la mitad.`, accion: 'Te llevo a un terreno para la fábrica', ir: { t: 'terreno', ci: lleno.ci, x: z.x, y: z.y, tipo: 'fabrica', ps: [p] } })
  }
  const k = g.credito
  // Abrir otra tienda rinde más que ahorrar intereses: solo conviene adelantar si sobra dinero.
  if (k && c.caja > Math.max(fijos * 3 + 25_000, cuesta + colchon) && !r.some(x => x.id === 'crecer' || x.id === 'plaza')) { const m = Math.min(k.saldo, Math.max(25_000, Math.floor((c.caja - fijos * 3) / 2 / 5000) * 5000)); r.push({ id: 'adelantar', titulo: 'Adelanta parte de tu crédito', texto: `Pagas ${Math.round(k.tasa * 100)} % de interés al año. Te sobra caja y cada peso adelantado deja de generar intereses.`, accion: `Adelantas ${pesos(m)}`, hacer: () => { const v = M.adelantar(g, m); return v > 0 ? `Adelantaste ${pesos(v)}.` : null } }) }
  for (const e of IND.plantas(g)) for (const m of IND.mejorasDe(e)) {
    const b = e.mej?.[m] === undefined ? IND.beneficio(g, e, m) : null, k = IND.costoMejora(g, e, m), q = D.MEJORAS[m]
    if (b !== null && (q.mensual ? b > k * 1.4 : b * 14 > k) && c.caja > k + fijos * 1.5) r.push({ id: `mejora${m}${e.id}`, titulo: `Mejora ${e.nombre}`, texto: `${q.nombre}. ${q.texto} Estimo ${pesos(b)} al mes de beneficio.`, accion: `Lo aplicas por ${pesos(k)}${q.mensual ? ' al mes' : ''}`, hacer: () => (IND.mejorar(g, e, m) ? 'Mejora en marcha. Compara el resultado en unos cuatro meses.' : null) })
  }
  const util = r.filter(x => x.urgente || g.dia - (g.omitidos[x.id] ?? -999) >= 90).sort((a, b) => +!!b.urgente - +!!a.urgente).slice(0, max)
  const lec = g.modo === 'aprendiz' ? LECCIONES.findIndex((_, i) => g.omitidos[`leccion${i}`] === undefined) : -1
  if (!util.length && lec >= 0) util.push({ id: `leccion${lec}`, titulo: LECCIONES[lec][0], texto: LECCIONES[lec][1], accion: '', hacer: () => 'Anotado.' })
  if (!util.length) {
    const resta = Math.max(0, cuesta + colchon - c.caja), m = libre > 0 ? Math.ceil(resta / libre) : 0
    util.push({ id: 'seguir', titulo: libre > 0 ? 'Vas por buen camino' : 'Cuida cada peso', texto: libre > 0 ? `Te quedan cerca de ${pesos(libre)} libres al mes.${resta > 0 ? ` A ese paso juntas otra tienda en ${m} ${m === 1 ? 'mes' : 'meses'}.` : ''} No hace falta cambiar nada.` : 'No veo un arreglo rápido. Revisa en Finanzas qué gasto pesa más y prueba productos que dejen más.', accion: libre > 0 ? 'Sigues igual' : 'Te llevo a Finanzas', ...(libre > 0 ? { hacer: () => 'Sigue así.' } : { ir: { t: 'panel' as const, panel: 'finanzas' as const } }) })
  }
  return util
}
/** Lo aceptado u omitido no se repite en tres meses, salvo que sea urgente. */
export const omitir = (g: Estado, id: string) => { g.omitidos[id] = g.dia }

// ---------- Indicadores ----------
export interface Indicadores { mes: string; ventas: number; mesProyeccion: string; proyeccion: number; empleados: number; vacantes: number; plantilla: number; merma: number; mermaPct: number; neta: number }
/** Dónde están los lugares sin ocupar: la suma es el número de vacantes del tablero. */
export function dondeFalta(g: Estado) {
  return { negocios: mias(g).map(e => ({ e, n: falta(g, e) })).filter(x => x.n > 0).sort((a, b) => b.n - a.n), puestos: R.pendientes(g) }
}
/** El primer día de cada mes muestra el mes que acaba de cerrar. */
export function indicadores(g: Estado): Indicadores {
  const c = g.co[0], dias = g.dia % 30, m = Math.floor(g.dia / 30), ult = c.hist.at(-1), cerrado = dias === 0 && !!ult
  const est = (i: number) => M.en(g, g.sede, () => M.temporada(g, ((i % 12) + 12) % 12)), base = ult && ult.l.ventas > 0 ? (ult.l.ventas * est(m)) / est(m - 1) : 0
  const ventas = cerrado ? ult.l.ventas : c.l.ventas, ritmo = dias ? c.l.ventas / dias : 0, peso = base ? Math.min(1, dias / 10) : 1
  const merma = cerrado ? (ult.merma ?? 0) + (ult.desecho ?? 0) : g.merma + (g.desecho ?? 0), gente = g.rh.gente.length + R.ejes(g).length + R.auxTotal(g)
  const vac = mias(g).reduce((a, e) => a + falta(g, e), 0) + R.pendientes(g).length
  return { mes: M.MESES[(cerrado ? m + 11 : m) % 12], ventas, mesProyeccion: M.MESES[m % 12], proyeccion: c.l.ventas + (30 - dias) * (ritmo * peso + (base / 30) * (1 - peso)), empleados: gente, vacantes: vac, plantilla: gente + vac, merma, mermaPct: ventas > 0 ? merma / ventas : 0, neta: cerrado ? ult.neta : M.netaEstimada(g) }
}
