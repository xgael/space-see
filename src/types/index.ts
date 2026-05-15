// Tipos compartidos del proyecto Space See.
//
// Este módulo es el "contrato" entre la capa de datos/globo (de mi compañero,
// en `src/features/satellites/` y `src/features/globe/`) y la UI no-3D
// (panel, búsqueda, onboarding) que vive en este lado del scaffold.
//
// Convenciones:
// - Re-exporta los tipos canónicos del módulo satellites (`OrbitType`,
//   `SatelliteCategory`, `SatelliteRecord`, `SatellitePosition`) para que
//   exista UN único origen de verdad.
// - Añade tipos propios de la UI: estado del observador, búsquedas, etc.
// - Si más adelante mi compañero amplía `SatelliteRecord` con `cospar`,
//   `operator`, `country`, `purpose`, etc., el panel los consumirá vía la
//   helper `SatelliteRecordUi` que ya los tiene como opcionales.

import type {
  OrbitType as SatOrbitType,
  SatelliteCategory as SatCategory,
  SatelliteRecord as SatRecord,
  SatellitePosition as SatPosition,
} from '@/features/satellites/types'

export type OrbitType = SatOrbitType
export type SatelliteCategory = SatCategory
export type SatelliteRecord = SatRecord
export type SatellitePosition = SatPosition

/**
 * View-model extendido del satélite para uso del panel lateral.
 * Reúne los campos del `SatelliteRecord` base + metadatos opcionales que
 * el data-layer puede completar más adelante (cross-reference SATCAT, etc.).
 *
 * Todos los campos extra son `optional`: la UI debe degradarse limpiamente
 * si todavía no hay metadata.
 */
export interface SatelliteRecordUi extends SatRecord {
  /** Designador internacional COSPAR (YYYY-NNNA), ej. "1998-067A". */
  cospar?: string
  /** Operador (NASA, ESA, SpaceX, ...). */
  operator?: string
  /** País de registro (código ISO-2 o nombre legible). */
  country?: string
  /** Año de lanzamiento. */
  launchYear?: number
  /** Vehículo lanzador. */
  launchVehicle?: string
  /** Propósito en una línea ("Mega-constelación de internet", etc.). */
  purpose?: string
}

/**
 * Posición del observador en superficie, si dio permiso de geolocalización.
 * Si está `null`, la UI muestra prompts en lugar de cálculos de visibilidad.
 */
export interface ObserverLocation {
  /** Latitud geodésica en grados. */
  lat: number
  /** Longitud geodésica en grados [-180, 180]. */
  lon: number
  /** Altitud opcional sobre WGS84 en km (default 0). */
  altKm?: number
}

/**
 * Pase próximo de un satélite sobre el observador.
 * El cálculo es responsabilidad del data-layer (post-MVP); la UI sólo lo pinta.
 */
export interface SatellitePass {
  /** ISO timestamp del inicio del pase. */
  startUtc: string
  /** Duración total del pase en segundos. */
  durationSec: number
  /** Elevación máxima alcanzada en grados [0..90]. */
  maxElevationDeg: number
  /** Azimut al inicio del pase en grados [0..360]. */
  azimuthStartDeg?: number
  /** Azimut al final del pase en grados [0..360]. */
  azimuthEndDeg?: number
}

/**
 * Banderas globales de UI (tour visto, idioma, daltonismo, etc.).
 * Persistidas selectivamente en localStorage por el componente que las usa.
 */
export interface UiFlags {
  tourSeen: boolean
}
