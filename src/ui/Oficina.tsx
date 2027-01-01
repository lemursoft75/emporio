import { useState } from 'react'
import { oficina } from '../motor/corporativo'
import { OFICIOS } from '../motor/datos'
import { de } from '../motor/estres'
import type { Estado } from '../motor/motor'
import * as R from '../motor/rh'
import type { Puesto } from '../motor/rh'
import { Escenario, type Persona } from './Escenario'
import { sexo, tu } from './Interior'
import { rotular } from './rotulo'
import { ASISTENTE, CHICA, CHICA_EN, DESPACHOS, DIRECCION, DUENO_GER, GERENCIAS, GERENTE1, PRESIDENCIA, RECEPCION, SILLAS, SILLAS_CHICA } from './lugares'

/** En la oficina quepan a la vista. Los demás se cuentan abajo. */
const PASEAN = 5
type Piso = 'direccion' | 'gerencias' | 'chica'
const PISO = { direccion: { lugar: DIRECCION, n: 'Piso de dirección' }, gerencias: { lugar: GERENCIAS, n: 'Oficina de gerencias' }, chica: { lugar: CHICA, n: 'Oficina pequeña' } }
export const pisos = (g: Estado): Piso[] => { if (oficina(g)?.chica) return ['chica']; const p = Object.keys(g.rh.ej) as Puesto[]; return [...(p.some(x => !R.nivel(x)) || oficina(g) ? ['direccion' as const] : []), ...(p.some(x => R.nivel(x)) || R.auxTotal(g) ? ['gerencias' as const] : [])] }
export function reparteOficina(g: Estado, piso: Piso) {
  const ps = Object.keys(g.rh.ej) as Puesto[], gente: Persona[] = [], quien: Record<string, string> = {}, pers: Record<string, R.Empleado | R.Ejecutivo> = {}; let fuera = 0
  // Sin corporativo, tú estás en la tienda o el taller que atiendes.
  const estas = !!oficina(g) || !g.emp.some(e => e.id === g.rh.dueno)
  const di = (id: string, nombre: string, t: string) => { quien[id] = t; return nombre }
  const mando = (p: Puesto) => { const e = g.rh.ej[p]!; pers[p] = e; return { e, s: sexo(e), nombre: di(p, e.nombre, `${R.datosPuesto(p).nombre}. Habilidad ${e.hab} de 100, estrés ${Math.round(de(e))} %.`) } }
  const o = oficina(g), a = o ? R.enEmpresa(g, o).filter(q => !R.ausente(g, q)) : []
  // Uno de cada tres de limpieza y de seguridad cuida el piso de gerencias.
  const arriba = (l: R.Empleado[], q: R.Empleado) => pisos(g).length > 1 && (q.oficio === 'limpieza' || q.oficio === 'seguridad') && l.filter(x => x.oficio === q.oficio).indexOf(q) % 3 === 2
  const servicio = (l: R.Empleado[]) => { for (const q of l) { const s = sexo(q), id = `a${q.id}`, en = q.oficio === 'recepcion' ? (piso === 'chica' ? CHICA_EN.recepcion : RECEPCION) : q.oficio === 'asistente' && piso !== 'chica' ? ASISTENTE : undefined
      pers[id] = q; const nombre = di(id, q.nombre, `${OFICIOS[q.oficio].nombre}. Habilidad ${Math.round(q.hab)} de 100.`)
      gente.push(en && !gente.some(x => x.en === en) ? { id, papel: 'quieto', mira: 1, en, img: s + 'auxs', sentado: true, nombre } : q.oficio === 'seguridad' ? { id, papel: 'vigila', mira: -1, img: s + 'sguardia', nombre } : q.oficio === 'limpieza' ? { id, papel: 'barre', mira: 1, img: s + 'barre', nombre } : { id, papel: 'pasea', mira: 1, img: s + 'aux1', nombre }) } }
  if (piso === 'direccion') {
    const l = ps.filter(p => !R.nivel(p)).sort((a, b) => +(b === 'dg') - +(a === 'dg'))
    l.forEach((p, i) => { const { s, nombre } = mando(p), k = (i % 3) + 1, d = DESPACHOS[i]; gente.push({ id: p, papel: d ? 'dirige' : 'pasea', mira: k === 3 ? 1 : 1, en: d?.en, lado: d?.lado, img: `${s}dir${k}`, atras: `${s}dir${k}b`, silla: d && `${s}dirs${k}`, nombre }) })
    servicio(a.filter(q => !arriba(a, q)))
    if (estas) gente.push(tu(g, PRESIDENCIA))
  } else {
    const chica = piso === 'chica', sillas = chica ? SILLAS_CHICA : SILLAS.map(en => ({ en, lado: 1 as const })), l = ps.filter(p => chica || R.nivel(p)).sort((a, b) => R.nivel(a) - R.nivel(b)), papeles = chica ? ['quieto', 'g2'] : ['quieto', 'g2', 'g3', 'g4']
    l.forEach((p, i) => { if (i >= papeles.length + 3) return void fuera++; const { s, nombre } = mando(p); gente.push({ id: p, papel: papeles[i] ?? 'pasea', mira: 1, en: i ? undefined : chica ? CHICA_EN.gerente : GERENTE1, img: `${s}gerente${(i % 2) + 1}`, nombre }) })
    const aux = (Object.keys(g.rh.aux ?? {}) as Puesto[]).flatMap(p => R.auxDe(g, p).map((q, i) => ({ q, p, id: `x${p}${i}` }))).filter(x => !R.ausente(g, x.q)).sort((a, b) => a.id.slice(-1).localeCompare(b.id.slice(-1)))
    aux.forEach(({ q, p, id }, i) => { const s = sexo(q), k = i - sillas.length, silla = sillas[chica ? i : (i * 3) % sillas.length]; if (k >= PASEAN) return void fuera++; pers[id] = q; const nombre = di(id, q.nombre, `Auxiliar de la ${R.datosPuesto(p).nombre}. Habilidad ${Math.round(q.hab)} de 100.`)
      gente.push(k < 0 ? { id, papel: 'quieto', mira: 1, ...silla, img: s + 'auxs', sentado: true, nombre } : { id, papel: 'pasea', mira: 1, img: `${s}aux${(k % 2) + 1}`, nombre }) })
    servicio(chica ? a : a.filter(q => arriba(a, q)))
    if (estas && !pisos(g).includes('direccion')) gente.push(tu(g, chica ? CHICA_EN.dueno : DUENO_GER))
  }
  return { gente, quien, pers, fuera }
}
/** Tus oficinas por dentro: gerencias con sus auxiliares y, al crecer, el piso de dirección. */
export function Oficina({ g, ficha }: { g: Estado; /** abre el expediente */ ficha?: (q: R.Empleado | R.Ejecutivo) => void }) {
  const l = pisos(g), [p, setP] = useState(l[0]), [ver, setVer] = useState<string | null>(null), piso = l.includes(p) ? p : l[0]; if (!piso) return null
  const { gente, quien, pers, fuera } = reparteOficina(g, piso), q = gente.find(x => x.id === ver && x.nombre)
  return <div className="interior">
    {l.length > 1 && <div className="seg chico">{l.map(x => <button key={x} aria-pressed={x === piso} onClick={() => { setP(x); setVer(null) }}>{x === 'direccion' ? 'Piso de dirección' : 'Piso de gerencias'}</button>)}</div>}
    <Escenario key={piso} lugar={PISO[piso].lugar} fondo={piso} gente={rotular(g, gente)} ver={ver} tocar={id => { if (ficha && pers[id]) ficha(pers[id]); else setVer(ver === id ? null : id) }} alt={`${PISO[piso].n}: ${gente.length} ${gente.length === 1 ? 'persona' : 'personas'}.`} />
    <p aria-live="polite">{q ? <><b>{q.nombre}</b>. {quien[q.id]}</> : <>Toca a alguien para ver su ficha.{fuera > 0 && ` Hay ${fuera} más que no se ven aquí.`}</>}</p>
  </div>
}
