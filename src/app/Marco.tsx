import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { esDemo, type DatosPublicados } from '../lib/modelo'
import { Reservas } from '../paginas/Reservas'
import { Hoteles } from '../paginas/Hoteles'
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
  const { pathname } = useLocation()
  const real = esDemo(viaje) ? null : viaje
  const sinDatos = (
    <section className="pagina">
      <div className="tarjeta tenue">Todavía no se publicó el itinerario.</div>
    </section>
  )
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
          <Route path="/reservas" element={real ? <Reservas viaje={real} /> : sinDatos} />
          <Route path="/hoteles" element={real ? <Hoteles viaje={real} /> : sinDatos} />
          <Route path="/mas" element={<Mas viaje={viaje} alOlvidarClave={alOlvidarClave} />} />
          <Route path="*" element={<Navigate to="/hoy" replace />} />
        </Routes>
      </main>
      <nav className="pestanas" aria-label="Secciones">
        {PESTANAS.map((p) => (
          <NavLink
            key={p.a}
            to={p.a}
            className={({ isActive }) =>
              isActive || (p.a === '/reservas' && pathname === '/hoteles') ? 'pestana active' : 'pestana'
            }
          >
            <span aria-hidden="true">{p.icono}</span>
            <span>{p.texto}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
