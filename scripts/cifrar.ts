// Cifra los datos del viaje para publicarlos.
//   npm run cifrar                 datos/generado/viaje.json → public/data/viaje.enc
//   npm run cifrar -- --demo       publica datos de demostración (sin datos del viaje)
//   npm run cifrar -- --entrada a --salida b   cualquier archivo (ej. el plano del metro)
// Reutiliza la sal del archivo anterior para que los celulares no tengan que volver a escribir la clave.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { parseArgs } from 'node:util'
import { cifrar, derivarLlave, descifrar, igualesBytes, leerCabecera, nuevaSal } from '../src/lib/cripto'
import { leerClave } from './lib/clave'

const { values } = parseArgs({
  options: {
    entrada: { type: 'string', default: 'datos/generado/viaje.json' },
    salida: { type: 'string', default: 'public/data/viaje.enc' },
    demo: { type: 'boolean', default: false },
  },
})

const datosDemo = () =>
  JSON.stringify({ version: 1, generado: new Date().toISOString(), titulo: 'Mi viaje (demo)', dias: [], reservas: [] })

async function main() {
  const clave = leerClave()
  const salida = values.salida!
  let datos: Uint8Array
  if (values.demo) {
    datos = new TextEncoder().encode(datosDemo())
  } else {
    if (!existsSync(values.entrada!)) {
      throw new Error(`No existe ${values.entrada}. Ejecuta antes "npm run datos" o usa --demo.`)
    }
    datos = readFileSync(values.entrada!)
  }

  const sal = existsSync(salida) ? leerCabecera(readFileSync(salida)).sal : nuevaSal()
  const llave = await derivarLlave(clave, sal)
  const cifrado = await cifrar(datos, llave, sal)

  // Comprobación: el archivo nuevo se descifra y coincide con el original.
  if (!igualesBytes(await descifrar(cifrado, llave), datos)) throw new Error('La verificación del cifrado falló')

  mkdirSync(dirname(salida), { recursive: true })
  writeFileSync(salida, cifrado)
  console.log(`Cifrado ${salida} (${(cifrado.length / 1024).toFixed(1)} KB).`)
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e)
  process.exit(1)
})
