import { useState } from 'react'
import { Link } from 'react-router-dom'
import { esDemo, estanciaDeLaNoche, hotelPorId, todasLasActividades, type DatosPublicados, type Hotel } from '../lib/modelo'
import { diasEntre, etapaDelViaje, fechaCorta, fechaEn, ZONA_LIMA } from '../lib/hora'
import { aunNoAbre, estaHecha, ordenarPorUrgencia, urgencia, UMBRAL_PRONTO } from '../lib/urgencia'
import { useAhora, useMarcas } from '../lib/usar'
import { ChipUrgencia } from '../componentes/Urgencia'
import { TarjetaTaxi } from '../componentes/TarjetaTaxi'

/** Durante el viaje, cuántos días hacia adelante mirar las reservas sin hacer. */
const DIAS_ADELANTE = 3

export function Hoy({ viaje }: { viaje: DatosPublicados }) {
  const ahora = useAhora()
  const [marcas] = useMarcas()
  const [taxi, setTaxi] = useState<Hotel | null>(null)
  const generado = new Intl.DateTimeFormat('es-PE', { dateStyle: 'medium', timeStyle: 'short', timeZone: ZONA_LIMA }).format(
    new Date(viaje.generado),
  )

  if (esDemo(viaje)) {
    return (
      <section className="pagina">
        <h1>Hoy</h1>
        <div className="tarjeta">
          <p>Datos de demostración abiertos correctamente.</p>
          <p className="tenue">Todavía no se publicó el itinerario. Publicado el {generado} (hora de Lima).</p>
        </div>
      </section>
    )
  }

  const hoy = fechaEn(ahora)
  const etapa = etapaDelViaje(viaje.inicio, viaje.fin, hoy)
  const actividades = todasLasActividades(viaje).filter((a) => !a.alternativaDe)

  // Reservas que piden atención: vencidas o con límite en los próximos días, y las que abren pronto.
  const pendientes = ordenarPorUrgencia(viaje.reservas, marcas).filter((r) => !estaHecha(r, marcas[r.id]))
  // Antes del viaje: fechas límite cercanas. Durante: lo que falta reservar para los próximos días.
  const enViaje = etapa.etapa !== 'antes'
  const atencion = pendientes.filter((r) => {
    if (r.fechaUso < hoy) return false
    if (enViaje) return diasEntre(hoy, r.fechaUso) <= DIAS_ADELANTE
    const u = urgencia(r, hoy)
    return u.dias !== undefined && u.dias <= UMBRAL_PRONTO
  })
  if (enViaje) atencion.sort((a, b) => a.fechaUso.localeCompare(b.fechaUso))
  const deHoy = viaje.reservas.filter((r) => r.fechaUso === hoy)
  const estancia = estanciaDeLaNoche(viaje, hoy)
  const hotel = estancia ? hotelPorId(viaje, estancia.hotel) : undefined

  return (
    <section className="pagina">
      <h1>Hoy</h1>
      <div className="tarjeta portada">
        <div className="sello" aria-hidden="true">
          <span className="sello-numero">{etapa.etapa === 'antes' ? etapa.faltan : etapa.etapa === 'durante' ? etapa.dia : '終'}</span>
          <span className="sello-unidad">
            {etapa.etapa === 'antes' ? (etapa.faltan === 1 ? 'día' : 'días') : etapa.etapa === 'durante' ? `de ${etapa.total}` : 'fin'}
          </span>
        </div>
        <div className="portada-texto">
          <p className="portada-titulo">
            {etapa.etapa === 'antes' && `Faltan ${etapa.faltan} ${etapa.faltan === 1 ? 'día' : 'días'}`}
            {etapa.etapa === 'durante' && `Día ${etapa.dia} de ${etapa.total}, ${fechaCorta(hoy)}`}
            {etapa.etapa === 'despues' && 'El viaje terminó'}
          </p>
          <p className="tenue">
            Del {fechaCorta(viaje.inicio)} al {fechaCorta(viaje.fin, true)}
          </p>
        </div>
      </div>

      {hotel && estancia && (
        <div className="tarjeta">
          <h2>🏨 Esta noche</h2>
          <p><strong>{hotel.nombre}</strong></p>
          {estancia.desde === hoy && hotel.checkIn && <p>Check-in desde las {hotel.checkIn}</p>}
          {hotel.direccionJa && (
            <div className="acciones">
              <button className="boton" onClick={() => setTaxi(hotel)}>🚕 Tarjeta para el taxista</button>
            </div>
          )}
          <Link to="/hoteles">Ver hoteles</Link>
        </div>
      )}
      {(() => {
        const sale = viaje.estancias.find((e) => e.hasta === hoy)
        const h = sale && hotelPorId(viaje, sale.hotel)
        return h && h.checkOut ? (
          <div className="tarjeta">
            <p>🧳 Check-out de <strong>{h.nombre}</strong> hasta las <strong>{h.checkOut}</strong></p>
          </div>
        ) : null
      })()}

      {deHoy.length > 0 && (
        <div className="tarjeta">
          <h2>🎫 Reservas de hoy</h2>
          <ul className="lista-limpia">
            {deHoy.map((r) => (
              <li key={r.id}>
                <Link to="/reservas">{r.que}</Link>
                {marcas[r.id]?.codigo && <span className="codigo"> · {marcas[r.id].codigo}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}

      {atencion.length > 0 && (
        <div className="tarjeta">
          <h2>{enViaje ? `⚠️ Sin reservar (próximos ${DIAS_ADELANTE} días)` : '⏰ Reservas con fecha límite cerca'}</h2>
          <ul className="lista-limpia">
            {atencion.slice(0, 5).map((r) => (
              <li key={r.id}>
                {enViaje ? <span className="chip">Para el {fechaCorta(r.fechaUso)}</span> : <ChipUrgencia u={urgencia(r, hoy)} />}
                <div>{r.que}</div>
                {aunNoAbre(r, ahora) && r.apertura && <div className="tenue chico">Abre {fechaCorta(r.apertura.slice(0, 10))}{r.apertura.includes('T') ? `, ${r.apertura.slice(11)} (Japón)` : ''}</div>}
              </li>
            ))}
          </ul>
          {atencion.length > 5 && <p className="tenue chico">y {atencion.length - 5} más.</p>}
          <Link to="/reservas">Ver todas las reservas</Link>
        </div>
      )}
      {atencion.length === 0 && pendientes.length > 0 && etapa.etapa === 'antes' && (
        <div className="tarjeta">
          <p>Ninguna reserva vence en los próximos {UMBRAL_PRONTO} días. Quedan {pendientes.length} por hacer.</p>
          <Link to="/reservas">Ver reservas</Link>
        </div>
      )}

      <div className="tarjeta">
        <p>
          {viaje.dias.length} días · {actividades.length} actividades · {viaje.reservas.length} reservas
        </p>
        <p className="tenue">Datos actualizados el {generado} (hora de Lima).</p>
      </div>
      <p className="tenue chico">El plan del día (qué toca ahora y el próximo traslado) llega en la fase F3.</p>
      {taxi && <TarjetaTaxi hotel={taxi} alCerrar={() => setTaxi(null)} />}
    </section>
  )
}
