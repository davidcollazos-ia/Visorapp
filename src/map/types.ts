export type LayerType = 'osm' | 'arcgis-feature' | 'arcgis-tile' | 'wms' | 'wmts' | 'wfs' | 'geojson' | 'kml'

export interface LayerDefinition {
  id: string
  title: string
  type: LayerType
  url?: string
  layerName?: string
  visible?: boolean
  opacity?: number
  group?: string
  removable?: boolean
}

export interface MapConfiguration {
  defaultBaseMapId: string
  baseMaps: LayerDefinition[]
  layers?: LayerDefinition[]
}

export interface ContentLayer extends LayerDefinition {
  removable: boolean
  sourceKind: 'catalog' | 'file' | 'service'
}
