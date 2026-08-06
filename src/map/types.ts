export type LayerType = 'osm' | 'arcgis-feature' | 'arcgis-tile' | 'wms' | 'wmts' | 'wfs'

export interface LayerDefinition {
  id: string
  title: string
  type: LayerType
  url?: string
  layerName?: string
  visible?: boolean
  opacity?: number
  group?: string
}

export interface MapConfiguration {
  defaultBaseMapId: string
  baseMaps: LayerDefinition[]
}
