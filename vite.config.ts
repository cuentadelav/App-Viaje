/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// Rutas relativas: la app funciona en cualquier carpeta (por ejemplo, si se renombra el repositorio).
// La navegación usa # (HashRouter), así que la página siempre es index.html de la raíz de la app.
const base = process.env.VITE_BASE ?? './'

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['robots.txt'],
      manifest: {
        // Nombre neutro a propósito: el manifiesto es público.
        name: 'Mi viaje',
        short_name: 'Mi viaje',
        description: 'Itinerario, traslados y reservas, sin internet.',
        lang: 'es',
        dir: 'ltr',
        display: 'standalone',
        orientation: 'portrait',
        start_url: './',
        scope: './',
        background_color: '#f2f5f6',
        theme_color: '#1e4f7a',
        icons: [
          { src: 'icono-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icono-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icono-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Precarga todo, incluidos los datos cifrados (.enc), para funcionar en modo avión.
        globPatterns: ['**/*.{js,css,html,svg,png,webp,woff2,enc}'],
        maximumFileSizeToCacheInBytes: 15 * 1024 * 1024,
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
    testTimeout: 30_000,
  },
})
