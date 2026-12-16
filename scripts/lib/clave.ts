// Lee la frase secreta de la variable VIAJE_CLAVE o del archivo .env.local, sin mostrarla nunca.
import { existsSync, readFileSync } from 'node:fs'

export function leerVariableDeEnv(contenido: string, nombre: string): string | undefined {
  for (const linea of contenido.split(/\r?\n/)) {
    const m = linea.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/)
    if (!m || m[1] !== nombre) continue
    let valor = m[2].trim()
    if ((valor.startsWith('"') && valor.endsWith('"')) || (valor.startsWith("'") && valor.endsWith("'"))) {
      valor = valor.slice(1, -1)
    }
    return valor || undefined
  }
  return undefined
}

export function leerClave(archivoEnv = '.env.local'): string {
  const desdeEntorno = process.env.VIAJE_CLAVE?.trim()
  if (desdeEntorno) return desdeEntorno
  if (existsSync(archivoEnv)) {
    const valor = leerVariableDeEnv(readFileSync(archivoEnv, 'utf8'), 'VIAJE_CLAVE')
    if (valor) return valor
  }
  throw new Error(
    'Falta la frase secreta. Copia .env.example como .env.local y escribe tu frase en VIAJE_CLAVE=.',
  )
}
