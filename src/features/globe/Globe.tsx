// Globe principal: Cesium Viewer + capa de satélites + órbita del seleccionado.

import { useEffect, useRef } from 'react'
import { Viewer, type CesiumComponentRef } from 'resium'
import {
  Cartesian3,
  Color,
  Ion,
  Math as CesiumMath,
  ScreenSpaceEventType,
  Viewer as CesiumViewer,
  type ScreenSpaceEventHandler,
} from 'cesium'
import { useSpaceSeeStore } from '@/app/store'
import { SatelliteRenderer } from './SatelliteRenderer'
import { OrbitLine } from './OrbitLine'

// Desactivar ION por defecto: el MVP usa imagery local de Cesium (Natural Earth).
// Si el token no está, Cesium muestra warning pero no rompe.
Ion.defaultAccessToken = ''

export function Globe() {
  const viewerRef = useRef<CesiumComponentRef<CesiumViewer>>(null)
  const loadSatellites = useSpaceSeeStore((s) => s.loadSatellites)
  const deselect = useSpaceSeeStore((s) => s.deselect)
  const satellites = useSpaceSeeStore((s) => s.satellites)
  const loading = useSpaceSeeStore((s) => s.loading)
  const error = useSpaceSeeStore((s) => s.error)

  // Disparar carga inicial del catálogo una sola vez.
  useEffect(() => {
    void loadSatellites()
  }, [loadSatellites])

  // Configuración del viewer una vez montado.
  useEffect(() => {
    const v = viewerRef.current?.cesiumElement
    if (!v) return

    // Lighting solar para terminator día/noche realista (80% del wow factor).
    v.scene.globe.enableLighting = true
    v.scene.globe.dynamicAtmosphereLighting = true
    v.scene.globe.showGroundAtmosphere = true
    if (v.scene.skyAtmosphere) v.scene.skyAtmosphere.show = true
    v.scene.fog.enabled = false

    // Render mode: solo cuando algo cambia. Ahorra GPU cuando idle.
    v.scene.requestRenderMode = true
    v.scene.maximumRenderTimeChange = Infinity

    // Background space dark.
    v.scene.backgroundColor = Color.fromCssColorString('#000000')

    // Cámara inicial: vista global, ~3 radios terrestres de distancia.
    v.camera.setView({
      destination: Cartesian3.fromDegrees(0, 10, 20_000_000),
      orientation: {
        heading: 0,
        pitch: CesiumMath.toRadians(-90),
        roll: 0,
      },
    })

    // Click en vacío deselecciona. El handler de selección sobre puntos
    // vive en SatelliteRenderer (donde tenemos acceso a la colección).
    const handler = v.screenSpaceEventHandler
    handler.setInputAction(
      (click: ScreenSpaceEventHandler.PositionedEvent) => {
        const picked = v.scene.pick(click.position)
        if (!picked) deselect()
      },
      ScreenSpaceEventType.LEFT_CLICK,
    )

    return () => {
      // Cesium limpia su propio handler al destruir el viewer.
    }
  }, [deselect])

  return (
    <div className="absolute inset-0">
      <Viewer
        ref={viewerRef}
        full
        // Desactivar toda la chrome default de Cesium: queremos UI propia.
        animation={false}
        baseLayerPicker={false}
        fullscreenButton={false}
        geocoder={false}
        homeButton={false}
        infoBox={false}
        sceneModePicker={false}
        selectionIndicator={false}
        timeline={false}
        navigationHelpButton={false}
        navigationInstructionsInitiallyVisible={false}
        creditContainer={
          // Crédito oculto en un div fuera de pantalla (Cesium lo exige).
          (typeof document !== 'undefined'
            ? (() => {
                const el = document.createElement('div')
                el.style.display = 'none'
                return el
              })()
            : undefined) as HTMLElement | undefined
        }
      >
        {satellites.length > 0 && <SatelliteRenderer />}
        <OrbitLine />
      </Viewer>
      {loading && (
        <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 font-mono text-xs uppercase tracking-widest text-space-cyan opacity-80">
          Sintonizando con el catálogo orbital...
        </div>
      )}
      {error && !loading && (
        <div className="pointer-events-auto absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded border border-space-red bg-black/80 px-4 py-2 font-mono text-xs text-space-red">
          {error}
        </div>
      )}
    </div>
  )
}
