import { useEffect, useReducer } from 'react'
import type Map from 'ol/Map'
import type { LayerDefinition } from '../map/types'

interface LayerPanelProps {
  layers: LayerDefinition[]
  map?: Map
}

export function LayerPanel({ layers, map }: LayerPanelProps) {
  const [revision, refresh] = useReducer((value: number) => value + 1, 0)
  useEffect(() => {
    if (!map) return
    const collection = map.getLayers()
    const bind = () => collection.getArray().forEach((layer) => layer.on('change:visible', refresh))
    const unbind = () => collection.getArray().forEach((layer) => layer.un('change:visible', refresh))
    bind()
    return unbind
  }, [map])

  const toggleLayer = (id: string, visible: boolean) => {
    const target = map?.getLayers().getArray().find((layer) => layer.get('catalogId') === id)
    target?.setVisible(visible)
  }

  return (
    <aside className="layer-panel">
      <div className="brand">
        <span className="brand-mark">V</span>
        <div><strong>Visor territorial</strong><small>Servicios interoperables</small></div>
      </div>
      <h2>Capas</h2>
      <p className="hint">Activa las fuentes que quieras consultar.</p>
      {layers.map((layer) => (
        <label className="layer-row" key={layer.id}>
          <input
            type="checkbox"
            checked={map?.getLayers().getArray().find((item) => item.get('catalogId') === layer.id)?.getVisible() ?? layer.visible ?? true}
            onChange={(event) => toggleLayer(layer.id, event.target.checked)}
            disabled={!map}
            data-revision={revision}
          />
          <span><strong>{layer.title}</strong><small>{layer.type}</small></span>
        </label>
      ))}
      <p className="coming-soon">Las capas se cargan únicamente cuando están activas.</p>
    </aside>
  )
}
