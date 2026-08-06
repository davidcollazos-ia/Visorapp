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
    title: 'Imagen satélite (ArcGIS REST)',
    type: 'arcgis-tile',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer',
    visible: false,
    opacity: 1,
    group: 'Mapas base',
  },
  {
    id: 'wms-demo',
    title: 'Cartografía base IGN (WMS)',
    type: 'wms',
    url: 'https://www.ign.es/wms-inspire/ign-base',
    layerName: 'IGNBaseTodo',
    visible: false,
    opacity: 1,
    group: 'Mapas base',
  },
]
