// Configuración privada del proyecto: datos/viaje.yaml (ignorado por git).
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { parse } from 'yaml'
import { z } from 'zod'

export const RUTA_CONFIG = 'datos/viaje.yaml'

const Config = z.object({
  titulo: z.string().min(1).default('Mi viaje'),
  /** Nombre del Excel en la carpeta del proyecto. Si falta, se usa el único .xlsx que no sea un respaldo. */
  excel: z.string().optional(),
})
export type Config = z.infer<typeof Config>

export function leerConfig(ruta = RUTA_CONFIG): Config {
  const crudo = existsSync(ruta) ? parse(readFileSync(ruta, 'utf8')) ?? {} : {}
  const r = Config.safeParse(crudo)
  if (!r.success) throw new Error(`${ruta} no es válido: ${r.error.issues.map((i) => i.message).join('; ')}`)
  return r.data
}

export function buscarExcel(config: Config, carpeta = '.'): string {
  if (config.excel) {
    if (!existsSync(config.excel)) throw new Error(`No existe el Excel indicado en ${RUTA_CONFIG}: ${config.excel}`)
    return config.excel
  }
  const candidatos = readdirSync(carpeta).filter((a) => /\.xlsx$/i.test(a) && !a.startsWith('~$') && !/respaldo/i.test(a))
  if (candidatos.length !== 1) {
    throw new Error(`Hay ${candidatos.length} archivos .xlsx; indica cuál usar con "excel:" en ${RUTA_CONFIG}.`)
  }
  return candidatos[0]
}

/** Fecha de hoy en Japón (AAAA-MM-DD). */
export function hoyEnJapon(ahora = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tokyo' }).format(ahora)
}
