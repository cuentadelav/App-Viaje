import { useState } from 'react'
import { hotelPorId, type Hotel, type Viaje } from '../lib/modelo'
import { diasEntre, fechaCorta, fechaEn } from '../lib/hora'
import { comoLlegar, enlaceTelefono } from '../lib/enlaces'
import { urgencia } from '../lib/urgencia'
import { useAhora, useMarcas } from '../lib/usar'
import { SubPestanas } from '../componentes/SubPestanas'
import { ChipUrgencia } from '../componentes/Urgencia'
import { Icono } from '../componentes/Iconos'
import { TarjetaTaxi } from '../componentes/TarjetaTaxi'

export function Hoteles({ viaje }: { viaje: Viaje }) {
  const hoy = fechaEn(useAhora())
  const [marcas] = useMarcas()
  const [taxi, setTaxi] = useState<Hotel | null>(null)

  return (
    <section className="pagina">
      <SubPestanas />
      <h1>Hoteles</h1>
      {viaje.estancias.length === 0 && <p className="tarjeta tenue">Todavía no hay hoteles cargados.</p>}
      {viaje.estancias.map((e) => {
        const h = hotelPorId(viaje, e.hotel)
        if (!h) return null
        const noches = diasEntre(e.desde, e.hasta)
        const ahoraAqui = e.desde <= hoy && hoy < e.hasta
        const reserva = viaje.reservas.find((r) => r.id === e.reserva)
        const marca = reserva ? marcas[reserva.id] : undefined
        return (
          <article key={`${e.hotel}-${e.desde}`} className={`tarjeta hotel${ahoraAqui ? ' destacada' : ''}`}>
            {ahoraAqui && <p className="chip u-hecha">Estás aquí</p>}
            <h2>{h.nombre}</h2>
            {h.nombreJa && <p className="tenue" lang="ja">{h.nombreJa}</p>}
            <p>
              <strong>Del {fechaCorta(e.desde)} al {fechaCorta(e.hasta)}</strong>, {noches} {noches === 1 ? 'noche' : 'noches'}
            </p>
            {(h.checkIn || h.checkOut) && (
              <p>
                Check-in {h.checkIn ?? '—'} · Check-out {h.checkOut ?? '—'}
              </p>
            )}
            {/* El estado de la reserva solo importa antes de llegar al hotel. */}
            {reserva && hoy < e.desde && (
              <p className="fila-chips">
                <ChipUrgencia u={urgencia(reserva, hoy, marca)} />
                {marca?.codigo && <span className="codigo">Código: <strong>{marca.codigo}</strong></span>}
              </p>
            )}
            {!h.verificado && (
              <p className="chip u-sin-fecha" title={h.fuente}>Por verificar</p>
            )}

            <div className="acciones">
              {h.direccionJa && (
                <button className="boton" onClick={() => setTaxi(h)}><Icono nombre="taxi" />Mostrar dirección al taxista</button>
              )}
              <a className="boton claro" href={comoLlegar({ texto: h.direccion ?? h.nombre })} target="_blank" rel="noopener noreferrer">
                <Icono nombre="pin" />Cómo llegar (Google Maps)
              </a>
              {h.telefono && (
                <a className="boton claro" href={enlaceTelefono(h.telefono)}><Icono nombre="telefono" />Llamar {h.telefono}</a>
              )}
            </div>

            {h.direccion && <p className="chico">{h.direccion}</p>}
            {h.direccionJa && <p className="chico tenue" lang="ja">{h.direccionJa}</p>}
            {h.accesos.length > 0 && (
              <>
                <h3>Cómo llegar</h3>
                <ul>{h.accesos.map((a) => <li key={a}>{a}</li>)}</ul>
              </>
            )}
            {h.servicios.length > 0 && (
              <>
                <h3>Servicios útiles</h3>
                <ul>{h.servicios.map((s) => <li key={s}>{s}</li>)}</ul>
              </>
            )}
            {h.fuente && <p className="tenue chico">Fuente: {h.fuente}</p>}
          </article>
        )
      })}
      {taxi && <TarjetaTaxi hotel={taxi} alCerrar={() => setTaxi(null)} />}
    </section>
  )
}
