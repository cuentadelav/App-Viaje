import { esDemo, todasLasActividades, type DatosPublicados } from '../lib/modelo'
import { ahora, etapaDelViaje, fechaCorta, fechaEn, ZONA_LIMA } from '../lib/hora'

export function Hoy({ viaje }: { viaje: DatosPublicados }) {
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

  const hoy = fechaEn(ahora())
  const etapa = etapaDelViaje(viaje.inicio, viaje.fin, hoy)
  const actividades = todasLasActividades(viaje).filter((a) => !a.alternativaDe)

  return (
    <section className="pagina">
      <h1>Hoy</h1>
      <div className="tarjeta destacada">
        {etapa.etapa === 'antes' && (
          <p className="grande">
            Faltan <strong>{etapa.faltan}</strong> {etapa.faltan === 1 ? 'día' : 'días'}
          </p>
        )}
        {etapa.etapa === 'durante' && (
          <p className="grande">
            Día <strong>{etapa.dia}</strong> de {etapa.total}
          </p>
        )}
        {etapa.etapa === 'despues' && <p className="grande">El viaje terminó</p>}
        <p className="tenue">
          {fechaCorta(viaje.inicio, true)} → {fechaCorta(viaje.fin, true)}
        </p>
      </div>
      <div className="tarjeta">
        <p>
          {viaje.dias.length} días · {actividades.length} actividades · {viaje.reservas.length} reservas
        </p>
        <p className="tenue">Datos actualizados el {generado} (hora de Lima).</p>
      </div>
      <p className="tenue">El detalle de "Hoy" (qué toca ahora, próximo traslado y reservas urgentes) llega en las fases F2 y F3.</p>
    </section>
  )
}
