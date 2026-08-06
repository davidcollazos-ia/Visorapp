import { useEffect, useRef } from 'react'
import Map from 'ol/Map'
import View from 'ol/View'
import { defaults as defaultControls, ScaleLine } from 'ol/control'
import { fromLonLat } from 'ol/proj'
import { layerCatalog } from '../config/layers'
import { createMapLayer } from '../map/layerFactory'

interface MapViewerProps {
  onMapReady: (map: Map | null) => void
}

export function MapViewer({ onMapReady }: MapViewerProps) {
  const targetRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!targetRef.current) return
    const map = new Map({
      target: targetRef.current,
      layers: layerCatalog.map(createMapLayer),
      controls: defaultControls().extend([new ScaleLine()]),
      view: new View({ center: fromLonLat([-3.7, 40.4]), zoom: 5.8, minZoom: 2 }),
    })
    onMapReady(map)
    return () => {
      onMapReady(null)
      map.setTarget(undefined)
    }
  }, [onMapReady])

  return <div ref={targetRef} className="map" aria-label="Mapa interactivo" />
}
