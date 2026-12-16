import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import { registerSW } from 'virtual:pwa-register'
import { App } from './app/App'
// Shippori Mincho: solo el subconjunto latino (pesa poco y funciona sin internet).
import '@fontsource/shippori-mincho/latin-700.css'
import '@fontsource/shippori-mincho/latin-800.css'
import './estilos.css'

// La app se actualiza sola cuando hay una versión nueva publicada.
registerSW({ immediate: true })

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </StrictMode>,
)
