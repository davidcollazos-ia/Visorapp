import EsriJSON from 'ol/format/EsriJSON'
import GeoJSON from 'ol/format/GeoJSON'
import TileLayer from 'ol/layer/Tile'
import VectorLayer from 'ol/layer/Vector'
import { bbox as bboxStrategy } from 'ol/loadingstrategy'
import OSM from 'ol/source/OSM'
import TileArcGISRest from 'ol/source/TileArcGISRest'
import TileWMS from 'ol/source/TileWMS'
import VectorSource from 'ol/source/Vector'
import { Circle, Fill, Stroke, Style } from 'ol/style'
import type { Layer } from 'ol/layer'
import type { LayerDefinition } from './types'

function createVectorStyle(definition: LayerDefinition): Style {
  if (!definition.style) throw new Error(`La capa vectorial ${definition.id} necesita style en la configuración`)
  return new Style({
    stroke: new Stroke({ color: definition.style.strokeColor, width: definition.style.strokeWidth }),
    fill: new Fill({ color: definition.style.fillColor }),
    image: new Circle({
      radius: definition.style.pointRadius,
      fill: new Fill({ color: definition.style.pointColor }),
      stroke: new Stroke({ color: definition.style.pointStrokeColor, width: 1 }),
    }),
  })
}

function requireUrl(definition: LayerDefinition): string {
  if (!definition.url) throw new Error(`La capa ${definition.id} necesita una URL`)
  return definition.url.replace(/\/$/, '')
}

export function createMapLayer(definition: LayerDefinition): Layer {
  const common = {
    visible: definition.visible ?? true,
    opacity: definition.opacity ?? 1,
    properties: { catalogId: definition.id, title: definition.title },
  }

  if (definition.type === 'osm') {
    return new TileLayer({ ...common, source: new OSM() })
  }

  if (definition.type === 'wms') {
    if (!definition.layerName) throw new Error(`La capa ${definition.id} necesita layerName`)
    return new TileLayer({
      ...common,
      source: new TileWMS({
        url: requireUrl(definition),
        params: { LAYERS: definition.layerName, TILED: true },
        crossOrigin: 'anonymous',
      }),
    })
  }

  if (definition.type === 'arcgis-tile') {
    return new TileLayer({
      ...common,
      source: new TileArcGISRest({ url: requireUrl(definition), crossOrigin: 'anonymous' }),
    })
  }

  if (definition.type === 'arcgis-feature') {
    const url = requireUrl(definition)
    const source = new VectorSource({
      format: new EsriJSON(),
      strategy: bboxStrategy,
    })
    source.setLoader(async (extent, _resolution, projection, success, failure) => {
        const query = new URL(`${url}/query`)
        query.search = new URLSearchParams({
          f: 'json', where: '1=1', returnGeometry: 'true', outFields: '*',
          geometry: extent.join(','), geometryType: 'esriGeometryEnvelope',
          inSR: projection.getCode().split(':')[1], spatialRel: 'esriSpatialRelIntersects',
          outSR: projection.getCode().split(':')[1],
        }).toString()
        try {
          const response = await fetch(query)
          if (!response.ok) throw new Error(`ArcGIS respondió ${response.status}`)
          const json = await response.json()
          const features = source.getFormat()!.readFeatures(json, { featureProjection: projection })
          source.addFeatures(features)
          success?.(features)
          return features
        } catch (error) {
          source.removeLoadedExtent(extent)
          failure?.()
          console.error(`No se pudo cargar ${definition.title}`, error)
          return []
        }
    })
    return new VectorLayer({ ...common, source, style: createVectorStyle(definition) })
  }

  if (definition.type === 'wfs') {
    if (!definition.layerName) throw new Error(`La capa ${definition.id} necesita layerName`)
    const url = requireUrl(definition)
    return new VectorLayer({
      ...common,
      source: new VectorSource({
        format: new GeoJSON(),
        url: (extent) => `${url}?${new URLSearchParams({
          service: 'WFS', version: '2.0.0', request: 'GetFeature',
          typeNames: definition.layerName!, outputFormat: 'application/json',
          srsName: 'EPSG:3857', bbox: `${extent.join(',')},EPSG:3857`,
        })}`,
        strategy: bboxStrategy,
      }),
      style: createVectorStyle(definition),
    })
  }

  throw new Error(`El tipo ${definition.type} requiere configuración WMTS específica`)
}
