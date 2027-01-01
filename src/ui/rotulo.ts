import type { Estado } from '../motor/motor'
import { ejes } from '../motor/rh'
import type { Persona } from './Escenario'

/** El letrero lleva el nombre; si alguien más a la vista o en la dirección se llama igual, también el apellido. */
export function rotular(g: Estado, gente: Persona[]) {
  const mandan = ejes(g).map(e => e.nombre), aqui = gente.flatMap(p => p.nombre ?? []), pila = (n: string) => n.split(' ')[0]
  const todos = [...new Set([...mandan, ...aqui, ...(aqui.some(n => mandan.includes(n)) ? g.rh.gente.map(q => q.nombre) : [])])]
  for (const p of gente) if (p.nombre) p.rotulo = todos.some(n => n !== p.nombre && pila(n) === pila(p.nombre!)) ? p.nombre.split(' ').slice(0, 2).join(' ') : pila(p.nombre)
  return gente
}
