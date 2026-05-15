// Estado en vivo del satélite: refresca cada 1s leyendo el store.

import { useEffect, useState } from 'react'
import { useSpaceSeeStore } from '@/app/store'
import { useUiStore } from '@/store/useUiStore'
import { formatAltKm, formatLat, formatLon, formatVel } from '@/lib/format'
import { elevationDeg } from '@/lib/visibility'
import { readPosition } from '@/lib/positions'

interface PanelLiveStateProps {
  noradId: number
}

export function PanelLiveState({ noradId }: PanelLiveStateProps) {
  // Forzar re-render cada 1s aunque la referencia del Float32Array no haya
  // cambiado todavía. Esto mantiene el badge "elevación" responsivo y muestra
  // claramente si el worker se está atrasando.
  const [, setTick] = useState(0)
  useEffect(() => {
    const i = window.setInterval(() => setTick((t) => t + 1), 1000)
    return () => window.clearInterval(i)
  }, [])

  const positions = useSpaceSeeStore((s) => s.positions)
  const noradIndex = useSpaceSeeStore((s) => s.noradIndex)
  const observer = useUiStore((s) => s.observer)

  const pos = readPosition(positions, noradIndex, noradId)

  let elevation: number | null = null
  if (pos && observer) {
    elevation = elevationDeg(
      observer.lat,
      observer.lon,
      observer.altKm ?? 0,
      pos.lat,
      pos.lon,
      pos.alt,
    )
  }
  const visible = elevation != null && elevation > 0

  return (
    <section className="border-t border-space-gray/30 px-5 py-4">
      <h3 className="mb-3 text-xs font-semibold uppercase tracking-widest text-space-text-dim">
        Estado en vivo
      </h3>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
        <div>
          <dt className="text-xs text-space-text-dim">Latitud</dt>
          <dd className="font-mono tabular-nums text-space-text">
            {pos ? formatLat(pos.lat) : '—'}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-space-text-dim">Longitud</dt>
          <dd className="font-mono tabular-nums text-space-text">
            {pos ? formatLon(pos.lon) : '—'}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-space-text-dim">Altitud</dt>
          <dd className="font-mono tabular-nums text-space-text">
            {pos ? formatAltKm(pos.alt) : '—'}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-space-text-dim">Velocidad</dt>
          <dd className="font-mono tabular-nums text-space-text">
            {pos ? formatVel(pos.vel) : '—'}
          </dd>
        </div>
      </dl>

      <div className="mt-3 flex items-center gap-2">
        {observer == null ? (
          <span className="inline-flex items-center gap-1.5 rounded border border-space-gray bg-space-gray/10 px-2 py-1 text-xs text-space-text-dim">
            <span className="h-1.5 w-1.5 rounded-full bg-space-gray" aria-hidden />
            Sin observador
          </span>
        ) : visible ? (
          <span className="inline-flex items-center gap-1.5 rounded border border-space-green bg-space-green/10 px-2 py-1 text-xs font-medium text-space-green">
            <span className="h-1.5 w-1.5 rounded-full bg-space-green" aria-hidden />
            Visible · elev {elevation!.toFixed(1)}°
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded border border-space-gray bg-space-gray/10 px-2 py-1 text-xs text-space-text-dim">
            <span className="h-1.5 w-1.5 rounded-full bg-space-gray" aria-hidden />
            Bajo horizonte
          </span>
        )}
      </div>
    </section>
  )
}
