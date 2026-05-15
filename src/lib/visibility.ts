// Cálculo simple de elevación de un satélite sobre un observador.
// Esta es una aproximación esférica suficiente para badges "Visible /
// Bajo horizonte". El data-layer/worker se encarga del SGP4 real; este
// helper sólo opera sobre lat/lon/alt ya propagados.
//
// Modelo: Tierra esférica de radio 6371 km. Convierte ambos puntos a ECEF
// y proyecta el vector observador→satélite sobre la vertical local del
// observador (radial). Elevación = arcsen(proy / |vector|).

const EARTH_R_KM = 6371

const deg2rad = (d: number) => (d * Math.PI) / 180
const rad2deg = (r: number) => (r * 180) / Math.PI

/**
 * Convierte coordenadas geodésicas (lat, lon, alt sobre superficie en km)
 * a ECEF aproximado en km usando esfera (suficiente para badges, no para
 * propagación). Para producción real, usar satellite.geodeticToEcf().
 */
const geodeticToEcef = (
  latDeg: number,
  lonDeg: number,
  altKm: number,
): [number, number, number] => {
  const lat = deg2rad(latDeg)
  const lon = deg2rad(lonDeg)
  const r = EARTH_R_KM + altKm
  return [r * Math.cos(lat) * Math.cos(lon), r * Math.cos(lat) * Math.sin(lon), r * Math.sin(lat)]
}

/**
 * Elevación del satélite sobre el horizonte del observador en grados.
 * Negativa si está bajo el horizonte.
 */
export const elevationDeg = (
  observerLat: number,
  observerLon: number,
  observerAltKm: number,
  satLat: number,
  satLon: number,
  satAltKm: number,
): number => {
  const [ox, oy, oz] = geodeticToEcef(observerLat, observerLon, observerAltKm)
  const [sx, sy, sz] = geodeticToEcef(satLat, satLon, satAltKm)
  const dx = sx - ox
  const dy = sy - oy
  const dz = sz - oz
  const norm = Math.hypot(dx, dy, dz)
  if (norm === 0) return 90
  // Vertical local (normalizada) del observador = vector ECEF del observador / |...|
  const onorm = Math.hypot(ox, oy, oz) || 1
  const dot = (dx * ox + dy * oy + dz * oz) / (norm * onorm)
  return rad2deg(Math.asin(Math.max(-1, Math.min(1, dot))))
}

/** True si la elevación es mayor a 0° (sobre el horizonte). */
export const isVisible = (
  observerLat: number,
  observerLon: number,
  observerAltKm: number,
  satLat: number,
  satLon: number,
  satAltKm: number,
): boolean =>
  elevationDeg(
    observerLat,
    observerLon,
    observerAltKm,
    satLat,
    satLon,
    satAltKm,
  ) > 0
