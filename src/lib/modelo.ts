// Modelo de los datos del viaje (viaje.json). Lo usan el script de datos y la app.
// Validado con zod: si los datos no cumplen, el script falla y la app muestra un error.
import { z } from 'zod'

export const VERSION_DATOS = 2

const fecha = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'fecha AAAA-MM-DD')
const hora = z.string().regex(/^\d{2}:\d{2}$/, 'hora HH:MM')

/** Costo tal como viene del Excel, más lo que se pudo interpretar (siempre aproximado). */
export const Costo = z.object({
  texto: z.string(),
  gratis: z.boolean(),
  /** Primer monto en yenes que aparece (mínimo y máximo si es un rango). */
  minYen: z.number().nonnegative().optional(),
  maxYen: z.number().nonnegative().optional(),
  /** Hay un "+" después del monto (ej. ¥25,000+). */
  masDe: z.boolean(),
  porPersona: z.boolean(),
})
export type Costo = z.infer<typeof Costo>

export const ETIQUETAS = ['efectivo', 'reservar', 'entrada', 'feriado', 'por-validar', 'alternativa'] as const
export const Etiqueta = z.enum(ETIQUETAS)
export type Etiqueta = z.infer<typeof Etiqueta>

export const TIPOS = ['Vuelo', 'Trámite', 'Traslado', 'Visita', 'Comida', 'Libre', 'Otro'] as const
export const Tipo = z.enum(TIPOS)
export type Tipo = z.infer<typeof Tipo>

export const Actividad = z.object({
  id: z.string().min(1),
  fecha,
  inicio: hora,
  fin: hora,
  ciudad: z.string(),
  zona: z.string(),
  titulo: z.string().min(1),
  /** Tipo tal como viene del Excel (ej. "Traslado + visita"). */
  tipoTexto: z.string(),
  /** Tipos reconocidos, en orden (ej. ["Traslado", "Visita"]). */
  tipos: z.array(Tipo).min(1),
  transporte: z.string(),
  detalle: z.string(),
  costo: Costo,
  notas: z.string(),
  etiquetas: z.array(Etiqueta),
  /** Si es una alternativa, el id de la actividad que reemplaza. */
  alternativaDe: z.string().optional(),
})
export type Actividad = z.infer<typeof Actividad>

export const Dia = z.object({
  fecha,
  diaSemana: z.string(),
  base: z.string(),
  resumen: z.string(),
  /** Color de fondo del día en el Excel (#RRGGBB), si tiene. */
  color: z.string().regex(/^#[0-9a-f]{6}$/i).optional(),
  actividades: z.array(Actividad),
})
export type Dia = z.infer<typeof Dia>

export const Reserva = z.object({
  id: z.string().min(1),
  fechaUso: fecha,
  que: z.string().min(1),
  costo: Costo,
  donde: z.string(),
  /** Estado tal como viene del Excel (Pendiente, Por confirmar, Confirmado…). */
  estadoTexto: z.string(),
  estado: z.enum(['pendiente', 'por-confirmar', 'confirmado', 'otro']),
  fechaLimite: fecha.optional(),
  notaFecha: z.string(),
})
export type Reserva = z.infer<typeof Reserva>

export const Viaje = z.object({
  version: z.literal(VERSION_DATOS),
  generado: z.string(),
  titulo: z.string().min(1),
  inicio: fecha,
  fin: fecha,
  /** Textos de cabecera del Excel (vuelos, hoteles, aclaraciones generales). */
  notasGenerales: z.array(z.string()),
  dias: z.array(Dia).min(1),
  reservas: z.array(Reserva),
})
export type Viaje = z.infer<typeof Viaje>

/** Datos de demostración (los que se publican antes de tener datos reales). */
export const ViajeDemo = z.object({
  version: z.literal(1),
  generado: z.string(),
  titulo: z.string(),
  dias: z.array(z.unknown()),
  reservas: z.array(z.unknown()),
})
export type ViajeDemo = z.infer<typeof ViajeDemo>

export const DatosPublicados = z.union([Viaje, ViajeDemo])
export type DatosPublicados = z.infer<typeof DatosPublicados>

export function esDemo(d: DatosPublicados): d is ViajeDemo {
  return d.version === 1
}

/** Todas las actividades del viaje, en orden. */
export function todasLasActividades(v: Viaje): Actividad[] {
  return v.dias.flatMap((d) => d.actividades)
}
