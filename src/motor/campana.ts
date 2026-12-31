// Campaña: misiones con inicio, meta y límite propios.
import * as M from './motor'
import type { Estado } from './motor'
import * as B from './bolsa'
import * as D from './datos'
import * as E from './estres'
import { nueva } from './bitacora'
import { razones, type Termino } from './estudio'
import { patrimonioReal } from './rangos'
import * as R from './rh'

export interface EnMision { id: string; /** cómo terminó */ fin?: 'bien' | 'mal'; /** por qué se perdió */ motivo?: string; /** hasta cuántas tiendas llega Altamar */ tope?: number; /** pidió otro préstamo */ pidio?: boolean; /** estuvo en números rojos */ rojo?: boolean; /** cumplida, a tiempo, reto */ estrellas?: [boolean, boolean, boolean] }
export interface Meta { txt: string; va: string; ok: boolean }
export interface Mision {
  /** capítulo */ cap: 1 | 2 | 3; /** concepto que se practica */ tema: Termino; /** qué dejó, con los números de la partida */ leccion: (g: Estado) => string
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
const pesos = (v: number) => `${v < -0.5 ? '−' : ''}$${Math.round(Math.abs(v)).toLocaleString('es-MX')}`
const esPanaderia = (e: M.Empresa) => e.co === 0 && e.tipo === 'taller' && e.u.some(u => u?.t === 'produccion' && u.p === 'pan')
const margenDe = (g: Estado) => { const h = g.co[0].hist.slice(-6), v = h.reduce((a, m) => a + m.l.ventas, 0); return v > 0 ? 1 - h.reduce((a, m) => a + m.l.costo, 0) / v : 0 }
/** Altamar en su misión: tiendas con las que empieza, hasta dónde crece y tu caja. */
export const RIVAL = { n: 6, tope: 7, caja: 900_000 }
/** Caja con la que empiezan las misiones del último capítulo. */
export const GRANDES = { ciudades: 900_000, campana: 6_000_000, milpa: 10_500_000 }
const cuantas = (n: number, q: string) => `${n} ${q}${n === 1 ? '' : 's'}`
/** Utilidad de las tiendas de cada ciudad en los últimos 3 meses. */
const porCiudad = (g: Estado) => D.CIUDADES.map(c => [c.nombre, M.tiendasDe(g, 0).filter(e => e.ci === c.id).reduce((a, e) => a + e.hist.slice(-3).reduce((s, v) => s + v, 0), 0)] as const)
export const BAJAS_MAX = 3
export const SUELDO_MIN = 10_000
export const ROJOS = 15

export const CAMPANA: Mision[] = [
  {
    cap: 1, tema: 'neta', leccion: g => { const h = g.co[0].hist.slice(-6), v = h.reduce((a, m) => a + m.l.ventas, 0), n = h.reduce((a, m) => a + m.neta, 0); return `Vender no es ganar: en tus últimos ${h.length} meses vendiste ${pesos(v)} y te quedaron ${pesos(n)}, ya con tu sueldo pagado.` },
    id: 'cortina', nombre: 'La primera cortina', ciudad: 'merida', propio: 1, limite: 24, pronto: 9,
    historia: 'Juntaste 500 mil pesos trabajando para otros. Hoy vas a levantar tu propia cortina en Mérida, y en tu casa ya preguntan cuándo va a dar dinero.',
    meta: 'Cierra 6 meses seguidos con ganancia, pagándote al menos 10 mil pesos al mes.',
    final: 'La tienda se paga sola y tú también cobras. En la colonia ya te dicen «el de la tienda»: ahora eres el patrón.',
    pista: 'Renta un local con mucho paso y surte lo que más se vende. Contrata solo a quien haga falta: con una tienda, tú también atiendes.',
    reto: 'No despidas a nadie.', logrado: sinDespidos,
    metas: g => { const n = ganados(g, h => h.neta > 0 && h.l.ejecutivos >= SUELDO_MIN); return [{ txt: 'Meses seguidos con ganancia y con tu sueldo pagado', va: `${Math.min(6, n)} de 6`, ok: n >= 6 }] },
  },
  {
    cap: 1, tema: 'interes', leccion: g => { const i = g.co[0].hist.reduce((a, m) => a + m.l.interes, 0); return `El crédito te costó ${pesos(i)} de intereses, además de devolver lo prestado. Adelantar pagos lo abarata, porque el interés se cobra sobre lo que aún debes.` },
    id: 'fiado', nombre: 'Todo fiado', ciudad: 'merida', propio: 0, limite: 60, pronto: 30,
    historia: 'El banco te prestó los 500 mil completos. Cada peso de la caja tiene dueño, y ese dueño cobra puntual el último día del mes.',
    meta: `Liquida el crédito con una tienda que gane, sin pasar ${ROJOS} días seguidos en números rojos.`,
    final: 'Firmaste el último pago. El gerente del banco te ofreció otro crédito y, por primera vez, pudiste decirle que no.',
    pista: 'Los primeros 6 meses solo pagas interés: guarda ese dinero. Cuando te sobre caja, adelanta pagos en Finanzas y pagarás menos interés.',
    reto: 'No pidas ningún otro préstamo.', logrado: g => !g.mision?.pidio,
    metas: g => { const t = M.sanas(g, 0); return [
      { txt: 'Crédito liquidado', va: g.credito ? `debes ${Math.round(g.credito.saldo).toLocaleString('es-MX')}` : 'pagado', ok: !g.credito },
      { txt: 'Una tienda con ganancias', va: t ? 'sí' : 'todavía no', ok: t > 0 }] },
    pierde: g => (g.co[0].rojo > ROJOS ? `Pasaste más de ${ROJOS} días seguidos en números rojos y el banco se quedó con todo.` : null),
  },
  {
    cap: 1, tema: 'clima', leccion: g => `Subir precios no arregla un negocio, y ahorrar en sueldos sale caro. Terminaste con un clima de ${Math.round(g.rh.clima)} y ${g.rh.gente.length === 1 ? 'una persona' : `${g.rh.gente.length} personas`} en el equipo.`,
    id: 'herencia', nombre: 'La herencia del tío', ciudad: 'villahermosa', propio: 1, limite: 18, pronto: 10,
    historia: 'Tu tío te dejó su tienda en Villahermosa. No te contó que debe dinero, que los precios espantan a la gente y que sus empleados ya no le hablaban.',
    meta: 'Cierra 3 meses seguidos con ganancia y sube el clima laboral a 70.',
    final: 'La tienda volvió a llenarse y los empleados hasta organizaron una taquiza. Tu tío habría pedido fiado para ir.',
    pista: 'Primero los precios: ponlos en automático o bájalos a lo que cobra el mercado. Luego el clima: en Equipo, una política de sueldos competitiva lo sube poco a poco.',
    reto: 'No despidas a nadie.', logrado: sinDespidos, prepara: herencia,
    metas: g => { const n = ganados(g, h => h.neta > 0), c = Math.floor(g.rh.clima); return [
      { txt: 'Meses seguidos con ganancia', va: `${Math.min(3, n)} de 3`, ok: n >= 3 }, { txt: 'Clima laboral de 70', va: `va en ${c}`, ok: g.rh.clima >= 70 }] },
  },
  {
    cap: 2, tema: 'equilibrio', leccion: g => { const t = g.emp.find(esPanaderia), h = t?.hist.slice(-3) ?? []; return `Una panadería tiene gastos fijos altos: con una sola tienda no se paga. Con más tiendas y vecinos que le compran, pasó su punto de equilibrio y dejó ${pesos(h.reduce((a, v) => a + v, 0) / Math.max(1, h.length))} al mes.` },
    id: 'pan', nombre: 'Pan de cada día', ciudad: 'campeche', propio: 1, limite: 48, pronto: 36,
    historia: 'En Campeche todos quieren pan fresco y nadie lo hornea cerca. Tienes una tienda, 400 mil pesos y una receta de tu abuela que nadie ha podido copiar.',
    meta: 'Vende tu propio pan en 3 tiendas, con una panadería que gane dinero.',
    final: 'A las seis de la mañana ya hay fila. Tu abuela probó el pan y dijo que le falta sal, que en su idioma es un aplauso.',
    pista: 'Un horno cuesta lo mismo si vende poco o mucho. Abre tiendas antes de la panadería, y deja que también les venda a los abarrotes vecinos.',
    reto: 'No pidas ningún préstamo.', logrado: g => !g.mision?.pidio, prepara: g => montar(g, { tiendas: [['pan', 'refresco', 'queso']], gente: 1, caja: 400_000 }),
    metas: g => { const t = g.emp.filter(esPanaderia), n = t.length ? M.tiendasDe(g, 0).filter(e => e.u.some(u => u?.t === 'venta' && u.p === 'pan' && u.sal > 0)).length : 0; return [
      { txt: 'Tiendas que venden tu pan', va: t.length ? `${Math.min(3, n)} de 3` : 'falta la panadería', ok: n >= 3 }, { txt: 'Panadería con ganancias en 3 meses', va: t.some(M.rentable) ? 'sí' : 'todavía no', ok: t.some(M.rentable) }] },
  },
  {
    cap: 2, tema: 'endeudamiento', leccion: g => { const r = razones(g)?.r.find(q => q.id === 'endeudamiento'), i = g.co[0].hist.reduce((a, m) => a + m.l.interes, 0); return `El crédito acelera: con él creciste antes de juntar el dinero, y te costó ${pesos(i)} de intereses. Terminas debiendo ${r?.valor ?? '0 %'} de lo que tienes. En temporada baja, esa deuda se paga igual.` },
    id: 'alta', nombre: 'Temporada alta', ciudad: 'cancun', propio: 1, limite: 48, pronto: 36,
    historia: 'Tienes dos tiendas en Cancún y un crédito que las hizo posibles. En julio no te das abasto; en septiembre cuentas las monedas y miras el cielo.',
    meta: 'Llega a 5 tiendas con ganancias.',
    final: 'Pasó otra temporada de huracanes y las cinco cortinas siguen en su lugar. Tus clientes extranjeros ya piden «one Coca, por favor» sin que los corrijas.',
    pista: 'Junta caja en los meses altos y no abras nada justo antes de septiembre. Con un año de ventas el banco ya te presta: úsalo si la tienda nueva deja más que el interés.',
    reto: 'Nunca caigas en números rojos.', logrado: g => !g.mision?.rojo, prepara: g => montar(g, { tiendas: [['pan', 'refresco', 'embutidos'], ['botanas', 'refresco', 'queso']], gente: 2, caja: 300_000, credito: 0.5 }),
    metas: g => { const n = M.sanas(g, 0); return [{ txt: 'Tiendas con ganancias', va: `${Math.min(5, n)} de 5`, ok: n >= 5 }] },
  },
  {
    cap: 2, tema: 'rotacionPersonal', leccion: g => { const b = g.rh.bajas, k = g.co[0].hist.reduce((a, m) => a + m.l.personal, 0); return `Se ${b.length === 1 ? 'fue 1 persona' : `fueron ${b.length} personas`}, y entre contratar y liquidar gastaste ${pesos(k)}. Conservar a la gente cuesta menos que reemplazarla, y delegar cuesta menos que agotarte.` },
    id: 'gente', nombre: 'Se nos va la gente', ciudad: 'merida', propio: 1, limite: 12, pronto: 6,
    historia: 'Creciste a cinco tiendas haciendo todo tú. Hoy no duermes, contestas de malas y cada quincena alguien deja las llaves en el mostrador y ya no vuelve.',
    meta: 'Baja tu estrés a menos de 50 %, completa la plantilla y sube el clima a 60, sin cerrar tiendas.',
    final: 'Tomaste vacaciones: tres días enteros sin que sonara el teléfono. Al cuarto llamaste tú, por si acaso.',
    pista: 'Nombra un supervisor en cada tienda y contrata una dirección: eso te quita trabajo. Mejora los sueldos antes de llenar vacantes, o se volverán a vaciar.',
    reto: `Que se vayan menos de ${BAJAS_MAX} personas.`, logrado: g => g.rh.bajas.length < BAJAS_MAX, prepara: agotado,
    metas: g => { const t = M.tiendasDe(g, 0), f = g.emp.filter(e => e.co === 0).reduce((a, e) => a + Math.max(0, R.necesita(g, e) - R.enEmpresa(g, e).length), 0), s = E.de(g.rh.dir); return [
      { txt: 'Tu estrés, a menos de 50 %', va: `va en ${Math.ceil(s)} %`, ok: s < 50 }, { txt: 'Plantilla completa', va: f ? (f === 1 ? 'falta 1 persona' : `faltan ${f} personas`) : 'sí', ok: f === 0 }, { txt: 'Clima laboral de 60', va: `va en ${Math.floor(g.rh.clima)}`, ok: g.rh.clima >= 60 }, { txt: 'Conservar 5 tiendas', va: `tienes ${M.cuantas(g, 0)}`, ok: M.cuantas(g, 0) >= 5 }] },
  },
  {
    cap: 2, tema: 'elasticidad', leccion: g => { const m = margenDe(g); return `Le ganaste a una cadena más grande con un margen bruto de ${(m * 100).toLocaleString('es-MX', { maximumFractionDigits: 1 })} %. Bajar precios trae clientes, pero cada peso de descuento sale de tu margen: también compiten la ubicación, el surtido y el servicio.` },
    id: 'altamar', nombre: 'Guerra contra Altamar', ciudad: 'merida', propio: 1, limite: 60, pronto: 30,
    historia: 'Grupo Altamar ya tiene seis tiendas en Mérida, prepara otra, y su dueño dijo en la radio que los abarrotes chicos son cosa del pasado. Tú tienes cuatro, y buena memoria.',
    meta: 'Vende más que Grupo Altamar durante 6 meses seguidos.',
    final: 'El dueño de Altamar te invitó un café para «platicar de una alianza». Le mandaste decir que en tu tienda el café está a mitad de precio.',
    pista: 'Con cuatro o cinco tiendas no te alcanza: reinvierte hasta tener más que ellos. Busca locales con mucho paso, sube de nivel lo que más vende y no regales tu margen.',
    reto: 'Gana con un margen bruto de 25 % o más en esos 6 meses.', logrado: g => margenDe(g) >= 0.25,
    prepara: g => montar(g, { tiendas: [['pan', 'refresco', 'queso'], ['embutidos', 'botanas', 'refresco'], ['pan', 'cafe', 'granos'], ['queso', 'embutidos', 'galletas']], gente: 2, caja: RIVAL.caja, rival: RIVAL.n }),
    metas: g => { const a = g.co[0].hist, b = g.co[1].hist; let n = 0; while (n < Math.min(a.length, b.length) && a[a.length - 1 - n].l.ventas > b[b.length - 1 - n].l.ventas) n++
      const x = a.at(-1)?.l.ventas, y = b.at(-1)?.l.ventas; return [{ txt: 'Meses seguidos vendiendo más que Altamar', va: `${Math.min(6, n)} de 6${x && y ? ` (vendes el ${Math.round((x / y) * 100)} % de lo que vende)` : ''}`, ok: n >= 6 }] },
  },
  {
    cap: 3, tema: 'diversificacion', leccion: g => { const m = porCiudad(g), v = [...m].sort((a, b) => b[1] - a[1]); return `Con ventas en cuatro ciudades, un mal mes en una ya no te tumba. En los últimos 3 meses, la que más dejó fue ${v[0][0]}, y la que menos, ${v[v.length - 1][0]}. El costo de crecer lejos es vigilar menos: por eso hacen falta direcciones regionales.` },
    id: 'ciudades', nombre: 'Cuatro ciudades', ciudad: 'merida', propio: 1, limite: 48, pronto: 30,
    historia: 'En Mérida ya te saludan por tu nombre en seis tiendas. Pero todos tus huevos están en la misma canasta, y la canasta está en la misma calle.',
    meta: 'Ten al menos una tienda con ganancias en cada una de las cuatro ciudades.',
    final: 'Desayunas en Campeche, comes en Villahermosa y cenas en Cancún. En el camino descubriste que el negocio de las casetas también era bueno.',
    pista: 'Abre una ciudad a la vez y espera a que gane antes de seguir. Cada ciudad nueva necesita una dirección regional: sin ella vende menos y pierde más mercancía.',
    reto: 'Termina con una dirección regional en cada ciudad donde tú no estás.', logrado: g => g.abiertas.every(id => !R.descuidada(g, id)),
    prepara: g => montar(g, { tiendas: Array.from({ length: 6 }, () => M.surtido(g)), gente: 2, caja: GRANDES.ciudades, mandos: true }),
    metas: g => D.CIUDADES.map(c => { const t = M.tiendasDe(g, 0).filter(e => e.ci === c.id), ok = t.some(M.rentable); return { txt: `Ganar en ${c.nombre}`, va: ok ? 'sí' : t.length ? 'la tienda aún no gana' : g.abiertas.includes(c.id) ? 'falta una tienda' : 'falta abrir la plaza', ok } }),
  },
  {
    cap: 3, tema: 'bursatil', leccion: g => { const c = g.bolsa?.cotiza; return c ? `Juntaste ${pesos(c.levantado)} sin pedir prestado, a cambio del ${Math.round(B.partePublico(g) * 100)} % de tu compañía. Ese dinero no paga intereses, pero ahora compartes utilidades y rindes cuentas cada trimestre.` : '' },
    id: 'campana', nombre: 'La campana', ciudad: 'merida', propio: 1, limite: 48, pronto: 30,
    historia: 'Diez tiendas, una libreta y un contador que suspira. Un señor de corbata te dijo que podrías cotizar en Bolsa, si primero ordenas el cajón de los recibos.',
    meta: 'Cotiza en la Bolsa, cumple un año ahí y ten 4 reportes trimestrales limpios seguidos.',
    final: 'Tocaste la campana. Tu mamá preguntó si eso significa que ya eres rico, y le explicaste durante dos horas qué es una acción.',
    pista: 'Todo está en Finanzas. Empieza por la oficina corporativa, el gobierno corporativo y alguien en Finanzas o Control Interno. La auditoría tarda un año, así que no la dejes para después.',
    reto: 'Conserva al menos el 75 % de la compañía.', logrado: g => B.parteTuya(g) >= 0.75 - 1e-9,
    prepara: g => montar(g, { tiendas: Array.from({ length: 10 }, () => M.surtido(g)), gente: 2, caja: GRANDES.campana, mandos: true }),
    metas: g => { const b = g.bolsa, c = b?.cotiza, m = c ? Math.floor((g.dia - c.dia) / 30) : 0; return [
      { txt: 'Un año cotizando', va: c ? `${Math.min(12, m)} de 12 meses` : 'todavía no cotizas', ok: !!c && g.dia - c.dia >= 360 }, { txt: 'Reportes limpios seguidos', va: `${Math.min(4, b?.limpios ?? 0)} de 4`, ok: (b?.limpios ?? 0) >= 4 && !c?.suspendida }] },
  },
  {
    cap: 3, tema: 'integracion', leccion: g => { const n = (t: D.Tipo) => g.emp.filter(e => e.co === 0 && e.tipo === t).length; return `Controlas toda la cadena: ${cuantas(n('granja'), 'granja')}, ${cuantas(n('fabrica'), 'fábrica')} y ${cuantas(n('tienda'), 'tienda')}. Cada eslabón se queda con el margen que antes pagabas a otros, pero también con sus gastos fijos: solo conviene con volumen.` },
    id: 'milpa', nombre: 'De la milpa al mostrador', ciudad: 'merida', propio: 1, limite: 96, pronto: 72,
    historia: 'Diez tiendas, una panadería que ya no se da abasto, diez millones y una idea que no te deja dormir: que nada de lo que vendes pase por manos ajenas. Ni la milpa.',
    meta: 'Ten granja, fábrica, centro de distribución y tiendas propias trabajando, y llega a 100 millones de patrimonio.',
    final: 'Empezaste levantando una cortina en Mérida. Hoy, desde la semilla hasta el ticket, todo lleva tu nombre. Y todavía pasas a la primera tienda a revisar que no falte cambio.',
    pista: 'Tu panadería ya cumplió un año y vende casi todo lo que puede: múdala a una panificadora en cuanto puedas. El banco te presta hasta la mitad. Después la granja y el centro de distribución. Las tiendas en otras ciudades son las que más suben tu patrimonio.',
    reto: 'Nunca caigas en números rojos.', logrado: g => !g.mision?.rojo,
    prepara: g => montar(g, { tiendas: Array.from({ length: 10 }, () => M.surtido(g)), gente: 2, caja: GRANDES.milpa, mandos: true, taller: 'pan' }),
    metas: g => { const hay = (t: D.Tipo) => g.emp.some(e => e.co === 0 && e.tipo === t && (t === 'cedis' ? R.rendimiento(g, e) > 0 : e.u.some(u => u?.t === 'venta' && u.sal > 0))), v = patrimonioReal(g), q = (t: D.Tipo, txt: string) => ({ txt, va: hay(t) ? 'sí' : 'todavía no', ok: hay(t) }); return [
      q('fabrica', 'Fábrica trabajando'), q('granja', 'Granja trabajando'), q('cedis', 'Centro de distribución con personal'), { txt: 'Patrimonio de 100 millones, sin inflación', va: `va en ${(v / 1e6).toLocaleString('es-MX', { maximumFractionDigits: 1 })}`, ok: v >= D.META }] },
  },
]
export const CAPITULOS = { 1: 'El changarro', 2: 'La cadena', 3: 'El emporio' } as const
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
  limpiar(g)
}
/** Los movimientos del arranque no son de este mes: los libros empiezan limpios y cuadrados. */
function limpiar(g: Estado) {
  for (const c of g.co) {
    c.l = M.libro0(); c.capexMes = c.deudaMes = c.socioMes = 0; c.retenidas = 0
    const b = M.balance(g, c.id); c.capital = b.patrimonio; c.cajaIni = b.caja; c.invIni = b.inv
  }
  g.avisos = []
}
interface Arranque { /** taller con un año de trabajo */ taller?: string; tiendas: string[][]; /** empleados por tienda */ gente: number; caja: number; /** parte del capital de la ciudad que se debe */ credito?: number; /** tiendas de Altamar */ rival?: number; /** cada tienda ya tiene supervisor */ mandos?: boolean }
/** Compañía que ya opera: tiendas abiertas con su gente, y a veces un rival grande. */
function montar(g: Estado, a: Arranque) {
  const c = g.co[0], v = g.co[1], suyo = v.caja; c.caja = v.caja = 5e7
  for (const ps of a.tiendas) { const s = M.sitio(g, 'tienda')!, e = M.construir(g, 0, 'tienda', s.x, s.y, ps)!; R.contratarVarios(g, e, a.gente); e.dep = e.obra * 0.2 }
  for (let i = 0; i < (a.rival ?? 0); i++) { const s = M.sitio(g, 'tienda')!, e = M.construir(g, 1, 'tienda', s.x, s.y, M.surtido(g))!; for (const u of e.u) if (u?.t === 'venta') u.modo = 'gerente' }
  for (const q of g.rh.gente) q.desde = -400
  if (a.mandos) for (const e of M.tiendasDe(g, 0)) { const q = R.enEmpresa(g, e)[0]; if (q) R.ascender(g, q) }
  if (a.taller) {
    const t0 = M.tiendasDe(g, 0)[0], h = t0.hist; t0.hist = [1, 1, 1]; const s = M.sitio(g, 'taller')!, e = M.construir(g, 0, 'taller', s.x, s.y, [a.taller])!; t0.hist = h
    R.contratarVarios(g, e, R.necesita(g, e)); e.hist = Array(12).fill(24_000); e.dep = e.obra * 0.1
    for (const u of e.u) if (u?.t === 'venta' && u.p) { u.modo = 'gerente'; u.sal = (D.CAP.taller / D.P[u.p].ref) * 0.92 }
    for (const q of R.enEmpresa(g, e)) q.desde = -360
  }
  M.llenar(g)
  c.caja = a.caja; v.caja = suyo; if (a.credito) g.credito = M.creditoInicial(M.ciudad(g), 1 - a.credito)
  limpiar(g)
}
/** Cinco tiendas, poca gente mal pagada y un dueño al límite. */
function agotado(g: Estado) {
  montar(g, { tiendas: Array.from({ length: 5 }, () => M.surtido(g)), gente: 1, caja: 450_000 })
  for (const q of g.rh.gente) q.sueldo = Math.round((q.sueldo * 0.92) / 50) * 50
  g.rh.clima = 18; g.rh.dir.estres = 90; g.rh.dir.energia = 60
}

export function empezar(id: string, nombre: string, semilla: number, director = 'Dirección general', foto = 0): Estado {
  const m = CAMPANA.find(q => q.id === id)!, g = M.nuevaPartida(m.ciudad, nombre, semilla, director, foto, m.propio)
  m.prepara?.(g); g.mision = { id, ...(id === 'altamar' ? { tope: RIVAL.tope } : {}) }; g.bitacora = nueva(); return g
}
/** Se llama cada día. Al terminar deja el resultado en `g.mision.fin`. */
export function revisar(g: Estado) {
  const e = g.mision, m = misionDe(g); if (!e || !m || e.fin) return
  if (g.co[0].caja < 0) e.rojo = true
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
