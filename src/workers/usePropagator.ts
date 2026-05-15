// Hook React que orquesta el worker SGP4: spawnea, inicializa con el catálogo
// y dispara un tick cada N ms entregando el Float32Array al store.

import { useEffect, useRef } from 'react'
import type {
  SatelliteRecord,
  WorkerRequest,
  WorkerResponse,
} from '@/features/satellites/types'

interface UsePropagatorOptions {
  /** Catálogo a propagar. Si está vacío, el hook no spawnea worker. */
  satellites: SatelliteRecord[]
  /** Período del tick en ms (default 1000 = 1 Hz). */
  intervalMs?: number
  /** Callback con las posiciones recién propagadas. */
  onPositions: (positions: Float32Array, date: number) => void
}

/**
 * Spawnea un Worker ES Module único, lo inicializa con el catálogo
 * y le pide propagación cada `intervalMs`. Limpieza completa en unmount.
 */
export function usePropagator({
  satellites,
  intervalMs = 1000,
  onPositions,
}: UsePropagatorOptions): void {
  // Mantenemos el callback en ref para no recrear el worker cuando cambia.
  const onPositionsRef = useRef(onPositions)
  useEffect(() => {
    onPositionsRef.current = onPositions
  }, [onPositions])

  useEffect(() => {
    if (satellites.length === 0) return

    // Vite resuelve este import como ES Module Worker.
    const worker = new Worker(
      new URL('./sgp4.worker.ts', import.meta.url),
      { type: 'module' },
    )

    let timer: number | undefined
    let ready = false
    let pending = false

    const requestTick = () => {
      if (!ready || pending) return
      pending = true
      const req: WorkerRequest = { type: 'propagate', date: Date.now() }
      worker.postMessage(req)
    }

    worker.onmessage = (ev: MessageEvent<WorkerResponse>) => {
      const msg = ev.data
      if (msg.type === 'ready') {
        ready = true
        // Primer tick inmediato + scheduling regular.
        requestTick()
        timer = window.setInterval(requestTick, intervalMs)
        return
      }
      if (msg.type === 'positions') {
        pending = false
        onPositionsRef.current(msg.positions, msg.date)
        return
      }
    }

    worker.onerror = (err) => {
      // Si el worker explota, loggear y desistir. La UI puede operar sin posiciones.
      console.error('[space-see] sgp4 worker error', err)
    }

    // Init: enviar el catálogo entero (no transferimos porque el main lo sigue usando).
    const initReq: WorkerRequest = { type: 'init', satellites }
    worker.postMessage(initReq)

    return () => {
      if (timer !== undefined) window.clearInterval(timer)
      worker.terminate()
    }
  }, [satellites, intervalMs])
}
