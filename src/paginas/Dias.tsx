import { Link } from 'react-router-dom'
import type { Viaje } from '../lib/modelo'
import { estanciaDeLaNoche, hotelPorId } from '../lib/modelo'
import { fechaCorta, fechaEn } from '../lib/hora'
import { principales } from '../lib/itinerario'
import { useAhora, useHechas } from '../lib/usar'

export function Dias({ viaje }: { viaje: Viaje }) {
  const hoy = fechaEn(useAhora())
  const [hechas] = useHechas()
  return (
    <section className="pagina">
      <h1>Itinerario</h1>
      <p><Link className="enlace-flecha" to="/comer">Dónde comer, día por día</Link></p>
      <ol className="lista-dias">
        {viaje.dias.map((d, i) => {
          const acts = principales(d.actividades)
          const listas = acts.filter((a) => hechas.has(a.id)).length
          const estancia = estanciaDeLaNoche(viaje, d.fecha)
          const hotel = estancia && hotelPorId(viaje, estancia.hotel)
          return (
            <li key={d.fecha}>
              <Link to={`/dias/${d.fecha}`} className={`tarjeta dia-enlace${d.fecha === hoy ? ' es-hoy' : ''}${d.fecha < hoy ? ' pasado' : ''}`}>
                <span className="dia-numero" aria-hidden="true">{i + 1}</span>
                <span className="dia-texto">
                  <span className="dia-fecha">
                    {fechaCorta(d.fecha)}
                    {d.fecha === hoy && <span className="chip u-hecha">Hoy</span>}
                  </span>
                  <span className="dia-resumen">{d.resumen || d.base}</span>
                  <span className="tenue chico">
                    {d.base}
                    {hotel ? `, noche en ${hotel.nombre}` : ''}
                    {listas > 0 ? `. Hecho: ${listas} de ${acts.length}` : ''}
                  </span>
                </span>
              </Link>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
