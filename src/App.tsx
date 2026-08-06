import { LayerPanel } from './components/LayerPanel'
import { MapViewer } from './components/MapViewer'
import { layerCatalog } from './config/layers'

export function App() {
  const [map, setMap] = useState<Map | null>(null)
  const handleMapReady = useCallback((instance: Map | null) => setMap(instance), [])

  return (
    <main className="app-shell">
      <LayerPanel layers={layerCatalog} map={map ?? undefined} />
      <section className="map-shell">
        <header className="topbar">
          <div><span className="eyebrow">Infraestructura de datos espaciales</span><h1>Visor de mapas</h1></div>
          <span className="status"><i /> Servicios disponibles</span>
        </header>
        <MapViewer onMapReady={handleMapReady} />
      </section>
    </main>
  )
}
import { useCallback, useState } from 'react'
import type Map from 'ol/Map'
