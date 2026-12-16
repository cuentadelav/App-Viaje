# CLAUDE.md

Guía para trabajar en este repositorio. **Este archivo es público (se sube a GitHub): no escribas aquí datos del viaje** (fechas, hoteles, lugares, restaurantes, personas, códigos).

## Qué es
Web app instalable (PWA), offline, en español, para usar durante un viaje: itinerario día por día, traslados en tramos con salidas de estación, dónde comer, hoteles, reservas pendientes y mapas. Los requisitos están en `SPEC.md` y las decisiones técnicas y fases en `PLAN.md`: **léelos antes de empezar una tarea**. Ambos son privados (ignorados por git).

## Regla número uno: privacidad
El repositorio y la web en GitHub Pages son **públicos**. Los datos del viaje solo se publican **cifrados**.

- **Nunca** agregues a git: `*.xlsx`, `*.pdf`, `datos/`, `SPEC.md`, `PLAN.md`, `.env*`, `~$*`. Deben estar en `.gitignore`.
- Lo único del viaje que va a GitHub: `public/data/*.enc` y `respaldo/privado.enc`.
- No pongas datos del viaje en código, pruebas, fixtures, comentarios, mensajes de commit ni en este archivo. Los fixtures de prueba usan datos **inventados**.
- Los códigos de confirmación los escribe el usuario en la app y viven solo en `localStorage` del celular; nunca pasan por el Excel ni por `datos/`.
- La frase secreta está en `.env.local` (`VIAJE_CLAVE`). No la leas en voz alta, no la imprimas, no la pidas por chat.
- Antes de cada commit/push: `git status` y `git ls-files` no deben mostrar archivos privados. `npm run verificar-privacidad` lo comprueba.

## Comandos
(Disponibles a partir de las fases F0/F1 del plan.)

```
npm run dev                   # servidor local (Vite)
npm run datos                 # Excel + datos/*.yaml → datos/generado/viaje.json + reporte de faltantes
npm run cifrar                # viaje.json → public/data/viaje.enc (usa VIAJE_CLAVE)
npm run respaldo              # privado → respaldo/privado.enc  (npm run respaldo -- --restaurar para el inverso)
npm run verificar-privacidad  # falla si hay archivos privados rastreados por git
npm test                      # Vitest
npm run e2e                   # Playwright (incluye recorrido offline)
npm run build                 # build de producción
npm run publicar              # datos + cifrar + respaldo + verificar-privacidad + commit + push (GitHub Actions publica en Pages)
npm run generar-clave         # crea VIAJE_CLAVE al azar en .env.local sin mostrarla (no reemplaza una existente)
npm run agregar-ids           # escribe en el Excel los IDs que faltan (después de npm run datos; Excel cerrado; hace respaldo)
```

- `npm run datos` deja en `datos/generado/` (privado): `viaje.json`, `reporte.md` (errores, avisos, IDs faltantes, datos por validar) e `ids-sugeridos.json`.
- Para probar con datos reales sin la clave del usuario: cifra con una clave de prueba **solo dentro de `dist/`** (`VIAJE_CLAVE=… npx tsx scripts/cifrar.ts --salida dist/data/viaje.enc`). Si el navegador ya tenía la app, borra su service worker y cachés: si no, sigue sirviendo el `.enc` anterior.

- La app usa rutas relativas (`base: './'` en `vite.config.ts`): funciona igual en local, en GitHub Pages y si se renombra el repositorio. No uses rutas que empiecen con `/` para archivos propios; usa `import.meta.env.BASE_URL`.

## Flujo de datos
1. La **fuente de verdad** es el Excel del itinerario (hojas: Itinerario, Resumen por día, Reservas pendientes). La app no edita el itinerario.
2. Cada fila tiene una columna **ID** estable; los YAML de `datos/` se enlazan por ese ID. No uses el número de fila ni la hora como clave.
3. `datos/*.yaml` agrega lo que el Excel no tiene: lugares (coordenadas, nombre en japonés), estaciones y salidas, tramos de traslados, restaurantes, hoteles. Todo se valida con **zod**.
4. Dato no confirmado en fuente oficial → `verificado: false`. La app lo muestra como "por verificar". No inventes salidas, horarios ni direcciones.
5. Ignora la columna "Qué cambia vs. pestaña Itinerario" (es de trabajo interno).
6. Antes de modificar el Excel, comprueba que esté cerrado, haz una copia con fecha (`<nombre>_respaldo_AAAAMMDD.xlsx`) y avisa al usuario. Modifícalo con openpyxl (Python), no con exceljs, y compara después las celdas con el respaldo.
7. `catalogo/lineas.yaml` (colores y códigos de líneas de metro/tren) es información general y sí es público.

## Convenciones
- TypeScript estricto en app y scripts (`tsx` para ejecutar scripts). React + Vite, rutas con `HashRouter`.
- Interfaz y textos en **español**; nombres de lugares en romaji y, si aporta, en japonés. Código, nombres de archivos y carpetas en español cuando sean del dominio (`paginas/`, `traslados.yaml`), en inglés cuando sean técnicos estándar.
- **Hora**: toda fecha/hora del viaje se interpreta y muestra en `Asia/Tokyo` con `Intl`, nunca con la zona del dispositivo. Las reservas muestran también `America/Lima`. Usa los helpers de `src/lib/hora.ts`.
- Simular el momento actual: parámetro `?ahora=AAAA-MM-DDTHH:MM` (hora de Japón).
- Costos y tiempos son **aproximados**: mostrarlos como tales. El parser de costos es de mejor esfuerzo; lo que no interpreta se muestra como texto.
- Colores y códigos de líneas siempre desde `catalogo/lineas.yaml`, no escritos a mano en componentes.
- Mapas: MapLibre GL + PMTiles servidos desde el propio sitio. **No** pidas mosaicos a servidores de OpenStreetMap ni uses APIs con clave. Atribución "© OpenStreetMap · Protomaps" visible.
- Enlaces a Google Maps solo con `google.com/maps/dir/?api=1&…` (helper en `src/lib/enlaces.ts`).
- Móvil primero: botones grandes, una mano, todo usable en modo avión.
- Estética: siempre en modo claro (decisión del usuario), con colores tradicionales japoneses definidos como variables en `src/estilos.css` (papel 白練, índigo 藍, bermellón 朱 solo para lo urgente). Títulos en Shippori Mincho y texto en Zen Kaku Gothic New (solo subconjuntos latinos, empaquetados). Íconos de trazo de `src/componentes/Iconos.tsx`, no emojis. Lenguaje visual de señalética de estación: letrero de andén, círculos de numeración y carteles de salida amarillos. Usa las variables; no escribas colores sueltos en componentes.
- Dependencias: pocas y justificadas; si agregas una, explica por qué en el commit.

## Pruebas
- Cada cambio en lógica (`src/lib/`, `scripts/`) lleva prueba en Vitest.
- Los cambios en pantallas se verifican con Playwright, incluido el modo offline, y con `?ahora=` para fechas del viaje.
- El reporte de `npm run datos` no debe tener **errores**; los "por verificar" se listan pero no bloquean.

## Git y publicación
- Rama principal `main`; GitHub Actions construye y publica en Pages en cada push.
- Commit o push solo cuando el usuario lo pida, y siempre después de `npm run verificar-privacidad`.
- El sitio lleva `noindex`.
