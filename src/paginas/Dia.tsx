import { Link, Navigate, useParams } from 'react-router-dom'
import type { Actividad, Viaje } from '../lib/modelo'
import { estacionPorId, estanciaDeLaNoche, hotelPorId } from '../lib/modelo'
import { fechaCorta, fechaEn, fechaLarga, horaEn } from '../lib/hora'
import { alternativasDe, lineasDeOpcion, momentoDelDia, nombreModo, opcionRecomendada, principales, rielDe, tramoPrincipal } from '../lib/itinerario'
import { useAhora, useHechas } from '../lib/usar'
import { ChipLinea, ChipsEtiquetas, ICONO_MODO } from '../componentes/Transporte'
import { Icono } from '../componentes/Iconos'

export function Dia({ viaje }: { viaje: Viaje }) {
  const { fecha } = useParams()
  const ahora = useAhora()
  const [hechas, alternar] = useHechas()
  const i = viaje.dias.findIndex((d) => d.fecha === fecha)
  if (i < 0) return <Navigate to="/dias" replace />
  const dia = viaje.dias[i]
  const anterior = viaje.dias[i - 1]
  const siguienteDia = viaje.dias[i + 1]
  const esHoy = fechaEn(ahora) === dia.fecha
  const { actual, siguiente } = esHoy ? momentoDelDia(dia.actividades, horaEn(ahora)) : { actual: undefined, siguiente: undefined }
  const estancia = estanciaDeLaNoche(viaje, dia.fecha)
  const hotel = estancia && hotelPorId(viaje, estancia.hotel)
  const { semana, fecha: texto } = fechaLarga(dia.fecha)

  return (
    <section className="pagina">
      <section className="letrero letrero-dia" aria-label={`Día ${i + 1}`} style={{ marginTop: '0.4rem' }}>
        <div className="letrero-estacion">
          <span className="anillo" aria-hidden="true">
            <span className="anillo-letra">DÍA</span>
            <span className="anillo-numero">{i + 1}</span>
          </span>
          <h1>{semana} {texto}</h1>
          {dia.resumen && <p className="resumen">{dia.resumen}</p>}
        </div>
        <div className="franja" />
        <nav className="nav-dias" aria-label="Cambiar de día">
          {anterior ? (
            <Link to={`/dias/${anterior.fecha}`}>
              <Icono nombre="izquierda" tam={18} />
              {fechaCorta(anterior.fecha)}
            </Link>
          ) : (
            <Link to="/dias">Todos los días</Link>
          )}
          {siguienteDia ? (
            <Link to={`/dias/${siguienteDia.fecha}`}>
              {fechaCorta(siguienteDia.fecha)}
              <Icono nombre="derecha" tam={18} />
            </Link>
          ) : (
            <Link to="/dias">Todos los días</Link>
          )}
        </nav>
      </section>

      {hotel && (
        <p className="linea-noche">
          <Icono nombre="cama" />
          <span>Noche en <Link to="/hoteles">{hotel.nombre}</Link></span>
        </p>
      )}

      <ol className="linea-tiempo" aria-label="Plan del día">
        {principales(dia.actividades).map((a) => {
          const hecha = hechas.has(a.id)
          const riel = rielDe(viaje, a)
          const clases = ['momento', a.traslado ? 'traslado' : '', a === actual ? 'en-curso' : '', !actual && a === siguiente ? 'siguiente' : '', hecha ? 'hecha' : '']
          return (
            <li key={a.id} className={clases.filter(Boolean).join(' ')}>
              <span className="momento-hora">
                {a.inicio}
                {a.fin !== a.inicio && <span className="tenue">{a.fin}</span>}
              </span>
              <span className="momento-riel" aria-hidden="true">
                <span className="momento-nodo" />
                <span className={`riel ${riel.tipo}`} style={riel.tipo === 'linea' ? { background: riel.color } : undefined} />
              </span>
              <div className="momento-cuerpo">
                {a === actual && <span className="chip-ahora">Ahora</span>}
                {!actual && a === siguiente && <span className="chip-ahora">Lo siguiente</span>}
                <Link to={`/actividad/${a.id}`} className="momento-enlace">{a.titulo}</Link>
                <Detalle viaje={viaje} a={a} />
                <ChipsEtiquetas etiquetas={a.etiquetas} />
                {alternativasDe(dia.actividades, a.id).map((alt) => (
                  <p key={alt.id} className="momento-detalle">
                    O bien: <Link to={`/actividad/${alt.id}`}>{alt.titulo}</Link>
                  </p>
                ))}
              </div>
              <button
                type="button"
                className="boton-check"
                aria-pressed={hecha}
                aria-label={hecha ? `Desmarcar: ${a.titulo}` : `Marcar como hecho: ${a.titulo}`}
                onClick={() => alternar(a.id)}
              >
                <span>{hecha && <Icono nombre="check" tam={16} />}</span>
              </button>
            </li>
          )
        })}
      </ol>
      <p>
        <Link className="enlace-flecha" to="/comer">
          Dónde comer, día por día
          <Icono nombre="derecha" tam={18} />
        </Link>
      </p>
    </section>
  )
}

/** Una línea bajo el título: por dónde va el traslado, dónde comer o la zona. */
function Detalle({ viaje, a }: { viaje: Viaje; a: Actividad }) {
  if (a.traslado) {
    const o = opcionRecomendada(a.traslado)
    const lineas = lineasDeOpcion(viaje, o)
    const t = tramoPrincipal(o)
    const desde = estacionPorId(viaje, t.desde)
    const hasta = estacionPorId(viaje, t.hasta)
    const nombre = (e: typeof desde, x?: string) => (e ? `${e.nombre}${e.codigos[0] ? ` ${e.codigos[0]}` : ''}` : x)
    const tramo = [nombre(desde, t.desde), nombre(hasta, t.hasta)].filter(Boolean).join(' hasta ')
    return (
      <>
        {lineas.length > 0 && (
          <span className="fila-chips">
            {lineas.map((l) => <ChipLinea key={l.id} linea={l} />)}
          </span>
        )}
        <p className="momento-detalle">
          {!lineas.length && <Icono nombre={ICONO_MODO[t.modo]} tam={16} />}
          {!lineas.length && `${t.servicio ?? nombreModo(t.modo)}${t.tiempo ? `, ${t.tiempo}` : ''}${tramo ? '. ' : ''}`}
          {tramo}
          {lineas.length > 0 && t.tiempo ? `, ${t.tiempo}` : ''}
        </p>
      </>
    )
  }
  if (a.comer) return <p className="momento-detalle">{a.comer.map((c) => c.nombre).join(', ').replace(/, ([^,]*)$/, ' o $1')}</p>
  return a.zona ? <p className="momento-detalle tenue">{a.zona}</p> : null
}
