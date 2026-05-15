// Panel lateral: aparece cuando hay `selectedId` en el store del compañero.
// Desktop ≥1440: slide-in derecha 420px
// Tablet 768-1440: bottom sheet 50vh
// Mobile <768: bottom sheet 70vh, full-screen al expandir

import { useEffect, useState } from 'react'
import { useSelectedSatellite, useSpaceSeeStore } from '@/app/store'
import { PanelHero } from './PanelHero'
import { PanelLiveState } from './PanelLiveState'
import { PanelIdentity } from './PanelIdentity'
import { PanelOrbit } from './PanelOrbit'
import { PanelPasses } from './PanelPasses'
import { PanelFooter } from './PanelFooter'

type Layout = 'desktop' | 'tablet' | 'mobile'

const getLayout = (): Layout => {
  if (typeof window === 'undefined') return 'desktop'
  const w = window.innerWidth
  if (w >= 1440) return 'desktop'
  if (w >= 768) return 'tablet'
  return 'mobile'
}

export function Panel() {
  const selectedId = useSpaceSeeStore((s) => s.selectedId)
  const deselect = useSpaceSeeStore((s) => s.deselect)
  const sat = useSelectedSatellite()

  const [layout, setLayout] = useState<Layout>(getLayout)
  const [expanded, setExpanded] = useState(false) // mobile full-screen toggle

  useEffect(() => {
    const onResize = () => setLayout(getLayout())
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  // Cerrar con Escape
  useEffect(() => {
    if (selectedId == null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setExpanded(false)
        deselect()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selectedId, deselect])

  // Reset expanded cuando cierra
  useEffect(() => {
    if (selectedId == null) setExpanded(false)
  }, [selectedId])

  const isOpen = selectedId != null && sat != null

  let containerClasses: string
  if (layout === 'desktop') {
    containerClasses = [
      'fixed right-0 top-0 z-40 h-full w-[420px]',
      'border-l border-space-gray/30 bg-space-bg/95 backdrop-blur',
      'shadow-[-8px_0_30px_rgba(0,0,0,0.5)]',
      'transition-transform duration-[250ms] ease-out',
      isOpen ? 'translate-x-0' : 'translate-x-full',
    ].join(' ')
  } else {
    const baseHeight =
      layout === 'tablet' ? 'h-[50vh]' : expanded ? 'h-screen' : 'h-[70vh]'
    containerClasses = [
      'fixed bottom-0 left-0 right-0 z-40',
      baseHeight,
      'border-t border-space-gray/30 bg-space-bg/95 backdrop-blur',
      'shadow-[0_-8px_30px_rgba(0,0,0,0.5)]',
      layout === 'mobile' && !expanded ? 'rounded-t-2xl' : '',
      'transition-transform duration-[250ms] ease-out',
      isOpen ? 'translate-y-0' : 'translate-y-full',
    ].join(' ')
  }

  const showBackdrop = layout === 'mobile' && isOpen

  return (
    <>
      {showBackdrop ? (
        <div
          aria-hidden
          onClick={() => deselect()}
          className={`fixed inset-0 z-30 bg-black/40 transition-opacity duration-200 ${isOpen ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
        />
      ) : null}

      <aside
        role="dialog"
        aria-modal={layout === 'mobile'}
        aria-label={sat ? `Detalle de ${sat.name}` : 'Detalle del satélite'}
        aria-hidden={!isOpen}
        className={containerClasses}
      >
        {sat ? (
          <div className="flex h-full flex-col">
            <div className="flex items-center justify-between gap-2 px-3 pt-3">
              {layout === 'mobile' ? (
                <button
                  type="button"
                  aria-label={expanded ? 'Contraer panel' : 'Expandir panel'}
                  onClick={() => setExpanded((v) => !v)}
                  className="rounded p-1.5 text-space-text-dim hover:text-space-text focus:outline-none focus:ring-2 focus:ring-space-cyan"
                >
                  <svg
                    aria-hidden
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    {expanded ? (
                      <polyline points="19 12 12 5 5 12" />
                    ) : (
                      <polyline points="5 9 12 16 19 9" />
                    )}
                  </svg>
                </button>
              ) : (
                <span className="w-8" />
              )}

              {layout !== 'desktop' ? (
                <span
                  aria-hidden
                  className="h-1 w-10 rounded-full bg-space-gray/60"
                />
              ) : null}

              <button
                type="button"
                aria-label="Cerrar panel"
                onClick={() => deselect()}
                className="rounded p-1.5 text-space-text-dim hover:bg-space-gray/20 hover:text-space-text focus:outline-none focus:ring-2 focus:ring-space-cyan"
              >
                <svg
                  aria-hidden
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto">
              <PanelHero sat={sat} />
              <PanelLiveState noradId={sat.noradId} />
              <PanelIdentity sat={sat} />
              <PanelOrbit sat={sat} />
              <PanelPasses />
              <PanelFooter sat={sat} />
            </div>
          </div>
        ) : null}
      </aside>
    </>
  )
}
