// Store global Zustand: catálogo, posiciones propagadas y selección.

import { create } from 'zustand'
import { fetchCatalog } from '@/features/satellites/fetcher'
import type { SatelliteRecord } from '@/features/satellites/types'

interface SpaceSeeState {
  /** Catálogo cargado (post-fetch). */
  satellites: SatelliteRecord[]
  /** Índice NORAD -> posición en el array `satellites`. */
  noradIndex: Map<number, number>
  /** Último Float32Array propagado [lon, lat, alt, vel] x N. */
  positions: Float32Array | null
  /** Timestamp ms epoch de la última propagación. */
  positionsAt: number
  /** NORAD ID actualmente seleccionado, si lo hay. */
  selectedId: number | null
  /** Loading flag para el catálogo. */
  loading: boolean
  /** Mensaje de error si el fetch del catálogo falla por completo. */
  error: string | null

  // Acciones
  loadSatellites: () => Promise<void>
  setPositions: (positions: Float32Array, at: number) => void
  selectSatellite: (id: number | null) => void
  deselect: () => void
}

/**
 * Construye el índice NORAD -> i para lookup O(1) desde el renderer
 * cuando hay un click y conocemos el index del PointPrimitive.
 */
function buildIndex(records: SatelliteRecord[]): Map<number, number> {
  const m = new Map<number, number>()
  for (let i = 0; i < records.length; i++) {
    m.set(records[i].noradId, i)
  }
  return m
}

export const useSpaceSeeStore = create<SpaceSeeState>((set, get) => ({
  satellites: [],
  noradIndex: new Map(),
  positions: null,
  positionsAt: 0,
  selectedId: null,
  loading: false,
  error: null,

  loadSatellites: async () => {
    if (get().loading) return
    set({ loading: true, error: null })
    try {
      const records = await fetchCatalog()
      if (records.length === 0) {
        set({
          loading: false,
          error:
            'No se pudo cargar el catálogo. Verifica conexión o reintenta.',
        })
        return
      }
      set({
        satellites: records,
        noradIndex: buildIndex(records),
        loading: false,
        error: null,
      })
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Error desconocido al cargar'
      set({ loading: false, error: message })
    }
  },

  setPositions: (positions, at) => {
    set({ positions, positionsAt: at })
  },

  selectSatellite: (id) => {
    set({ selectedId: id })
  },

  deselect: () => {
    set({ selectedId: null })
  },
}))

/** Selector helper: devuelve el record seleccionado (o null). */
export function useSelectedSatellite(): SatelliteRecord | null {
  return useSpaceSeeStore((s) => {
    if (s.selectedId === null) return null
    const idx = s.noradIndex.get(s.selectedId)
    if (idx === undefined) return null
    return s.satellites[idx] ?? null
  })
}
