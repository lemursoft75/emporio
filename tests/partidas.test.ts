import { beforeEach, describe, expect, it } from 'vitest'
import * as CA from '../src/motor/campana'
import { nuevaPartida, type Estado } from '../src/motor/motor'
import * as P from '../src/ui/partidas'

/** Almacenamiento de mentira, con tope de espacio como el del navegador. */
class Caja { m = new Map<string, string>(); tope = Infinity
  get length() { return this.m.size } key(i: number) { return [...this.m.keys()][i] ?? null } getItem(k: string) { return this.m.get(k) ?? null } removeItem(k: string) { this.m.delete(k) }
  setItem(k: string, v: string) { let t = k.length + v.length; for (const [a, b] of this.m) if (a !== k) t += a.length + b.length; if (t > this.tope) throw new Error('QuotaExceededError'); this.m.set(k, v) } }
let c: Caja
const libre = (n: string, s = 1) => nuevaPartida('merida', n, s, 'Ana', 0, 1), nombres = () => P.partidas().map(r => r.nombre)
const id = (n: string) => P.partidas().find(r => r.nombre === n)!.id
beforeEach(() => { c = new Caja(); (globalThis as unknown as { localStorage: Caja }).localStorage = c })

describe('varias partidas', () => {
  it('empezar otra no borra la anterior y cada una conserva lo suyo', () => {
    const a = libre('Uno'), b = libre('Dos', 2), d = libre('Tres', 3); a.co[0].caja = 111
    for (const g of [a, b, d]) expect(P.abrirPartida(g)).toBe(true)
    expect(nombres().sort()).toEqual(['Dos', 'Tres', 'Uno'])
    const v = P.partida(id('Uno'))!; expect(v.co[0].caja).toBe(111); v.co[0].caja = 222; P.abrirPartida(v); P.guardar(v)
    expect(nombres()[0]).toBe('Uno'); expect(P.partidas()).toHaveLength(3); P.abrirPartida(P.partida(id('Dos'))!); expect(P.partida(id('Uno'))!.co[0].caja).toBe(222)
  })
  it('respeta la partida guardada antes de este cambio', () => {
    const v = libre('Vieja'); c.setItem('emporio.partida.v2', JSON.stringify(v)); const i = id('Vieja')
    expect(id('Vieja')).toBe(i); P.abrirPartida(libre('Nueva', 2)); expect(nombres()).toEqual(['Nueva', 'Vieja']); expect(P.partida(i)!.co[0].nombre).toBe('Vieja')
  })
  it('elimina solo la elegida', () => {
    for (const [n, s] of [['Uno', 1], ['Dos', 2], ['Tres', 3]] as const) P.abrirPartida(libre(n, s))
    P.borrar(P.partida(id('Uno'))!); expect(nombres()).toEqual(['Tres', 'Dos']); P.borrar(P.partida(id('Tres'))!); expect(nombres()).toEqual(['Dos']); P.borrar(P.partida(id('Dos'))!); expect(nombres()).toEqual([])
  })
  it('también las misiones se acumulan, aparte del juego libre', () => {
    const m = (x: string) => CA.empezar(CA.CAMPANA[0].id, x, 5, 'Ana', 0); P.abrirPartida(libre('Libre')); P.abrirPartida(m('M1')); P.abrirPartida(m('M2'))
    expect(nombres()).toEqual(['Libre', 'M2', 'M1']); expect(P.partida(id('M1'))!.mision).toBeTruthy()
  })
  it('importar la misma dos veces crea dos copias', () => { const t = JSON.stringify(libre('Uno')), j = () => JSON.parse(t) as Estado; P.agregar(j()); P.agregar(j()); expect(nombres()).toEqual(['Uno', 'Uno']) })
  it('sin espacio avisa y no pierde nada', () => {
    P.abrirPartida(libre('Uno')); P.abrirPartida(libre('Dos', 2)); const antes = JSON.stringify([...c.m].filter(([k]) => k !== 'emporio.records'))
    c.tope = [...c.m].reduce((t, [k, v]) => t + k.length + v.length, 0) + 50
    expect(P.abrirPartida(libre('Tres', 3))).toBe(false); expect(JSON.stringify([...c.m].filter(([k]) => k !== 'emporio.records'))).toBe(antes)
    c.tope = Infinity; const falla = c.setItem.bind(c); c.setItem = (k, v) => { if (k === 'emporio.partida.v2') throw new Error('lleno'); falla(k, v) }
    expect(P.abrirPartida(libre('Tres', 3))).toBe(false); expect(nombres()).toEqual(['Dos', 'Uno'])
  })
  it('dos pestañas con partidas distintas no se pisan', () => {
    const a = libre('Uno'), b = libre('Dos', 2); P.abrirPartida(a); P.abrirPartida(b); a.co[0].caja = 77; P.guardar(a)
    expect(nombres()).toEqual(['Dos', 'Uno']); expect(P.partida(id('Uno'))!.co[0].caja).toBe(77)
  })
})
