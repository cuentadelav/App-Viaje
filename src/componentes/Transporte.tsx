import { Link } from 'react-router-dom'
import type { Actividad, Estacion, Etiqueta, Linea, Modo, OpcionTraslado, Tipo, Viaje } from '../lib/modelo'
import { estacionPorId, lineaPorId, lugarPorId } from '../lib/modelo'
import { colorDeCodigo, nombreModo, opcionRecomendada, recorrido, separarCodigo, tramoPrincipal } from '../lib/itinerario'
import { Icono, type NombreIcono } from './Iconos'

export const ICONO_TIPO: Record<Tipo, NombreIcono> = {
  Vuelo: 'avion',
  Trámite: 'tramite',
  Traslado: 'tren',
  Visita: 'visita',
  Comida: 'comida',
  Libre: 'cafe',
  Otro: 'punto',
}

export const ICONO_MODO: Record<Modo, NombreIcono> = {
  'a-pie': 'a-pie',
  metro: 'tren',
  tren: 'tren',
  shinkansen: 'tren',
  bus: 'bus',
  tranvia: 'tren',
  taxi: 'taxi',
  shuttle: 'bus',
  teleferico: 'teleferico',
  funicular: 'teleferico',
  barco: 'barco',
  avion: 'avion',
}

const TEXTO_ETIQUETA: Record<Etiqueta, string> = {
  efectivo: 'Solo efectivo',
  reservar: 'Reservar',
  entrada: 'Entrada',
  feriado: 'Feriado',
  'por-validar': 'Por confirmar',
  alternativa: 'Alternativa',
}

export function ChipsEtiquetas({ etiquetas }: { etiquetas: Etiqueta[] }) {
  const visibles = etiquetas.filter((e) => e !== 'alternativa')
  if (!visibles.length) return null
  return (
    <span className="fila-chips">
      {visibles.map((e) => (
        <span key={e} className={`chip etiqueta-${e}`}>{TEXTO_ETIQUETA[e]}</span>
      ))}
    </span>
  )
}

/** Texto claro u oscuro según el color de fondo. */
export function textoSobre(hex: string): string {
  const n = parseInt(hex.slice(1), 16)
  const lum = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255
  return lum > 0.6 ? 'var(--texto)' : '#ffffff'
}

export function ChipLinea({ linea }: { linea: Linea }) {
  const estilo = linea.color ? { background: linea.color, color: textoSobre(linea.color) } : undefined
  return (
    <span className={`chip-linea${linea.color ? '' : ' sin-color'}`} style={estilo} title={linea.nombreJa ? `${linea.operador}, ${linea.nombreJa}` : linea.operador}>
      {linea.codigo && <span className="chip-linea-codigo" style={linea.color ? { color: linea.color === '#FFD400' ? 'var(--texto)' : linea.color } : undefined}>{linea.codigo}</span>}
      {linea.nombre}
    </span>
  )
}

/** Círculo de numeración de estación, como en la señalética: letra arriba, número abajo. */
export function AnilloEstacion({ viaje, estacion, codigo, grande = false }: { viaje: Viaje; estacion: Estacion; codigo: string; grande?: boolean }) {
  const { letra, numero } = separarCodigo(codigo)
  const color = colorDeCodigo(viaje, estacion, codigo) ?? 'var(--tenue)'
  return (
    <span className={`anillo${grande ? ' grande' : ''}`} style={{ borderColor: color }} aria-label={`Estación ${codigo}`}>
      <span className="anillo-letra">{letra}</span>
      {numero && <span className="anillo-numero">{numero}</span>}
    </span>
  )
}

/** Cartel amarillo de salida, como los de las estaciones; con aviso si no está confirmada. */
export function CartelSalida({ estacion, salida }: { estacion?: Estacion; salida: string }) {
  const conocida = estacion?.salidas.find((s) => s.salida.toLowerCase() === salida.toLowerCase())
  return (
    <span className="cartel-salida">
      <span className="salida-amarilla">{salida}</span>
      {!conocida?.verificado && <span className="por-verificar">por verificar</span>}
    </span>
  )
}

/** Extremo de un tramo: enlace a la ficha si es una estación conocida. */
function NombreParada({ texto, estacion }: { texto: string; estacion?: Estacion }) {
  return estacion ? (
    <Link to={`/estacion/${estacion.id}`} className="parada-nombre">
      {texto}
    </Link>
  ) : (
    <span className="parada-nombre">{texto}</span>
  )
}

/** La opción de traslado dibujada como mapa de ruta: paradas unidas por tramos del color de su línea. */
export function TramosOpcion({ viaje, opcion, desde, hasta }: { viaje: Viaje; opcion: OpcionTraslado; desde?: string; hasta?: string }) {
  const pasos = recorrido(viaje, opcion, desde, hasta)
  return (
    <ol className="ruta">
      {pasos.map((p, i) => {
        if (p.tipo === 'parada') {
          const siguiente = pasos[i + 1]
          const riel = siguiente?.tipo === 'tramo' ? estiloRiel(siguiente.tramo.modo, siguiente.linea) : undefined
          return (
            <li key={i} className="ruta-parada">
              <span className="ruta-marca">
                {p.estacion && p.estacion.codigos.length ? (
                  <AnilloEstacion viaje={viaje} estacion={p.estacion} codigo={p.estacion.codigos[0]} />
                ) : (
                  <span className={`ruta-lugar${p.final ? ' final' : ''}`} />
                )}
                {riel && <span className={`ruta-riel ${riel.clase}`} style={riel.estilo} />}
              </span>
              <div className="ruta-texto">
                <p>
                  <NombreParada texto={p.texto} estacion={p.estacion} />
                  {p.estacion?.nombreJa && <span className="ja" lang="ja"> {p.estacion.nombreJa}</span>}
                  {p.estacion && p.estacion.codigos.length > 1 && <span className="tenue chico"> {p.estacion.codigos.join(' / ')}</span>}
                </p>
                {p.salida && (
                  <p className="fila-chips">
                    Sal por <CartelSalida estacion={p.estacion} salida={p.salida} />
                  </p>
                )}
              </div>
            </li>
          )
        }
        const t = p.tramo
        const riel = estiloRiel(t.modo, p.linea)
        return (
          <li key={i} className="ruta-tramo">
            <span className="ruta-marca">
              <span className={`ruta-riel ${riel.clase}`} style={riel.estilo} />
            </span>
            <div className="ruta-texto">
              <p className="fila-chips">
                {p.linea ? (
                  <ChipLinea linea={p.linea} />
                ) : (
                  <span className="modo">
                    <Icono nombre={ICONO_MODO[t.modo]} tam={18} /> {t.servicio ?? nombreModo(t.modo)}
                  </span>
                )}
                {t.tiempo && <span className="tenue">{t.tiempo}</span>}
              </p>
              {p.linea && t.servicio && <p className="chico">{t.servicio}</p>}
              {t.direccion && <p className="chico">Dirección: {t.direccion}</p>}
              {t.costo && <p className="chico">{t.costo} (aprox.)</p>}
              {t.nota && <p className="tenue chico">{t.nota}</p>}
            </div>
          </li>
        )
      })}
    </ol>
  )
}

function estiloRiel(modo: Modo, linea?: Linea): { clase: string; estilo?: React.CSSProperties } {
  if (modo === 'a-pie') return { clase: 'a-pie' }
  if (linea?.color) return { clase: 'linea', estilo: { background: linea.color } }
  return { clase: 'transporte' }
}

/**
 * El próximo traslado como letrero de andén (駅名標): estación de salida en grande,
 * franja del color de la línea y hasta dónde va.
 */
export function LetreroTraslado({ viaje, actividad }: { viaje: Viaje; actividad: Actividad }) {
  const o = opcionRecomendada(actividad.traslado!)
  const t = tramoPrincipal(o)
  const linea = lineaPorId(viaje, t.linea)
  const desde = estacionPorId(viaje, t.desde)
  const hasta = estacionPorId(viaje, t.hasta)
  const destino = lugarPorId(viaje, actividad.traslado!.hasta)
  const color = linea?.color
  const banda = color ? { background: color, color: textoSobre(color) } : undefined
  const pasos = o.tramos.map((x) => `${x === t && linea ? linea.nombre : nombreModo(x.modo).toLowerCase()}${x.tiempo ? ` ${x.tiempo}` : ''}`)
  return (
    <div className="letrero-cuerpo">
      <div className="letrero-estacion">
        <div className="letrero-fila">
          {desde && desde.codigos[0] && <AnilloEstacion viaje={viaje} estacion={desde} codigo={desde.codigos[0]} grande />}
          {desde?.nombreJa ? (
            <span className="letrero-ja" lang="ja">{desde.nombreJa}</span>
          ) : (
            <span className="letrero-ja">{desde?.nombre ?? t.desde ?? (destino ? `Hacia ${destino.nombre}` : actividad.titulo)}</span>
          )}
        </div>
        {desde?.nombreJa && <span className="letrero-romaji">{desde.nombre}</span>}
      </div>
      <div className={`letrero-banda${color ? '' : ' sin-color'}`} style={banda}>
        <span className="letrero-linea">
          {linea?.codigo && <span className="chip-linea-codigo" style={color ? { color: color === '#FFD400' ? 'var(--texto)' : color } : undefined}>{linea.codigo}</span>}
          {linea?.nombre ?? t.servicio ?? nombreModo(t.modo)}
        </span>
        {hasta || (t.hasta && t.modo !== 'a-pie') ? (
          <span>
            hasta {hasta?.nombre ?? t.hasta}
            {hasta?.codigos[0] ? ` ${hasta.codigos[0]}` : ''}
          </span>
        ) : (
          t.tiempo && <span>{t.tiempo}</span>
        )}
      </div>
      <p className="letrero-pasos">{capitalizar(pasos.join(', '))}.</p>
      {t.salida && (
        <p className="fila-chips">
          En {hasta?.nombre ?? t.hasta}, sal por <CartelSalida estacion={hasta} salida={t.salida} />
        </p>
      )}
    </div>
  )
}

function capitalizar(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1)
}
