// Lee los complementos privados de datos/ (hoteles.yaml, reservas.yaml) y los valida.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parse } from 'yaml'
import { z } from 'zod'
import { Enlace, Estacion, Estancia, Hotel, Linea, Lugar, OpcionComer, Traslado } from '../../src/lib/modelo'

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

const ArchivoLineas = z.object({ lineas: z.array(Linea).default([]) })
const ArchivoEstaciones = z.object({ estaciones: z.array(Estacion).default([]) })
const ArchivoLugares = z.object({
  lugares: z.array(Lugar.extend({ actividades: z.array(z.string()).default([]) })).default([]),
})
/** Por ID de actividad. */
const ArchivoTraslados = z.record(z.string(), Traslado)
const ArchivoComer = z.record(z.string(), z.array(OpcionComer).min(1))

export interface Enriquecimiento {
  hoteles: Hotel[]
  estancias: Estancia[]
  reservas: z.infer<typeof ArchivoReservas>
  lineas: Linea[]
  estaciones: Estacion[]
  lugares: z.infer<typeof ArchivoLugares>['lugares']
  traslados: Record<string, Traslado>
  comer: Record<string, OpcionComer[]>
}

export const SIN_ENRIQUECIMIENTO: Enriquecimiento = {
  hoteles: [],
  estancias: [],
  reservas: {},
  lineas: [],
  estaciones: [],
  lugares: [],
  traslados: {},
  comer: {},
}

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

/** carpeta: datos privados; catalogo: catálogo público de líneas. */
export function leerEnriquecimiento(carpeta = 'datos', catalogo = 'catalogo'): Enriquecimiento {
  const h = leerYaml(join(carpeta, 'hoteles.yaml'), ArchivoHoteles, {})
  return {
    hoteles: h.hoteles,
    estancias: h.estancias,
    reservas: leerYaml(join(carpeta, 'reservas.yaml'), ArchivoReservas, {}),
    lineas: leerYaml(join(catalogo, 'lineas.yaml'), ArchivoLineas, {}).lineas,
    estaciones: leerYaml(join(carpeta, 'estaciones.yaml'), ArchivoEstaciones, {}).estaciones,
    lugares: leerYaml(join(carpeta, 'lugares.yaml'), ArchivoLugares, {}).lugares,
    traslados: leerYaml(join(carpeta, 'traslados.yaml'), ArchivoTraslados, {}),
    comer: leerYaml(join(carpeta, 'comer.yaml'), ArchivoComer, {}),
  }
}
