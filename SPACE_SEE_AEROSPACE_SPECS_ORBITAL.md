# SPACE_SEE_AEROSPACE_SPECS_ORBITAL.md

**Autora:** Dra. Elena Vasquez, Ph.D. Mecánica Orbital (MIT) — Consultora Aeroespacial
**Cliente:** Space See / B-Drive Forbes
**Fecha:** 2026-05-15
**Versión:** 1.0 — Biblia técnica MVP

---

## 1. Fuentes de datos definitivas

### Celestrak (PRIMARIA — usar esto para MVP)
- **Endpoint base:** `https://celestrak.org/NORAD/elements/gp.php?GROUP={grupo}&FORMAT=json`
- **Formato recomendado:** JSON (más fácil de parsear que TLE de 2 líneas).
- **CORS:** Celestrak NO envía `Access-Control-Allow-Origin: *`. **Obligatorio proxy backend** (FastAPI) que cachee la respuesta. No intenten fetch directo desde el browser.
- **Rate limit:** No publicado oficialmente, pero Dr. Kelso (operador) banea IPs que hacen >1 req/min al mismo group. Política sana: 1 fetch por grupo cada 4 horas, cacheado en Redis/disk.
- **Refresh rate de datos:** Celestrak actualiza TLEs ~3 veces al día. Re-fetch cada 6 horas es suficiente. NUNCA cada minuto.

### Grupos a consumir para MVP (en orden de prioridad)
| GROUP | Aprox. objetos | Por qué |
|---|---|---|
| `stations` | ~15 | ISS, Tiangong, CSS — los famosos |
| `starlink` | ~6,200 | La constelación reina |
| `gps-ops` | 31 | Navegación |
| `galileo` | 28 | Navegación EU |
| `glo-ops` | 24 | Navegación RU |
| `beidou` | 56 | Navegación CN |
| `iridium-NEXT` | 75 | Comunicaciones |
| `oneweb` | 650 | Constelación rival Starlink |
| `active` | ~11,000 | Catch-all de operacionales |
| `geo` | ~570 | GEO comerciales |
| `science` | ~120 | Hubble, sondas LEO |

**NO incluir en MVP:** `cosmos-1408-debris`, `fengyun-1c-debris`, `iridium-33-debris`. Son ~8,000 piezas que saturan el render. Toggle "Mostrar debris" en v2.

### Formato JSON Celestrak (campos clave)
```
OBJECT_NAME, OBJECT_ID, EPOCH, MEAN_MOTION, ECCENTRICITY,
INCLINATION, RA_OF_ASC_NODE, ARG_OF_PERICENTER, MEAN_ANOMALY,
NORAD_CAT_ID, CLASSIFICATION_TYPE, ELEMENT_SET_NO, BSTAR
```
`EPOCH` viene en ISO 8601 UTC. `MEAN_MOTION` en rev/día.

### Recomendación MVP
Backend FastAPI cron que cada 6h hace fetch de los 11 grupos, los unifica en un solo JSON `satellites.json` (~15k objetos, ~12 MB), lo sirve cacheado al frontend. Frontend hace UN solo GET, NO 11.

**Alternativa sin backend (MVP rápido):** usar el endpoint `https://celestrak.org/NORAD/elements/gp.php?GROUP=active&FORMAT=json` con un proxy de Vercel Edge Functions que ponga CORS headers. Cero infraestructura.

---

## 2. Subset prioritario para MVP

- **Tier 1 — siempre visibles:** ISS, Tiangong, Hubble, todos los GNSS (~140 objetos)
- **Tier 2 — visibles con LOD:** Starlink + OneWeb + Iridium (~7,000). Clustering cuando cámara > 5,000 km altitud
- **Tier 3 — solo via search:** resto de `active` (~5,000)

**JWST:** está en L2 (1.5M km), NO se propaga con SGP4. Mostrar como "fuera de escala" o excluir.

**Total renderizable a 60fps:** ~15,000 entidades con `PointPrimitiveCollection`. Con `Entity` colapsan a ~3,000.

---

## 3. Propagación — SGP4 vía satellite.js

### Pipeline
```
TLE/OMM → satrec (satellite.twoline2satrec)
    → propagate(satrec, date) → { position, velocity } en TEME (km, km/s)
    → eciToEcf(position, gmst) → ECEF
    → eciToGeodetic(position, gmst) → { latitude, longitude, height }
    → ecfToLookAngles(observerGd, ecf) → { azimuth, elevation, rangeSat }
```

### Librería
- `satellite.js` v6.x — port oficial probado del SGP4 de Vallado. **NO usar otra.**

### Precisión esperada
- TLE recién emitido (epoch <24h): error ~1 km
- TLE de 7 días: ~5-10 km
- TLE de 14 días: ~25 km

### Performance — Web Workers OBLIGATORIO
- 1 propagación = ~30 µs en V8 moderno
- 15,000 × 30 µs = **450 ms en main thread** — INACEPTABLE
- Pool de 8 Web Workers, cada uno propaga ~1,875 sats en ~60 ms
- Frame completo en ~80 ms
- Frame rate de propagación: **1 Hz** (suficiente para 7.66 km/s de ISS — error imperceptible a vista de globo)

---

## 4. Cálculos derivados

### Período orbital
`T_min = 1440 / MEAN_MOTION` (MEAN_MOTION en rev/día)

### Velocidad orbital
`v_kms = sqrt(velocity.x² + velocity.y² + velocity.z²)` (del propagador)

### Clasificación de órbita
| Tipo | Criterio |
|---|---|
| **LEO** | alt < 2,000 km |
| **MEO** | 2,000 ≤ alt < 35,586 km |
| **GEO** | 35,586 ≤ alt ≤ 35,986 km AND inclination < 1° AND eccentricity < 0.01 |
| **HEO** | eccentricity > 0.25 |
| **SSO** (sub-LEO) | LEO AND 97° ≤ inclination ≤ 100° |
| **GTO** | apogeo cerca de GEO AND perigeo en LEO |

### Próximos pases visibles
1. Propagar el sat cada 30s durante 24h
2. Calcular `lookAngles.elevation` en cada paso
3. Cuando elevation cruza 10° subiendo → AOS (inicio pase)
4. Cuando cruza 10° bajando → LOS (fin pase)
5. Max elevation = punto más alto

Devolver `[{ aos, los, maxEl, duration }]`. Disclaimer: "puede no ser visible si está en sombra" (eclipse cone es v2).

### Ground track
Línea de `(lat, lon)` propagada hacia adelante 1 período. **Cuidado:** cuando longitud cruza ±180°, partir la polyline.

---

## 5. Metadata — SATCAT cross-reference

### SATCAT (recomendado MVP)
- Endpoint: `https://celestrak.org/pub/satcat.csv` (~60k filas, ~6 MB)
- Trae: `OBJECT_TYPE` (PAY/R/B/DEB), `OPS_STATUS_CODE`, `OWNER` (país ISO), `LAUNCH_DATE`, `LAUNCH_SITE`, `DECAY_DATE`, `PERIOD`, `INCLINATION`, `APOGEE`, `PERIGEE`
- JOIN con TLEs por `NORAD_CAT_ID` en backend (refresh 1×/día)

### Wikidata SPARQL (opcional v1.5)
- Query por `P2956` (NORAD ID)
- Para enriquecer Tier 1 con imagen/descripción
- Cache agresivo (1×/semana)

### N2YO scraping
- **NO**. Prohíben scraping en TOS.

---

## 6. Edge cases — LEER DOS VECES

1. **TLE epoch >14 días:** badge naranja "datos antiguos". Calcular `daysSinceEpoch = (now - EPOCH) / 86400000`
2. **Decayed:** SATCAT trae `DECAY_DATE`. Filtrar en backend antes de servir
3. **Maniobras:** no detectables sin ephemerides oficiales — aceptar error
4. **Coordenadas:** satellite.js devuelve **TEME**. Conversión: `eciToEcf(pos, gmst)` con `gmst = satellite.gstime(date)`. Cesium consume ECEF (Cartesian3) directamente
5. **Tiempo:** usar `Date` JS (UTC). TAI/UT1 diferencia <1s — irrelevante
6. **Países secretos:** Israel (Ofeq), NK, NRO — NO en catálogo público. Decir "todos los satélites **catalogados públicamente**"
7. **Clusters Starlink:** después de un launch, 60 sats en radio <10 km por días. Usar `disableDepthTestDistance` para evitar z-fight
8. **GEO drift:** GEO oscila ±0.1° en longitud — NO reportar como fallo

---

## 7. Roadmap

### MVP (HOY)
- Globo Cesium con ~15k sats propagados a 1 Hz
- Click → tarjeta con metadata + altitud + período + velocidad + tipo
- Búsqueda por nombre / NORAD ID
- Geolocation + próximos pases (24h, elevation >10°)
- Filtros: constelación, tipo, país

### v2 (3 meses)
- Pase predictor con shadow cone
- Replay temporal ±48h
- Conjunction screening simple
- Toggle de debris

### v3 (6 meses)
- Drag atmosférico (NRLMSISE-00)
- Push alerts (ISS sobre tu casa)
- SatNOGS integration

---

## 8. Validación científica — tests de aceptación

| Objeto | NORAD ID | Altitud | Período | Inclinación |
|---|---|---|---|---|
| ISS (ZARYA) | 25544 | 408 ± 15 km | 92.7 ± 0.5 min | 51.64° |
| Hubble (HST) | 20580 | 538 ± 10 km | 95.4 min | 28.47° |
| Tiangong (CSS) | 48274 | 385 ± 15 km | 91.8 min | 41.47° |
| Starlink típico | varios | 540-570 km | ~95 min | 53° / 70° / 97° |
| GPS BIIRM-2 | 28474 | ~20,180 km | 717.9 min (~12h) | 55° |
| Galileo típico | varios | ~23,222 km | 844 min (~14h) | 56° |
| GOES-16 (GEO) | 41866 | 35,786 ± 50 km | 1,436 min | <0.5° |

**Validación cruzada:** comparar lat/lon de ISS con heavens-above.com en mismo timestamp. Error aceptable: <0.5° lat/lon, <20 km altitud.

**Smoke test:** ISS a las 12:00 UTC debe estar coherente con traza pública. Si está en hemisferio equivocado, el TEME→ECEF está roto (probable: olvidaron multiplicar por GMST).

---

**Firma:** Dra. Elena Vasquez — Consultora Aeroespacial Senior
*"Si SGP4 bastaba para que la USAF rastreara la Guerra Fría, basta para Space See."*
