import { NavLink, Navigate, Route, Routes } from 'react-router-dom'
import type { DatosPublicados } from '../lib/modelo'
import { Hoy } from '../paginas/Hoy'
import { Mas } from '../paginas/Mas'
import { Proximamente } from '../paginas/Proximamente'

interface Props {
  viaje: DatosPublicados
  alOlvidarClave: () => void
}

const PESTANAS = [
  { a: '/hoy', icono: '☀️', texto: 'Hoy' },
  { a: '/dias', icono: '📅', texto: 'Días' },
  { a: '/mapa', icono: '🗺️', texto: 'Mapa' },
  { a: '/reservas', icono: '🎫', texto: 'Reservas' },
  { a: '/mas', icono: '☰', texto: 'Más' },
]

export function Marco({ viaje, alOlvidarClave }: Props) {
  return (
    <div className="marco">
      <header className="cabecera">
        <span>{viaje.titulo}</span>
      </header>
      <main className="contenido">
        <Routes>
          <Route path="/" element={<Navigate to="/hoy" replace />} />
          <Route path="/hoy" element={<Hoy viaje={viaje} />} />
          <Route path="/dias" element={<Proximamente titulo="Itinerario día por día" fase="F3" />} />
          <Route path="/mapa" element={<Proximamente titulo="Mapas" fase="F4" />} />
          <Route path="/reservas" element={<Proximamente titulo="Reservas" fase="F2" />} />
          <Route path="/mas" element={<Mas viaje={viaje} alOlvidarClave={alOlvidarClave} />} />
          <Route path="*" element={<Navigate to="/hoy" replace />} />
        </Routes>
      </main>
      <nav className="pestanas" aria-label="Secciones">
        {PESTANAS.map((p) => (
          <NavLink key={p.a} to={p.a} className="pestana">
            <span aria-hidden="true">{p.icono}</span>
            <span>{p.texto}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
