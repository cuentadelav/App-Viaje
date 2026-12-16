// Lectura del Excel del itinerario con exceljs. Las columnas se ubican por el texto de su
// encabezado (no por su letra), así que se pueden mover o agregar columnas sin romper nada.
import ExcelJS from 'exceljs'
import { normalizar } from './interpretar'

export interface Celda {
  texto: string
  fecha?: string // AAAA-MM-DD
  hora?: string // HH:MM
  color?: string // #rrggbb del fondo
}

export interface Fila {
  /** Número de fila en el Excel (para los mensajes del reporte). */
  numero: number
  celdas: Record<string, Celda>
}

export interface Hoja {
  nombre: string
  /** Textos de las filas anteriores al encabezado. */
  cabecera: string[]
  columnas: string[]
  filas: Fila[]
}

export interface LecturaExcel {
  itinerario: Hoja
  resumen: Hoja
  reservas: Hoja
}

/** Nombre canónico de cada columna, a partir de su encabezado normalizado. */
const COLUMNAS: Record<string, string> = {
  fecha: 'fecha',
  'fecha de uso': 'fecha',
  dia: 'dia',
  'ciudad / base': 'ciudad',
  base: 'base',
  zona: 'zona',
  'hora inicio': 'inicio',
  'hora fin': 'fin',
  duracion: 'duracion',
  actividad: 'actividad',
  tipo: 'tipo',
  'medio de transporte': 'transporte',
  'detalle del traslado': 'detalle',
  'costo aprox.': 'costo',
  'costo aprox': 'costo',
  'notas / reservas': 'notas',
  'plan del dia': 'resumen',
  'que reservar': 'que',
  'cuando / donde': 'donde',
  estado: 'estado',
  'fecha limite para reservar': 'fechaLimite',
  'nota sobre la fecha': 'notaFecha',
  id: 'id',
}

function aTexto(v: ExcelJS.CellValue): string {
  if (v === null || v === undefined) return ''
  if (v instanceof Date) return v.toISOString()
  if (typeof v === 'object') {
    if ('richText' in v) return v.richText.map((r) => r.text).join('')
    if ('text' in v && typeof v.text === 'string') return v.text
    if ('result' in v) return aTexto(v.result as ExcelJS.CellValue)
    if ('error' in v) return ''
    return ''
  }
  return String(v)
}

function valorPlano(v: ExcelJS.CellValue): ExcelJS.CellValue {
  if (v && typeof v === 'object' && !(v instanceof Date) && 'result' in v) return v.result as ExcelJS.CellValue
  return v
}

function dosDigitos(n: number) {
  return String(n).padStart(2, '0')
}

/** exceljs entrega fechas y horas como Date en UTC; se redondea al minuto. */
function leerCelda(celda: ExcelJS.Cell): Celda {
  const v = valorPlano(celda.value)
  const resultado: Celda = { texto: '' }
  if (v instanceof Date) {
    const d = new Date(Math.round(v.getTime() / 60000) * 60000)
    const fecha = `${d.getUTCFullYear()}-${dosDigitos(d.getUTCMonth() + 1)}-${dosDigitos(d.getUTCDate())}`
    const hora = `${dosDigitos(d.getUTCHours())}:${dosDigitos(d.getUTCMinutes())}`
    if (d.getUTCFullYear() <= 1900) {
      resultado.hora = hora // solo hora (Excel la guarda como 30/12/1899 HH:MM)
      resultado.texto = hora
    } else {
      resultado.fecha = fecha
      resultado.hora = hora
      resultado.texto = fecha
    }
  } else if (typeof v === 'number' && /h{1,2}:mm/i.test(celda.numFmt ?? '') && v >= 0 && v < 1) {
    const total = Math.round(v * 24 * 60)
    resultado.hora = `${dosDigitos(Math.floor(total / 60) % 24)}:${dosDigitos(total % 60)}`
    resultado.texto = resultado.hora
  } else {
    resultado.texto = aTexto(v).trim()
    const m = resultado.texto.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/)
    if (m) resultado.hora = `${dosDigitos(Number(m[1]))}:${m[2]}`
  }
  const fondo = celda.fill?.type === 'pattern' ? celda.fill.fgColor?.argb : undefined
  if (fondo && /^[0-9A-F]{8}$/i.test(fondo) && fondo.slice(0, 2).toUpperCase() !== '00') {
    resultado.color = `#${fondo.slice(2).toLowerCase()}`
  }
  return resultado
}

function leerHoja(hoja: ExcelJS.Worksheet, encabezadoPrimeraColumna: string[]): Hoja {
  const cabecera: string[] = []
  let filaEncabezado = 0
  const mapa = new Map<number, string>()

  for (let r = 1; r <= hoja.rowCount && !filaEncabezado; r++) {
    const fila = hoja.getRow(r)
    const primera = normalizar(aTexto(valorPlano(fila.getCell(1).value)))
    if (encabezadoPrimeraColumna.includes(primera)) {
      filaEncabezado = r
      fila.eachCell({ includeEmpty: false }, (celda, col) => {
        const nombre = COLUMNAS[normalizar(aTexto(valorPlano(celda.value)))]
        if (nombre && ![...mapa.values()].includes(nombre)) mapa.set(col, nombre)
      })
    } else {
      fila.eachCell({ includeEmpty: false }, (celda) => {
        const t = aTexto(valorPlano(celda.value)).trim()
        if (t && !cabecera.includes(t)) cabecera.push(t) // las celdas combinadas repiten el texto
      })
    }
  }
  if (!filaEncabezado) throw new Error(`La hoja "${hoja.name}" no tiene una fila de encabezado que empiece con "Fecha".`)

  const filas: Fila[] = []
  for (let r = filaEncabezado + 1; r <= hoja.rowCount; r++) {
    const fila = hoja.getRow(r)
    const celdas: Record<string, Celda> = {}
    let alguna = false
    for (const [col, nombre] of mapa) {
      const c = leerCelda(fila.getCell(col))
      if (c.texto) alguna = true
      celdas[nombre] = c
    }
    if (alguna) filas.push({ numero: r, celdas })
  }
  return { nombre: hoja.name, cabecera, columnas: [...mapa.values()], filas }
}

function buscarHoja(libro: ExcelJS.Workbook, nombres: string[]): ExcelJS.Worksheet {
  const hoja = libro.worksheets.find((h) => nombres.includes(normalizar(h.name)))
  if (!hoja) throw new Error(`No encuentro la hoja "${nombres[0]}" en el Excel.`)
  return hoja
}

export async function leerLibro(libro: ExcelJS.Workbook): Promise<LecturaExcel> {
  return {
    itinerario: leerHoja(buscarHoja(libro, ['itinerario']), ['fecha']),
    resumen: leerHoja(buscarHoja(libro, ['resumen por dia', 'resumen']), ['fecha']),
    reservas: leerHoja(buscarHoja(libro, ['reservas pendientes', 'reservas']), ['fecha de uso', 'fecha']),
  }
}

export async function leerExcel(ruta: string): Promise<LecturaExcel> {
  const libro = new ExcelJS.Workbook()
  await libro.xlsx.readFile(ruta)
  return leerLibro(libro)
}
