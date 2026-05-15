// Footer técnico: TLE epoch + advertencia si es viejo.

import type { SatelliteRecord } from '@/types'
import { Tooltip } from '@/ui/Tooltip'
import { daysSinceEpoch, formatEpoch } from '@/lib/format'

interface PanelFooterProps {
  sat: SatelliteRecord
}

export function PanelFooter({ sat }: PanelFooterProps) {
  const days = daysSinceEpoch(sat.epochMs)
  const stale = days > 14

  return (
    <footer className="border-t border-space-gray/30 px-5 py-4">
      <div className="flex items-start justify-between gap-3 text-xs">
        <div>
          <div className="text-space-text-dim">
            TLE epoch
            <Tooltip
              label="epoch del TLE"
              text="Momento exacto al que corresponden los datos orbitales. Cuanto más viejos, más drift en la predicción."
            />
          </div>
          <div className="font-mono tabular-nums text-space-text">
            {formatEpoch(sat.epochMs)}
          </div>
        </div>
        {stale ? (
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded border border-space-amber bg-space-amber/10 px-2 py-1 font-medium text-space-amber">
            <span className="h-1.5 w-1.5 rounded-full bg-space-amber" aria-hidden />
            {days} días — desactualizado
          </span>
        ) : (
          <span className="font-mono tabular-nums text-space-text-dim">
            {days} {days === 1 ? 'día' : 'días'}
          </span>
        )}
      </div>
    </footer>
  )
}
