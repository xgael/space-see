// Bloque "Próximos pases". El cálculo real es post-MVP; aquí pintamos
// la lista si el UI-store ya la tiene y mostramos el prompt si no hay observador.

import { useUiStore } from '@/store/useUiStore'
import { formatDuration, formatLocalTime } from '@/lib/format'

export function PanelPasses() {
  const observer = useUiStore((s) => s.observer)
  const passes = useUiStore((s) => s.passes)
  const setObserver = useUiStore((s) => s.setObserver)

  const requestGeo = () => {
    if (!('geolocation' in navigator)) return
    navigator.geolocation.getCurrentPosition(
      (g) => {
        setObserver({
          lat: g.coords.latitude,
          lon: g.coords.longitude,
          altKm: (g.coords.altitude ?? 0) / 1000,
        })
      },
      () => {
        // El usuario denegó; no insistimos.
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60_000 },
    )
  }

  return (
    <section className="border-t border-space-gray/30 px-5 py-4">
      <h3 className="mb-3 text-xs font-semibold uppercase tracking-widest text-space-text-dim">
        Próximos pases
      </h3>

      {observer == null ? (
        <div className="rounded border border-space-gray/40 bg-space-gray/5 p-3 text-sm text-space-text-dim">
          <p>Permite tu ubicación para ver cuándo pasa sobre ti.</p>
          <button
            type="button"
            onClick={requestGeo}
            className="mt-2 inline-flex items-center rounded border border-space-cyan/60 bg-space-cyan/10 px-3 py-1.5 text-xs font-medium text-space-cyan hover:bg-space-cyan/20 focus:outline-none focus:ring-2 focus:ring-space-cyan"
          >
            Compartir ubicación
          </button>
        </div>
      ) : passes.length === 0 ? (
        <p className="text-sm text-space-text-dim">
          Sin pases visibles próximos.
        </p>
      ) : (
        <ul className="space-y-2">
          {passes.slice(0, 3).map((p) => (
            <li
              key={p.startUtc}
              className="flex items-center justify-between gap-3 rounded border border-space-gray/30 bg-space-gray/5 px-3 py-2 text-sm"
            >
              <span className="font-mono tabular-nums text-space-text">
                {formatLocalTime(p.startUtc)}
              </span>
              <span className="font-mono tabular-nums text-space-text-dim">
                máx {p.maxElevationDeg.toFixed(0)}°
              </span>
              <span className="font-mono tabular-nums text-space-text-dim">
                {formatDuration(p.durationSec)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
