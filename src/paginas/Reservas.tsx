import { useState } from 'react'
import type { Viaje } from '../lib/modelo'
import { fechaEn } from '../lib/hora'
import { estaHecha, ordenarPorUrgencia, urgencia } from '../lib/urgencia'
import { useAhora, useMarcas } from '../lib/usar'
import { TarjetaReserva } from '../componentes/TarjetaReserva'
import { SubPestanas } from '../componentes/SubPestanas'

type Filtro = 'pendientes' | 'hechas' | 'todas'

export function Reservas({ viaje }: { viaje: Viaje }) {
  const ahora = useAhora()
  const hoy = fechaEn(ahora)
  const [marcas, cambiar] = useMarcas()
  const [filtro, setFiltro] = useState<Filtro>('pendientes')

  const ordenadas = ordenarPorUrgencia(viaje.reservas, marcas)
  const hechas = ordenadas.filter((r) => estaHecha(r, marcas[r.id]))
  const pendientes = ordenadas.filter((r) => !estaHecha(r, marcas[r.id]))
  const visibles = filtro === 'pendientes' ? pendientes : filtro === 'hechas' ? hechas : ordenadas
  const apuradas = pendientes.filter((r) => ['vencida', 'hoy', 'urgente'].includes(urgencia(r, hoy).nivel)).length

  return (
    <section className="pagina">
      <SubPestanas />
      <h1>Reservas</h1>
      <p className="tenue">
        {pendientes.length} por hacer · {hechas.length} hechas
        {apuradas > 0 && <> · <strong className="error">{apuradas} urgentes</strong></>}
      </p>
      <div className="filtros" role="group" aria-label="Filtrar reservas">
        {(
          [
            ['pendientes', `Por hacer (${pendientes.length})`],
            ['hechas', `Hechas (${hechas.length})`],
            ['todas', 'Todas'],
          ] as const
        ).map(([f, texto]) => (
          <button key={f} className="filtro" aria-pressed={filtro === f} onClick={() => setFiltro(f)}>
            {texto}
          </button>
        ))}
      </div>
      {visibles.length === 0 && <p className="tarjeta tenue">{filtro === 'pendientes' ? '¡Todo reservado! 🎉' : 'Nada por aquí todavía.'}</p>}
      {visibles.map((r) => (
        <TarjetaReserva key={r.id} reserva={r} hoy={hoy} ahora={ahora} marca={marcas[r.id]} alCambiar={(c) => cambiar(r.id, c)} />
      ))}
      <p className="tenue chico pie">Fechas en hora de Japón. Costos aproximados. Las marcas y códigos se guardan solo en este celular.</p>
    </section>
  )
}
