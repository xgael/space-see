// Lee una `SatellitePosition` para un NORAD dado desde el Float32Array
// que produce el worker SGP4. Layout: [lon, lat, alt, vel] x N donde el
// índice del satélite en el array sale del `noradIndex` del store del compañero.

import type { SatellitePosition } from '@/types'

const FLOATS_PER_SAT = 4

/**
 * Devuelve la posición instantánea o `null` si todavía no hay datos
 * (o el NORAD ID no está en el índice).
 */
export const readPosition = (
  positions: Float32Array | null,
  noradIndex: Map<number, number>,
  noradId: number,
): SatellitePosition | null => {
  if (!positions) return null
  const idx = noradIndex.get(noradId)
  if (idx === undefined) return null
  const base = idx * FLOATS_PER_SAT
  if (base + 3 >= positions.length) return null
  const lon = positions[base]
  const lat = positions[base + 1]
  const alt = positions[base + 2]
  const vel = positions[base + 3]
  if (Number.isNaN(lon) || Number.isNaN(lat) || Number.isNaN(alt)) return null
  // ecef no está disponible en el array compacto del worker; los consumidores
  // del panel no lo necesitan (sólo el renderer 3D), así que pasamos zeros.
  return { lon, lat, alt, vel, ecef: [0, 0, 0] }
}
