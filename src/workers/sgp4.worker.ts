/// <reference lib="webworker" />
// Worker SGP4: parsea TLEs a satrec una vez y propaga el catálogo entero
// cada vez que el main pide un tick. Devuelve Float32Array transferable.

import {
  eciToGeodetic,
  gstime,
  propagate,
  twoline2satrec,
  type EciVec3,
  type Kilometer,
  type KilometerPerSecond,
  type SatRec,
} from 'satellite.js'
import type {
  InitResponse,
  PropagateResponse,
  SatelliteRecord,
  WorkerRequest,
} from '@/features/satellites/types'

// Catálogo cacheado dentro del worker.
let satrecs: SatRec[] = []
let count = 0

/** Convierte una posición geodésica + magnitudes a entrada Float32Array. */
function isVec3(v: unknown): v is EciVec3<number> {
  return (
    typeof v === 'object' &&
    v !== null &&
    'x' in (v as object) &&
    'y' in (v as object) &&
    'z' in (v as object)
  )
}

/** Inicializa el catálogo: parsea todos los TLE a satrec. */
function init(satellites: SatelliteRecord[]): InitResponse {
  satrecs = []
  for (const s of satellites) {
    try {
      const rec = twoline2satrec(s.tleLine1, s.tleLine2)
      satrecs.push(rec)
    } catch {
      // Algunos TLEs con checksum corrupto: empujamos un satrec inválido
      // para mantener el índice alineado con el catálogo del main thread.
      satrecs.push({} as SatRec)
    }
  }
  count = satrecs.length
  return { type: 'ready', count }
}

/** Propaga todo el catálogo y devuelve [lon, lat, alt, vel] x N. */
function tick(dateMs: number): PropagateResponse {
  const date = new Date(dateMs)
  const gmst = gstime(date)
  const buf = new Float32Array(count * 4)

  for (let i = 0; i < count; i++) {
    const rec = satrecs[i]
    // Defensa contra satrecs inválidos del init.
    if (!rec || typeof (rec as SatRec).no !== 'number') {
      buf[i * 4] = 0
      buf[i * 4 + 1] = 0
      buf[i * 4 + 2] = -1 // altitud negativa = "ignorar"
      buf[i * 4 + 3] = 0
      continue
    }

    const pv = propagate(rec, date)
    const pos = pv.position as EciVec3<Kilometer> | boolean
    const vel = pv.velocity as EciVec3<KilometerPerSecond> | boolean

    if (!isVec3(pos)) {
      buf[i * 4] = 0
      buf[i * 4 + 1] = 0
      buf[i * 4 + 2] = -1
      buf[i * 4 + 3] = 0
      continue
    }

    const geo = eciToGeodetic(pos, gmst)
    // satellite.js devuelve lon/lat en radianes; convertimos a grados.
    const lonDeg = (geo.longitude * 180) / Math.PI
    const latDeg = (geo.latitude * 180) / Math.PI

    let speed = 0
    if (isVec3(vel)) {
      speed = Math.sqrt(vel.x * vel.x + vel.y * vel.y + vel.z * vel.z)
    }

    buf[i * 4] = lonDeg
    buf[i * 4 + 1] = latDeg
    buf[i * 4 + 2] = geo.height
    buf[i * 4 + 3] = speed
  }

  return { type: 'positions', date: dateMs, positions: buf }
}

self.onmessage = (ev: MessageEvent<WorkerRequest>) => {
  const msg = ev.data
  if (msg.type === 'init') {
    const resp = init(msg.satellites)
    ;(self as DedicatedWorkerGlobalScope).postMessage(resp)
    return
  }
  if (msg.type === 'propagate') {
    const resp = tick(msg.date)
    // Transferible: ahorra copia del buffer hacia el main thread.
    ;(self as DedicatedWorkerGlobalScope).postMessage(resp, [
      resp.positions.buffer,
    ])
    return
  }
}
