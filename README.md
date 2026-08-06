# Visorapp

Base de un visor web interoperable construido con Angular, TypeScript y OpenLayers.

## Capacidades iniciales

- Capas base OpenStreetMap.
- ArcGIS REST `FeatureServer`/`MapServer` mediante consultas espaciales.
- ArcGIS REST de teselas (`arcgis-tile`).
- OGC WMS y WFS.
- Catálogo de mapas base cargado en tiempo de ejecución desde `public/config/map-config.json`.
- Diseño responsive preparado para ampliar el panel de capas.

WMTS está contemplado en el modelo, pero necesita leer el documento `GetCapabilities` de cada servicio para construir su matriz de teselas; se incorporará cuando se disponga del primer servicio real.

## Desarrollo

```bash
pnpm install
pnpm start
```

Compilación de producción:

```bash
pnpm build
```

## Añadir una capa

Edita `public/config/map-config.json`. Para añadir más opciones al selector no es necesario modificar el código Angular. Ejemplo WMS:

```json
{
  "id": "mi-mapa",
  "title": "Mi mapa base",
  "type": "wms",
  "url": "https://servidor/geoserver/wms",
  "layerName": "espacio:nombre",
  "opacity": 1
}
```

Para ArcGIS FeatureServer, la URL debe terminar en el identificador numérico de la capa, por ejemplo `.../FeatureServer/0`.

Las capas temáticas iniciales se declaran en la propiedad `layers` del mismo fichero. Usa `"removable": false` para proteger una capa del catálogo. Las capas que se incorporan desde la interfaz —archivos GeoJSON/KML o servicios remotos— son temporales y se pueden quitar de la tabla de contenidos.

La vista inicial, los textos de la aplicación y la simbología de archivos locales también se configuran en `public/config/map-config.json`. El tema visual completo se controla mediante variables CSS en `public/config/theme.css`; ambos ficheros se leen en tiempo de ejecución y pueden modificarse sin cambiar el código Angular.

## Arquitectura prevista

- `public/config`: configuración editable que se carga al iniciar el visor.
- `src/map`: adaptadores de protocolos geoespaciales.
- `src/app`: componentes standalone de Angular e interfaz del visor.
- Futuro backend/BFF: secretos, autenticación, proxy CORS, catálogo persistente y auditoría.

No guardes tokens de ArcGIS ni credenciales en el repositorio. Para servicios protegidos se debe usar un backend intermediario o un flujo OAuth adecuado.
