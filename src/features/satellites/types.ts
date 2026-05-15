// Tipos para datos satelitales: crudo (Celestrak), procesado y posiciones propagadas.

/** Tipo de órbita clasificado a partir de altitud, inclinación y excentricidad. */
export type OrbitType = 'LEO' | 'MEO' | 'GEO' | 'HEO' | 'SSO'

/** Categoría visual / funcional usada para color y filtros del panel. */
export type SatelliteCategory =
  | 'station'
  | 'starlink'
  | 'oneweb'
  | 'gps'
  | 'galileo'
  | 'glonass'
  | 'beidou'
  | 'iridium'
  | 'science'
  | 'geo'
  | 'other'

/**
 * Forma cruda que llega de Celestrak cuando se consume `FORMAT=tle`.
 * Las 3 líneas TLE (nombre + L1 + L2) ya partidas. Se parsean en el frontend
 * con `satellite.twoline2satrec` dentro del worker.
 */
export interface SatelliteRaw {
  name: string
  tleLine1: string
  tleLine2: string
  /** Slug del grupo Celestrak (`stations`, `starlink`, ...). */
  group: string
}

/**
 * Forma procesada lista para usarse en la app: trae NORAD ID extraído del TLE,
 * tipo de órbita derivado, color asignado y categoría para filtros.
 */
export interface SatelliteRecord {
  /** NORAD Catalog ID (entero positivo). */
  noradId: number
  /** Nombre legible (línea 0 del TLE, ya trimeada). */
  name: string
  /** Línea 1 cruda del TLE. */
  tleLine1: string
  /** Línea 2 cruda del TLE. */
  tleLine2: string
  /** Categoría derivada del grupo Celestrak para coloreo y filtros. */
  category: SatelliteCategory
  /** Tipo de órbita derivado de la geometría. */
  orbitType: OrbitType
  /** Color hex (`#rrggbb`) que coincide con la paleta aerospace. */
  color: string
  /** Fecha de época del TLE en ms epoch UTC, útil para badge "TLE viejo". */
  epochMs: number
  /** Inclinación en grados (sacada de TLE para clasificación rápida). */
  inclinationDeg: number
  /** Excentricidad (decimal 0..1). */
  eccentricity: number
  /** Movimiento medio en revoluciones por día (de TLE). */
  meanMotionRevDay: number
  /** Altitud media aproximada en km (calculada a partir de meanMotion). */
  altitudeApproxKm: number
}

/**
 * Resultado de una propagación instantánea para un satélite seleccionado.
 * El renderer principal no usa esto: usa el Float32Array transferable.
 */
export interface SatellitePosition {
  /** Latitud geodésica en grados. */
  lat: number
  /** Longitud geodésica en grados [-180, 180]. */
  lon: number
  /** Altitud sobre WGS84 en km. */
  alt: number
  /** Magnitud de velocidad orbital en km/s. */
  vel: number
  /** Vector ECEF en km (x, y, z) — útil para Cesium Cartesian3.fromArray. */
  ecef: [number, number, number]
}

/**
 * Mensaje main -> worker: pedir propagación de TODOS los satélites
 * (el worker mantiene el catálogo cacheado tras un `init`).
 */
export interface PropagateRequest {
  type: 'propagate'
  /** Timestamp en ms desde epoch UNIX UTC. */
  date: number
}

/**
 * Mensaje main -> worker: cargar el catálogo de satélites.
 * El worker parsea los TLEs a satrec una sola vez y los retiene.
 */
export interface InitRequest {
  type: 'init'
  satellites: SatelliteRecord[]
}

/** Mensaje main -> worker (unión). */
export type WorkerRequest = InitRequest | PropagateRequest

/**
 * Mensaje worker -> main: lista lista para renderear.
 * `positions` es un Float32Array de 4 floats por sat: [lon, lat, alt, vel].
 * El orden coincide con el orden de `satellites` enviado en `init`.
 */
export interface PropagateResponse {
  type: 'positions'
  date: number
  positions: Float32Array
}

/** Mensaje worker -> main: confirma init terminado. */
export interface InitResponse {
  type: 'ready'
  count: number
}

/** Mensaje worker -> main (unión). */
export type WorkerResponse = InitResponse | PropagateResponse
