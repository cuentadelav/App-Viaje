// Arma viaje.json a partir de la lectura del Excel y produce el reporte de validación.
import { SIN_ENRIQUECIMIENTO, type Enriquecimiento } from './enriquecer'
import {
  Viaje,
  VERSION_DATOS,
  type Actividad,
  type Dia,
  type Reserva,
} from '../../src/lib/modelo'
import type { Fila, LecturaExcel } from './excel'
import {
  esAlternativa,
  interpretarCosto,
  interpretarEstado,
  interpretarEtiquetas,
  interpretarTipos,
  minutos,
  sugerirIdActividad,
  sugerirIdReserva,
} from './interpretar'

export interface Reporte {
  errores: string[]
  avisos: string[]
  /** Filas sin ID con el ID sugerido (para escribirlo en el Excel). */
  idsSugeridos: { hoja: string; fila: number; id: string }[]
  /** Datos que el propio Excel marca como supuestos o por confirmar. */
  porValidar: string[]
  /** Lo que todavía no tiene enriquecimiento (traslados sin tramos, salidas por verificar…). */
  faltantes: string[]
  resumen: {
    dias: number
    actividades: number
    alternativas: number
    traslados: number
    comidas: number
    reservas: number
    reservasPorEstado: Record<string, number>
  }
}

export interface Opciones {
  titulo: string
  /** Fecha de hoy (AAAA-MM-DD, hora de Japón) para avisar de reservas vencidas. */
  hoy: string
  generado?: string
  /** Complementos de datos/*.yaml (hoteles, estancias, enlaces de reserva). */
  extra?: Enriquecimiento
}

const t = (f: Fila, col: string) => f.celdas[col]?.texto ?? ''
const donde = (hoja: string, f: Fila) => `${hoja}, fila ${f.numero}`

export function construirViaje(lectura: LecturaExcel, opciones: Opciones): { viaje?: Viaje; reporte: Reporte } {
  const errores: string[] = []
  const avisos: string[] = []
  const idsSugeridos: Reporte['idsSugeridos'] = []
  const porValidar: string[] = []
  const faltantes: string[] = []

  // ---- Itinerario ----
  const { itinerario, resumen, reservas: hojaReservas } = lectura
  for (const col of ['fecha', 'inicio', 'fin', 'actividad', 'tipo']) {
    if (!itinerario.columnas.includes(col)) errores.push(`Itinerario: falta la columna "${col}".`)
  }
  if (!itinerario.columnas.includes('id')) {
    avisos.push('Itinerario: no hay columna "ID". Se usan IDs provisionales (los YAML de datos/ necesitan IDs fijos).')
  }

  const idsUsados = new Set(itinerario.filas.map((f) => t(f, 'id')).filter(Boolean))
  const vistos = new Map<string, number>()
  const actividades: Actividad[] = []
  let ultimaNoAlternativa: Actividad | undefined

  for (const f of itinerario.filas) {
    const fecha = f.celdas.fecha?.fecha
    if (!fecha) {
      // Filas de leyenda o notas al final de la hoja: se ignoran si no tienen hora ni actividad.
      if (t(f, 'actividad') || f.celdas.inicio?.hora) errores.push(`${donde('Itinerario', f)}: la fecha no es válida ("${t(f, 'fecha')}").`)
      continue
    }
    const inicio = f.celdas.inicio?.hora
    const fin = f.celdas.fin?.hora
    const titulo = t(f, 'actividad')
    if (!inicio || !fin) errores.push(`${donde('Itinerario', f)}: falta la hora de inicio o de fin.`)
    if (!titulo) errores.push(`${donde('Itinerario', f)}: falta el nombre de la actividad.`)
    if (!inicio || !fin || !titulo) continue

    let id = t(f, 'id')
    if (!id) {
      id = sugerirIdActividad(fecha, idsUsados)
      idsUsados.add(id)
      idsSugeridos.push({ hoja: 'Itinerario', fila: f.numero, id })
    }
    if (vistos.has(id)) errores.push(`${donde('Itinerario', f)}: el ID ${id} está repetido (también en la fila ${vistos.get(id)}).`)
    vistos.set(id, f.numero)

    const costoTexto = t(f, 'costo')
    const notas = t(f, 'notas')
    const detalle = t(f, 'detalle')
    const actividad: Actividad = {
      id,
      fecha,
      inicio,
      fin,
      ciudad: t(f, 'ciudad'),
      zona: t(f, 'zona'),
      titulo,
      tipoTexto: t(f, 'tipo'),
      tipos: interpretarTipos(t(f, 'tipo')),
      transporte: t(f, 'transporte'),
      detalle,
      costo: interpretarCosto(costoTexto),
      notas,
      etiquetas: interpretarEtiquetas({ titulo, costo: costoTexto, notas, detalle }),
    }
    if (esAlternativa(titulo)) {
      if (ultimaNoAlternativa && ultimaNoAlternativa.fecha === fecha) actividad.alternativaDe = ultimaNoAlternativa.id
      else avisos.push(`${donde('Itinerario', f)}: "${titulo}" parece una alternativa, pero no hay una actividad anterior ese día.`)
    } else {
      ultimaNoAlternativa = actividad
    }
    if (minutos(fin) < minutos(inicio)) avisos.push(`${donde('Itinerario', f)}: termina (${fin}) antes de empezar (${inicio}).`)
    if (actividad.etiquetas.includes('por-validar')) porValidar.push(`${fecha} ${inicio} · ${titulo}: ${notas || detalle}`)
    actividades.push(actividad)
  }

  // Solapamientos entre actividades consecutivas (las alternativas no cuentan).
  const principales = actividades.filter((a) => !a.alternativaDe)
  for (let i = 1; i < principales.length; i++) {
    const [a, b] = [principales[i - 1], principales[i]]
    if (a.fecha === b.fecha && minutos(b.inicio) < minutos(a.fin)) {
      avisos.push(`${a.fecha}: "${b.titulo}" (${b.inicio}) empieza antes de que termine "${a.titulo}" (${a.fin}).`)
    }
  }

  // ---- Resumen por día ----
  const diasResumen = new Map<string, Fila>()
  for (const f of resumen.filas) {
    const fecha = f.celdas.fecha?.fecha
    if (!fecha) continue
    if (diasResumen.has(fecha)) errores.push(`${donde('Resumen por día', f)}: el día ${fecha} está repetido.`)
    diasResumen.set(fecha, f)
  }

  const fechas = [...new Set(actividades.map((a) => a.fecha))].sort()
  for (const fecha of diasResumen.keys()) {
    if (!fechas.includes(fecha)) avisos.push(`Resumen por día: el día ${fecha} no tiene actividades en el Itinerario.`)
  }

  const colorDelDia = new Map<string, string>()
  for (const f of itinerario.filas) {
    const fecha = f.celdas.fecha?.fecha
    const color = f.celdas.fecha?.color
    if (fecha && color && !colorDelDia.has(fecha)) colorDelDia.set(fecha, color)
  }

  const dias: Dia[] = fechas.map((fecha) => {
    const fr = diasResumen.get(fecha)
    if (!fr) avisos.push(`Itinerario: el día ${fecha} no está en "Resumen por día".`)
    const primera = itinerario.filas.find((f) => f.celdas.fecha?.fecha === fecha)
    const dia: Dia = {
      fecha,
      diaSemana: (fr && t(fr, 'dia')) || (primera ? t(primera, 'dia') : ''),
      base: (fr && t(fr, 'base')) || (primera ? t(primera, 'ciudad') : ''),
      resumen: fr ? t(fr, 'resumen') : '',
      actividades: actividades.filter((a) => a.fecha === fecha),
    }
    const color = colorDelDia.get(fecha)
    if (color) dia.color = color
    return dia
  })

  // ---- Reservas ----
  if (!hojaReservas.columnas.includes('id')) {
    avisos.push('Reservas pendientes: no hay columna "ID". Se usan IDs provisionales.')
  }
  const idsReserva = new Set(hojaReservas.filas.map((f) => t(f, 'id')).filter(Boolean))
  const vistosReserva = new Map<string, number>()
  const reservas: Reserva[] = []
  for (const f of hojaReservas.filas) {
    const fechaUso = f.celdas.fecha?.fecha
    const que = t(f, 'que')
    if (!fechaUso || !que) {
      errores.push(`${donde('Reservas pendientes', f)}: falta la fecha de uso o qué reservar.`)
      continue
    }
    let id = t(f, 'id')
    if (!id) {
      id = sugerirIdReserva(idsReserva)
      idsReserva.add(id)
      idsSugeridos.push({ hoja: 'Reservas pendientes', fila: f.numero, id })
    }
    if (vistosReserva.has(id)) errores.push(`${donde('Reservas pendientes', f)}: el ID ${id} está repetido.`)
    vistosReserva.set(id, f.numero)

    const fechaLimite = f.celdas.fechaLimite?.fecha
    const estadoTexto = t(f, 'estado')
    const reserva: Reserva = {
      id,
      fechaUso,
      que,
      costo: interpretarCosto(t(f, 'costo')),
      donde: t(f, 'donde'),
      estadoTexto,
      estado: interpretarEstado(estadoTexto),
      notaFecha: t(f, 'notaFecha'),
    }
    if (fechaLimite) reserva.fechaLimite = fechaLimite
    else if (t(f, 'fechaLimite')) avisos.push(`${donde('Reservas pendientes', f)}: la fecha límite no es una fecha ("${t(f, 'fechaLimite')}").`)

    if (fechaLimite && fechaLimite > fechaUso) avisos.push(`${donde('Reservas pendientes', f)}: la fecha límite (${fechaLimite}) es posterior a la fecha de uso (${fechaUso}).`)
    if (fechaLimite && fechaLimite < opciones.hoy && reserva.estado !== 'confirmado') {
      avisos.push(`Reserva ${id} "${que}": la fecha límite (${fechaLimite}) ya pasó y no está confirmada.`)
    }
    if (reserva.estado === 'otro') avisos.push(`Reserva ${id}: estado no reconocido "${estadoTexto}".`)
    reservas.push(reserva)
  }
  // ---- Complementos (datos/*.yaml) ----
  const extra = opciones.extra ?? SIN_ENRIQUECIMIENTO
  for (const [id, c] of Object.entries(extra.reservas)) {
    const r = reservas.find((x) => x.id === id)
    if (!r) {
      avisos.push(`reservas.yaml: la reserva ${id} no existe en el Excel.`)
      continue
    }
    if (c.enlace) r.enlace = c.enlace
    if (c.apertura) r.apertura = c.apertura
    if (c.enlace && !c.enlace.verificado) porValidar.push(`Reserva ${id}: enlace sin comprobar (${c.enlace.url}).`)
  }
  const idsHotel = new Set<string>()
  for (const h of extra.hoteles) {
    if (idsHotel.has(h.id)) errores.push(`hoteles.yaml: el hotel ${h.id} está repetido.`)
    idsHotel.add(h.id)
    if (!h.verificado) porValidar.push(`Hotel ${h.nombre}: datos sin confirmar en la web oficial.`)
  }
  const estancias = [...extra.estancias].sort((a, b) => a.desde.localeCompare(b.desde))
  estancias.forEach((e, i) => {
    if (!idsHotel.has(e.hotel)) errores.push(`hoteles.yaml: la estancia ${e.desde} usa un hotel desconocido (${e.hotel}).`)
    if (e.hasta <= e.desde) errores.push(`hoteles.yaml: la estancia ${e.desde}–${e.hasta} termina antes de empezar.`)
    if (e.reserva && !reservas.some((r) => r.id === e.reserva)) avisos.push(`hoteles.yaml: la estancia ${e.desde} cita la reserva ${e.reserva}, que no existe.`)
    const sig = estancias[i + 1]
    if (sig && sig.desde < e.hasta) errores.push(`hoteles.yaml: las estancias ${e.desde} y ${sig.desde} se superponen.`)
  })
  if (estancias.length && dias.length) {
    // Toda noche del viaje (salvo la del último día) debería tener hotel.
    for (const d of dias.slice(0, -1)) {
      if (!estancias.some((e) => e.desde <= d.fecha && d.fecha < e.hasta)) avisos.push(`Noche del ${d.fecha}: sin hotel en hoteles.yaml.`)
    }
  }

  // Líneas, estaciones, lugares, traslados y comidas.
  const idsLinea = new Set(extra.lineas.map((l) => l.id))
  const idsEstacion = new Set(extra.estaciones.map((e) => e.id))
  const idsLugar = new Set(extra.lugares.map((l) => l.id))
  const porId = new Map(dias.flatMap((d) => d.actividades).map((a) => [a.id, a]))
  for (const e of extra.estaciones) {
    for (const l of e.lineas) if (!idsLinea.has(l)) errores.push(`estaciones.yaml: ${e.id} usa una línea desconocida (${l}).`)
  }
  const salidasPorVerificar = extra.estaciones.flatMap((e) => e.salidas.filter((x) => !x.verificado).map(() => e.nombre))
  if (salidasPorVerificar.length) {
    faltantes.push(`Salidas por verificar: ${salidasPorVerificar.length} (${[...new Set(salidasPorVerificar)].join(', ')}).`)
  }
  for (const l of extra.lugares) {
    for (const id of l.actividades) {
      const a = porId.get(id)
      if (!a) avisos.push(`lugares.yaml: ${l.id} cita la actividad ${id}, que no existe.`)
      else a.lugar = l.id
    }
  }
  for (const [id, t] of Object.entries(extra.traslados)) {
    const a = porId.get(id)
    if (!a) {
      avisos.push(`traslados.yaml: la actividad ${id} no existe en el Excel.`)
      continue
    }
    for (const lugar of [t.desde, t.hasta]) {
      if (lugar && !idsLugar.has(lugar)) errores.push(`traslados.yaml ${id}: lugar desconocido (${lugar}).`)
    }
    for (const o of t.opciones) {
      for (const tr of o.tramos) {
        if (tr.linea && !idsLinea.has(tr.linea)) errores.push(`traslados.yaml ${id}: línea desconocida (${tr.linea}).`)
        for (const est of [tr.desde, tr.hasta]) {
          // Un ID de estación va en minúsculas y con guiones; si lo parece y no existe, es un error de tipeo.
          if (est && /^[a-z0-9-]+$/.test(est) && !idsEstacion.has(est)) errores.push(`traslados.yaml ${id}: estación desconocida (${est}).`)
        }
      }
    }
    a.traslado = t
  }
  for (const [id, opciones] of Object.entries(extra.comer)) {
    const a = porId.get(id)
    if (!a) avisos.push(`comer.yaml: la actividad ${id} no existe en el Excel.`)
    else a.comer = opciones
  }
  for (const a of porId.values()) {
    if (a.tipos.includes('Traslado') && !a.traslado) faltantes.push(`Traslado sin tramos: ${a.id} ${a.titulo}.`)
  }
  const sinVerificar = Object.values(extra.traslados).filter((t) => !t.verificado).length
  if (sinVerificar) faltantes.push(`Traslados con tramos sin confirmar en fuentes oficiales: ${sinVerificar}.`)

  reservas.sort((a, b) => (a.fechaLimite ?? '9999').localeCompare(b.fechaLimite ?? '9999') || a.id.localeCompare(b.id))

  // ---- Armar y validar ----
  const reporte: Reporte = {
    errores,
    avisos,
    idsSugeridos,
    porValidar,
    faltantes,
    resumen: {
      dias: dias.length,
      actividades: actividades.length,
      alternativas: actividades.filter((a) => a.alternativaDe).length,
      traslados: actividades.filter((a) => a.tipos.includes('Traslado')).length,
      comidas: actividades.filter((a) => a.tipos.includes('Comida')).length,
      reservas: reservas.length,
      reservasPorEstado: reservas.reduce<Record<string, number>>((acc, r) => {
        acc[r.estado] = (acc[r.estado] ?? 0) + 1
        return acc
      }, {}),
    },
  }
  if (!dias.length) errores.push('El Itinerario no tiene ninguna actividad válida.')
  if (errores.length) return { reporte }

  const candidato = {
    version: VERSION_DATOS,
    generado: opciones.generado ?? new Date().toISOString(),
    titulo: opciones.titulo,
    inicio: dias[0].fecha,
    fin: dias[dias.length - 1].fecha,
    notasGenerales: itinerario.cabecera,
    dias,
    reservas,
    hoteles: extra.hoteles,
    estancias,
    lineas: extra.lineas,
    estaciones: extra.estaciones,
    lugares: extra.lugares.map(({ actividades: _, ...l }) => l),
  }
  const validado = Viaje.safeParse(candidato)
  if (!validado.success) {
    for (const p of validado.error.issues) errores.push(`Modelo: ${p.path.join('.')}: ${p.message}`)
    return { reporte }
  }
  return { viaje: validado.data, reporte }
}

/** Reporte en Markdown (se guarda en datos/generado/, que es privado). */
export function reporteMarkdown(r: Reporte): string {
  const lista = (xs: string[], vacio: string) => (xs.length ? xs.map((x) => `- ${x}`).join('\n') : `_${vacio}_`)
  const s = r.resumen
  return [
    '# Reporte de datos del viaje',
    '',
    `Días: **${s.dias}** · Actividades: **${s.actividades}** (de ellas ${s.alternativas} alternativas, ${s.traslados} traslados, ${s.comidas} comidas) · Reservas: **${s.reservas}** (${Object.entries(s.reservasPorEstado).map(([k, v]) => `${k}: ${v}`).join(', ')})`,
    '',
    `## Errores (${r.errores.length})`,
    lista(r.errores, 'Sin errores.'),
    '',
    `## Avisos (${r.avisos.length})`,
    lista(r.avisos, 'Sin avisos.'),
    '',
    `## IDs que faltan en el Excel (${r.idsSugeridos.length})`,
    r.idsSugeridos.length
      ? r.idsSugeridos.map((x) => `- ${x.hoja}, fila ${x.fila}: **${x.id}**`).join('\n')
      : '_Todas las filas tienen ID._',
    '',
    `## Por validar (el Excel lo marca como supuesto o por confirmar) (${r.porValidar.length})`,
    lista(r.porValidar, 'Nada pendiente.'),
    '',
    `## Falta completar (${r.faltantes.length})`,
    lista(r.faltantes, 'Todo completo.'),
    '',
  ].join('\n')
}
