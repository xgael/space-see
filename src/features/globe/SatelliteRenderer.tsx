// Renderer de los ~10k satélites usando UNA sola PointPrimitiveCollection.
// 1 draw call total, GPU instancing implícito. Cesium maneja el resto.

import { useEffect, useRef } from 'react'
import { useCesium } from 'resium'
import {
  Cartesian3,
  Color,
  PointPrimitiveCollection,
  ScreenSpaceEventType,
  type PointPrimitive,
  type ScreenSpaceEventHandler,
  type Viewer as CesiumViewer,
} from 'cesium'
import { useSpaceSeeStore } from '@/app/store'
import { usePropagator } from '@/workers/usePropagator'

/**
 * Convierte un color hex (`#rrggbb`) a Cesium Color cacheado.
 * Cesium aloca objetos pesados — cachear por hex evita garbage.
 */
const COLOR_CACHE = new Map<string, Color>()
function cesiumColorFromHex(hex: string): Color {
  let c = COLOR_CACHE.get(hex)
  if (!c) {
    c = Color.fromCssColorString(hex)
    COLOR_CACHE.set(hex, c)
  }
  return c
}

export function SatelliteRenderer() {
  const viewer = useCesium().viewer as CesiumViewer | undefined
  const satellites = useSpaceSeeStore((s) => s.satellites)
  const setPositions = useSpaceSeeStore((s) => s.setPositions)
  const selectSatellite = useSpaceSeeStore((s) => s.selectSatellite)
  const selectedId = useSpaceSeeStore((s) => s.selectedId)

  const collectionRef = useRef<PointPrimitiveCollection | null>(null)
  // Mantenemos los primitives en un array paralelo al de `satellites`
  // para evitar lookups por id (más rápido en el tick de 1Hz).
  const primitivesRef = useRef<PointPrimitive[]>([])
  // Buffer reusable para Cartesian3.fromDegrees (evita alocar por sat).
  const tmpCartesian = useRef(new Cartesian3())

  // Crear la PointPrimitiveCollection y poblarla una vez.
  useEffect(() => {
    if (!viewer) return
    const collection = new PointPrimitiveCollection()
    viewer.scene.primitives.add(collection)
    collectionRef.current = collection

    const primitives: PointPrimitive[] = []
    for (let i = 0; i < satellites.length; i++) {
      const sat = satellites[i]
      const p = collection.add({
        position: Cartesian3.fromDegrees(0, 0, 0),
        color: cesiumColorFromHex(sat.color),
        pixelSize: 3,
        outlineColor: Color.fromCssColorString('rgba(255,255,255,0.25)'),
        outlineWidth: 0,
        // Evita z-fight con el globo cuando hay clusters densos (Starlink).
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
        // Guardamos el NORAD ID en la propiedad `id` para picking.
        id: sat.noradId,
      })
      primitives.push(p)
    }
    primitivesRef.current = primitives

    return () => {
      viewer.scene.primitives.remove(collection)
      collectionRef.current = null
      primitivesRef.current = []
    }
  }, [viewer, satellites])

  // Picking: click sobre un punto -> seleccionar por NORAD ID.
  useEffect(() => {
    if (!viewer) return
    const handler = viewer.screenSpaceEventHandler
    handler.setInputAction(
      (click: ScreenSpaceEventHandler.PositionedEvent) => {
        const picked = viewer.scene.pick(click.position) as
          | { id?: number; primitive?: PointPrimitive }
          | undefined
        if (!picked) return
        const id = picked.id
        if (typeof id === 'number') {
          selectSatellite(id)
        }
      },
      ScreenSpaceEventType.LEFT_CLICK,
    )
    // No removemos: Globe.tsx también registra LEFT_CLICK pero Cesium
    // permite múltiples acciones; el último wins. Para evitar doble handling,
    // dejamos que Globe maneje "click en vacío" y este maneje "click en punto".
  }, [viewer, selectSatellite])

  // Aplica un nuevo Float32Array al collection (1 Hz tick del worker).
  const applyPositions = (positions: Float32Array, at: number) => {
    const primitives = primitivesRef.current
    if (primitives.length === 0) return
    const n = Math.min(primitives.length, positions.length / 4)
    const tmp = tmpCartesian.current
    for (let i = 0; i < n; i++) {
      const lon = positions[i * 4]
      const lat = positions[i * 4 + 1]
      const alt = positions[i * 4 + 2]
      // Altitud negativa = sat decayed o propagation falló: ocultamos.
      const p = primitives[i]
      if (alt < 0) {
        p.show = false
        continue
      }
      p.show = true
      // Cartesian3.fromDegrees con writeIntoResult evita alocar.
      Cartesian3.fromDegrees(lon, lat, alt * 1000, undefined, tmp)
      p.position = Cartesian3.clone(tmp, p.position)
    }
    setPositions(positions, at)
    // Forzar 1 frame: estamos en requestRenderMode.
    viewer?.scene.requestRender()
  }

  // Reflect selección en pixelSize.
  useEffect(() => {
    const primitives = primitivesRef.current
    if (primitives.length === 0) return
    for (let i = 0; i < primitives.length; i++) {
      const sat = satellites[i]
      const isSelected = selectedId !== null && sat.noradId === selectedId
      primitives[i].pixelSize = isSelected ? 8 : sat.category === 'station' ? 5 : 3
    }
    viewer?.scene.requestRender()
  }, [selectedId, satellites, viewer])

  // Spawnea el worker y bombea posiciones cada 1s al collection.
  usePropagator({
    satellites,
    intervalMs: 1000,
    onPositions: applyPositions,
  })

  return null
}
