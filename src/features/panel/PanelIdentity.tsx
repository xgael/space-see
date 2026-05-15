// Bloque "Identidad": operador, país, año, propósito.
// Si el data-layer todavía no completó la metadata, muestra placeholders.

import type { SatelliteRecord, SatelliteRecordUi } from '@/types'

interface PanelIdentityProps {
  sat: SatelliteRecord
}

const Placeholder = () => <span className="text-space-gray">—</span>

export function PanelIdentity({ sat }: PanelIdentityProps) {
  const ui = sat as SatelliteRecordUi
  return (
    <section className="border-t border-space-gray/30 px-5 py-4">
      <h3 className="mb-3 text-xs font-semibold uppercase tracking-widest text-space-text-dim">
        Identidad
      </h3>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
        <div>
          <dt className="text-xs text-space-text-dim">Operador</dt>
          <dd className="text-space-text">{ui.operator ?? <Placeholder />}</dd>
        </div>
        <div>
          <dt className="text-xs text-space-text-dim">País</dt>
          <dd className="text-space-text">{ui.country ?? <Placeholder />}</dd>
        </div>
        <div>
          <dt className="text-xs text-space-text-dim">Año</dt>
          <dd className="font-mono tabular-nums text-space-text">
            {ui.launchYear ?? <Placeholder />}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-space-text-dim">Vehículo</dt>
          <dd className="text-space-text">{ui.launchVehicle ?? <Placeholder />}</dd>
        </div>
        <div className="col-span-2">
          <dt className="text-xs text-space-text-dim">Propósito</dt>
          <dd className="text-space-text">{ui.purpose ?? <Placeholder />}</dd>
        </div>
      </dl>
    </section>
  )
}
