// Bloque "Órbita": parámetros derivados del TLE con tooltips educativos.

import type { SatelliteRecord } from '@/types'
import { Tooltip } from '@/ui/Tooltip'
import {
  formatEccentricity,
  formatInclination,
  formatPeriodMin,
  perigeeApogeeKm,
  periodMinutesFromMeanMotion,
} from '@/lib/format'
import { orbitTypeLabel } from '@/lib/category'

interface PanelOrbitProps {
  sat: SatelliteRecord
}

export function PanelOrbit({ sat }: PanelOrbitProps) {
  const periodMin = periodMinutesFromMeanMotion(sat.meanMotionRevDay)
  const { perigeeKm, apogeeKm } = perigeeApogeeKm(
    sat.altitudeApproxKm,
    sat.eccentricity,
  )

  return (
    <section className="border-t border-space-gray/30 px-5 py-4">
      <h3 className="mb-3 text-xs font-semibold uppercase tracking-widest text-space-text-dim">
        Órbita
      </h3>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
        <div>
          <dt className="text-xs text-space-text-dim">
            Período
            <Tooltip
              label="período orbital"
              text="Tiempo que tarda el satélite en dar una vuelta completa a la Tierra."
            />
          </dt>
          <dd className="font-mono tabular-nums text-space-text">
            {formatPeriodMin(periodMin)}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-space-text-dim">
            Inclinación
            <Tooltip
              label="inclinación"
              text="Ángulo entre el plano orbital y el ecuador. 0° = ecuatorial; 90° = polar."
            />
          </dt>
          <dd className="font-mono tabular-nums text-space-text">
            {formatInclination(sat.inclinationDeg)}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-space-text-dim">
            Excentricidad
            <Tooltip
              label="excentricidad"
              text="Mide qué tan elíptica es la órbita. 0 = círculo perfecto; cerca de 1 = muy elíptica."
            />
          </dt>
          <dd className="font-mono tabular-nums text-space-text">
            {formatEccentricity(sat.eccentricity)}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-space-text-dim">Tipo</dt>
          <dd className="text-space-text">
            <span title={orbitTypeLabel[sat.orbitType]}>{sat.orbitType}</span>
          </dd>
        </div>
        <div>
          <dt className="text-xs text-space-text-dim">
            Perigeo
            <Tooltip
              label="perigeo"
              text="Punto más cercano a la Tierra en la órbita."
            />
          </dt>
          <dd className="font-mono tabular-nums text-space-text">
            {perigeeKm.toFixed(0)} km
          </dd>
        </div>
        <div>
          <dt className="text-xs text-space-text-dim">
            Apogeo
            <Tooltip
              label="apogeo"
              text="Punto más alejado de la Tierra en la órbita."
            />
          </dt>
          <dd className="font-mono tabular-nums text-space-text">
            {apogeeKm.toFixed(0)} km
          </dd>
        </div>
      </dl>
    </section>
  )
}
