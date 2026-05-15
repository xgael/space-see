// Clasificación de órbitas y mapeo a categoría/color de la paleta aerospace.
// Reglas tomadas del SPACE_SEE_AEROSPACE_SPECS_ORBITAL.md sección 4.

import type { OrbitType, SatelliteCategory } from './types'

// Constantes físicas para derivar altitud desde mean motion (rev/día)
// a = (GM / n^2)^(1/3) con n en rad/s; altitud = a - R_tierra.
const EARTH_MU_KM3_S2 = 398600.4418 // GM terrestre, km^3/s^2
const EARTH_RADIUS_KM = 6378.137 // WGS84 ecuatorial

/**
 * Convierte mean motion (rev/día) a altitud media aproximada en km
 * usando la tercera ley de Kepler (órbita circular equivalente).
 * Sirve para clasificación rápida sin tener que propagar.
 */
export function meanMotionToAltitudeKm(meanMotionRevDay: number): number {
  if (meanMotionRevDay <= 0) return 0
  // rev/día -> rad/s
  const n = (meanMotionRevDay * 2 * Math.PI) / 86400
  const semiMajorAxisKm = Math.cbrt(EARTH_MU_KM3_S2 / (n * n))
  return semiMajorAxisKm - EARTH_RADIUS_KM
}

/**
 * Clasifica el tipo de órbita según altitud media, inclinación y excentricidad.
 * Orden de checks importa: SSO antes que LEO genérico, GEO antes que MEO.
 */
export function classifyOrbit(
  altKm: number,
  inclinationDeg: number,
  eccentricity: number,
): OrbitType {
  // HEO domina: excentricidad alta = elíptica tipo Molniya
  if (eccentricity > 0.25) return 'HEO'

  // SSO: LEO con inclinación cuasi-polar retrógrada (97-100°)
  if (altKm < 2000 && inclinationDeg >= 97 && inclinationDeg <= 100) return 'SSO'

  if (altKm < 2000) return 'LEO'

  // GEO: rango estrecho de altitud, casi ecuatorial, casi circular
  if (
    altKm >= 35586 &&
    altKm <= 35986 &&
    inclinationDeg < 1 &&
    eccentricity < 0.01
  ) {
    return 'GEO'
  }

  return 'MEO'
}

/**
 * Paleta aerospace (NO negociable, según specs visuales del Dr. Bellini).
 * Mapea cada categoría a su color hex canónico.
 */
export const CATEGORY_COLORS: Record<SatelliteCategory, string> = {
  station: '#ffffff', // ISS/Tiangong: blanco con glow
  starlink: '#4af0ff', // LEO comms cyan suave
  oneweb: '#4af0ff', // LEO comms (mismo bucket visual)
  gps: '#f0c14a', // MEO navegación ámbar
  galileo: '#f0c14a',
  glonass: '#f0c14a',
  beidou: '#f0c14a',
  iridium: '#50c878', // LEO comms operativos -> verde para distinguir de Starlink
  science: '#c850c0', // Hubble y similares -> magenta
  geo: '#ff8c42', // GEO comerciales -> naranja
  other: '#6a6a6a',
}

/**
 * Deriva la categoría a partir del grupo Celestrak del que vino el TLE.
 * Si el grupo es desconocido, devuelve `other`.
 */
export function categoryFromGroup(group: string): SatelliteCategory {
  switch (group) {
    case 'stations':
      return 'station'
    case 'starlink':
      return 'starlink'
    case 'oneweb':
      return 'oneweb'
    case 'gps-ops':
      return 'gps'
    case 'galileo':
      return 'galileo'
    case 'glo-ops':
      return 'glonass'
    case 'beidou':
      return 'beidou'
    case 'iridium-NEXT':
      return 'iridium'
    case 'science':
      return 'science'
    case 'geo':
      return 'geo'
    default:
      return 'other'
  }
}

/** Color asociado a una categoría. */
export function colorForCategory(cat: SatelliteCategory): string {
  return CATEGORY_COLORS[cat]
}
