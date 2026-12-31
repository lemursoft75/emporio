// Exportar e importar la partida, como archivo o como código de texto.
import * as M from '../motor/motor'
import type { Estado } from '../motor/motor'
import { arreglar } from './util'
const MARCA = 'EMP1.', TOPE = 20e6
export const aTexto = (g: Estado) => JSON.stringify({ juego: 'emporio', partida: g })
export const nombreArchivo = (g: Estado) => `emporio-${g.co[0].nombre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'partida'}-dia${g.dia}.json`
/** Texto comprimido para copiar y pegar. Si el navegador no sabe comprimir, va tal cual. */
export async function aCodigo(g: Estado) {
  const t = aTexto(g); if (typeof CompressionStream === 'undefined') return t
  const b = new Uint8Array(await new Response(new Blob([t]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer())
  let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192))
  return MARCA + btoa(s)
}
async function abrir(t: string) {
  t = t.trim(); if (!t.startsWith(MARCA)) return t
  const b = Uint8Array.from(atob(t.slice(MARCA.length).replace(/\s+/g, '')), c => c.charCodeAt(0))
  const r = new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip')).getReader(), d = new TextDecoder(); let s = ''
  for (;;) { const { done, value } = await r.read(); if (done) return s + d.decode(); s += d.decode(value, { stream: true }); if (s.length > TOPE) throw new Error('grande') }
}
/** Las imágenes de una partida ajena no deben cargar nada de internet. */
function limpia(o: unknown) { if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) { if (k === 'img' && !(typeof v === 'string' && /^data:image\/(png|jpeg|webp);base64,/.test(v))) delete (o as Record<string, unknown>)[k]; else limpia(v) } }
/** Lee una copia y comprueba que se pueda jugar. Devuelve la partida o el motivo por el que no se puede. */
export async function deTexto(t: string): Promise<Estado | string> {
  if (!t.trim()) return 'Elige un archivo o pega un código primero.'
  if (t.length > TOPE) return 'Es demasiado grande para ser una partida de Emporio.'
  let x; try { x = JSON.parse(await abrir(t)) } catch { return t.trim().startsWith(MARCA) ? 'El código está incompleto o dañado. Cópialo otra vez, completo.' : 'Esto no es una partida de Emporio.' }
  const p = x?.juego === 'emporio' ? x.partida : x
  if (!p || typeof p !== 'object' || !Array.isArray(p.co) || !Array.isArray(p.emp)) return 'Esto no es una partida de Emporio.'
  if (p.v !== 2) return 'Esta partida es de otra versión del juego y no se puede abrir.'
  try {
    limpia(p); const g = arreglar(p), prueba = structuredClone(g)
    if (typeof g.co[0].nombre !== 'string' || !Number.isFinite(g.dia) || !Number.isFinite(g.co[0].caja) || !M.sede(g)) throw new Error('datos')
    // Se juega un mes en una copia: si está dañada, falla aquí y no en tu partida.
    for (let i = 0; i < 31; i++) M.dia(prueba)
    if (!Number.isFinite(prueba.co[0].caja)) throw new Error('datos')
    return g
  } catch { return 'La partida está dañada y no se puede abrir.' }
}
