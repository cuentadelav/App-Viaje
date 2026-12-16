// Empaqueta varios archivos en un solo bloque (JSON + gzip) y lo desempaqueta. Sin dependencias.
import { gunzipSync, gzipSync } from 'node:zlib'

export interface ArchivoPaquete {
  ruta: string // siempre con "/"
  datos: Uint8Array
}

interface PaqueteJson {
  version: 1
  creado: string
  archivos: { ruta: string; base64: string }[]
}

export function empaquetar(archivos: ArchivoPaquete[], creado = new Date().toISOString()): Uint8Array {
  const json: PaqueteJson = {
    version: 1,
    creado,
    archivos: archivos.map((a) => ({ ruta: a.ruta, base64: Buffer.from(a.datos).toString('base64') })),
  }
  return new Uint8Array(gzipSync(Buffer.from(JSON.stringify(json), 'utf8'), { level: 9 }))
}

export function desempaquetar(bloque: Uint8Array): { creado: string; archivos: ArchivoPaquete[] } {
  const json = JSON.parse(gunzipSync(bloque).toString('utf8')) as PaqueteJson
  if (json.version !== 1 || !Array.isArray(json.archivos)) throw new Error('Respaldo con formato desconocido')
  return {
    creado: json.creado,
    archivos: json.archivos.map((a) => {
      if (a.ruta.includes('..') || a.ruta.startsWith('/') || /^[a-z]:/i.test(a.ruta)) throw new Error(`Ruta no permitida en el respaldo: ${a.ruta}`)
      return { ruta: a.ruta, datos: new Uint8Array(Buffer.from(a.base64, 'base64')) }
    }),
  }
}

/** ¿Este archivo va en el respaldo privado? (rutas relativas a la raíz, con "/") */
export function vaEnRespaldo(ruta: string): boolean {
  if (/(^|\/)~\$/.test(ruta)) return false
  if (/^datos\/generado\//.test(ruta)) return false // se regenera con npm run datos
  if (/^datos\//.test(ruta)) return true
  if (!ruta.includes('/') && /\.(xlsx|pdf)$/i.test(ruta)) return true
  return ruta === 'SPEC.md' || ruta === 'PLAN.md'
}
