import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import type { Viaje } from '../lib/modelo'
import { estacionPorId, lineaPorId, todasLasActividades } from '../lib/modelo'
import { comoLlegar } from '../lib/enlaces'
import { AnilloEstacion, CartelSalida, ChipLinea } from '../componentes/Transporte'
import { Icono } from '../componentes/Iconos'
import { fechaCorta } from '../lib/hora'

export function EstacionPagina({ viaje }: { viaje: Viaje }) {
  const { id } = useParams()
  const volver = useNavigate()
  const e = estacionPorId(viaje, id)
  if (!e) return <Navigate to="/dias" replace />
  const usos = todasLasActividades(viaje).filter((a) =>
    a.traslado?.opciones.some((o) => o.tramos.some((t) => t.desde === e.id || t.hasta === e.id)),
  )
  return (
    <section className="pagina">
      <nav className="nav-dias">
        <button className="enlace-mas" onClick={() => volver(-1)} style={{ paddingLeft: 0 }}>
          <Icono nombre="izquierda" tam={18} />
          Volver
        </button>
      </nav>
      <div className="letrero-fila" style={{ marginTop: '0.5rem' }}>
        {e.codigos.map((c) => <AnilloEstacion key={c} viaje={viaje} estacion={e} codigo={c} grande />)}
        <div>
          {e.nombreJa && <p className="letrero-ja" lang="ja" style={{ fontSize: '2rem', margin: 0 }}>{e.nombreJa}</p>}
          <h1 style={{ margin: 0 }}>{e.nombre}</h1>
        </div>
      </div>
      <p className="fila-chips">
        {e.lineas.map((l) => {
          const linea = lineaPorId(viaje, l)
          return linea ? <ChipLinea key={l} linea={linea} /> : null
        })}
      </p>

      <div className="tarjeta">
        <h2>Salidas</h2>
        {e.salidas.length === 0 && <p className="tenue">Todavía no hay salidas cargadas para esta estación.</p>}
        <ul className="lista-limpia">
          {e.salidas.map((s) => (
            <li key={s.salida}>
              <p className="fila-chips">
                <CartelSalida estacion={e} salida={s.salida} />
                <span>hacia {s.hacia}</span>
              </p>
              {s.nota && <p className="tenue chico">{s.nota}</p>}
            </li>
          ))}
        </ul>
        {e.nota && <p className="tenue chico">{e.nota}</p>}
      </div>

      {usos.length > 0 && (
        <div className="tarjeta">
          <h2>La usas en</h2>
          <ul className="lista-limpia">
            {usos.map((a) => (
              <li key={a.id}>
                <Link to={`/actividad/${a.id}`}>{fechaCorta(a.fecha)}, {a.inicio}: {a.titulo}</Link>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="acciones">
        <a className="boton claro" href={comoLlegar({ texto: `${e.nombre} Station` })} target="_blank" rel="noopener noreferrer">
          <Icono nombre="pin" />
          Cómo llegar a la estación
        </a>
      </div>
    </section>
  )
}
