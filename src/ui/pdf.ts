// Generador mínimo de PDF: texto, líneas y figuras con las letras estándar. Sin internet ni librerías.
// El archivo sale en puro ASCII, así que se puede guardar como texto en cualquier navegador.

/** Ancho de cada letra, del 32 al 255 en WinAnsi, en milésimas del tamaño. */
const NORMAL = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584, 350, 556, 350, 222, 556, 333, 1000, 556, 556, 333, 1000, 667, 333, 1000, 350, 611, 350, 350, 222, 222, 333, 333, 350, 556, 1000, 333, 1000, 500, 333, 944, 350, 500, 667, 278, 333, 556, 556, 556, 556, 260, 556, 333, 737, 370, 556, 584, 333, 737, 333, 400, 584, 333, 333, 333, 556, 537, 278, 333, 333, 365, 556, 834, 834, 834, 611, 667, 667, 667, 667, 667, 667, 1000, 722, 667, 667, 667, 667, 278, 278, 278, 278, 722, 722, 778, 778, 778, 778, 778, 584, 778, 722, 722, 722, 722, 667, 667, 611, 556, 556, 556, 556, 556, 556, 889, 500, 556, 556, 556, 556, 278, 278, 278, 278, 556, 556, 556, 556, 556, 556, 556, 584, 611, 556, 556, 556, 556, 500, 556, 500]
const NEGRITA = [278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556, 333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584, 350, 556, 350, 278, 556, 500, 1000, 556, 556, 333, 1000, 667, 333, 1000, 350, 611, 350, 350, 278, 278, 500, 500, 350, 556, 1000, 333, 1000, 556, 333, 944, 350, 500, 667, 278, 333, 556, 556, 556, 556, 280, 556, 333, 737, 370, 556, 584, 333, 737, 333, 400, 584, 333, 333, 333, 611, 556, 278, 333, 333, 365, 556, 834, 834, 834, 611, 722, 722, 722, 722, 722, 722, 1000, 722, 667, 667, 667, 667, 278, 278, 278, 278, 722, 722, 778, 778, 778, 778, 778, 584, 778, 722, 722, 722, 722, 667, 667, 611, 556, 556, 556, 556, 556, 556, 889, 556, 556, 556, 556, 556, 278, 278, 278, 278, 611, 611, 611, 611, 611, 611, 611, 584, 611, 611, 611, 611, 611, 556, 611, 556]
export const CARTA = { w: 612, h: 792 }
export type Color = readonly [number, number, number]
export interface Letra { t?: number; b?: boolean; c?: Color }
/** Signos de WinAnsi que no están en Latin-1. */
const EXTRA: Record<string, number> = { '€': 128, '…': 133, '‘': 145, '’': 146, '“': 147, '”': 148, '•': 149, '–': 150, '—': 151, '™': 153 }
const CAMBIA: Record<string, string> = { '\u2212': '-', '\u00a0': ' ', '\u202f': ' ', '\u2009': ' ', '\t': ' ', 'ł': 'l', 'Ł': 'L' }
/** Pasa el texto a códigos WinAnsi. Lo que la letra no tiene, como los emojis, se quita. */
export function codigos(s: string): number[] {
  const r: number[] = []
  for (const c0 of s.normalize('NFC')) {
    const c = CAMBIA[c0] ?? c0, k = c.codePointAt(0)!
    if ((k >= 32 && k < 127) || (k > 160 && k < 256)) r.push(k)
    else if (EXTRA[c]) r.push(EXTRA[c])
    else { const b = c.normalize('NFD').charCodeAt(0); if (b >= 32 && b < 127) r.push(b) }
  }
  return r
}
const cadena = (s: string) => '(' + codigos(s).map(k => (k === 40 || k === 41 || k === 92 ? '\\' + String.fromCharCode(k) : k < 127 ? String.fromCharCode(k) : '\\' + k.toString(8).padStart(3, '0'))).join('') + ')'
export const ancho = (s: string, { t = 10, b = false }: Letra = {}) => codigos(s).reduce((a, k) => a + (b ? NEGRITA : NORMAL)[k - 32], 0) * t / 1000
/** Parte un texto en renglones que caben en `w`. Las palabras larguísimas se cortan. */
export function renglones(s: string, w: number, l: Letra = {}): string[] {
  const r: string[] = []
  for (const p of s.split('\n')) {
    let a = ''
    for (let q of p.split(/ +/)) {
      if (a && ancho(a + ' ' + q, l) <= w) { a += ' ' + q; continue }
      if (a) r.push(a)
      while (ancho(q, l) > w && q.length > 1) { let n = q.length - 1; while (n > 1 && ancho(q.slice(0, n), l) > w) n--; r.push(q.slice(0, n)); q = q.slice(n) }
      a = q
    }
    r.push(a)
  }
  return r
}
const n = (v: number) => (Math.round(v * 100) / 100).toString()
/** Hojas tamaño carta. Las medidas van en puntos y la altura se cuenta desde arriba. */
export class Pdf {
  hojas: string[][] = []; private h = -1
  constructor(private info: { titulo: string; autor: string }) { this.hoja() }
  hoja() { this.hojas.push([]); this.h = this.hojas.length - 1 }
  /** Vuelve a una hoja para escribir su pie. */
  en(i: number) { this.h = i }
  private pon(s: string) { this.hojas[this.h].push(s) }
  texto(s: string, x: number, y: number, { t = 10, b = false, c = [0, 0, 0] }: Letra = {}, lado: 'izq' | 'der' | 'centro' = 'izq') {
    const x0 = lado === 'izq' ? x : x - ancho(s, { t, b }) * (lado === 'der' ? 1 : 0.5)
    this.pon(`BT /${b ? 'B' : 'N'} ${n(t)} Tf ${c.map(n).join(' ')} rg ${n(x0)} ${n(CARTA.h - y)} Td ${cadena(s)} Tj ET`)
  }
  caja(x: number, y: number, w: number, h: number, c: Color) { this.pon(`${c.map(n).join(' ')} rg ${n(x)} ${n(CARTA.h - y - h)} ${n(w)} ${n(h)} re f`) }
  linea(p: readonly (readonly [number, number])[], c: Color, g = 0.5) { if (p.length > 1) this.pon(`${c.map(n).join(' ')} RG ${n(g)} w 1 J 1 j ` + p.map(([x, y], i) => `${n(x)} ${n(CARTA.h - y)} ${i ? 'l' : 'm'}`).join(' ') + ' S') }
  punto(x: number, y: number, r: number, c: Color) {
    const k = r * 0.5523, v = CARTA.h - y, q = (...a: number[]) => a.map(n).join(' ')
    this.pon(`${c.map(n).join(' ')} rg ${q(x + r, v)} m ${q(x + r, v + k, x + k, v + r, x, v + r)} c ${q(x - k, v + r, x - r, v + k, x - r, v)} c ${q(x - r, v - k, x - k, v - r, x, v - r)} c ${q(x + k, v - r, x + r, v - k, x + r, v)} c f`)
  }
  salida(): string {
    const o: string[] = [], N = this.hojas.length, letra = (f: string) => `<< /Type /Font /Subtype /Type1 /BaseFont /${f} /Encoding /WinAnsiEncoding >>`
    o.push('<< /Type /Catalog /Pages 2 0 R /Lang (es-MX) /ViewerPreferences << /DisplayDocTitle true >> >>', `<< /Type /Pages /Count ${N} /Kids [${this.hojas.map((_, i) => `${6 + i * 2} 0 R`).join(' ')}] >>`, letra('Helvetica'), letra('Helvetica-Bold'), `<< /Title ${cadena(this.info.titulo)} /Author ${cadena(this.info.autor)} /Creator (Emporio) >>`)
    this.hojas.forEach((h, i) => { const s = h.join('\n'); o.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${CARTA.w} ${CARTA.h}] /Resources << /Font << /N 3 0 R /B 4 0 R >> >> /Contents ${7 + i * 2} 0 R >>`, `<< /Length ${s.length} >>\nstream\n${s}\nendstream`) })
    let r = '%PDF-1.4\n'; const xs = o.map((s, i) => { const x = r.length; r += `${i + 1} 0 obj\n${s}\nendobj\n`; return x }), x = r.length
    return r + `xref\n0 ${o.length + 1}\n0000000000 65535 f \n${xs.map(v => String(v).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${o.length + 1} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${x}\n%%EOF\n`
  }
}
