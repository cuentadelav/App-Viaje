// Íconos de trazo (24×24, color del texto). Reemplazan a los emojis: se ven igual en todos los celulares.

const TRAZOS = {
  hoy: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </>
  ),
  dias: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </>
  ),
  mapa: <path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14" />,
  reservas: (
    <>
      <path d="M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4z" />
      <path d="M15 7v10" strokeDasharray="2 2" />
    </>
  ),
  mas: <path d="M4 7h16M4 12h16M4 17h16" />,
  cama: (
    <>
      <path d="M3 18V6M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5" />
      <circle cx="7" cy="11" r="1.6" />
    </>
  ),
  pin: (
    <>
      <path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" />
      <circle cx="12" cy="10" r="2.5" />
    </>
  ),
  taxi: <path d="M5 16v-5l2-5h10l2 5v5M3 16h18v3H3zM7 19v2M17 19v2M10 6V4h4v2" />,
  telefono: <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" />,
  maleta: (
    <>
      <rect x="4" y="7" width="16" height="13" rx="2" />
      <path d="M9 7V4h6v3M9 11v5M15 11v5" />
    </>
  ),
  aviso: <path d="M12 3 2 20h20L12 3zM12 10v4M12 17v.5" />,
  reloj: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  comida: <path d="M7 3v8M4 3v5a3 3 0 0 0 6 0V3M7 11v10M17 21V3c-2.5 1-4 4-4 8h4" />,
  'a-pie': (
    <>
      <circle cx="13" cy="4" r="2" />
      <path d="M10 21l2-6 3 3v3M8 12l3-4 3 1 2 3M12 15l-1-4" />
    </>
  ),
  tren: (
    <>
      <rect x="5" y="3" width="14" height="14" rx="3" />
      <path d="M5 11h14M9 21l1.5-4M15 21l-1.5-4M9 14h.01M15 14h.01" />
    </>
  ),
  bus: (
    <>
      <rect x="4" y="3" width="16" height="15" rx="2" />
      <path d="M4 11h16M7 21v-3M17 21v-3M8 15h.01M16 15h.01" />
    </>
  ),
  barco: <path d="M3 17c2 2 4 2 6 0 2 2 4 2 6 0 2 2 4 2 6 0M5 14l-1-4h16l-1 4M8 10V5h8v5" />,
  avion: <path d="M10 3l2 0 3 7 5 1v2l-5 1-3 7h-2l1.5-7L7 14l-2 2H4l1-4-1-4h1l2 2 4.5 0z" />,
  teleferico: <path d="M3 4l18 4M12 6v4M6 10h12v8a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2zM6 14h12" />,
  visita: <path d="M3 6c4 1 14 1 18 0M5 10h14M7 6v15M17 6v15M4 6l-1-2M20 6l1-2" />,
  cafe: <path d="M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 11h1.5a2.5 2.5 0 0 1 0 5H17M8 3v3M12 3v3" />,
  tramite: <path d="M6 3h9l3 3v15H6zM9 9h6M9 13h6M9 17h4" />,
  punto: <circle cx="12" cy="12" r="3" />,
  izquierda: <path d="m15 6-6 6 6 6" />,
  derecha: <path d="m9 6 6 6-6 6" />,
  check: <path d="m5 12 5 5 9-10" />,
  wifi: <path d="M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 19.5v.01" />,
  celular: (
    <>
      <rect x="7" y="2" width="10" height="20" rx="2" />
      <path d="M11 18h2" />
    </>
  ),
} as const

export type NombreIcono = keyof typeof TRAZOS

export function Icono({ nombre, tam = 20, className }: { nombre: NombreIcono; tam?: number; className?: string }) {
  return (
    <svg
      className={className ? `icono ${className}` : 'icono'}
      aria-hidden="true"
      width={tam}
      height={tam}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {TRAZOS[nombre]}
    </svg>
  )
}
