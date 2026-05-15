# SPACE_SEE_AEROSPACE_SPECS_VISUAL.md

**Consultor:** Dr. Marco Bellini, Planetario de Milán — Visualizzazione Scientifica
**Cliente:** Forbes/B-Drive — equipo Space See
**Alcance:** Spec ejecutable de visualización 3D y UX para MVP

---

## 1. CesiumJS — decisión técnica

**Usen CesiumJS 1.123+. No three.js, no globe.gl, no WebGL custom.**

Razones:
- Cesium tiene WGS84, ECEF/ECI transforms, time-dynamic camera y SunLight nativos. Three.js los obliga a reimplementar geodesia — semanas perdidas.
- Cesium maneja terrain tiling, atmosphere shader y day/night lighting nativo
- globe.gl es lindo para demos, NO para 15k objetos animados a 60fps

**Imagery layer para MVP:** Bing Maps Aerial via ION token (gratis hasta 50k loads/mes). Fallback sin token: **Natural Earth II** (incluido, no necesita red).

**Lighting:** `viewer.scene.globe.enableLighting = true` + `viewer.scene.globe.dynamicAtmosphereLighting = true`. El terminador día/noche se mueve solo con el reloj de Cesium. **80% del "wow" gratis.**

**Performance budget:**
- MacBook 2020 mediano: 60fps con 15k puntos + 1 órbita
- iPhone 12 / Android medio: 30fps con downsampling a ~5k satélites
- Si bajan de 25fps en mobile, desactivar atmosphere shader antes que reducir satélites

---

## 2. Renderear 10–15k satélites sin morir

**Regla #1: NO usar Entity para cada satélite.** 15k Entities = 15k draw calls = pantalla negra.

**Usen `PointPrimitiveCollection`** (una sola colección, un draw call, GPU instancing):
- `position`: Cartesian3 ECEF actualizado cada frame
- `color`: según categoría
- `pixelSize`: 3px default, 5px hover, 7px selección
- `outlineColor` blanco translúcido para que se lean sobre océanos oscuros

**Actualización:**
- SGP4 en **Web Worker**, no main thread
- ArrayBuffer con posiciones cada 1s
- Entre updates, interpolación lineal en GPU
- `SampledPositionProperty` solo para el seleccionado (alta fidelidad)

**LOD por zoom:**
- Cámara > 30,000 km: mostrar todo
- 5,000–30,000 km: cluster por constelación
- <5,000 km: solo en frustum + radio 2,000 km

**Tip Apollo-cyberpunk:** puntos 2–4px con `pixelSizeFactor` leve y outline cyan tenue = se ven como estrellas vivas. NO sprites — matan FPS y look cartoon.

**Órbita predicha del seleccionado:** `PolylineCollection` con 120 puntos sobre 2 períodos. Glow con color de categoría a 60% alpha. **NO dibujen órbitas de no-seleccionados** (por eso Heavens-Above original se ve saturado).

---

## 3. Paleta científica (NO negociable)

Convenciones mission control NASA/ESA:

| Categoría | Color | Hex |
|---|---|---|
| LEO Comunicaciones (Starlink, OneWeb) | Cyan suave | `#4af0ff` |
| LEO Earth Observation | Verde esmeralda | `#50c878` |
| MEO Navigation (GPS, Galileo, GLONASS) | Amarillo ámbar | `#f0c14a` |
| GEO Communications | Naranja | `#ff8c42` |
| HEO / Molniya | Magenta | `#c850c0` |
| Estaciones tripuladas (ISS, Tiangong) | Blanco + glow | `#ffffff` |
| Debris | Rojo apagado | `#c44a4a` |
| Inactivos / decayed | Gris | `#6a6a6a` |

**Background:** gradiente radial `#0a0e1a` → `#000000`. NUNCA azul puro ni negro plano.

**ISS/Tiangong:** además del blanco, halo glow 8px y `disableDepthTestDistance: Infinity`. Son la estrella del show.

---

## 4. UX del panel lateral (orden estricto)

Selección abre panel slide-in derecho, 420px desktop, bottom sheet 70vh mobile:

1. **Hero header:** nombre grande (monospace, 24px), NORAD ID (14px gris), chip con tipo de órbita coloreado
2. **Estado en vivo (refresh 1s):** lat, lon, altitud (km), velocidad (km/s), elevación (°). Si bajo horizonte: badge gris; si visible: badge verde + dirección cardinal
3. **Identidad:** operador, país (bandera), año lanzamiento, vehículo, propósito 1 línea
4. **Órbita:** período (min), inclinación (°), excentricidad (4 decimales), perigeo/apogeo (km), tipo
5. **Próximos pases:** 3 próximos con hora local + max elevation + duración. Sin geolocation: "Permite ubicación para ver pases"
6. **Footer técnico:** TLE epoch + "X días desde epoch". Si >14 días: warning amarillo

**Tipografía:**
- Headers + números: **JetBrains Mono** o IBM Plex Mono
- Body: **Inter**
- Números SIEMPRE `font-variant-numeric: tabular-nums`

---

## 5. Interacciones críticas

- **Click:** highlight (pixelSize 7 + outline blanco) + órbita predicha + panel
- **Hover:** tooltip mínimo (nombre + altitud). Delay 200ms
- **Doble-click:** "follow camera" en modo VVLH. Botón "Soltar" flotante
- **Búsqueda:** input top-center, fuzzy match. Pre-pin: ISS, Hubble, JWST, Starlink-1, NOAA-20, Tiangong
- **Time slider:** ±24h, presente default. Ticks cada 6h. Drag → Cesium reloj cambia, todo se mueve solo
- **Geolocation:** banner discreto bottom, NO modal. Si otorgan: marker pin + cono visibilidad (90° elevation) translúcido cyan
- **"Mira hacia arriba":** FAB inferior derecho. Cámara fly-to a posición where up del usuario llena pantalla. 2.5s easing

---

## 6. Responsive

- **Desktop 1440+:** globo full, panel right 420px slide-in
- **Tablet 768–1440:** globo full, panel bottom sheet 50vh
- **Mobile <768:** globo top 60vh, lista scroll "satélites cercanos ahora" abajo. Tap → panel fullscreen

En mobile, **desactivar órbita predicha por default** — activable con toggle.

---

## 7. Onboarding y educación

- **Tour 4 pasos al primer load:** ISS → Starlink cluster → GPS-III → Hubble. Cada paso: fly-to 3s + card 1 párrafo. Skip prominente
- **Tooltips en términos técnicos:** "excentricidad", "inclinación", "TLE", "epoch" — icono "?" hover/tap muestra definición 2 líneas humanas
- **Modo "Cosmic Poem":** cada 30s toast bottom-left con satélite random + 1-2 oraciones curadas (~150 historias hand-written, NO IA)
- **"Did you know" cards:** rotación en sidebar idle. Datos verificados (NORAD/NASA)

---

## 8. Momentos "wow"

- **ISS sobre tu ciudad de noche** con lighting realista
- **Conjunción visual Hubble + ISS**
- **Modo historia "Sputnik 1957":** time-travel al primer satélite, globo vacío excepto un punto
- **Heatmap mode toggle:** densidad orbital por shell altitudinal. Muestra saturación LEO 550 km
- **Sound design (off default):** "ping" sutil 880Hz cuando ISS pasa sobre observador. Nada más

---

## 9. Accesibilidad

- **Daltonismo:** toggle "Shapes mode" — círculo (LEO), triángulo (MEO), cuadrado (GEO), diamante (HEO), estrella (estaciones)
- **Teclado:** flechas rotan, +/- zoom, espacio pausa, Esc deselecciona, Tab cicla, Enter selecciona
- **Screen reader:** aria-live anuncia selección
- **High contrast toggle:** background negro absoluto, colores 100% saturación, outline blanco 1px

---

## 10. NO HACER en MVP

- Trayectorias deep space (Voyager, New Horizons)
- Predicción de impactos de debris (N-body, paper NASA — no MVP)
- Visualización de campos gravitacionales
- Cálculo preciso de conjunctions (NORAD CDM — responsabilidad legal)
- VR/AR — v2
- Social features

---

**Cierre.** Prioridades en orden: **performance estable**, **información correcta**, **belleza con código de mission control**. Si dudan en un trade-off: *¿lo aprobaría un controlador del ESOC mirando por encima del hombro?* Si no, descarten.

— Dr. Marco Bellini · Planetario di Milano · Visualizzazione Scientifica
