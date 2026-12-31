import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'
const huella = (...f: string[]) => { const h = createHash('sha256'); for (const x of f) h.update(readFileSync(x)); return h.digest('hex').slice(0, 10) }
/** Escribe dist/sw.js con la huella de cada archivo: al cambiar el juego, cambia el sw y se actualiza solo. */
const sinConexion = { name: 'sin-conexion', apply: 'build' as const, closeBundle() { const d = (n: string) => `dist/${n}`; writeFileSync(d('sw.js'), readFileSync('src/sw.js', 'utf8').replace('__JUEGO__', huella(...['index.html', 'manifest.webmanifest', 'icono-192.png', 'icono-512.png', 'icono-mascara.png', 'icono-apple.png'].map(d))).replace('__MEDIOS__', huella(d('musica.mp3'), d('inicio.mp4')))) } }
export default defineConfig({ base: './', plugins: [react(), viteSingleFile(), sinConexion] })
