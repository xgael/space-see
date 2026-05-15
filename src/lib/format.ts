// Formateo numérico y temporal con convenciones aerospaciales.
// Todos los formatters usan `Intl` para localizar correctamente,
// pero el panel garantiza `tabular-nums` con la utility class de Tailwind.

const NUM_5 = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 5,
  maximumFractionDigits: 5,
})
const NUM_3 = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 3,
  maximumFractionDigits: 3,
})
const NUM_1 = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})
const NUM_4 = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 4,
  maximumFractionDigits: 4,
})

/** Latitud en grados con 5 decimales y sufijo N/S, signo absorbido. */
export const formatLat = (deg: number): string => {
  const ns = deg >= 0 ? 'N' : 'S'
  return `${NUM_5.format(Math.abs(deg))}° ${ns}`
}

/** Longitud en grados con 5 decimales y sufijo E/W. */
export const formatLon = (deg: number): string => {
  const ew = deg >= 0 ? 'E' : 'W'
  return `${NUM_5.format(Math.abs(deg))}° ${ew}`
}

/** Altitud en km con 1 decimal. */
export const formatAltKm = (km: number): string => `${NUM_1.format(km)} km`

/** Velocidad en km/s con 3 decimales. */
export const formatVel = (kms: number): string => `${NUM_3.format(kms)} km/s`

/** Inclinación en grados con 4 decimales. */
export const formatInclination = (deg: number): string =>
  `${NUM_4.format(deg)}°`

/** Excentricidad con 4 decimales (siempre <1). */
export const formatEccentricity = (e: number): string => NUM_4.format(e)

/** Período orbital en minutos con 2 decimales. */
export const formatPeriodMin = (min: number): string => `${min.toFixed(2)} min`

/** Días enteros entre un epoch ms y ahora. Positivo si el epoch es pasado. */
export const daysSinceEpoch = (epochMs: number, nowMs: number = Date.now()): number =>
  Math.floor((nowMs - epochMs) / 86_400_000)

/** ISO compacto YYYY-MM-DD HH:MM UTC. */
export const formatEpoch = (epochMs: number): string => {
  const d = new Date(epochMs)
  const pad = (n: number) => n.toString().padStart(2, '0')
  return (
    `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ` +
    `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())} UTC`
  )
}

/**
 * Período orbital en minutos a partir del mean motion (revs/día).
 * Devuelve 0 si meanMotion es 0 o negativo (defensivo).
 */
export const periodMinutesFromMeanMotion = (meanMotionRevDay: number): number =>
  meanMotionRevDay > 0 ? 1440 / meanMotionRevDay : 0

/**
 * Perigeo/apogeo aproximados (km sobre WGS84) dado el semieje mayor
 * aproximado por altitud media + excentricidad.
 * Sólo para mostrar al usuario; no apto para cálculos críticos.
 */
export const perigeeApogeeKm = (
  meanAltKm: number,
  eccentricity: number,
): { perigeeKm: number; apogeeKm: number } => {
  const earthR = 6371
  const a = meanAltKm + earthR
  return {
    perigeeKm: a * (1 - eccentricity) - earthR,
    apogeeKm: a * (1 + eccentricity) - earthR,
  }
}

/** Hora local corta del día (HH:MM) para una fecha ISO. */
export const formatLocalTime = (iso: string): string => {
  const d = new Date(iso)
  const pad = (n: number) => n.toString().padStart(2, '0')
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** Duración en segundos -> "Xm Ys". */
export const formatDuration = (sec: number): string => {
  const m = Math.floor(sec / 60)
  const s = Math.round(sec % 60)
  return `${m}m ${s.toString().padStart(2, '0')}s`
}
