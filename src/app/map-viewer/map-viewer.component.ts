import { AfterViewInit, ChangeDetectionStrategy, Component, ElementRef, OnDestroy, ViewChild, signal } from '@angular/core'
import Map from 'ol/Map'
import View from 'ol/View'
import { defaults as defaultControls, ScaleLine } from 'ol/control'
import GeoJSON from 'ol/format/GeoJSON'
import KML from 'ol/format/KML'
import VectorLayer from 'ol/layer/Vector'
import { fromLonLat } from 'ol/proj'
import VectorSource from 'ol/source/Vector'
import { Circle, Fill, Stroke, Style } from 'ol/style'
import { createMapLayer } from '../../map/layerFactory'
import type { ContentLayer, LayerDefinition, LayerType, MapConfiguration, VectorLayerStyle } from '../../map/types'

@Component({
  selector: 'app-map-viewer',
  standalone: true,
  templateUrl: './map-viewer.component.html',
  styleUrl: './map-viewer.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MapViewerComponent implements AfterViewInit, OnDestroy {
  @ViewChild('mapTarget', { static: true }) private mapTarget!: ElementRef<HTMLDivElement>
  @ViewChild('fileInput') private fileInput?: ElementRef<HTMLInputElement>

  protected readonly baseMaps = signal<LayerDefinition[]>([])
  protected readonly contentLayers = signal<ContentLayer[]>([])
  protected readonly activeBaseMapId = signal('')
  protected readonly selectorOpen = signal(false)
  protected readonly tocOpen = signal(true)
  protected readonly addMenuOpen = signal(false)
  protected readonly serviceFormOpen = signal(false)
  protected readonly configurationError = signal('')
  protected readonly serviceError = signal('')
  protected readonly editorOpen = signal(false)
  protected readonly editorTab = signal<'config' | 'theme'>('config')
  protected readonly configDraft = signal<MapConfiguration | null>(null)
  protected readonly themeDraft = signal<Record<string, string>>({})
  protected readonly runtimeConfigSaved = signal(false)
  protected readonly editorStatus = signal('')
  protected readonly applicationTitle = signal('')
  protected readonly applicationEyebrow = signal('')
  protected readonly statusText = signal('')
  protected readonly projectionLabel = signal('')
  private map?: Map
  private configuration?: MapConfiguration

  async ngAfterViewInit(): Promise<void> {
    try {
      const configuration = await this.loadConfiguration()
      this.validateConfiguration(configuration)
      this.configuration = configuration
      this.configDraft.set(structuredClone(configuration))
      this.themeDraft.set(this.parseThemeVars(await this.loadThemeCss()))
      this.applySavedDrafts()
      const savedConfiguration = this.configDraft()
      const activeConfiguration = savedConfiguration ?? configuration
      this.applyConfiguration(activeConfiguration)
    } catch (error) {
      console.error('No se pudo iniciar el visor', error)
      this.configurationError.set('No se ha podido cargar la configuración del visor.')
    }
  }

  ngOnDestroy(): void { this.map?.setTarget(undefined) }

  protected toggleSelector(): void { this.selectorOpen.update((open) => !open) }
  protected toggleToc(): void { this.tocOpen.update((open) => !open) }
  protected toggleAddMenu(): void { this.addMenuOpen.update((open) => !open) }
  protected toggleEditor(): void { this.editorOpen.update((open) => !open) }
  protected setEditorTab(tab: 'config' | 'theme'): void { this.editorTab.set(tab) }

  protected updateConfig(): void {
    const draft = this.configDraft()
    if (!draft) return
    this.applyConfiguration(draft)
    this.editorStatus.set('Configuración aplicada al visor. Ya puedes guardarla en el navegador o exportarla.')
  }

  protected updateThemeVar(name: string, value: string): void {
    this.themeDraft.update((current) => ({ ...current, [name]: value }))
  }

  protected addBaseMap(): void {
    this.configDraft.update((draft) => {
      if (!draft) return draft
      return {
        ...draft,
        baseMaps: [
          ...draft.baseMaps,
          { id: `base-${draft.baseMaps.length + 1}`, title: 'Nuevo mapa base', type: 'osm', opacity: 1 },
        ],
      }
    })
  }

  protected removeBaseMap(index: number): void {
    this.configDraft.update((draft) => {
      if (!draft) return draft
      return { ...draft, baseMaps: draft.baseMaps.filter((_, itemIndex) => itemIndex !== index) }
    })
  }

  protected addLayer(): void {
    this.configDraft.update((draft) => {
      if (!draft) return draft
      return {
        ...draft,
        layers: [
          ...(draft.layers ?? []),
          {
            id: `layer-${(draft.layers?.length ?? 0) + 1}`,
            title: 'Nueva capa',
            type: 'wms',
            url: '',
            layerName: '',
            visible: true,
            opacity: 1,
            removable: true,
          },
        ],
      }
    })
  }

  protected removeLayer(index: number): void {
    this.configDraft.update((draft) => {
      if (!draft) return draft
      return { ...draft, layers: (draft.layers ?? []).filter((_, itemIndex) => itemIndex !== index) }
    })
  }

  protected exportConfig(): void {
    const draft = this.configDraft()
    if (!draft) return
    this.downloadText('map-config.json', JSON.stringify(draft, null, 2), 'application/json')
  }

  protected exportTheme(): void {
    this.downloadText('theme.css', this.buildThemeCss(this.themeDraft()), 'text/css')
  }

  protected saveDrafts(): void {
    const draft = this.configDraft()
    if (!draft) return
    localStorage.setItem(this.storageKey('config'), JSON.stringify(draft))
    localStorage.setItem(this.storageKey('theme'), JSON.stringify(this.themeDraft()))
    this.runtimeConfigSaved.set(true)
    this.editorStatus.set('Guardado en el navegador. Se aplicará al recargar el visor.')
  }

  protected clearDrafts(): void {
    localStorage.removeItem(this.storageKey('config'))
    localStorage.removeItem(this.storageKey('theme'))
    this.runtimeConfigSaved.set(false)
    this.editorStatus.set('Se han eliminado los cambios guardados en el navegador.')
  }

  protected selectBaseMap(id: string): void {
    this.map?.getLayers().getArray().forEach((layer) => {
      if (layer.get('layerRole') === 'base-map') layer.setVisible(layer.get('catalogId') === id)
    })
    this.activeBaseMapId.set(id)
    this.selectorOpen.set(false)
  }

  protected toggleContentLayer(id: string, visible: boolean): void {
    this.findMapLayer(id)?.setVisible(visible)
    this.contentLayers.update((items) => items.map((item) => item.id === id ? { ...item, visible } : item))
  }

  protected removeContentLayer(id: string): void {
    const definition = this.contentLayers().find((item) => item.id === id)
    if (!definition?.removable || !this.map) return
    const layer = this.findMapLayer(id)
    if (layer) this.map.removeLayer(layer)
    this.contentLayers.update((items) => items.filter((item) => item.id !== id))
  }

  protected openFilePicker(): void {
    this.addMenuOpen.set(false)
    this.fileInput?.nativeElement.click()
  }

  protected async loadLocalFile(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement
    const file = input.files?.[0]
    input.value = ''
    if (!file || !this.map) return
    try {
      const extension = file.name.split('.').pop()?.toLowerCase()
      const format = extension === 'kml' ? new KML({ extractStyles: true }) : new GeoJSON()
      const fileType: LayerType = extension === 'kml' ? 'kml' : 'geojson'
      const features = format.readFeatures(await file.text(), { featureProjection: this.map.getView().getProjection() })
      if (!features.length) throw new Error('El archivo no contiene entidades geográficas')
      const id = this.createId('file')
      const layer = new VectorLayer({
        source: new VectorSource({ features }),
        style: new Style({
          stroke: new Stroke({ color: this.configuration!.fileLayerStyle.strokeColor, width: this.configuration!.fileLayerStyle.strokeWidth }),
          fill: new Fill({ color: this.configuration!.fileLayerStyle.fillColor }),
          image: new Circle({
            radius: this.configuration!.fileLayerStyle.pointRadius,
            fill: new Fill({ color: this.configuration!.fileLayerStyle.pointColor }),
            stroke: new Stroke({ color: this.configuration!.fileLayerStyle.pointStrokeColor, width: 1 }),
          }),
        }),
        properties: { catalogId: id, title: file.name, layerRole: 'content' },
      })
      this.map.addLayer(layer)
      this.contentLayers.update((items) => [...items, {
        id, title: file.name, type: fileType, visible: true, opacity: 1,
        removable: true, sourceKind: 'file', group: 'Archivos locales',
      }])
    } catch (error) {
      console.error('No se pudo cargar el archivo', error)
      this.configurationError.set('El archivo debe ser GeoJSON, JSON o KML y contener geometrías válidas.')
    }
  }

  protected showServiceForm(): void {
    this.addMenuOpen.set(false)
    this.serviceError.set('')
    this.serviceFormOpen.set(true)
  }

  protected closeServiceForm(): void {
    this.serviceFormOpen.set(false)
    this.serviceError.set('')
  }

  protected addRemoteService(event: SubmitEvent): void {
    event.preventDefault()
    if (!this.map) return
    const form = event.currentTarget as HTMLFormElement
    const data = new FormData(form)
    const type = String(data.get('type')) as LayerType
    const title = String(data.get('title')).trim()
    const url = String(data.get('url')).trim()
    const layerName = String(data.get('layerName')).trim()
    if (!title || !url || (['wms', 'wfs'].includes(type) && !layerName)) {
      this.serviceError.set('Completa el nombre, la URL y, para WMS/WFS, el nombre de capa.')
      return
    }
    try {
      const definition: ContentLayer = {
        id: this.createId('service'), title, type, url,
        layerName: layerName || undefined, visible: true, opacity: 1,
        removable: true, sourceKind: 'service', group: 'Servicios remotos',
        style: this.configuration!.serviceLayerStyle,
      }
      const layer = createMapLayer(definition)
      layer.set('layerRole', 'content')
      this.map.addLayer(layer)
      this.contentLayers.update((items) => [...items, definition])
      form.reset()
      this.closeServiceForm()
    } catch (error) {
      console.error('No se pudo añadir el servicio', error)
      this.serviceError.set('La configuración del servicio no es válida.')
    }
  }

  protected activeBaseMapTitle(): string {
    return this.baseMaps().find((item) => item.id === this.activeBaseMapId())?.title ?? 'Mapa base'
  }

  protected sourceLabel(layer: ContentLayer): string {
    if (layer.sourceKind === 'file') return 'Archivo local'
    if (layer.sourceKind === 'service') return 'Servicio añadido'
    return layer.group ?? 'Capa del catálogo'
  }

  private findMapLayer(id: string) {
    return this.map?.getLayers().getArray().find((layer) => layer.get('catalogId') === id)
  }

  private createId(prefix: string): string {
    return `${prefix}-${globalThis.crypto?.randomUUID?.() ?? Date.now()}`
  }

  private storageKey(suffix: string): string {
    return `visorapp:${suffix}`
  }

  private async loadConfiguration(): Promise<MapConfiguration> {
    const [app, map, fileLayerStyle, serviceLayerStyle, baseMaps, layers] = await Promise.all([
      this.loadJson<MapConfiguration['application']>('./config/app.json'),
      this.loadJson<MapConfiguration['map']>('./config/map.json'),
      this.loadJson<MapConfiguration['fileLayerStyle']>('./config/file-layer-style.json'),
      this.loadJson<VectorLayerStyle>('./config/service-layer-style.json'),
      this.loadJson<LayerDefinition[]>('./config/basemaps.json'),
      this.loadJson<LayerDefinition[]>('./config/layers.json'),
    ])
    return {
      application: app,
      map,
      fileLayerStyle,
      serviceLayerStyle,
      defaultBaseMapId: baseMaps[0]?.id ?? '',
      baseMaps,
      layers,
    }
  }

  private async loadJson<T>(url: string): Promise<T> {
    const response = await fetch(url, { cache: 'no-store' })
    if (!response.ok) throw new Error(`La configuración respondió ${response.status} en ${url}`)
    return response.json() as Promise<T>
  }

  private async loadThemeCss(): Promise<string> {
    const response = await fetch('./config/theme.css', { cache: 'no-store' })
    if (!response.ok) throw new Error(`El tema respondió ${response.status}`)
    return response.text()
  }

  private parseThemeVars(cssText: string): Record<string, string> {
    const vars: Record<string, string> = {}
    for (const match of cssText.matchAll(/(--viewer-[\w-]+):\s*([^;]+);/g)) {
      vars[match[1]] = match[2].trim()
    }
    return vars
  }

  private buildThemeCss(vars: Record<string, string>): string {
    const ordered = Object.entries(vars).sort(([a], [b]) => a.localeCompare(b))
    return `:root {\n${ordered.map(([key, value]) => `  ${key}: ${value};`).join('\n')}\n}\n`
  }

  private downloadText(filename: string, text: string, type: string): void {
    const blob = new Blob([text], { type })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = filename
    anchor.click()
    URL.revokeObjectURL(url)
  }

  private applyConfiguration(configuration: MapConfiguration): void {
    this.configuration = configuration
    this.baseMaps.set(configuration.baseMaps)
    this.contentLayers.set((configuration.layers ?? []).map((item) => ({
      ...item,
      removable: item.removable ?? false,
      sourceKind: 'catalog' as const,
    })))
    this.applicationTitle.set(configuration.application.title)
    this.applicationEyebrow.set(configuration.application.eyebrow)
    this.statusText.set(configuration.application.statusText)
    this.projectionLabel.set(configuration.map.projectionLabel)
    document.title = configuration.application.title

    const selectedId = configuration.baseMaps.some((item) => item.id === configuration.defaultBaseMapId)
      ? configuration.defaultBaseMapId
      : configuration.baseMaps[0]?.id ?? ''
    this.activeBaseMapId.set(selectedId)

    const baseMapLayers = configuration.baseMaps.map((definition) => {
      const layer = createMapLayer({ ...definition, visible: definition.id === selectedId })
      layer.set('layerRole', 'base-map')
      return layer
    })
    const thematicLayers = (configuration.layers ?? []).map((definition) => {
      const layer = createMapLayer({ ...definition, visible: definition.visible ?? true })
      layer.set('layerRole', 'content')
      return layer
    })

    const oldMap = this.map
    if (oldMap) oldMap.setTarget(undefined)
    this.map = new Map({
      target: this.mapTarget.nativeElement,
      layers: [...baseMapLayers, ...thematicLayers],
      controls: defaultControls().extend([new ScaleLine({ bar: true, text: true })]),
      view: new View({
        center: fromLonLat(configuration.map.center),
        zoom: configuration.map.zoom,
        minZoom: configuration.map.minZoom,
      }),
    })
  }

  private applySavedDrafts(): void {
    const config = localStorage.getItem(this.storageKey('config'))
    const theme = localStorage.getItem(this.storageKey('theme'))
    if (config) {
      try {
        this.configDraft.set(JSON.parse(config) as MapConfiguration)
      } catch {
        localStorage.removeItem(this.storageKey('config'))
      }
    }
    if (theme) {
      try {
        this.themeDraft.set(JSON.parse(theme) as Record<string, string>)
      } catch {
        localStorage.removeItem(this.storageKey('theme'))
      }
    }
  }

  private validateConfiguration(configuration: MapConfiguration): void {
    if (!Array.isArray(configuration.baseMaps) || configuration.baseMaps.length === 0) {
      throw new Error('La configuración debe contener al menos un mapa base')
    }
    if (!configuration.application || !configuration.map || !configuration.fileLayerStyle || !configuration.serviceLayerStyle) {
      throw new Error('Faltan bloques generales de configuración')
    }
    const ids = new Set<string>()
    ;[...configuration.baseMaps, ...(configuration.layers ?? [])].forEach((item) => {
      if (!item.id || !item.title || !item.type) throw new Error('Cada capa necesita id, title y type')
      if (ids.has(item.id)) throw new Error(`El identificador ${item.id} está duplicado`)
      ids.add(item.id)
    })
  }
}
