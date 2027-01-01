// Dónde viven las partidas en el dispositivo. La última de cada modo se guarda tal cual, porque hay que escribirla
// rápido al salir; las demás esperan comprimidas. Así caben muchas y abrir una no borra ninguna.
import LZ from 'lz-string'
import { misionDe } from '../motor/campana'
import type { Estado } from '../motor/motor'
import { superar } from '../motor/rangos'
import { arreglar, cargarRecords, guardarRecords } from './util'

const K = 'emporio.partida.v2', KM = 'emporio.campana.partida', KC = 'emporio.clase.partida', ESPERA = 'emporio.guardada.'
/** La campaña, la clase y el juego libre tienen cada quien su lugar. */
const lugar = (g: Estado) => (g.clase ? KC : g.mision ? KM : K)
const lee = (k: string) => { try { return localStorage.getItem(k) } catch { return null } }
const pon = (k: string, v: string) => { try { localStorage.setItem(k, v); return true } catch { return false } }
const quita = (k: string) => { try { localStorage.removeItem(k) } catch { /* sin almacenamiento */ } }
const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8)

export interface Resumen { id: string; nombre: string; modo: 'libre' | 'mision' | 'clase'; titulo?: string; fin?: boolean; ciudad: string; dia: number; caja: number; negocios: number; gente: number; /** cuándo se dejó */ vista: number }
export const resumen = (g: Estado): Resumen => ({
  id: g.idp!, nombre: g.co[0].nombre, modo: g.clase ? 'clase' : g.mision ? 'mision' : 'libre', ...(g.clase ? { titulo: g.clase.titulo, fin: !!g.clase.fin } : g.mision ? { titulo: misionDe(g)!.nombre } : {}),
  ciudad: g.sede, dia: g.dia, caja: Math.round(g.co[0].caja), negocios: g.emp.filter(e => e.co === 0).length, gente: g.rh.gente.length, vista: Date.now(),
})
function abre(k: string): Estado | null {
  try {
    const g = JSON.parse(lee(k) || 'null'); if (g?.v !== 2) return null
    const e = arreglar(g)
    // Las de antes no traían identificador: se les pone uno y se recuerda aparte.
    if (!e.idp) { e.idp = lee(k + '.id') ?? nuevoId(); pon(k + '.id', e.idp) }
    return e
  } catch { return null }
}
export const cargar = () => abre(K)
export const cargarMision = () => { const g = abre(KM); return g?.mision && !g.mision.fin ? g : null }
export const cargarClase = () => { const g = abre(KC); return g?.clase ? g : null }

const aparta = (g: Estado) => pon(ESPERA + g.idp, JSON.stringify(resumen(g)) + '\n' + LZ.compressToUTF16(JSON.stringify(g)))
/** Guarda la partida que se está jugando. Si en otra pestaña se abrió una distinta, no la pisa: guarda esta aparte. */
export function guardar(g: Estado) {
  if (!g.mision && !g.clase) { const a = cargarRecords(), b = superar(a, g); if (JSON.stringify(a) !== JSON.stringify(b)) guardarRecords(b) }
  const k = lugar(g), otra = lee(k + '.id'); g.idp ??= otra ?? nuevoId()
  if (otra && otra !== g.idp && lee(k)) return aparta(g)
  return pon(k, JSON.stringify(g)) && (otra === g.idp || pon(k + '.id', g.idp))
}
/** Pone una partida en su lugar y guarda aparte la que estaba. Si no hay espacio devuelve `false` y todo queda como estaba. */
export function abrirPartida(g: Estado) {
  g.idp ??= nuevoId(); const k = lugar(g), hay = k === KM ? cargarMision() : abre(k), mueve = !!hay && hay.idp !== g.idp
  if (mueve && !aparta(hay!)) return false
  if (!pon(k, JSON.stringify(g))) { if (mueve) quita(ESPERA + hay!.idp); return false }
  pon(k + '.id', g.idp); quita(ESPERA + g.idp); return true
}
/** Una importada entra como partida nueva, sin reemplazar ninguna. */
export const agregar = (g: Estado) => { g.idp = nuevoId(); return abrirPartida(g) }
export function borrar(g: Estado) {
  quita(ESPERA + g.idp); const k = lugar(g), id = lee(k + '.id'); if (!id || id === g.idp) { quita(k); quita(k + '.id') }
}
/** Las que esperan, de la más reciente a la más antigua. */
function esperan(): Resumen[] {
  const r: Resumen[] = []
  try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i)!; if (k.startsWith(ESPERA)) try { const v = localStorage.getItem(k)!; r.push(JSON.parse(v.slice(0, v.indexOf('\n')))) } catch { /* dañada */ } } } catch { /* sin almacenamiento */ }
  return r.sort((a, b) => b.vista - a.vista)
}
/** Todas: primero la última de cada modo. */
export function partidas(): Resumen[] {
  const a = [cargar(), cargarMision(), cargarClase()].flatMap(g => (g ? [resumen(g)] : [])), ya = new Set(a.map(r => r.id)); return [...a, ...esperan().filter(r => !ya.has(r.id))]
}
export function partida(id: string): Estado | null {
  for (const g of [cargar(), cargarMision(), cargarClase()]) if (g?.idp === id) return g
  try { const v = lee(ESPERA + id)!, g = JSON.parse(LZ.decompressFromUTF16(v.slice(v.indexOf('\n') + 1))); return g?.v === 2 ? arreglar(g) : null } catch { return null }
}
export const LLENO = 'Ya no hay espacio en este dispositivo para otra partida. Exporta alguna para conservarla y elimínala de aquí. No se perdió nada.'
