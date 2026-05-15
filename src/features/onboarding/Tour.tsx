// Tour de 4 pasos al primer load.
// Persiste el flag en localStorage `space-see:tour-seen`.
//
// El fly-to lo hace el módulo de globo del compañero a partir del `selectedId`
// del store. Nosotros sólo seteamos `selectSatellite(noradId)`.

import { useEffect, useState } from 'react'
import { useSpaceSeeStore } from '@/app/store'

interface TourStep {
  title: string
  body: string
  /** NORAD ID al que hacer fly-to en este paso (null = nada). */
  noradId: number | null
  /** Si true, hace highlight visual del search-bar via data-attr. */
  highlightSearch?: boolean
}

const STEPS: TourStep[] = [
  {
    title: '¡Bienvenido a Space See!',
    body: 'Estás mirando ~15,000 satélites moviéndose en tiempo real sobre la Tierra. El globo gira solo para mostrarte el panorama.',
    noradId: null,
  },
  {
    title: 'Mira la ISS pasando ahora',
    body: 'La Estación Espacial Internacional orbita a 400 km de altura y completa una vuelta cada 90 minutos. Da 16 vueltas al día.',
    noradId: 25544,
  },
  {
    title: 'Starlink: la mega-constelación',
    body: 'SpaceX tiene más de 6,000 satélites Starlink activos formando una red de internet desde el espacio. Estos son los pequeños puntos cyan.',
    // Starlink-1 NORAD ID. Si no está en el catálogo, el data-layer lo ignora.
    noradId: 44713,
  },
  {
    title: 'Busca cualquier satélite arriba',
    body: 'Usa la barra superior para encontrar Hubble, GPS, NOAA, JWST y miles más. También puedes escribir el NORAD ID.',
    noradId: null,
    highlightSearch: true,
  },
]

const TOUR_STORAGE_KEY = 'space-see:tour-seen'

export function Tour() {
  const selectSatellite = useSpaceSeeStore((s) => s.selectSatellite)
  const deselect = useSpaceSeeStore((s) => s.deselect)
  const loading = useSpaceSeeStore((s) => s.loading)

  const [active, setActive] = useState(false)
  const [stepIdx, setStepIdx] = useState(0)

  // Activar al primer load si no se vio antes y ya no estamos en loading.
  useEffect(() => {
    if (loading) return
    try {
      const seen = window.localStorage.getItem(TOUR_STORAGE_KEY)
      if (!seen) setActive(true)
    } catch {
      setActive(true)
    }
  }, [loading])

  const finish = () => {
    setActive(false)
    deselect()
    try {
      window.localStorage.setItem(TOUR_STORAGE_KEY, '1')
    } catch {
      /* ignore */
    }
  }

  // Avanzar paso automáticamente. 3.5s para dar tiempo al fly-to del globo.
  useEffect(() => {
    if (!active) return
    const step = STEPS[stepIdx]
    if (step.noradId != null) selectSatellite(step.noradId)
    const timeout = window.setTimeout(() => {
      if (stepIdx < STEPS.length - 1) setStepIdx((i) => i + 1)
      else finish()
    }, 3500)
    return () => window.clearTimeout(timeout)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, stepIdx])

  // Marcar search bar via data-attribute para el highlight step.
  useEffect(() => {
    if (!active) return
    const step = STEPS[stepIdx]
    document.documentElement.dataset.tourHighlightSearch = step.highlightSearch
      ? '1'
      : ''
    return () => {
      delete document.documentElement.dataset.tourHighlightSearch
    }
  }, [active, stepIdx])

  if (!active) return null
  const step = STEPS[stepIdx]

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label="Recorrido inicial"
      className="pointer-events-none fixed inset-0 z-40"
    >
      <div className="pointer-events-auto absolute inset-x-0 bottom-8 mx-auto w-[min(420px,90vw)] rounded-lg border border-space-cyan/40 bg-space-bg/95 p-4 shadow-2xl backdrop-blur">
        <div className="mb-2 flex items-center justify-between">
          <span className="font-mono text-xs uppercase tracking-widest text-space-cyan">
            Paso {stepIdx + 1} / {STEPS.length}
          </span>
          <button
            type="button"
            onClick={finish}
            className="rounded px-2 py-1 text-xs text-space-text-dim hover:bg-space-gray/20 hover:text-space-text focus:outline-none focus:ring-2 focus:ring-space-cyan"
          >
            Saltar
          </button>
        </div>
        <h3 className="font-mono text-lg text-space-text">{step.title}</h3>
        <p className="mt-1 text-sm leading-relaxed text-space-text-dim">{step.body}</p>

        <div className="mt-3 flex items-center justify-between gap-2">
          <div className="flex gap-1" aria-hidden>
            {STEPS.map((_, i) => (
              <span
                key={i}
                className={`h-1 w-6 rounded-full ${
                  i <= stepIdx ? 'bg-space-cyan' : 'bg-space-gray/40'
                }`}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              if (stepIdx < STEPS.length - 1) setStepIdx((i) => i + 1)
              else finish()
            }}
            className="rounded border border-space-cyan/60 bg-space-cyan/10 px-3 py-1 text-xs font-medium text-space-cyan hover:bg-space-cyan/20 focus:outline-none focus:ring-2 focus:ring-space-cyan"
          >
            {stepIdx < STEPS.length - 1 ? 'Siguiente' : 'Listo'}
          </button>
        </div>
      </div>
    </div>
  )
}
