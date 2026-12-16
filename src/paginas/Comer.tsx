import { Link } from 'react-router-dom'
import type { Viaje } from '../lib/modelo'
import { fechaCorta } from '../lib/hora'
import { comoLlegar } from '../lib/enlaces'
import { ChipsEtiquetas } from '../componentes/Transporte'

export function Comer({ viaje }: { viaje: Viaje }) {
  return (
    <section className="pagina">
      <nav className="nav-dias"><Link to="/dias">‹ Itinerario</Link></nav>
      <h1>Dónde comer</h1>
      {viaje.dias.map((d) => {
        const comidas = d.actividades.filter((a) => a.tipos.includes('Comida'))
        if (!comidas.length) return null
        return (
          <div key={d.fecha} className="tarjeta">
            <h2>{fechaCorta(d.fecha)}</h2>
            {comidas.map((a) => (
              <div key={a.id} className="comida">
                <p>
                  <span className="tenue">{a.inicio}</span> <Link to={`/actividad/${a.id}`}>{a.titulo}</Link>
                </p>
                <ChipsEtiquetas etiquetas={a.etiquetas.filter((e) => e !== 'reservar' || a.comer === undefined)} />
                {a.comer ? (
                  <ul className="lista-limpia">
                    {a.comer.map((c) => (
                      <li key={c.nombre} className="fila-comer">
                        <span>
                          {c.nombre}
                          {c.nota && <span className="tenue chico"> · {c.nota}</span>}
                        </span>
                        <a className="boton claro boton-chico" href={comoLlegar({ texto: c.consulta })} target="_blank" rel="noopener noreferrer">
                          Mapa
                        </a>
                      </li>
                    ))}
                  </ul>
                ) : (
                  a.notas && <p className="tenue chico">{a.notas}</p>
                )}
              </div>
            ))}
          </div>
        )
      })}
    </section>
  )
}
