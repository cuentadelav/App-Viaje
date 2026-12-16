// Lee un Excel de PRUEBA generado en memoria (datos inventados) y arma el viaje.
import ExcelJS from 'exceljs'
import { describe, expect, it } from 'vitest'
import { construirViaje } from '../scripts/lib/construir'
import { SIN_ENRIQUECIMIENTO } from '../scripts/lib/enriquecer'
import { leerLibro } from '../scripts/lib/excel'
import { Viaje } from '../src/lib/modelo'

const d = (s: string) => new Date(`${s}T00:00:00Z`)
const h = (hhmm: string) => new Date(`1899-12-30T${hhmm}:00Z`)

function libroDePrueba(opciones: { conIds?: boolean } = {}) {
  const libro = new ExcelJS.Workbook()
  const it = libro.addWorksheet('Itinerario')
  it.addRow(['Viaje de prueba a un lugar inventado'])
  const encabezado = ['Fecha', 'Día', 'Ciudad / base', 'Zona', 'Hora inicio', 'Hora fin', 'Duración', 'Actividad', 'Tipo',
    'Medio de transporte', 'Detalle del traslado', 'Costo aprox.', 'Notas / reservas', 'Qué cambia vs. pestaña Itinerario']
  if (opciones.conIds) encabezado.push('ID')
  it.addRow(encabezado)
  const filas: unknown[][] = [
    [d('2030-05-07'), 'Martes', 'Villa', 'Centro', h('09:00'), h('10:00'), null, 'Museo de cerámica', 'Visita', 'A pie', '', 'Entrada museo', 'Comprar entradas online', 'x'],
    [d('2030-05-07'), 'Martes', 'Villa', 'Centro', h('10:00'), h('10:30'), null, 'Ir al puerto', 'Traslado', 'Bus', 'Línea 3', '¥230 / ~¥1,500', 'No hace falta reserva', 'x'],
    [d('2030-05-07'), 'Martes', 'Villa', 'Centro', h('10:00'), h('10:20'), null, 'Alternativa en taxi', 'Traslado', 'Taxi', '', '~¥1,500', '', 'x'],
    [d('2030-05-08'), 'Miércoles', 'Villa', 'Puerto', h('12:00'), h('13:00'), null, 'Almuerzo', 'Comida', 'A pie', '', '¥1,000–¥2,000', 'Solo efectivo', 'x'],
  ]
  filas.forEach((f, i) => {
    const fila = it.addRow(opciones.conIds ? [...f, ['0507-01', '0507-02', '0507-03', '0508-01'][i]] : f)
    fila.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: i < 3 ? 'FFDCEBFA' : 'FFFFF2CC' } }
  })
  it.addRow(['Leyenda: texto final sin fecha'])

  const rs = libro.addWorksheet('Resumen por día')
  rs.addRow(['Fecha', 'Día', 'Base', 'Plan del día'])
  rs.addRow([d('2030-05-07'), 'Martes', 'Villa', 'Museo y puerto'])
  rs.addRow([d('2030-05-08'), 'Miércoles', 'Villa', 'Almuerzo'])

  const rv = libro.addWorksheet('Reservas pendientes')
  rv.addRow(['Fecha de uso', 'Qué reservar', 'Costo aprox.', 'Cuándo / dónde', 'Estado', 'Fecha límite para reservar', 'Nota sobre la fecha'])
  rv.addRow([d('2030-05-07'), 'Entradas museo', '¥800 por persona', 'Web', 'Pendiente', d('2030-04-30'), 'Una semana antes'])
  rv.addRow([d('2030-05-08'), 'Hotel', '~US$100', 'Web', 'Confirmado', d('2030-01-01'), ''])
  return libro
}

describe('lectura del Excel y armado del viaje', () => {
  it('arma días, actividades, alternativas y reservas', async () => {
    const { viaje, reporte } = construirViaje(await leerLibro(libroDePrueba()), { titulo: 'Prueba', hoy: '2030-01-15' })
    expect(reporte.errores).toEqual([])
    expect(viaje).toBeDefined()
    expect(Viaje.safeParse(viaje).success).toBe(true)
    expect(viaje!.dias.map((x) => x.fecha)).toEqual(['2030-05-07', '2030-05-08'])
    expect(viaje!.dias[0]).toMatchObject({ resumen: 'Museo y puerto', color: '#dcebfa', base: 'Villa' })
    const [museo, puerto, taxi] = viaje!.dias[0].actividades
    expect(museo).toMatchObject({ id: '0507-01', inicio: '09:00', fin: '10:00', tipos: ['Visita'] })
    expect(museo.etiquetas).toEqual(expect.arrayContaining(['entrada']))
    expect(puerto.etiquetas).not.toContain('reservar')
    expect(taxi.alternativaDe).toBe(puerto.id)
    expect(viaje!.dias[1].actividades[0].etiquetas).toContain('efectivo')
    expect(viaje!.notasGenerales).toEqual(['Viaje de prueba a un lugar inventado'])
    // Reservas ordenadas por fecha límite
    expect(viaje!.reservas.map((r) => r.que)).toEqual(['Hotel', 'Entradas museo'])
    expect(viaje!.reservas[1]).toMatchObject({ id: 'R01', estado: 'pendiente', fechaLimite: '2030-04-30' })
  })

  it('sin columna ID sugiere IDs y avisa; con IDs no', async () => {
    const sin = construirViaje(await leerLibro(libroDePrueba()), { titulo: 'P', hoy: '2030-01-15' }).reporte
    expect(sin.idsSugeridos.map((x) => x.id)).toEqual(['0507-01', '0507-02', '0507-03', '0508-01', 'R01', 'R02'])
    expect(sin.avisos.some((a) => a.includes('no hay columna "ID"'))).toBe(true)
    const con = construirViaje(await leerLibro(libroDePrueba({ conIds: true })), { titulo: 'P', hoy: '2030-01-15' }).reporte
    expect(con.idsSugeridos.filter((x) => x.hoja === 'Itinerario')).toEqual([])
  })

  it('detecta IDs repetidos, solapamientos y reservas vencidas', async () => {
    const libro = libroDePrueba({ conIds: true })
    const it = libro.getWorksheet('Itinerario')!
    it.getRow(4).getCell(15).value = '0507-01' // repetido
    it.getRow(4).getCell(5).value = h('09:30') // empieza antes de que termine el museo
    const { reporte, viaje } = construirViaje(await leerLibro(libro), { titulo: 'P', hoy: '2030-05-01' })
    expect(viaje).toBeUndefined()
    expect(reporte.errores.some((e) => e.includes('repetido'))).toBe(true)
    expect(reporte.avisos.some((a) => a.includes('empieza antes'))).toBe(true)
    expect(reporte.avisos.some((a) => a.includes('ya pasó'))).toBe(true)
  })
})

describe('complementos de datos/*.yaml (hoteles, estancias, enlaces)', () => {
  const hotel = { id: 'posada', nombre: 'Posada Inventada', verificado: false, accesos: [], servicios: [] }

  it('agrega enlaces, apertura, hoteles y estancias; avisa lo que no cuadra', async () => {
    const { viaje, reporte } = construirViaje(await leerLibro(libroDePrueba()), {
      titulo: 'P',
      hoy: '2030-01-15',
      extra: {
        ...SIN_ENRIQUECIMIENTO,
        hoteles: [hotel],
        estancias: [{ hotel: 'posada', desde: '2030-05-07', hasta: '2030-05-08', reserva: 'R02' }],
        reservas: {
          R01: { enlace: { url: 'https://museo.example/entradas', verificado: false }, apertura: '2030-04-01T10:00' },
          R99: { enlace: { url: 'https://otro.example', verificado: true } },
        },
      },
    })
    expect(reporte.errores).toEqual([])
    expect(reporte.avisos).toContain('reservas.yaml: la reserva R99 no existe en el Excel.')
    expect(reporte.avisos.filter((a) => a.startsWith('Noche'))).toEqual([])
    expect(reporte.porValidar).toEqual(
      expect.arrayContaining([expect.stringContaining('R01: enlace sin comprobar'), expect.stringContaining('Posada Inventada')]),
    )
    const museo = viaje!.reservas.find((r) => r.id === 'R01')!
    expect(museo).toMatchObject({ apertura: '2030-04-01T10:00', enlace: { verificado: false } })
    expect(viaje!.hoteles).toHaveLength(1)
    expect(viaje!.estancias).toEqual([{ hotel: 'posada', desde: '2030-05-07', hasta: '2030-05-08', reserva: 'R02' }])
  })

  it('error si una estancia usa un hotel desconocido o se superpone', async () => {
    const { viaje, reporte } = construirViaje(await leerLibro(libroDePrueba()), {
      titulo: 'P',
      hoy: '2030-01-15',
      extra: {
        ...SIN_ENRIQUECIMIENTO,
        hoteles: [hotel],
        estancias: [
          { hotel: 'posada', desde: '2030-05-06', hasta: '2030-05-08' },
          { hotel: 'otro', desde: '2030-05-07', hasta: '2030-05-09' },
        ],
        reservas: {},
      },
    })
    expect(viaje).toBeUndefined()
    expect(reporte.errores).toEqual(
      expect.arrayContaining([expect.stringContaining('hotel desconocido (otro)'), expect.stringContaining('se superponen')]),
    )
  })

  it('avisa noches sin hotel', async () => {
    const { reporte } = construirViaje(await leerLibro(libroDePrueba()), {
      titulo: 'P',
      hoy: '2030-01-15',
      extra: { ...SIN_ENRIQUECIMIENTO, hoteles: [hotel], estancias: [{ hotel: 'posada', desde: '2030-05-08', hasta: '2030-05-09' }], reservas: {} },
    })
    expect(reporte.avisos).toContain('Noche del 2030-05-07: sin hotel en hoteles.yaml.')
  })
})

describe('traslados, estaciones, lugares y comidas', () => {
  const base = {
    ...SIN_ENRIQUECIMIENTO,
    lineas: [{ id: 'roja', nombre: 'Línea Roja', operador: 'Metro Villa', modo: 'metro' as const }],
    estaciones: [{ id: 'centro', nombre: 'Centro', codigos: [], lineas: ['roja'], salidas: [{ salida: 'A1', hacia: 'Museo', verificado: false }] }],
    lugares: [
      { id: 'museo', nombre: 'Museo', consulta: 'Museo Villa', actividades: ['0507-01'] },
      { id: 'puerto', nombre: 'Puerto', consulta: 'Puerto Villa', actividades: [] },
    ],
  }
  const traslado = (linea: string, estacion: string) => ({
    desde: 'museo',
    hasta: 'puerto',
    verificado: false,
    opciones: [{ nombre: 'Bus', recomendada: true, tramos: [{ modo: 'metro' as const, linea, desde: estacion }] }],
  })

  it('une tramos, lugar y comidas a las actividades y reporta lo que falta', async () => {
    const { viaje, reporte } = construirViaje(await leerLibro(libroDePrueba({ conIds: true })), {
      titulo: 'P',
      hoy: '2030-01-15',
      extra: {
        ...base,
        traslados: { '0507-02': traslado('roja', 'centro') },
        comer: { '0508-01': [{ nombre: 'Fonda', consulta: 'Fonda Villa' }] },
      },
    })
    expect(reporte.errores).toEqual([])
    const acts = viaje!.dias.flatMap((d) => d.actividades)
    expect(acts.find((a) => a.id === '0507-01')!.lugar).toBe('museo')
    expect(acts.find((a) => a.id === '0507-02')!.traslado!.opciones[0].tramos[0].linea).toBe('roja')
    expect(acts.find((a) => a.id === '0508-01')!.comer).toHaveLength(1)
    expect(viaje!.lugares[0]).not.toHaveProperty('actividades')
    // El taxi alternativo (0507-03) es un traslado sin tramos.
    expect(reporte.faltantes).toEqual(
      expect.arrayContaining([expect.stringContaining('0507-03'), expect.stringContaining('Salidas por verificar: 1')]),
    )
  })

  it('error si un tramo usa una línea o estación desconocida', async () => {
    const { viaje, reporte } = construirViaje(await leerLibro(libroDePrueba({ conIds: true })), {
      titulo: 'P',
      hoy: '2030-01-15',
      extra: { ...base, traslados: { '0507-02': traslado('verde', 'sur') } },
    })
    expect(viaje).toBeUndefined()
    expect(reporte.errores).toEqual(
      expect.arrayContaining([expect.stringContaining('línea desconocida (verde)'), expect.stringContaining('estación desconocida (sur)')]),
    )
  })
})
