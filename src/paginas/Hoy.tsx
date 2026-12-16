import type { Viaje } from '../lib/viaje'

export function Hoy({ viaje }: { viaje: Viaje }) {
  const generado = new Intl.DateTimeFormat('es-PE', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'America/Lima',
  }).format(new Date(viaje.generado))

  return (
    <section className="pagina">
      <h1>Hoy</h1>
      <div className="tarjeta">
        <p>Datos del viaje abiertos correctamente.</p>
        <p className="tenue">
          {viaje.dias.length} días · {viaje.reservas.length} reservas · actualizados el {generado} (hora de Lima)
        </p>
      </div>
      <p className="tenue">La pantalla "Hoy" completa llega en las fases F2 y F3.</p>
    </section>
  )
}
