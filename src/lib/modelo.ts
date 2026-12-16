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

export const MODOS = ['a-pie', 'metro', 'tren', 'shinkansen', 'bus', 'tranvia', 'taxi', 'shuttle', 'teleferico', 'funicular', 'barco', 'avion'] as const
export const Modo = z.enum(MODOS)
export type Modo = z.infer<typeof Modo>

/** Línea de transporte (de catalogo/lineas.yaml, público). */
export const Linea = z.object({
  id: z.string().min(1),
  nombre: z.string().min(1),
  nombreJa: z.string().optional(),
  operador: z.string(),
  codigo: z.string().optional(),
  color: z.string().regex(/^#[0-9a-f]{6}$/i).optional(),
  modo: Modo,
})
export type Linea = z.infer<typeof Linea>

export const Salida = z.object({
  salida: z.string().min(1),
  /** A qué lleva esa salida (lugar del itinerario, andén, transbordo…). */
  hacia: z.string().min(1),
  nota: z.string().optional(),
  verificado: z.boolean(),
})
export type Salida = z.infer<typeof Salida>

export const Estacion = z.object({
  id: z.string().min(1),
  nombre: z.string().min(1),
  nombreJa: z.string().optional(),
  /** Códigos de estación por línea (ej. "E28"). */
  codigos: z.array(z.string()).default([]),
  /** IDs de líneas del catálogo. */
  lineas: z.array(z.string()).default([]),
  salidas: z.array(Salida).default([]),
  nota: z.string().optional(),
})
export type Estacion = z.infer<typeof Estacion>

/** Lugar con nombre para buscar en Google Maps. */
export const Lugar = z.object({
  id: z.string().min(1),
  nombre: z.string().min(1),
  nombreJa: z.string().optional(),
  /** Texto para Google Maps (nombre + ciudad suele bastar). */
  consulta: z.string().min(1),
})
export type Lugar = z.infer<typeof Lugar>

export const Tramo = z.object({
  modo: Modo,
  /** ID de línea del catálogo. */
  linea: z.string().optional(),
  /** Servicio o tren concreto (ej. "Fuji Excursion No. 3"). */
  servicio: z.string().optional(),
  /** ID de estación o texto libre. */
  desde: z.string().optional(),
  hasta: z.string().optional(),
  /** Dirección o destino final del tren. */
  direccion: z.string().optional(),
  /** Salida a usar al llegar. */
  salida: z.string().optional(),
  /** Duración tal como se conoce (ej. "~25 min"). */
  tiempo: z.string().optional(),
  costo: z.string().optional(),
  nota: z.string().optional(),
})
export type Tramo = z.infer<typeof Tramo>

export const OpcionTraslado = z.object({
  nombre: z.string().min(1),
  recomendada: z.boolean().default(false),
  tramos: z.array(Tramo).min(1),
  nota: z.string().optional(),
})
export type OpcionTraslado = z.infer<typeof OpcionTraslado>

export const Traslado = z.object({
  /** IDs de lugares (para el botón de Google Maps). */
  desde: z.string().optional(),
  hasta: z.string().optional(),
  opciones: z.array(OpcionTraslado).min(1),
  /** true si los tramos se confirmaron en fuentes oficiales. */
  verificado: z.boolean(),
})
export type Traslado = z.infer<typeof Traslado>

/** Opción para comer (los nombres salen de las notas del Excel). */
export const OpcionComer = z.object({
  nombre: z.string().min(1),
  /** Texto para Google Maps. */
  consulta: z.string().min(1),
  nota: z.string().optional(),
})
export type OpcionComer = z.infer<typeof OpcionComer>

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
  /** Tramos del traslado (de datos/traslados.yaml). */
  traslado: Traslado.optional(),
  /** Dónde comer (de datos/comer.yaml). */
  comer: z.array(OpcionComer).optional(),
  /** Lugar de la actividad (ID de datos/lugares.yaml). */
  lugar: z.string().optional(),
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
  lineas: z.array(Linea).default([]),
  estaciones: z.array(Estacion).default([]),
  lugares: z.array(Lugar).default([]),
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

export function lineaPorId(v: Viaje, id?: string): Linea | undefined {
  return id ? v.lineas.find((l) => l.id === id) : undefined
}

export function estacionPorId(v: Viaje, id?: string): Estacion | undefined {
  return id ? v.estaciones.find((e) => e.id === id) : undefined
}

export function lugarPorId(v: Viaje, id?: string): Lugar | undefined {
  return id ? v.lugares.find((l) => l.id === id) : undefined
}
