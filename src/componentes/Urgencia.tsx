import type { Urgencia } from '../lib/urgencia'

const ICONO: Record<Urgencia['nivel'], string> = {
  hecha: '✓',
  vencida: '!',
  hoy: '!',
  urgente: '●',
  pronto: '●',
  tranquila: '●',
  'sin-fecha': '○',
}

export function ChipUrgencia({ u }: { u: Urgencia }) {
  return (
    <span className={`chip u-${u.nivel}`}>
      <span aria-hidden="true">{ICONO[u.nivel]}</span> {u.texto}
    </span>
  )
}
