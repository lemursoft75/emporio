import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'
const huella = (...f: string[]) => { const h = createHash('sha256'); for (const x of f) h.update(readFileSync(x)); return h.digest('hex').slice(0, 10) }
/** Cada ícono lleva su huella en la dirección: si cambia, el teléfono no puede usar el que ya tenía guardado. */
const v = (n: string) => `${n}?v=${huella(`dist/${n}`)}`
/** El iPhone solo toma en cuenta las etiquetas que ya vienen escritas en la página. */
const ICONOS = (v: (n: string) => string) => `<link rel="manifest" href="./${v('manifest.webmanifest')}">\n<link rel="icon" type="image/png" href="./${v('icono-192.png')}">\n<link rel="apple-touch-icon" href="./${v('apple-touch-icon.png')}">\n<meta name="apple-mobile-web-app-title" content="Emporio">\n`
/** dist/ es la web completa. Los dibujos van aparte, con su huella en el nombre, para no bajarlos otra vez en cada versión. Escribe dist/sw.js con la huella de cada archivo: al cambiar el juego, cambia el sw y se actualiza solo. */
const sinConexion = { name: 'sin-conexion', apply: 'build' as const, closeBundle() { const d = (n: string) => `dist/${n}`, h = readFileSync(d('index.html'), 'utf8'), m = '<meta name="theme-color"'; if (h.split(m).length !== 2) throw new Error('No encontré dónde poner los íconos'); const w = d('manifest.webmanifest'); writeFileSync(w, readFileSync(w, 'utf8').replace(/icono-[\w-]+\.png/g, v)); writeFileSync(d('version.json'), JSON.stringify({ version: VERSION, lista: JSON.parse(readFileSync('src/novedades.json', 'utf8')).lista })); writeFileSync(d('index.html'), h.replace(m, () => ICONOS(v) + m)); writeFileSync(d('sw.js'), readFileSync('src/sw.js', 'utf8').replace('__VERSION__', VERSION).replace("'__DIBUJOS__'", () => JSON.stringify(readdirSync('dist/dibujos').sort().map(n => `./dibujos/${n}`))).replace('__JUEGO__', huella(...['index.html', 'manifest.webmanifest', 'icono-192.png', 'icono-512.png', 'icono-mascara.png', 'apple-touch-icon.png'].map(d))).replace('__MEDIOS__', huella(d('musica.mp3'), d('inicio.mp4'), d('posada-chica.mp4'), d('posada-grande.mp4')))) } }
/** Identifica el contenido del juego: cambia solo si cambia algo. */
const VERSION = huella('index.html', 'package-lock.json', ...['src', 'public'].flatMap(c => readdirSync(c, { recursive: true, withFileTypes: true }).filter(f => f.isFile()).map(f => `${f.parentPath}/${f.name}`)).sort())
export default defineConfig({ base: './', define: { __VERSION__: JSON.stringify(VERSION) }, build: { rolldownOptions: { output: { assetFileNames: 'dibujos/[name]-[hash][extname]' } } }, plugins: [react(), viteSingleFile(), sinConexion] })
