// npm run respaldo                       → respaldo/privado.enc (Excel, PDF, datos/, SPEC.md, PLAN.md), cifrado
// npm run respaldo -- --restaurar        → extrae el respaldo en la carpeta restaurado/ (no pisa nada)
// npm run respaldo -- --restaurar --destino .   → extrae sobre el proyecto (pisa archivos)
// .env.local NO se incluye: sin la frase secreta el respaldo no se puede abrir.
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { parseArgs } from 'node:util'
import { cifrar, derivarLlave, descifrar, leerCabecera, nuevaSal } from '../src/lib/cripto'
import { leerClave } from './lib/clave'
import { desempaquetar, empaquetar, vaEnRespaldo, type ArchivoPaquete } from './lib/paquete'

const RUTA = 'respaldo/privado.enc'
const { values } = parseArgs({
  options: {
    restaurar: { type: 'boolean', default: false },
    destino: { type: 'string', default: 'restaurado' },
  },
})

function listar(carpeta: string): string[] {
  const salida: string[] = []
  for (const nombre of readdirSync(carpeta)) {
    if (['node_modules', '.git', 'dist', 'dev-dist', 'restaurado', 'respaldo'].includes(nombre)) continue
    const ruta = join(carpeta, nombre)
    if (statSync(ruta).isDirectory()) salida.push(...listar(ruta))
    else salida.push(relative('.', ruta).replaceAll('\\', '/'))
  }
  return salida
}

async function crear() {
  const clave = leerClave()
  const archivos: ArchivoPaquete[] = listar('.').filter(vaEnRespaldo).map((ruta) => ({ ruta, datos: readFileSync(ruta) }))
  if (!archivos.length) throw new Error('No hay archivos privados para respaldar.')
  const sal = existsSync(RUTA) ? leerCabecera(readFileSync(RUTA)).sal : nuevaSal()
  const llave = await derivarLlave(clave, sal)
  const bloque = empaquetar(archivos)
  const cifrado = await cifrar(bloque, llave, sal)
  // Verificación: se puede abrir y contiene lo mismo.
  const vuelta = desempaquetar(await descifrar(cifrado, llave))
  if (vuelta.archivos.length !== archivos.length) throw new Error('La verificación del respaldo falló')
  mkdirSync(dirname(RUTA), { recursive: true })
  writeFileSync(RUTA, cifrado)
  console.log(`Respaldo ${RUTA}: ${archivos.length} archivos, ${(cifrado.length / 1024).toFixed(0)} KB cifrados.`)
  for (const a of archivos) console.log(`  · ${a.ruta}`)
}

async function restaurar() {
  if (!existsSync(RUTA)) throw new Error(`No existe ${RUTA}.`)
  const archivo = readFileSync(RUTA)
  const llave = await derivarLlave(leerClave(), leerCabecera(archivo).sal)
  const { creado, archivos } = desempaquetar(await descifrar(archivo, llave))
  for (const a of archivos) {
    const destino = join(values.destino!, a.ruta)
    mkdirSync(dirname(destino), { recursive: true })
    writeFileSync(destino, a.datos)
  }
  console.log(`Restaurados ${archivos.length} archivos (respaldo del ${creado}) en ${values.destino}/`)
}

;(values.restaurar ? restaurar() : crear()).catch((e) => {
  console.error(e instanceof Error ? e.message : e)
  process.exit(1)
})
