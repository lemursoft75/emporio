import { useState } from 'react'
import * as D from '../motor/datos'
import type { Empresa, Estado } from '../motor/motor'
import * as R from '../motor/rh'
import type { Empleado } from '../motor/rh'
import { Escenario, type Persona } from './Escenario'
import { CARNE, COBRA, COBRAN, DE_PIE, EN_SUPER as PARADOS, JEFE, JUNTO, PAN, RECLAMA, RECLAMO, SUPERMERCADO, TIENDA } from './lugares'
import { Iniciales } from './Personas'
import { rotular } from './rotulo'
import { oficina } from '../motor/corporativo'

const POSES = ['caja', 'surte', 'barre', 'surte', 'surte', 'barre', 'surte'] as const
const GENTE = ['senora', 'abuelo', 'estudiante', 'mama', 'joven', 'canastah', 'senor', 'deporte', 'oficina', 'papa', 'obrero', 'abuela', 'enfermera', 'musica', 'canastam'], CABEN = 7
/** Clientes a la vista: más si la tienda tiene más demanda. */
export const clientela = (g: Estado, e: Empresa) => (e.u.some(u => u?.t === 'venta' && u.p) && e.pot > 0 ? Math.max(1, Math.min(CABEN, Math.round((e.pot / (D.VENTA_PERSONA * g.pl)) * 2.2))) : 0)
export const sexo = (q: Parameters<typeof R.esMujer>[0]) => (R.esMujer(q) ? 'm' : 'h')
/** Reparte las tareas sin repetir dibujo mientras se pueda. La primera persona cobra. */
export function reparte(l: Empleado[]) {
  const libres: string[] = [...POSES], usados = new Set<string>(); let mando = false
  // Quien lleva la jefatura de sucursal está en la oficina, no en el piso.
  return l.filter(q => q.oficio !== 'jefe').flatMap(q => {
    const s = sexo(q)
    if (q.oficio === 'encargado' && !mando) { mando = true; return [{ q, img: s + 'manda', papel: 'manda' }] }
    if (!libres.length) return []
    const [pose] = libres.splice(Math.max(0, libres.findIndex(p => !usados.has(s + p))), 1); usados.add(s + pose); return [{ q, img: s + pose, papel: pose === 'caja' ? 'quieto' : pose }]
  })
}
/** Tu dibujo, con tu retrato encima para que te encuentres. */
export const tu = (g: Estado, en: Persona['en'], lado: 1 | -1 = 1): Persona => ({ id: 'tu', papel: 'quieto', mira: 1, lado, en, img: sexo(g.rh.dir) + 'dueno', cara: <><Iniciales n={g.rh.dir.nombre} x={g.rh.dir} /><b>Tú</b></> })
/** Con corporativo trabaja ahí. Antes, quien lleva la jefatura de Operaciones ocupa la oficina de tu tienda o, si no atiendes ninguna, la de la primera. */
export const jefeEn = (g: Estado, e: Empresa) => { const j = g.rh.ej['jef:operaciones'], t = g.emp.filter(x => x.co === 0 && x.tipo === 'tienda'); const sin = t.filter(x => !R.jefeDe(g, x)), l = sin.length ? sin : t; return j && !oficina(g) && (l.find(x => x.id === g.rh.dueno) ?? l[0])?.id === e.id ? j : undefined }

const TURNO = ['caja', 'lector', 'pan', 'carne', 'guardia', 'caja', 'surte', 'barre', 'caja', 'lector', 'pan', 'carne', 'caja', 'surte', 'guardia', 'lector'] as const
/** El supermercado reparte primero lo que no puede faltar: una caja, surtido y los dos mostradores. */
export function reparteSuper(l: Empleado[]) {
  const van: Record<string, number> = {}, m = l.find(q => q.oficio === 'encargado'), resto = l.filter(q => q !== m && q.oficio !== 'jefe')
  const gente: Persona[] = m ? [{ id: `t${m.id}`, papel: 'manda', mira: -1, img: sexo(m) + 'manda', nombre: m.nombre }] : []
  resto.slice(0, TURNO.length).forEach((q, i) => { const t = TURNO[i], n = (van[t] = (van[t] ?? -1) + 1), s = sexo(q), base = { id: `t${q.id}`, nombre: q.nombre }
    gente.push(t === 'caja' ? { ...base, papel: 'quieto', mira: 1, en: COBRAN[n], abre: 'caja' + (n + 1), img: s + 'caja' }
      : t === 'pan' || t === 'carne' ? { ...base, papel: 'quieto', mira: -1, lado: 1, en: (t === 'pan' ? PAN : CARNE)[n], img: `${s}s${t}` }
      : t === 'guardia' ? { ...base, papel: 'vigila', mira: -1, img: s + 'sguardia' } : t === 'lector' ? { ...base, papel: 'surte', mira: -1, img: s + 'ssurte' } : { ...base, papel: t, mira: 1, img: s + t }) })
  return { gente, fuera: Math.max(0, resto.length - TURNO.length) }
}
// Nadie sale dos veces: quien puede llevar carrito va con él o sin él.
const COMPRAN = ['canastam*', 'mama', 'lista*', 'bolsash', 'abuelo*', 'papa', 'musica*', 'canastah*', 'senora', 'abuela*', 'bolsasm', 'compara*', 'deporte*', 'joven', 'senor', 'oficina']
export const compradores = (e: Empresa, n: number): Persona[] => COMPRAN.map((_, i) => COMPRAN[(i + e.id * 5) % COMPRAN.length]).slice(0, n).map((x, i) => { const c = x.endsWith('*'), k = x.replace('*', ''), con = c && (i + e.id) % 4 !== 3
  return { id: k, papel: k.startsWith('bolsas') ? 'bolsa' : 'cliente', mira: -1, img: con ? k + 'c' : k, talla: con ? 1.17 : 1 } })

/** La tienda o el supermercado por dentro, con quienes trabajan hoy y algunos clientes. */
export function Interior({ g, e, ficha }: { g: Estado; e: Empresa; /** abre el expediente */ ficha?: (q: Empleado | R.Ejecutivo) => void }) {
  const [ver, setVer] = useState<string | null>(null), todos = R.enEmpresa(g, e), hoy = todos.filter(q => !R.ausente(g, q)), faltan = todos.filter(q => R.ausente(g, q))
  const l = reparte(hoy), soy = g.rh.dueno === e.id, jefe = jefeEn(g, e), suc = hoy.find(p => p.oficio === 'jefe'), queja = g.rh.casos.some(c => c.tipo === 'cliente' && c.emp === e.id), hay = todos.length || soy ? Math.max(clientela(g, e), queja ? 1 : 0) : 0, q = todos.find(p => `t${p.id}` === ver)
  const sale = [...(queja ? ['molesto'] : []), ...GENTE.map((_, i) => GENTE[(i + e.id * 4) % GENTE.length])].slice(0, hay), cobra = l.some(p => p.papel === 'quieto')
  const su = e.sup ? reparteSuper(hoy) : null, abierto = !!su?.gente.some(p => p.abre), vende = Math.min(COMPRAN.length, 4 + hay * 2)
  const gente: Persona[] = su ? [
    ...(hay ? compradores(e, vende) : []), ...(queja ? [{ id: 'molesto', papel: 'quieto', mira: -1, en: RECLAMO, img: 'molesto' } as Persona] : []), ...su.gente,
    ...(suc ? [{ id: `t${suc.id}`, papel: 'quieto', mira: 1, en: PARADOS[1], img: sexo(suc) + 'gerente1', nombre: suc.nombre } as Persona] : []),
    ...(jefe && !(suc && soy) ? [{ id: 'jefe', papel: 'quieto', mira: 1, en: PARADOS[suc ? 0 : 1], img: sexo(jefe) + 'gerente1', nombre: jefe.nombre } as Persona] : []),
    ...(soy ? [{ ...tu(g, abierto ? PARADOS[0] : COBRAN[0]), ...(abierto ? {} : { abre: 'caja1' }) }] : []),
  ] : [
    ...sale.map((n): Persona => ({ id: n, papel: n === 'molesto' ? 'quieto' : 'cliente', mira: -1, en: n === 'molesto' ? RECLAMA : undefined, img: n })),
    ...l.map(({ q, img, papel }): Persona => ({ id: `t${q.id}`, papel, mira: papel === 'manda' ? -1 : 1, en: papel === 'quieto' ? COBRA : undefined, img, nombre: q.nombre })),
    ...(suc ? [{ id: `t${suc.id}`, papel: 'quieto', mira: 1, en: JEFE, img: sexo(suc) + 'auxs', sentado: true, nombre: suc.nombre } as Persona] : []),
    ...(jefe && !(suc && soy) ? [{ id: 'jefe', papel: 'quieto', mira: 1, en: suc ? JUNTO : JEFE, img: sexo(jefe) + (suc ? 'gerente1' : 'auxs'), sentado: !suc, nombre: jefe.nombre } as Persona] : []),
    ...(soy ? [tu(g, !cobra ? COBRA : jefe || suc ? JUNTO : DE_PIE, cobra && (jefe || suc) ? -1 : 1)] : []),
  ]
  const toca = (id: string) => { const p = id === 'jefe' ? jefe : todos.find(x => `t${x.id}` === id); if (ficha && p) ficha(p); else setVer(ver === id ? null : id) }
  const clientes = su ? gente.filter(p => p.papel === 'cliente' || p.papel === 'bolsa' || p.id === 'molesto').length : hay, fuera = su ? su.fuera : hoy.length - l.length - (suc ? 1 : 0)
  return <div className="interior">
    <Escenario lugar={su ? SUPERMERCADO : TIENDA} fondo={su ? 'super-dentro' : 'tienda'} gente={rotular(g, gente)} ver={ver} tocar={toca} alt={`Interior de ${e.nombre}: ${hoy.length} ${hoy.length === 1 ? 'persona trabajando' : 'personas trabajando'}${soy ? ' y tú' : ''}, ${clientes} ${clientes === 1 ? 'cliente' : 'clientes'}.`} />
    <p aria-live="polite">{ver === 'jefe' && jefe ? <><b>{jefe.nombre}</b>, jefatura de Operaciones. Habilidad {jefe.hab} de 100.</> : q ? <><b>{q.nombre}</b>, {D.OFICIOS[q.oficio].nombre.toLowerCase()}. Habilidad {Math.round(q.hab)} de 100{(q.tenso ?? 0) > g.dia ? '. Sigue de malas' : ''}{R.ausente(g, q) ? '. Hoy no vino' : ''}.</> : <>{!todos.length && !soy ? `${su ? 'El supermercado' : 'La tienda'} está ${su ? 'solo' : 'sola'}: nadie atiende.` : hoy.length ? 'Toca a alguien de tu personal para ver su ficha.' : soy ? 'Hoy atiendes sin ayuda.' : 'Hoy no vino nadie a trabajar.'}
      {fuera > 0 && ` Hay ${fuera} más que no se ven aquí.`}{faltan.length > 0 && ` No vino hoy: ${faltan.map(p => p.nombre.split(' ')[0]).join(', ')}.`}{queja && ' Un cliente espera que resuelvas su queja.'}</>}</p>
  </div>
}
