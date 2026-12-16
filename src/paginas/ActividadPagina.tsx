import { Link, Navigate, useParams } from 'react-router-dom'
import type { Viaje } from '../lib/modelo'
import { lugarPorId, todasLasActividades } from '../lib/modelo'
import { comoLlegar } from '../lib/enlaces'
import { useHechas } from '../lib/usar'
import { ChipsEtiquetas, TramosOpcion } from '../componentes/Transporte'
import { Icono } from '../componentes/Iconos'
import { fechaLarga } from '../lib/hora'

export function ActividadPagina({ viaje }: { viaje: Viaje }) {
  const { id } = useParams()
  const [hechas, alternar] = useHechas()
  const a = todasLasActividades(viaje).find((x) => x.id === id)
  if (!a) return <Navigate to="/dias" replace />
  const t = a.traslado
  const desde = lugarPorId(viaje, t?.desde)
  const hasta = lugarPorId(viaje, t?.hasta)
  const lugar = lugarPorId(viaje, a.lugar)
  const principal = a.alternativaDe && todasLasActividades(viaje).find((x) => x.id === a.alternativaDe)

  return (
    <section className="pagina">
      <nav className="nav-dias">
        <Link to={`/dias/${a.fecha}`} style={{ paddingLeft: 0 }}>
          <Icono nombre="izquierda" tam={18} />
          {(({ semana, fecha }) => `${semana} ${fecha}`)(fechaLarga(a.fecha))}
        </Link>
      </nav>
      <p className="tenue">
        {a.fin !== a.inicio ? `De ${a.inicio} a ${a.fin}` : `A las ${a.inicio}`}. {a.tipoTexto}
      </p>
      <h1>{a.titulo}</h1>
      {principal && <p className="chico">Alternativa a <Link to={`/actividad/${principal.id}`}>{principal.titulo}</Link></p>}
      <ChipsEtiquetas etiquetas={a.etiquetas} />

      {t && (
        <div className="tarjeta">
          <h2>Cómo llegar</h2>
          {t.opciones.map((o, i) => (
            <div key={i} className="opcion">
              <h3>
                {t.opciones.length > 1 && `Opción ${String.fromCharCode(65 + i)}: `}
                {o.nombre}
                {o.recomendada && t.opciones.length > 1 && <span className="chip u-hecha">Recomendada</span>}
              </h3>
              <TramosOpcion viaje={viaje} opcion={o} desde={desde?.nombre} hasta={hasta?.nombre} />
              {o.nota && <p className="tenue chico">{o.nota}</p>}
            </div>
          ))}
          {!t.verificado && (
            <p className="aviso-verificar">Tramos tomados de tu Excel y todavía por verificar. Los tiempos son aproximados.</p>
          )}
          {hasta && (
            <div className="acciones">
              <a className="boton" href={comoLlegar({ texto: hasta.consulta }, { origen: desde && { texto: desde.consulta } })} target="_blank" rel="noopener noreferrer">
 <Icono nombre="pin" />
                Ver la ruta en Google Maps
              </a>
              <a className="boton contorno" href={comoLlegar({ texto: hasta.consulta })} target="_blank" rel="noopener noreferrer">
                Ruta desde donde estoy
              </a>
            </div>
          )}
        </div>
      )}

      {!t && lugar && (
        <div className="acciones">
          <a className="boton" href={comoLlegar({ texto: lugar.consulta })} target="_blank" rel="noopener noreferrer">
            <Icono nombre="pin" />
            Cómo llegar a {lugar.nombre}
          </a>
        </div>
      )}

      {a.comer && (
        <div className="tarjeta">
          <h2>Dónde comer</h2>
          <ul className="lista-limpia">
            {a.comer.map((c) => (
              <li key={c.nombre} className="fila-comer">
                <span>
                  <strong>{c.nombre}</strong>
                  {c.nota && <span className="tenue chico"> · {c.nota}</span>}
                </span>
                <a className="boton claro boton-chico" href={comoLlegar({ texto: c.consulta })} target="_blank" rel="noopener noreferrer">
                  Mapa
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="tarjeta">
        {a.transporte && a.transporte !== '—' && <p><strong>Transporte:</strong> {a.transporte}</p>}
        {a.detalle && <p>{a.detalle}</p>}
        {a.costo.texto && <p><strong>Costo:</strong> {a.costo.texto}{/aprox/i.test(a.costo.texto) ? '' : ' (aprox.)'}</p>}
        {a.notas && <p className="nota">{a.notas}</p>}
        {lugar?.nombreJa && <p className="tenue" lang="ja">{lugar.nombreJa}</p>}
      </div>

      <button type="button" className="boton contorno" aria-pressed={hechas.has(a.id)} onClick={() => alternar(a.id)}>
        <span className="boton-check" aria-hidden="true" style={{ width: 'auto', height: 'auto' }}>
          <span>{hechas.has(a.id) && <Icono nombre="check" tam={16} />}</span>
        </span>
        {hechas.has(a.id) ? 'Hecho. Tocar para desmarcar' : 'Marcar como hecho'}
      </button>
    </section>
  )
}
