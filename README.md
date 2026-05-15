# Space See

> Webapp pública de visualización en tiempo real de satélites en órbita.
> ~15,000 objetos catalogados por NORAD propagados con SGP4 en el browser.

**Stack:** React 18 · Vite · TypeScript · Tailwind · CesiumJS · satellite.js · Zustand · pnpm

**Deploy:** Vercel (estático, sin backend)

---

## Empezar

```bash
pnpm install
pnpm dev
```

Abre `http://localhost:5173`. Primera carga descarga ~7,000 TLEs de Celestrak (~30s).

## Build

```bash
pnpm build
```

Output en `dist/` — incluye Cesium assets bundled.

## Documentos del proyecto

- [`SPACE_SEE_PLAN.md`](./SPACE_SEE_PLAN.md) — Roadmap completo con checkboxes (MVP + post-MVP)
- [`SPACE_SEE_AEROSPACE_SPECS_ORBITAL.md`](./SPACE_SEE_AEROSPACE_SPECS_ORBITAL.md) — Specs aeroespaciales (propagación, datos, edge cases) por Dra. Elena Vasquez
- [`SPACE_SEE_AEROSPACE_SPECS_VISUAL.md`](./SPACE_SEE_AEROSPACE_SPECS_VISUAL.md) — Specs de visualización + UX por Dr. Marco Bellini (Planetario de Milán)

## Arquitectura

```
Browser
  ├─ React + Resium (CesiumJS)
  ├─ Web Worker SGP4 propaga ~7k satélites a 1 Hz
  └─ Zustand store (satellites, positions Float32Array, selectedId)
        ↑
        │ fetch JSON cada 4h, cache IndexedDB
        ↓
  Celestrak (vía CORS proxy público — sin backend)
```

## Validación científica

Tests sanity en el MVP:
- ISS altitud ∈ [380, 430] km, inclinación ≈ 51.6°
- Hubble altitud ≈ 540 km, inclinación ≈ 28.5°
- GPS BIIRM-2 altitud ≈ 20,180 km, período ~12h
- GOES-16 (GEO) altitud ≈ 35,786 km

## Cliente

B-Drive IT · 2026

## Licencia

MIT
