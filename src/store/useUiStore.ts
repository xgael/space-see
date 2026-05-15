// Store de estado de UI no cubierto por `@/app/store` (que es de mi compañero
// y gestiona satélites, posiciones y selección).
//
// Aquí viven SÓLO datos que no son responsabilidad del data-layer:
// - Ubicación del observador (geolocation)
// - Próximos pases calculados (post-MVP)
// - Flags varios de UI
//
// Si el compañero quiere consolidar todo en un solo store más adelante,
// puede absorber este sin tocar a los componentes (mismos hooks).

import { create } from 'zustand'
import type { ObserverLocation, SatellitePass } from '@/types'

interface UiState {
  observer: ObserverLocation | null
  passes: SatellitePass[]
  setObserver: (observer: ObserverLocation | null) => void
  setPasses: (passes: SatellitePass[]) => void
}

export const useUiStore = create<UiState>((set) => ({
  observer: null,
  passes: [],
  setObserver: (observer) => set({ observer }),
  setPasses: (passes) => set({ passes }),
}))
