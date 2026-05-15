# Space See — Plan de Desarrollo

> Webapp pública de visualización en tiempo real de satélites en órbita.
> Stack: React 18 + Vite + TypeScript + Tailwind + CesiumJS + satellite.js
> Deploy: Vercel
> Owner: B-Drive IT
> Fecha de inicio: 2026-05-15

---

## Tabla de contenidos

1. [Visión del producto](#1-visión-del-producto)
2. [Stack técnico](#2-stack-técnico)
3. [Arquitectura de alto nivel](#3-arquitectura-de-alto-nivel)
4. [Estructura de carpetas](#4-estructura-de-carpetas)
5. [MVP — Etapas con checkboxes](#5-mvp--etapas-con-checkboxes)
6. [Producto final (post-MVP) — Etapas con checkboxes](#6-producto-final-post-mvp--etapas-con-checkboxes)
7. [Definition of Done — MVP](#7-definition-of-done--mvp)
8. [Métricas técnicas a medir](#8-métricas-técnicas-a-medir)
9. [Riesgos técnicos y mitigaciones](#9-riesgos-técnicos-y-mitigaciones)
10. [Recursos y documentación](#10-recursos-y-documentación)
11. [Owners y handoff](#11-owners-y-handoff)

---

## 1. Visión del producto

**Space See** es una webapp pública gratuita que muestra en un globo terráqueo 3D la posición en tiempo real de aproximadamente 10,000-15,000 satélites artificiales actualmente en órbita. La propagación se hace 100% en el navegador con SGP4 sobre datos TLE/OMM públicos de Celestrak — sin backend propio.

**Para quién:**
- Curiosos del espacio y entusiastas amateur (audiencia masiva).
- Estudiantes de ingeniería aeroespacial / astronomía (educativo).
- Operadores ground station / radioaficionados (pase predictor).
- Periodistas que cubren temas de basura espacial y mega-constelaciones.
- Planetarios y museos (potencial white-label).

**Por qué:**
- Hay 25,000+ objetos catalogados orbitando la Tierra; la cifra crece geométricamente con Starlink, OneWeb, Kuiper, Guowang. La población general no tiene una forma intuitiva de **ver** esto.
- Las herramientas actuales (n2yo, stuffin.space, Heavens-Above) están desactualizadas estéticamente o requieren cuenta. Espacio claro para producto moderno, rápido, mobile-friendly y bonito.
- Showcase técnico para B-Drive: dataviz 3D en tiempo real, ingeniería de performance en browser, deploy moderno sobre Vercel.

**Promesa de experiencia:**
> Abro la URL → en menos de 3 segundos veo la Tierra desde el espacio con todos los satélites moviéndose en tiempo real → identifico la ISS, GPS, Starlink → entiendo dónde estoy yo en relación a ellos → me llevo al menos un dato impresionante.

---

## 2. Stack técnico

| Capa | Tecnología | Versión | Por qué |
|------|------------|---------|---------|
| Build tool | Vite | 5.x | HMR instantáneo, ESM nativo, mejor que CRA para Cesium |
| Framework UI | React | 18.3.x | Concurrent rendering, transiciones, ecosystem maduro |
| Lenguaje | TypeScript | 5.4+ | Type safety crítico para datos astronómicos |
| Estilos | Tailwind CSS | 3.4+ | Velocidad de iteración, tokens custom para tema espacial |
| Componentes | Headless UI + Radix | latest | Accesibilidad sin opinión visual |
| Globo 3D | CesiumJS | 1.118+ | Único motor web maduro con WGS84, lighting solar, atmósfera |
| React binding | Resium | 1.18+ | Wrappers React idiomáticos sobre Cesium |
| Propagación orbital | satellite.js | 5.0.x | Implementación canónica SGP4/SDP4 en JS |
| Worker | Comlink | 4.4+ | RPC limpio entre main thread y Web Worker |
| Storage local | idb (Jake Archibald) | 8.x | Wrapper Promise sobre IndexedDB |
| Routing | React Router | 6.x | Time machine usa rutas con timestamp |
| Estado global | Zustand | 4.x | Ligero, sin boilerplate, fits el caso |
| Fetch | nativo `fetch` + AbortController | — | Sin overhead |
| Fechas | date-fns | 3.x | Tree-shakeable, time slider |
| Iconografía | Lucide React | latest | Trazos limpios estilo espacial |
| Testing | Vitest + Testing Library | latest | Misma config que Vite |
| Linter | ESLint + typescript-eslint | latest | Reglas estrictas |
| Formato | Prettier | 3.x | Sin debates de estilo |
| Hosting | Vercel | — | Edge CDN, preview deploys, gratis |
| Analytics | Vercel Analytics + Web Vitals | — | Sin cookies, GDPR-friendly |
| Source de datos | Celestrak (público) | — | TLE/OMM oficiales, mirror de USSPACECOM |
| Imagery base | Natural Earth II (offline) | — | No depende de Cesium ION para MVP |
| Imagery premium | Cesium ION (opcional) | — | Bing imagery, terrain — feature flag |

**Notas de versionado:** evitar pinear demasiado tight para no bloquear security updates; usar `^` salvo Cesium (que rompe API con cierta frecuencia, pin a minor).

---

## 3. Arquitectura de alto nivel

```
┌────────────────────────────────────────────────────────────────────────┐
│                          BROWSER (cliente)                             │
│                                                                        │
│  ┌────────────────────────────┐    ┌────────────────────────────────┐  │
│  │      Main Thread (React)   │    │      Web Worker (SGP4)         │  │
│  │                            │    │                                │  │
│  │  ┌──────────────────────┐  │    │  ┌──────────────────────────┐  │  │
│  │  │  App shell           │  │    │  │  satellite.js            │  │  │
│  │  │  - Globe (Resium)    │◄─┼────┼──┤  - parseTLE              │  │  │
│  │  │  - Sidebar panel     │  │    │  │  - propagate(t)          │  │  │
│  │  │  - Search            │  │    │  │  - eciToGeodetic         │  │  │
│  │  │  - Time slider       │  │    │  │                          │  │  │
│  │  │  - Tour / onboarding │  │    │  │  postMessage             │  │  │
│  │  └──────────────────────┘  │    │  │  Float32Array            │  │  │
│  │                            │    │  │  [lon,lat,alt × N]       │  │  │
│  │  ┌──────────────────────┐  │    │  └──────────────────────────┘  │  │
│  │  │  Zustand store       │  │    │                                │  │
│  │  │  - selectedSat       │  │    └────────────────────────────────┘  │
│  │  │  - simTime           │                                           │
│  │  │  - filters           │    ┌────────────────────────────────────┐ │
│  │  │  - tleCatalog        │◄───┤      IndexedDB                     │ │
│  │  └──────────────────────┘    │  - tle_cache (TTL 4-6h)            │ │
│  │                              │  - satcat_cross_ref                │ │
│  │                              │  - user_prefs                      │ │
│  │                              └────────────────────────────────────┘ │
│  └────────────────────────────────────────────────────────────────────┘│
│              │                                                         │
└──────────────┼─────────────────────────────────────────────────────────┘
               │ HTTPS (CORS-enabled)
               ▼
       ┌───────────────────┐         ┌────────────────────┐
       │  celestrak.org    │         │   Vercel CDN       │
       │  (TLE / OMM JSON) │         │   - static assets  │
       │  - active         │         │   - Cesium tiles   │
       │  - stations       │         │   - imagery        │
       │  - starlink       │         └────────────────────┘
       │  - gps-ops, etc.  │
       └───────────────────┘
```

**Principios arquitectónicos:**
1. **Sin backend propio.** Todo en el cliente. Reduce costos a cero y latencia a CDN.
2. **Main thread nunca propaga.** SGP4 vive en worker; main solo dibuja.
3. **Transferable buffers.** Position updates van como `Float32Array` con transfer, cero copia.
4. **Cache-first.** IndexedDB sirve datos viejos mientras refresca; nunca pantalla blanca.
5. **Static-first.** Sin SSR. La app sirve HTML mínimo y carga JS; Cesium pesa, se chunkea.

---

## 4. Estructura de carpetas

```
space-see/
├─ .github/
│  └─ workflows/
│     └─ ci.yml                  # lint + typecheck + test + lighthouse
├─ public/
│  ├─ cesium/                    # assets Cesium copiados (workers, widgets)
│  ├─ imagery/
│  │  └─ natural-earth-ii/       # tiles offline base
│  ├─ favicon.svg
│  ├─ og-image.png               # Open Graph 1200x630
│  └─ robots.txt
├─ src/
│  ├─ app/
│  │  ├─ App.tsx                 # root, providers, error boundary
│  │  ├─ Router.tsx              # rutas time-machine
│  │  ├─ providers/
│  │  │  ├─ ThemeProvider.tsx
│  │  │  └─ TelemetryProvider.tsx
│  │  └─ styles/
│  │     ├─ globals.css
│  │     └─ tokens.css           # CSS vars: --space-bg, --orbit-leo, etc.
│  ├─ features/
│  │  ├─ globe/
│  │  │  ├─ GlobeViewer.tsx      # Resium <Viewer/>
│  │  │  ├─ AtmosphereLayer.tsx
│  │  │  ├─ LightingLayer.tsx
│  │  │  ├─ CameraController.ts
│  │  │  └─ hooks/
│  │  │     ├─ useFollowEntity.ts
│  │  │     └─ useKeyboardShortcuts.ts
│  │  ├─ satellites/
│  │  │  ├─ catalog.ts           # fetch + merge groups
│  │  │  ├─ types.ts             # SatRecord, TLELine, OMMRecord
│  │  │  ├─ celestrakClient.ts
│  │  │  ├─ cache.ts             # IndexedDB layer
│  │  │  ├─ classify.ts          # asigna categoría/color
│  │  │  └─ SatelliteLayer.tsx   # PointPrimitiveCollection
│  │  ├─ panel/
│  │  │  ├─ SidePanel.tsx
│  │  │  ├─ SatelliteDetails.tsx
│  │  │  ├─ OrbitDiagram.tsx     # mini-svg de órbita
│  │  │  └─ MetadataList.tsx
│  │  ├─ search/
│  │  │  ├─ SearchBar.tsx
│  │  │  ├─ SearchResults.tsx
│  │  │  └─ useFuzzySearch.ts    # fuse.js opcional
│  │  ├─ timeline/
│  │  │  ├─ TimeSlider.tsx       # ±24h
│  │  │  ├─ PlaybackControls.tsx
│  │  │  └─ useSimClock.ts
│  │  ├─ tour/
│  │  │  ├─ OnboardingTour.tsx
│  │  │  └─ steps.ts             # ISS, Starlink, GPS, Hubble
│  │  ├─ location/
│  │  │  ├─ GeolocationPrompt.tsx
│  │  │  ├─ UserMarker.tsx
│  │  │  └─ LookUpButton.tsx     # "Mira hacia arriba"
│  │  ├─ facts/
│  │  │  ├─ DidYouKnow.tsx
│  │  │  └─ facts.json           # cards rotating
│  │  └─ passes/                 # POST-MVP
│  │     ├─ PassPredictor.ts
│  │     └─ PassesPanel.tsx
│  ├─ workers/
│  │  ├─ sgp4.worker.ts          # propagador
│  │  ├─ sgp4.api.ts             # Comlink-typed API
│  │  └─ batch.ts                # batching strategy
│  ├─ ui/
│  │  ├─ Button.tsx
│  │  ├─ Drawer.tsx
│  │  ├─ Tooltip.tsx
│  │  ├─ Spinner.tsx
│  │  ├─ Tag.tsx
│  │  └─ Modal.tsx
│  ├─ lib/
│  │  ├─ time.ts                 # UTC helpers
│  │  ├─ math.ts                 # km, deg, rad
│  │  ├─ color.ts                # paleta aerospace
│  │  └─ telemetry.ts
│  ├─ store/
│  │  ├─ useSatStore.ts          # zustand
│  │  ├─ useUIStore.ts
│  │  └─ useTimeStore.ts
│  ├─ data/
│  │  └─ groups.ts               # listado de groups Celestrak
│  ├─ main.tsx
│  └─ vite-env.d.ts
├─ tests/
│  ├─ unit/
│  │  ├─ sgp4.test.ts            # ISS altitud sanity check
│  │  └─ classify.test.ts
│  └─ e2e/
│     └─ smoke.spec.ts           # Playwright opcional
├─ scripts/
│  ├─ copy-cesium-assets.mjs     # postinstall
│  └─ generate-og.mjs
├─ .env.example                  # VITE_CESIUM_ION_TOKEN=
├─ .eslintrc.cjs
├─ .prettierrc
├─ index.html
├─ package.json
├─ tailwind.config.ts
├─ tsconfig.json
├─ vite.config.ts
├─ vercel.json
├─ README.md
└─ SPACE_SEE_PLAN.md             # este archivo
```

---

## 5. MVP — Etapas con checkboxes

**Total estimado MVP: 12-14 horas** (en paralelo: globo + datos + UI pueden avanzar en simultáneo con 2-3 personas).

### Fase 0 — Scaffold (1h)
- [x] `npm create vite@latest space-see -- --template react-ts`
- [x] Instalar Tailwind, postcss, autoprefixer y configurar `tailwind.config.ts`
- [x] Definir tokens espaciales en `tokens.css`: `--space-bg #0a0e1a`, `--space-deep #050811`, `--orbit-leo #5eead4`, `--orbit-meo #fbbf24`, `--orbit-geo #f472b6`, `--orbit-heo #c084fc`, `--accent #38bdf8`
- [x] Configurar ESLint + Prettier + Husky pre-commit (opcional)
- [x] Configurar paths absolutos `@/` en `tsconfig.json` y `vite.config.ts`
- [x] Instalar React Router 6 y montar shell vacío con ruta `/` y `/t/:iso`
- [x] Configurar Vercel: importar repo desde GitHub, fijar Framework Preset = Vite
- [x] Crear `README.md` inicial con cómo correr local
- [x] Verificar primer deploy preview en Vercel green

### Fase 1 — Data layer (2-3h)
- [x] Tipos TS para TLE de 3 líneas y OMM JSON Celestrak (`SatRecord`, `Catalog`)
- [x] `celestrakClient.ts`: fetch de groups `active`, `stations`, `starlink`, `gps-ops`, `galileo`, `glo-ops`, `beidou`, `oneweb`, `iridium-NEXT`, `geo`, `science`
- [x] Endpoint usado: `https://celestrak.org/NORAD/elements/gp.php?GROUP=<group>&FORMAT=json`
- [x] Deduplicar por NORAD ID al mergear groups
- [x] `cache.ts`: wrapper IndexedDB con stores `tle_cache` (key NORAD, value record + fetchedAt) y `meta` (lastSync por group)
- [x] Política de cache: TTL 4h; stale-while-revalidate hasta 6h
- [x] `classify.ts`: deriva categoría (`station`, `starlink`, `gps`, `glonass`, `galileo`, `beidou`, `geo`, `oneweb`, `iridium`, `science`, `debris`, `other`) y color asociado
- [x] Setup Web Worker: `sgp4.worker.ts` expone vía Comlink `init(records)`, `tick(simTimeMs)` que devuelve `Float32Array(N*3)` con `[lon, lat, alt]` por satélite
- [x] Strategy de batching: si N > 12000, partir en chunks de 4000 y entrelazar en mismo tick
- [x] Test unitario: propagar ISS (NORAD 25544) al momento actual y verificar altitud ∈ [380, 430] km e inclinación ≈ 51.6°

### Fase 2 — Cesium viewer (2h)
- [x] Instalar `cesium` + `resium`, configurar `vite-plugin-cesium` o copia manual de assets vía `scripts/copy-cesium-assets.mjs`
- [x] Variable `CESIUM_BASE_URL` apuntando a `/cesium`
- [x] Imagery default: Natural Earth II offline desde `/public/imagery`
- [x] Imagery condicional: si existe `VITE_CESIUM_ION_TOKEN`, usar Bing Aerial
- [x] Habilitar `globe.enableLighting = true` (sombra del sol en tiempo real)
- [x] Habilitar atmósfera (`globe.showGroundAtmosphere`, `scene.skyAtmosphere`)
- [x] Quitar UI default de Cesium (timeline, animation, geocoder, info-box, scene-mode-picker)
- [x] Configurar `scene.requestRenderMode = true` (ahorra GPU cuando nada cambia)
- [x] Camera controls personalizados: shortcuts `R` (reset), `F` (follow selected), `+`/`-` (zoom)
- [x] Verificar que el globo renderiza con starfield correcto detrás

### Fase 3 — Render de satélites (3h)
- [x] Crear `PointPrimitiveCollection` única para todos los satélites (no Entities — 50x más lento)
- [x] Cada PointPrimitive con `pixelSize: 2.5`, `color` por categoría, `disableDepthTestDistance: Infinity`
- [x] Loop principal: cada 1000ms (configurable) pedir `tick()` al worker y aplicar Cartesian3 de cada satélite
- [x] Conversión geodetic → Cartesian3 en main thread con `Cartesian3.fromDegrees` (rápido) o devolver ya cartesianos desde el worker (mejor)
- [x] LOD por altura de cámara: si `camera.positionCartographic.height > 30,000 km`, agrupar Starlink en clusters de 50
- [x] Paleta aerospace aplicada: estaciones cyan, Starlink blanco-azul, GPS amarillo, Galileo verde, debris rojo opaco
- [x] Performance budget: medir con `requestRenderMode` + `scene.preRender` que con 10k satélites se mantiene ≥ 60fps en MBP 2020 / M1
- [x] Throttle de updates: si la pestaña pierde foco, bajar tick a 5s
- [x] Marker especial para ISS: ícono pequeño + label persistente

### Fase 4 — Interacción (2-3h)
- [x] Picking: `viewer.scene.pick(movement.position)` → resolver a NORAD ID via PointPrimitive `id`
- [x] Click → setear `selectedSat` en store + outline ring sobre el satélite (segundo PointPrimitive layer)
- [x] Hover → tooltip mínimo con nombre y altitud actual (debounce 60ms)
- [x] `SidePanel` derecho con: nombre, NORAD ID, COSPAR, categoría, altitud actual, velocidad, periodo orbital, inclinación, próximo paso por su longitud
- [x] `OrbitDiagram` SVG: dibujar línea de ground track ±90 min alrededor del satélite seleccionado
- [x] `SearchBar` arriba: input + dropdown con resultados (fuzzy match en nombre + NORAD ID)
- [x] Autocomplete: top 20 resultados, teclado `↑↓` + `Enter`
- [x] `TimeSlider` inferior: rango -24h a +24h, paso 1 min, control de velocidad ×1, ×60, ×600, ×3600
- [x] Doble-click en satélite → `useFollowEntity` engancha la cámara y la sostiene
- [x] Click en vacío → deselect

### Fase 5 — UX polish (2h)
- [x] `OnboardingTour` (driver.js o custom): 4 pasos — bienvenida, ubicar ISS, ver Starlink, descubrir GPS
- [x] Botón "Permitir ubicación" → `navigator.geolocation` → `UserMarker` rojo en superficie
- [x] Botón "Mira hacia arriba": calcula qué satélites están sobre el horizonte del usuario y los lista
- [x] Componente `DidYouKnow`: 8-10 cards rotando cada 20s ("Hay 8,000+ Starlink activos", "El GPS está a 20,200 km", "La ISS da 16 vueltas al día")
- [x] Loading state: globo borroso con shimmer + texto "Sintonizando con 12,847 satélites…"
- [x] Error state: si Celestrak falla y no hay cache, mostrar mensaje claro + reintentar
- [x] Iconografía coherente Lucide; transitions suaves (200ms ease-out)
- [x] Reducir motion si `prefers-reduced-motion`

### Fase 6 — Responsive (1-2h)
- [x] Breakpoints Tailwind: `sm` < 640, `md` < 1024, `lg` ≥ 1024
- [x] Mobile (`< 640`): globo ocupa 55-60vh arriba, lista de satélites scroll abajo, search en header sticky
- [x] Tablet (`640-1023`): bottom sheet con Drawer Radix; abre al 40%, drag a 90%
- [x] Desktop (`≥ 1024`): panel lateral derecho fijo 380px, search top-left, time slider bottom centrado
- [x] Touch: pinch-to-zoom respetado por Cesium; tap = select; doble-tap = follow
- [x] Quitar tour-onboarding pesado en mobile (versión 2-step)
- [x] Probar en iPhone Safari, Android Chrome, iPad

### Fase 7 — Deploy (30 min)
- [x] `vercel.json`: rewrites para SPA, headers `Cache-Control` long-term para `/cesium/*` y `/imagery/*`
- [x] Env vars en Vercel: `VITE_CESIUM_ION_TOKEN` (opcional, scope Production)
- [x] Custom domain: `space-see.b-drive.com.mx` (CNAME a Vercel) o subdominio `space-see.vercel.app` como fallback
- [x] Lighthouse audit en preview: target Performance ≥ 85, Accessibility ≥ 95, Best Practices ≥ 95
- [x] `og-image.png` 1200×630 generada con screenshot del globo + título
- [x] Meta tags Open Graph + Twitter Card en `index.html`
- [x] Sitemap mínimo + `robots.txt` permitiendo todo
- [x] Vercel Analytics activado
- [x] Promote a Production y compartir URL con stakeholder

---

## 6. Producto final (post-MVP) — Etapas con checkboxes

### Fase 8 — Datos extendidos (4h)
- [ ] Cross-reference SATCAT (operador, país de registro, propósito, fecha de lanzamiento, estado)
- [ ] Fuente: `https://celestrak.org/pub/satcat.csv` parseado y guardado en IndexedDB
- [ ] Update incremental: comparar `lastSync` por group y solo refrescar lo expirado
- [ ] Service Worker offline-first: si no hay red, usa cache + indica "modo offline"
- [ ] Fallback secundario: si Celestrak responde 5xx tres veces, intentar mirror N2YO (requiere API key)
- [ ] Worker scheduler que prefetcha en idle con `requestIdleCallback`

### Fase 9 — Pase predictor (4h)
- [ ] Algoritmo de pase visible: para una lat/lon dada, propagar satélite cada 30s durante 7 días, detectar transiciones de elevation > 0° y > 10°
- [ ] Computar tiempo de inicio, máxima elevación, azimuts entrada/salida, magnitud aparente estimada (para LEO grandes)
- [ ] UI `PassesPanel`: lista de próximos 10 pases con countdown, mapa de skyplot SVG
- [ ] Notificación push opcional (Web Push API) → recordatorio 10 min antes
- [ ] Filtro por brillo aparente (sólo mostrar pases visibles a ojo desnudo, mag < 4)
- [ ] Compartir un pase como link

### Fase 10 — Time machine (3h)
- [ ] Rutas con timestamp ISO: `/t/1957-10-04T19:28:34Z` (Sputnik 1)
- [ ] Para fechas anteriores al catálogo actual, usar TLEs históricos archivados (incluir snapshot bundle para hitos)
- [ ] Bookmarks famosos: Sputnik 1, Apollo 11 (TLI), Skylab, Mir, Hubble launch, primer módulo ISS, Tiangong, primer lanzamiento Starlink, ASAT china 2007
- [ ] Player de eventos: secuencia animada con narración textual sobreimpresa
- [ ] Share link con timestamp + zoom + selección preservados

### Fase 11 — Educación (3h)
- [ ] Tooltips contextuales en cada término técnico (RAAN, anomalía media, eccentricity) — modal con explicación 50 palabras
- [ ] Modo "cosmic poem": historias curadas por satélite (Vanguard 1, el más viejo todavía orbitando)
- [ ] Quiz interactivo: "¿Qué órbita es esta?" con 5 niveles
- [ ] Glosario completo accesible desde menú
- [ ] Material descargable para profesores (PDF de actividades)

### Fase 12 — Conjunción y safety (3h)
- [ ] Detección de proximidad: cada minuto computar pares con distancia < 1 km y velocidad relativa alta
- [ ] Alertas visuales: ring rojo pulsante en par de objetos en conjunción
- [ ] Lista histórica de conjunciones famosas (Iridium 33 / Kosmos 2251 en 2009)
- [ ] Disclaimer prominente: NO usar para safety crítico ni operaciones reales — datos públicos pueden estar desactualizados
- [ ] Link a CSpOC oficial para operadores reales

### Fase 13 — Constelaciones highlight (2h)
- [ ] Modo focus: filtro toggle por constelación (Starlink, GPS, Galileo, OneWeb, Iridium, Kuiper)
- [ ] Animación de despliegue: para Starlink, mostrar lanzamientos ordenados cronológicamente
- [ ] Stats por constelación: activos, decayed, planeados, cobertura
- [ ] Comparador lado-a-lado de dos constelaciones

### Fase 14 — Polish y monetización opcional (5h)
- [ ] Pro tier ($) con: alerts custom por satélite/región, ground station propia configurable, export CSV de pases, sin Vercel Analytics anónimo
- [ ] API pública REST (Vercel Edge Functions) rate-limited (60 req/min anon, 600 req/min con key)
- [ ] White-label para planetarios: subdominio + logo + paleta editable
- [ ] i18n: español, inglés, francés
- [ ] Modo daltónico (3 paletas alternativas)
- [ ] Modo presentación / kiosko (sin UI, ciclo automático)

---

## 7. Definition of Done — MVP

El MVP se considera entregado cuando **todos** los siguientes se cumplen:

- [ ] La app carga en menos de 3s en conexión 4G simulada (Lighthouse mobile)
- [ ] Sostiene 60fps en desktop con 10,000 satélites visibles (MBP 2020 / M1)
- [ ] Sostiene ≥ 30fps en mobile mediano (iPhone 12, Pixel 6)
- [ ] Click en ISS muestra altitud entre 380-430 km e inclinación ≈ 51.6°
- [ ] Click en cualquier satélite GPS muestra altitud entre 20,000-20,400 km
- [ ] Búsqueda "ISS" o "25544" devuelve la estación como primer resultado
- [ ] Time slider mueve la simulación ±24h con velocidades ×1 / ×60 / ×600 / ×3600 sin freezes
- [ ] Mobile es usable: globo se ve completo, panel accesible, búsqueda funcional
- [ ] Deploy en Vercel accesible públicamente sin login
- [ ] Cero errores en consola en chrome / safari / firefox actuales
- [ ] Lighthouse Performance ≥ 85, Accessibility ≥ 95
- [ ] README contiene cómo correr local, cómo deployar, y créditos de datos

---

## 8. Métricas técnicas a medir

| Métrica | Target MVP | Cómo medir |
|---------|------------|------------|
| LCP (Largest Contentful Paint) | < 2.5s | Vercel Analytics + web-vitals |
| FID / INP | < 200ms | web-vitals |
| CLS | < 0.1 | web-vitals |
| TTI (Time to Interactive) | < 3.5s | Lighthouse |
| Bundle JS inicial gzip | < 350 kB | rollup-plugin-visualizer |
| Fetch Celestrak (cold) | < 2s | Performance API marks |
| Propagación 10k objetos | < 80 ms | console.time en worker |
| FPS sostenido (10k pts) | ≥ 60 desktop / ≥ 30 mobile | Stats.js overlay (dev) |
| Memory footprint (1 min uso) | < 350 MB | Chrome DevTools Memory |
| Error rate | < 0.5% sesiones | Vercel Analytics |

---

## 9. Riesgos técnicos y mitigaciones

| # | Riesgo | Impacto | Probabilidad | Mitigación |
|---|--------|---------|--------------|------------|
| 1 | Celestrak rate-limit o caída temporal | Alto — no hay datos | Media | Cache IndexedDB sirve hasta 7 días; fallback N2YO; banner "datos en caché" |
| 2 | SGP4 en main thread tankearía FPS | Alto — UX inutilizable | Alta si se descuida | Worker obligatorio desde Fase 1; tests de regresión de FPS |
| 3 | Cesium bundle pesa 4-6 MB | Medio — LCP malo | Alta | Code splitting, lazy load del viewer, preload de assets críticos |
| 4 | iOS Safari trata WebGL distinto (memoria limitada) | Medio — crashes en iPhone viejos | Media | Detectar device, bajar `pixelSize`, reducir N a 5k en mobile bajo |
| 5 | TLEs viejos generan posiciones erróneas (drift > 100 km) | Bajo — pero rompe confianza | Media | TTL agresivo (4h); mostrar timestamp del TLE en panel |
| 6 | Cesium ION token expira o cuota agotada | Bajo — feature opcional | Baja | Fallback automático a Natural Earth offline |
| 7 | Adblockers bloquean Vercel Analytics | Bajo — no afecta función | Media | No depender de analytics para flows críticos |
| 8 | Performance regresa con cada deploy si no se vigila | Medio | Alta | Lighthouse CI en pipeline `.github/workflows/ci.yml` |

---

## 10. Recursos y documentación

**Cesium / 3D**
- CesiumJS docs — https://cesium.com/learn/cesiumjs-learn/
- Resium — https://resium.reearth.io/
- Sandcastle examples — https://sandcastle.cesium.com/

**Propagación orbital**
- satellite.js — https://github.com/shashwatak/satellite-js
- Vallado, *Fundamentals of Astrodynamics* (referencia canónica)
- Spacetrack Report #3 (SGP4 paper original) — https://celestrak.org/NORAD/documentation/spacetrk.pdf
- Revisiting Spacetrack Report #3 (Vallado 2006) — https://celestrak.org/publications/AIAA/2006-6753/

**Datos**
- Celestrak — https://celestrak.org/NORAD/elements/
- Celestrak SATCAT — https://celestrak.org/satcat/
- Space-Track (requiere cuenta) — https://www.space-track.org/

**Formatos**
- TLE spec — https://celestrak.org/NORAD/documentation/tle-fmt.php
- OMM (CCSDS 502.0-B-3) — https://public.ccsds.org/Pubs/502x0b3e1.pdf

**Performance & UX**
- web.dev — Core Web Vitals
- WebGL best practices — https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices

**Inspiración**
- stuffin.space (referencia funcional)
- LeoLabs Visualization (referencia premium)
- ESA Space Debris Office reports

---

## 11. Owners y handoff

| Rol | Responsable | Alcance |
|-----|-------------|---------|
| Arquitecto principal | Xgael (B-Drive) | Plan, decisiones técnicas, code review |
| Frontend lead — Cesium / globo | TBD | Fases 2, 3, 6 |
| Frontend — data & worker | TBD | Fases 1, 8 |
| UX / UI | TBD | Fases 4, 5, 11, 13 |
| DevOps / Deploy | Xgael | Fase 7, CI, monitoreo |
| QA / Lighthouse | Equipo rotativo | Definition of Done |
| Stakeholder cliente | B-Drive IT | Aprobación MVP y roadmap post-MVP |

**Cadencia:**
- Daily async standup en Slack `#space-see` con avance por checkbox.
- Demo del MVP a las 14h del día siguiente al kickoff.
- Retro y planificación post-MVP el viernes de esa misma semana.

**Repositorio:** `github.com/b-drive/space-see` (privado durante MVP, público al lanzar).

**Branching:** trunk-based, PRs cortos, feature flags vía env var para experimentos.

---

*Documento vivo — actualizar checkboxes al cierre de cada fase. Última revisión: 2026-05-15.*
