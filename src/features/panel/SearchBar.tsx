// Búsqueda top-center fija. Fuzzy match local sobre `satellites` del store.
// Iconografía con SVG inline para evitar agregar `lucide-react`.

import { useEffect, useMemo, useRef, useState } from 'react'
import { useSpaceSeeStore } from '@/app/store'
import type { SatelliteRecord } from '@/types'

// Pre-pin: sugerencias por defecto cuando el input está vacío.
const PRESET_SUGGESTIONS = ['ISS', 'HUBBLE', 'TIANGONG', 'STARLINK-1', 'NOAA-20']
const MAX_RESULTS = 8

/**
 * Score fuzzy mínimo: exact id > exact name > prefix > inclusion.
 * Devuelve 0 si no matchea.
 */
const score = (sat: SatelliteRecord, q: string): number => {
  if (!q) return 0
  const name = sat.name.toUpperCase()
  const idStr = String(sat.noradId)
  const qUp = q.toUpperCase()
  if (idStr === q) return 1000
  if (name === qUp) return 900
  if (name.startsWith(qUp)) return 800 - name.length
  if (idStr.startsWith(q)) return 700
  if (name.includes(qUp)) return 500 - name.indexOf(qUp)
  if (idStr.includes(q)) return 300
  return 0
}

const SearchIcon = () => (
  <svg
    aria-hidden
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="shrink-0 text-space-text-dim"
  >
    <circle cx="11" cy="11" r="7" />
    <line x1="21" y1="21" x2="16.65" y2="16.65" />
  </svg>
)

export function SearchBar() {
  const satellites = useSpaceSeeStore((s) => s.satellites)
  const selectSatellite = useSpaceSeeStore((s) => s.selectSatellite)
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const wrapperRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (!wrapperRef.current) return
      if (!wrapperRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [])

  const results = useMemo<SatelliteRecord[]>(() => {
    const q = query.trim()
    if (!q) {
      const found: SatelliteRecord[] = []
      for (const preset of PRESET_SUGGESTIONS) {
        const hit = satellites.find((s) => s.name.toUpperCase().startsWith(preset))
        if (hit && !found.some((f) => f.noradId === hit.noradId)) found.push(hit)
      }
      return found.slice(0, MAX_RESULTS)
    }
    return satellites
      .map((sat) => ({ sat, sc: score(sat, q) }))
      .filter((x) => x.sc > 0)
      .sort((a, b) => b.sc - a.sc)
      .slice(0, MAX_RESULTS)
      .map((x) => x.sat)
  }, [query, satellites])

  const pick = (sat: SatelliteRecord) => {
    selectSatellite(sat.noradId)
    setQuery('')
    setOpen(false)
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setOpen(true)
      setActiveIndex((i) => Math.min(results.length - 1, i + 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIndex((i) => Math.max(0, i - 1))
    } else if (e.key === 'Enter') {
      if (open && results[activeIndex]) {
        e.preventDefault()
        pick(results[activeIndex])
      }
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }

  return (
    <div
      ref={wrapperRef}
      className="pointer-events-auto fixed left-1/2 top-4 z-30 w-[90vw] max-w-[480px] -translate-x-1/2"
    >
      <div className="relative">
        <div className="pointer-events-none absolute inset-y-0 left-3 flex items-center">
          <SearchIcon />
        </div>
        <input
          type="search"
          role="combobox"
          aria-expanded={open}
          aria-controls="search-results"
          aria-label="Buscar satélite"
          autoComplete="off"
          placeholder="Buscar satélite (ISS, Starlink, Hubble...)"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value)
            setActiveIndex(0)
            setOpen(true)
          }}
          onKeyDown={onKeyDown}
          className="w-full rounded-lg border border-space-gray/40 bg-space-bg/80 py-2.5 pl-10 pr-3 text-sm text-space-text placeholder:text-space-text-dim shadow-lg backdrop-blur focus:border-space-cyan focus:outline-none focus:ring-2 focus:ring-space-cyan/40"
        />
      </div>

      {open && results.length > 0 ? (
        <ul
          id="search-results"
          role="listbox"
          aria-label="Resultados de búsqueda"
          className="mt-1 max-h-[60vh] overflow-y-auto rounded-lg border border-space-gray/40 bg-space-bg/95 py-1 shadow-xl backdrop-blur"
        >
          {results.map((sat, i) => (
            <li key={sat.noradId} role="option" aria-selected={i === activeIndex}>
              <button
                type="button"
                onMouseEnter={() => setActiveIndex(i)}
                onClick={() => pick(sat)}
                className={`flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm ${
                  i === activeIndex
                    ? 'bg-space-cyan/10 text-space-text'
                    : 'text-space-text-dim hover:bg-space-gray/10'
                } focus:outline-none`}
              >
                <span className="font-mono truncate text-space-text">{sat.name}</span>
                <span className="font-mono tabular-nums text-xs text-space-text-dim">
                  {sat.noradId}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
