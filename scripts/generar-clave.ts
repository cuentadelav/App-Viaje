// Genera una frase secreta al azar y la guarda en .env.local SIN mostrarla.
// Para verla: abre .env.local (por ejemplo, notepad .env.local).
//   npm run generar-clave
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { leerVariableDeEnv } from './lib/clave'
import { generarFrase } from './lib/frase'

function main() {
  const archivo = '.env.local'
  const previo = existsSync(archivo) ? readFileSync(archivo, 'utf8') : ''
  if (leerVariableDeEnv(previo, 'VIAJE_CLAVE')) {
    console.error('.env.local ya tiene una clave. No la reemplazo (si cambias la clave, habrá que escribirla de nuevo en los celulares).')
    process.exit(1)
  }
  const sinClave = previo.split(/\r?\n/).filter((l) => !/^\s*VIAJE_CLAVE\s*=/.test(l) && l.trim() !== '')
  const contenido = [
    '# Frase secreta del viaje. NO subir a git, NO compartir por chat.',
    '# Escríbela en cada celular la primera vez y guárdala en tu gestor de contraseñas.',
    ...sinClave.filter((l) => !l.startsWith('#')),
    `VIAJE_CLAVE=${generarFrase()}`,
    '',
  ].join('\n')
  writeFileSync(archivo, contenido, { encoding: 'utf8' })
  console.log('Frase secreta generada y guardada en .env.local (no se muestra aquí). Ábrela con: notepad .env.local')
}


main()
