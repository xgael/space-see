// Mapeo categoría → paleta Tailwind y label humano.
// Las categorías deben coincidir con `SatelliteCategory` de `types/index.ts`.

import type { OrbitType, SatelliteCategory } from '@/types'

/**
 * Color de texto Tailwind por categoría. Usamos tokens del design system
 * (`space-cyan`, etc.) — nunca hex literal en className.
 */
export const categoryTextClass: Record<SatelliteCategory, string> = {
  station: 'text-space-text',
  starlink: 'text-space-cyan',
  oneweb: 'text-space-cyan',
  gps: 'text-space-amber',
  galileo: 'text-space-amber',
  glonass: 'text-space-amber',
  beidou: 'text-space-amber',
  iridium: 'text-space-cyan',
  science: 'text-space-green',
  geo: 'text-space-orange',
  other: 'text-space-text-dim',
}

export const categoryBorderClass: Record<SatelliteCategory, string> = {
  station: 'border-space-text',
  starlink: 'border-space-cyan',
  oneweb: 'border-space-cyan',
  gps: 'border-space-amber',
  galileo: 'border-space-amber',
  glonass: 'border-space-amber',
  beidou: 'border-space-amber',
  iridium: 'border-space-cyan',
  science: 'border-space-green',
  geo: 'border-space-orange',
  other: 'border-space-gray',
}

export const categoryLabel: Record<SatelliteCategory, string> = {
  station: 'Estación tripulada',
  starlink: 'Starlink',
  oneweb: 'OneWeb',
  gps: 'GPS',
  galileo: 'Galileo',
  glonass: 'GLONASS',
  beidou: 'BeiDou',
  iridium: 'Iridium',
  science: 'Ciencia',
  geo: 'GEO Comms',
  other: 'Otro',
}

/** Clase de color de texto para un tipo de órbita (chip del hero header). */
export const orbitTypeTextClass: Record<OrbitType, string> = {
  LEO: 'text-space-cyan',
  MEO: 'text-space-amber',
  GEO: 'text-space-orange',
  HEO: 'text-space-magenta',
  SSO: 'text-space-green',
}

export const orbitTypeBorderClass: Record<OrbitType, string> = {
  LEO: 'border-space-cyan',
  MEO: 'border-space-amber',
  GEO: 'border-space-orange',
  HEO: 'border-space-magenta',
  SSO: 'border-space-green',
}

export const orbitTypeLabel: Record<OrbitType, string> = {
  LEO: 'Órbita baja terrestre',
  MEO: 'Órbita media',
  GEO: 'Geoestacionaria',
  HEO: 'Órbita altamente elíptica',
  SSO: 'Heliosíncrona',
}
