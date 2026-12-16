// Falla si algún archivo privado está (o va a estar) en git, si la frase secreta aparece en
// algún archivo rastreado, o si aparece alguna palabra de datos/palabras-privadas.txt.
// No imprime la frase secreta.
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { leerClave } from './lib/clave'
import { archivosProhibidos, palabrasEncontradas } from './lib/privacidad'

const git = (...args: string[]) =>
  execFileSync('git', args, { encoding: 'utf8' })
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)

// Rastreados, preparados para commit y nuevos sin ignorar (lo que entraría con "git add .").
const rastreados = new Set([
  ...git('ls-files'),
  ...git('diff', '--cached', '--name-only'),
  ...git('ls-files', '--others', '--exclude-standard'),
])
const archivos = [...rastreados].filter((a) => existsSync(a))
const problemas: string[] = []

for (const { archivo, motivo } of archivosProhibidos([...rastreados])) problemas.push(`${archivo}: ${motivo}`)

const ARCHIVO_PALABRAS = 'datos/palabras-privadas.txt'
const palabras = existsSync(ARCHIVO_PALABRAS)
  ? readFileSync(ARCHIVO_PALABRAS, 'utf8').split(/\r?\n/).filter((l) => l.trim() && !l.startsWith('#'))
  : []

let clave: string | undefined
try {
  clave = leerClave()
} catch {
  clave = undefined
}

for (const archivo of archivos) {
  if (archivo.endsWith('.enc') || /\.(png|webp|jpg|ico|pmtiles)$/i.test(archivo) || archivo === 'package-lock.json') continue
  const texto = readFileSync(archivo, 'utf8')
  if (clave && texto.includes(clave)) problemas.push(`${archivo}: contiene la frase secreta`)
  for (const p of palabrasEncontradas(texto, palabras)) problemas.push(`${archivo}: contiene la palabra privada "${p}"`)
}

if (!existsSync(ARCHIVO_PALABRAS)) console.warn(`Aviso: no existe ${ARCHIVO_PALABRAS}; no se buscaron palabras privadas.`)

if (problemas.length) {
  console.error('PRIVACIDAD: hay problemas, no publiques:\n- ' + problemas.join('\n- '))
  process.exit(1)
}
console.log(`Privacidad OK: ${archivos.length} archivos revisados.`)
