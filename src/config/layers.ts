import type { LayerDefinition } from '../map/types'

/**
 * Catálogo inicial. Sustituye las URL de ejemplo o añade nuevas entradas.
 * En producción este catálogo puede servirse desde una API/CMS sin cambiar el visor.
 */
export const layerCatalog: LayerDefinition[] = [
  {
    id: 'osm',
    title: 'OpenStreetMap',
    type: 'osm',
    visible: true,
    opacity: 1,
    group: 'Mapas base',
  },
  {
    id: 'arcgis-demo',
    title: 'USA (ArcGIS FeatureServer)',
    type: 'arcgis-feature',
    url: 'https://sampleserver6.arcgisonline.com/arcgis/rest/services/Census/MapServer/3',
    visible: false,
    opacity: 0.8,
    group: 'Capas temáticas',
  },
  {
    id: 'wms-demo',
    title: 'Áreas protegidas (WMS demo)',
    type: 'wms',
    url: 'https://ahocevar.com/geoserver/wms',
    layerName: 'ne:ne_10m_admin_0_countries',
    visible: false,
    opacity: 0.65,
    group: 'Capas temáticas',
  },
]
