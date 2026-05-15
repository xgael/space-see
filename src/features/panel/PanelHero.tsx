// Hero header del panel: nombre + NORAD + chips de categoría y órbita.

import type { SatelliteRecord, SatelliteRecordUi } from '@/types'
import {
  categoryLabel,
  categoryTextClass,
  categoryBorderClass,
  orbitTypeLabel,
  orbitTypeTextClass,
  orbitTypeBorderClass,
} from '@/lib/category'

interface PanelHeroProps {
  sat: SatelliteRecord
}

export function PanelHero({ sat }: PanelHeroProps) {
  // Aceptamos `SatelliteRecord` y leemos metadata extra de la vista UI
  // (que son todos opcionales). Si el data-layer aún no la enriqueció,
  // simplemente no la pintamos.
  const ui = sat as SatelliteRecordUi
  return (
    <header className="flex flex-col gap-2 px-5 pb-4 pt-5">
      <h2 className="font-mono text-2xl leading-tight text-space-text break-words">
        {sat.name}
      </h2>
      <p className="font-mono text-sm tabular-nums text-space-text-dim">
        NORAD {sat.noradId}
        {ui.cospar ? <span className="ml-2 text-space-gray">· {ui.cospar}</span> : null}
      </p>
      <div className="mt-1 flex flex-wrap gap-2">
        <span
          className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium uppercase tracking-wide ${orbitTypeBorderClass[sat.orbitType]} ${orbitTypeTextClass[sat.orbitType]}`}
          title={orbitTypeLabel[sat.orbitType]}
        >
          {sat.orbitType}
        </span>
        <span
          className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium ${categoryBorderClass[sat.category]} ${categoryTextClass[sat.category]}`}
        >
          {categoryLabel[sat.category]}
        </span>
      </div>
    </header>
  )
}
