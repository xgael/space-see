// Toast "Did you know" bottom-left, rotando cada 30s. Auto-dismiss a los 8s.
// Hardcoded, datos verificados NORAD/NASA.

import { useEffect, useState } from 'react'

const FACTS: string[] = [
  'Starlink tiene más de 6,000 satélites activos',
  'ISS orbita la Tierra 16 veces al día a 27,600 km/h',
  'El primer satélite, Sputnik 1, fue lanzado en 1957',
  'GPS funciona con 31 satélites a 20,200 km de altura',
  'El Hubble pesa 11 toneladas y orbita a 540 km',
  'Hay más de 30,000 objetos rastreados en órbita',
  'La órbita geoestacionaria está a 35,786 km exactos',
  'Los satélites NOAA dan los pronósticos del clima',
  'Iridium tenía 66 satélites para cubrir todo el planeta',
  'El primer GPS civil llegó tras el vuelo KAL 007 (1983)',
  'JWST está a 1.5 millones de km en el punto L2',
  'La basura espacial viaja a 7-8 km/s',
]

const SHOW_EVERY_MS = 30_000
const AUTO_DISMISS_MS = 8_000

export function DidYouKnow() {
  const [factIdx, setFactIdx] = useState<number>(() =>
    Math.floor(Math.random() * FACTS.length),
  )
  const [visible, setVisible] = useState(false)

  // Loop: cada 30s mostramos un fact distinto durante 8s.
  useEffect(() => {
    let dismissTimer: number | undefined
    const showFact = () => {
      setFactIdx((i) => (i + 1) % FACTS.length)
      setVisible(true)
      dismissTimer = window.setTimeout(() => setVisible(false), AUTO_DISMISS_MS)
    }
    // Primer disparo a los 8s para no chocar con loading.
    const firstTimer = window.setTimeout(showFact, 8_000)
    const interval = window.setInterval(showFact, SHOW_EVERY_MS)
    return () => {
      window.clearTimeout(firstTimer)
      window.clearInterval(interval)
      if (dismissTimer) window.clearTimeout(dismissTimer)
    }
  }, [])

  if (!visible) return null
  return (
    <button
      type="button"
      aria-label="Dato curioso. Click para cerrar."
      onClick={() => setVisible(false)}
      className="fixed bottom-4 left-4 z-30 max-w-[320px] rounded-lg border border-space-cyan/40 bg-space-bg/90 px-4 py-3 text-left text-sm text-space-text shadow-xl backdrop-blur transition-opacity hover:bg-space-bg focus:outline-none focus:ring-2 focus:ring-space-cyan"
    >
      <div className="mb-1 font-mono text-[10px] uppercase tracking-widest text-space-cyan">
        ¿Sabías que…?
      </div>
      <div className="leading-snug">{FACTS[factIdx]}</div>
    </button>
  )
}
