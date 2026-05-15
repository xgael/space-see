// Dibuja la órbita predicha del satélite seleccionado: 120 puntos sobre 2 períodos.
// PolylineCollection con color de categoría a 60% alpha. Se limpia en deselect.

import { useEffect, useRef } from 'react'
import { useCesium } from 'resium'
import {
  Cartesian3,
  Color,
  PolylineCollection,
  type Polyline,
  type Viewer as CesiumViewer,
} from 'cesium'
import {
  eciToGeodetic,
  gstime,
  propagate,
  twoline2satrec,
  type EciVec3,
  type Kilometer,
} from 'satellite.js'
import { useSelectedSatellite } from '@/app/store'

const ORBIT_SAMPLES = 120

function isVec3(v: unknown): v is EciVec3<number> {
  return (
    typeof v === 'object' &&
    v !== null &&
    'x' in (v as object) &&
    'y' in (v as object) &&
    'z' in (v as object)
  )
}

export function OrbitLine() {
  const viewer = useCesium().viewer as CesiumViewer | undefined
  const selected = useSelectedSatellite()
  const collectionRef = useRef<PolylineCollection | null>(null)
  const polylineRef = useRef<Polyline | null>(null)

  // Crear/limpiar la PolylineCollection al montar/desmontar.
  useEffect(() => {
    if (!viewer) return
    const collection = new PolylineCollection()
    viewer.scene.primitives.add(collection)
    collectionRef.current = collection
    return () => {
      viewer.scene.primitives.remove(collection)
      collectionRef.current = null
      polylineRef.current = null
    }
  }, [viewer])

  // Recalcular la órbita cuando cambia la selección.
  useEffect(() => {
    const collection = collectionRef.current
    if (!viewer || !collection) return

    // Limpiar línea previa.
    if (polylineRef.current) {
      collection.remove(polylineRef.current)
      polylineRef.current = null
      viewer.scene.requestRender()
    }
    if (!selected) return

    // Período orbital en minutos: 1440 / mean_motion_rev_dia.
    const periodMin =
      selected.meanMotionRevDay > 0 ? 1440 / selected.meanMotionRevDay : 95
    const totalSpanMs = 2 * periodMin * 60 * 1000
    const stepMs = totalSpanMs / (ORBIT_SAMPLES - 1)

    let satrec
    try {
      satrec = twoline2satrec(selected.tleLine1, selected.tleLine2)
    } catch {
      return
    }

    const positions: Cartesian3[] = []
    // Centramos la propagación alrededor de "ahora": -1 período a +1 período.
    const start = Date.now() - totalSpanMs / 2

    // Acumulamos segmentos partiendo cuando hay salto >180° en longitud
    // (para no dibujar líneas atravesando el globo en el antimeridiano).
    const segments: Cartesian3[][] = []
    let current: Cartesian3[] = []
    let prevLonDeg: number | null = null

    for (let i = 0; i < ORBIT_SAMPLES; i++) {
      const t = new Date(start + i * stepMs)
      const pv = propagate(satrec, t)
      const pos = pv.position as EciVec3<Kilometer> | boolean
      if (!isVec3(pos)) continue
      const gmst = gstime(t)
      const geo = eciToGeodetic(pos, gmst)
      const lonDeg = (geo.longitude * 180) / Math.PI
      const latDeg = (geo.latitude * 180) / Math.PI
      const altM = geo.height * 1000
      const cart = Cartesian3.fromDegrees(lonDeg, latDeg, altM)

      if (prevLonDeg !== null && Math.abs(lonDeg - prevLonDeg) > 180) {
        // Antimeridiano: cerrar segmento y abrir uno nuevo.
        if (current.length > 1) segments.push(current)
        current = []
      }
      current.push(cart)
      positions.push(cart)
      prevLonDeg = lonDeg
    }
    if (current.length > 1) segments.push(current)

    // Color con alpha 0.6 según categoría del seleccionado.
    const base = Color.fromCssColorString(selected.color)
    const lineColor = base.withAlpha(0.6)

    // Para simplicidad: añadimos UNA polyline con todas las posiciones
    // si no hubo cruce, o concatenamos segmentos como rutas separadas.
    // PolylineCollection.add no soporta multi-segmento, así que añadimos
    // la primera (suficiente para LEO en la mayoría de los casos del MVP).
    const main =
      segments.length > 0
        ? segments.reduce((a, b) => (b.length > a.length ? b : a))
        : positions
    if (main.length < 2) return

    polylineRef.current = collection.add({
      positions: main,
      width: 1.5,
      material: undefined,
      // Color uniforme via colors-per-vertex no aplica: usamos material vía Cesium Polyline.
      // En PolylineCollection el color va por vertex.
    })
    // Setear color por vertex (uniforme).
    if (polylineRef.current) {
      polylineRef.current.show = true
      // PolylineCollection usa Material por defecto blanco; setearemos un material flat.
      // Fallback compatible: setear .material via cast no documentado en Resium 1.18.
      ;(polylineRef.current as unknown as { material: unknown }).material = {
        type: 'Color',
        uniforms: { color: lineColor },
      }
    }
    viewer.scene.requestRender()
  }, [viewer, selected])

  return null
}
