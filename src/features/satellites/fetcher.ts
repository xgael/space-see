// Capa de fetch + cache + dedupe del catálogo Celestrak.
// Como Celestrak no expone CORS, todas las requests pasan por un proxy público.
// Cache en IndexedDB con TTL configurable (4h por defecto).

import {
  categoryFromGroup,
  classifyOrbit,
  colorForCategory,
  meanMotionToAltitudeKm,
} from './classify'
import type { SatelliteRaw, SatelliteRecord } from './types'

/** Grupos Celestrak que consumimos para el MVP, en orden de prioridad. */
export const CELESTRAK_GROUPS = [
  'stations',
  'starlink',
  'gps-ops',
  'galileo',
  'glo-ops',
  'beidou',
  'iridium-NEXT',
  'oneweb',
  'science',
] as const

export type CelestrakGroup = (typeof CELESTRAK_GROUPS)[number]

/** TTL de la cache de catálogo en ms (4 horas). */
const CACHE_TTL_MS = 4 * 60 * 60 * 1000

/** Nombre de la DB y store en IndexedDB. */
const DB_NAME = 'space-see'
const DB_VERSION = 1
const STORE_CATALOG = 'catalog'
const CATALOG_KEY = 'catalog-v1'

/** Proxy CORS público (alternativas: api.allorigins.win, corsproxy.io). */
function proxyUrl(target: string): string {
  return `https://corsproxy.io/?${encodeURIComponent(target)}`
}

function groupUrl(group: CelestrakGroup): string {
  // FORMAT=tle devuelve 3 líneas por satélite (nombre + L1 + L2).
  // Lo preferimos sobre JSON porque satellite.js v5 consume TLE directo.
  return proxyUrl(
    `https://celestrak.org/NORAD/elements/gp.php?GROUP=${group}&FORMAT=tle`,
  )
}

/** Abre (o crea) la IndexedDB para la cache del catálogo. */
function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(STORE_CATALOG)) {
        db.createObjectStore(STORE_CATALOG)
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

interface CachedCatalog {
  fetchedAt: number
  records: SatelliteRecord[]
}

/** Lee la cache (devuelve null si no existe o expiró). */
async function readCache(): Promise<CachedCatalog | null> {
  try {
    const db = await openDb()
    return await new Promise<CachedCatalog | null>((resolve) => {
      const tx = db.transaction(STORE_CATALOG, 'readonly')
      const store = tx.objectStore(STORE_CATALOG)
      const req = store.get(CATALOG_KEY)
      req.onsuccess = () => {
        const value = req.result as CachedCatalog | undefined
        if (!value) {
          resolve(null)
          return
        }
        if (Date.now() - value.fetchedAt > CACHE_TTL_MS) {
          resolve(null)
          return
        }
        resolve(value)
      }
      req.onerror = () => resolve(null)
    })
  } catch {
    return null
  }
}

/** Escribe la cache. Silencia errores (storage lleno, modo privado, etc.). */
async function writeCache(records: SatelliteRecord[]): Promise<void> {
  try {
    const db = await openDb()
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_CATALOG, 'readwrite')
      const store = tx.objectStore(STORE_CATALOG)
      const payload: CachedCatalog = { fetchedAt: Date.now(), records }
      store.put(payload, CATALOG_KEY)
      tx.oncomplete = () => resolve()
      tx.onerror = () => resolve()
      tx.onabort = () => resolve()
    })
  } catch {
    // Sin cache es peor pero no fatal.
  }
}

/**
 * Parsea el cuerpo TLE de un grupo (3 líneas por satélite).
 * Devuelve array de `SatelliteRaw` listos para procesar.
 */
function parseTleBody(body: string, group: CelestrakGroup): SatelliteRaw[] {
  const lines = body.split(/\r?\n/).map((l) => l.trimEnd())
  const out: SatelliteRaw[] = []
  for (let i = 0; i + 2 < lines.length; i += 3) {
    const name = lines[i].trim()
    const l1 = lines[i + 1]
    const l2 = lines[i + 2]
    if (!name || !l1 || !l2) continue
    if (!l1.startsWith('1 ') || !l2.startsWith('2 ')) continue
    out.push({ name, tleLine1: l1, tleLine2: l2, group })
  }
  return out
}

/**
 * Extrae epoch (ms epoch UTC) de la línea 1 de un TLE.
 * Columnas 19-32: YYDDD.DDDDDDDD.
 */
function epochFromTleLine1(l1: string): number {
  const yy = parseInt(l1.substring(18, 20), 10)
  const dayOfYear = parseFloat(l1.substring(20, 32))
  if (!Number.isFinite(yy) || !Number.isFinite(dayOfYear)) return 0
  const year = yy < 57 ? 2000 + yy : 1900 + yy
  // Día 1.0 = 1 de enero 00:00 UTC.
  const jan1 = Date.UTC(year, 0, 1, 0, 0, 0)
  return jan1 + (dayOfYear - 1) * 86400000
}

/** Extrae NORAD ID de la línea 1 (columnas 3-7). */
function noradIdFromTleLine1(l1: string): number {
  const id = parseInt(l1.substring(2, 7).trim(), 10)
  return Number.isFinite(id) ? id : 0
}

/** Extrae inclinación (grados) de la línea 2 (columnas 9-16). */
function inclinationFromTleLine2(l2: string): number {
  return parseFloat(l2.substring(8, 16)) || 0
}

/** Extrae excentricidad de la línea 2 (columnas 27-33, formato decimal implícito). */
function eccentricityFromTleLine2(l2: string): number {
  // El campo es "NNNNNNN" => 0.NNNNNNN
  const raw = l2.substring(26, 33).trim()
  const e = parseFloat('0.' + raw)
  return Number.isFinite(e) ? e : 0
}

/** Extrae mean motion (rev/día) de la línea 2 (columnas 53-63). */
function meanMotionFromTleLine2(l2: string): number {
  return parseFloat(l2.substring(52, 63)) || 0
}

/**
 * Transforma un `SatelliteRaw` en un `SatelliteRecord` listo para la app:
 * NORAD ID, categoría, color, tipo de órbita, altitud aprox, etc.
 */
function enrich(raw: SatelliteRaw): SatelliteRecord | null {
  const noradId = noradIdFromTleLine1(raw.tleLine1)
  if (!noradId) return null
  const inclinationDeg = inclinationFromTleLine2(raw.tleLine2)
  const eccentricity = eccentricityFromTleLine2(raw.tleLine2)
  const meanMotion = meanMotionFromTleLine2(raw.tleLine2)
  const altitudeApproxKm = meanMotionToAltitudeKm(meanMotion)
  const orbitType = classifyOrbit(altitudeApproxKm, inclinationDeg, eccentricity)
  const category = categoryFromGroup(raw.group)
  const color = colorForCategory(category)
  const epochMs = epochFromTleLine1(raw.tleLine1)

  return {
    noradId,
    name: raw.name,
    tleLine1: raw.tleLine1,
    tleLine2: raw.tleLine2,
    category,
    orbitType,
    color,
    epochMs,
    inclinationDeg,
    eccentricity,
    meanMotionRevDay: meanMotion,
    altitudeApproxKm,
  }
}

/**
 * Hace fetch de un grupo y devuelve `SatelliteRaw[]`.
 * Cualquier error (network, 4xx, 5xx) se loggea y devuelve [] para no
 * tumbar al resto del catálogo (graceful degradation).
 */
async function fetchGroup(group: CelestrakGroup): Promise<SatelliteRaw[]> {
  try {
    const res = await fetch(groupUrl(group))
    if (!res.ok) {
      console.warn(`[space-see] Celestrak ${group} -> HTTP ${res.status}`)
      return []
    }
    const body = await res.text()
    return parseTleBody(body, group)
  } catch (err) {
    console.warn(`[space-see] Celestrak ${group} -> fetch error`, err)
    return []
  }
}

/**
 * Fetcha todos los grupos en paralelo, los merguea, deduplica por NORAD ID
 * y los enriquece. Si hay cache fresca, la devuelve sin tocar red.
 *
 * `priority` decide qué categoría gana cuando un satélite aparece en varios
 * grupos (p.ej. ISS en `stations` y en `active`): el primero en
 * `CELESTRAK_GROUPS` gana.
 */
export async function fetchCatalog(
  options: { force?: boolean } = {},
): Promise<SatelliteRecord[]> {
  if (!options.force) {
    const cached = await readCache()
    if (cached) return cached.records
  }

  const results = await Promise.all(CELESTRAK_GROUPS.map((g) => fetchGroup(g)))

  // Dedupe por NORAD ID respetando prioridad de grupo (índice más bajo = mejor).
  const byNorad = new Map<number, SatelliteRecord>()
  for (let i = 0; i < results.length; i++) {
    const raws = results[i]
    for (const raw of raws) {
      const rec = enrich(raw)
      if (!rec) continue
      if (!byNorad.has(rec.noradId)) {
        byNorad.set(rec.noradId, rec)
      }
    }
  }

  const records = Array.from(byNorad.values())
  // Persiste cache solo si efectivamente bajamos algo útil.
  if (records.length > 0) {
    await writeCache(records)
  }
  return records
}
