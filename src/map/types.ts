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
  style?: VectorLayerStyle
}

export interface VectorLayerStyle {
  strokeColor: string
  fillColor: string
  pointColor: string
  pointStrokeColor: string
  strokeWidth: number
  pointRadius: number
}

export interface MapConfiguration {
  application: {
    title: string
    eyebrow: string
    statusText: string
  }
  map: {
    center: [number, number]
    zoom: number
    minZoom: number
    projectionLabel: string
  }
  fileLayerStyle: {
    strokeColor: string
    fillColor: string
    pointColor: string
    pointStrokeColor: string
    strokeWidth: number
    pointRadius: number
  }
  serviceLayerStyle: VectorLayerStyle
  defaultBaseMapId: string
  baseMaps: LayerDefinition[]
  layers?: LayerDefinition[]
  geocoding?: GeocodingConfiguration
}

export interface ConfigurationBundle {
  application: MapConfiguration['application']
  map: MapConfiguration['map']
  fileLayerStyle: MapConfiguration['fileLayerStyle']
  serviceLayerStyle: VectorLayerStyle
  defaultBaseMapId: string
  baseMaps: LayerDefinition[]
  layers: LayerDefinition[]
}

export interface GeocodingConfiguration {
  title: string
  provider: 'arcgis'
  endpointTemplate: string
  maxResults: number
  delimiter: ',' | ';' | '\t'
  resultPath: {
    candidates: string
    x: string
    y: string
    label?: string
  }
}

export interface ContentLayer extends LayerDefinition {
  removable: boolean
  sourceKind: 'catalog' | 'file' | 'service'
}
