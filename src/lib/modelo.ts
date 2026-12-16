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

/** Fecha (AAAA-MM-DD) o fecha y hora (AAAA-MM-DDTHH:MM), en hora de Japón. */
const fechaHora = z.string().regex(/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?$/, 'AAAA-MM-DD o AAAA-MM-DDTHH:MM')

export const Enlace = z.object({
  url: z.string().url(),
  /** false si la web no respondió a la comprobación automática. */
  verificado: z.boolean(),
})
export type Enlace = z.infer<typeof Enlace>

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
  /** Dónde reservar (de datos/reservas.yaml). */
  enlace: Enlace.optional(),
  /** Cuándo abre la venta, en hora de Japón (de datos/reservas.yaml). */
  apertura: fechaHora.optional(),
})
export type Reserva = z.infer<typeof Reserva>

export const Hotel = z.object({
  id: z.string().min(1),
  nombre: z.string().min(1),
  nombreJa: z.string().optional(),
  direccion: z.string().optional(),
  direccionJa: z.string().optional(),
  telefono: z.string().optional(),
  checkIn: hora.optional(),
  checkOut: hora.optional(),
  /** true si los datos se confirmaron en la web oficial del hotel. */
  verificado: z.boolean(),
  fuente: z.string().optional(),
  accesos: z.array(z.string()).default([]),
  servicios: z.array(z.string()).default([]),
})
export type Hotel = z.infer<typeof Hotel>

export const Estancia = z.object({
  hotel: z.string().min(1),
  /** Noche de llegada (check-in). */
  desde: fecha,
  /** Día de salida (check-out). */
  hasta: fecha,
  /** ID de la reserva relacionada en "Reservas pendientes". */
  reserva: z.string().optional(),
})
export type Estancia = z.infer<typeof Estancia>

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
  hoteles: z.array(Hotel).default([]),
  estancias: z.array(Estancia).default([]),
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

/** Estancia que cubre la noche de una fecha (check-in ≤ fecha < check-out). */
export function estanciaDeLaNoche(v: Viaje, fecha: string): Estancia | undefined {
  return v.estancias.find((e) => e.desde <= fecha && fecha < e.hasta)
}

export function hotelPorId(v: Viaje, id: string): Hotel | undefined {
  return v.hoteles.find((h) => h.id === id)
}
