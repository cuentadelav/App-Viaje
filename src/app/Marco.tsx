import { useEffect } from 'react'
import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { esDemo, type DatosPublicados } from '../lib/modelo'
import { Reservas } from '../paginas/Reservas'
import { Hoteles } from '../paginas/Hoteles'
import { Dias } from '../paginas/Dias'
import { Dia } from '../paginas/Dia'
import { ActividadPagina } from '../paginas/ActividadPagina'
import { EstacionPagina } from '../paginas/EstacionPagina'
import { Comer } from '../paginas/Comer'
import { Hoy } from '../paginas/Hoy'
import { Mas } from '../paginas/Mas'
import { Proximamente } from '../paginas/Proximamente'
import { Icono, type NombreIcono } from '../componentes/Iconos'
import { horaEn } from '../lib/hora'
import { useAhora } from '../lib/usar'

interface Props {
  viaje: DatosPublicados
  alOlvidarClave: () => void
}

const PESTANAS: { a: string; icono: NombreIcono; texto: string }[] = [
  { a: '/hoy', icono: 'hoy', texto: 'Hoy' },
  { a: '/dias', icono: 'dias', texto: 'Días' },
  { a: '/comer', icono: 'comida', texto: 'Comer' },
  { a: '/mapa', icono: 'mapa', texto: 'Mapa' },
  { a: '/reservas', icono: 'reservas', texto: 'Reservas' },
  { a: '/mas', icono: 'mas', texto: 'Más' },
]

export function Marco({ viaje, alOlvidarClave }: Props) {
  const { pathname } = useLocation()
  const hora = horaEn(useAhora()).replace(/^0/, '')
  // Cada pantalla nueva empieza arriba (el navegador no lo hace solo con HashRouter).
  // Con llaves: en Chrome reciente scrollTo devuelve una promesa, y React la tomaría por limpieza.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  const real = esDemo(viaje) ? null : viaje
  const sinDatos = (
    <section className="pagina">
      <div className="tarjeta tenue">Todavía no se publicó el itinerario.</div>
    </section>
  )
  return (
    <div className="marco">
      <header className="cabecera">
        <span className="cabecera-titulo">{viaje.titulo}</span>
        <span className="cabecera-hora">{hora}, hora de Japón</span>
      </header>
      <main className="contenido">
        <Routes>
          <Route path="/" element={<Navigate to="/hoy" replace />} />
          <Route path="/hoy" element={<Hoy viaje={viaje} />} />
          <Route path="/dias" element={real ? <Dias viaje={real} /> : sinDatos} />
          <Route path="/dias/:fecha" element={real ? <Dia viaje={real} /> : sinDatos} />
          <Route path="/actividad/:id" element={real ? <ActividadPagina viaje={real} /> : sinDatos} />
          <Route path="/estacion/:id" element={real ? <EstacionPagina viaje={real} /> : sinDatos} />
          <Route path="/comer" element={real ? <Comer viaje={real} /> : sinDatos} />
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
              isActive || seccionDe(pathname) === p.a ? 'pestana active' : 'pestana'
            }
          >
            <Icono nombre={p.icono} tam={24} />
            <span>{p.texto}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}

/** Pestaña a la que pertenece una ruta interna (para dejarla marcada). */
function seccionDe(ruta: string): string {
  if (ruta === '/hoteles') return '/reservas'
  if (/^\/(dias|actividad|estacion)(\/|$)/.test(ruta)) return '/dias'
  return ruta
}
