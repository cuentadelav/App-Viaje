// Lee los complementos privados de datos/ (hoteles.yaml, reservas.yaml) y los valida.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parse } from 'yaml'
import { z } from 'zod'
import { Enlace, Estancia, Hotel } from '../../src/lib/modelo'

const ArchivoHoteles = z.object({
  hoteles: z.array(Hotel).default([]),
  estancias: z.array(Estancia).default([]),
})

const ArchivoReservas = z.record(
  z.string(),
  z.object({
    enlace: Enlace.optional(),
    apertura: z.string().regex(/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?$/).optional(),
  }),
)

export interface Enriquecimiento {
  hoteles: Hotel[]
  estancias: Estancia[]
  reservas: z.infer<typeof ArchivoReservas>
}

export const SIN_ENRIQUECIMIENTO: Enriquecimiento = { hoteles: [], estancias: [], reservas: {} }

/** YAML convierte 2030-05-07 en Date: lo devolvemos a texto AAAA-MM-DD. */
function fechasATexto(x: unknown): unknown {
  if (x instanceof Date) return x.toISOString().slice(0, 10)
  if (Array.isArray(x)) return x.map(fechasATexto)
  if (x && typeof x === 'object') return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, fechasATexto(v)]))
  return x
}

function leerYaml<T>(ruta: string, esquema: z.ZodType<T>, vacio: unknown): T {
  const crudo = existsSync(ruta) ? (fechasATexto(parse(readFileSync(ruta, 'utf8'))) ?? vacio) : vacio
  const r = esquema.safeParse(crudo)
  if (!r.success) {
    throw new Error(`${ruta} no es válido:\n` + r.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n'))
  }
  return r.data
}

export function leerEnriquecimiento(carpeta = 'datos'): Enriquecimiento {
  const h = leerYaml(join(carpeta, 'hoteles.yaml'), ArchivoHoteles, {})
  const reservas = leerYaml(join(carpeta, 'reservas.yaml'), ArchivoReservas, {})
  return { hoteles: h.hoteles, estancias: h.estancias, reservas }
}
