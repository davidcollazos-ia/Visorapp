import { AfterViewInit, ChangeDetectionStrategy, Component, ElementRef, OnDestroy, ViewChild, signal } from '@angular/core'
import Map from 'ol/Map'
import View from 'ol/View'
import { defaults as defaultControls, ScaleLine } from 'ol/control'
import { fromLonLat } from 'ol/proj'
import { createMapLayer } from '../../map/layerFactory'
import type { LayerDefinition, MapConfiguration } from '../../map/types'

@Component({
  selector: 'app-map-viewer',
  standalone: true,
  templateUrl: './map-viewer.component.html',
  styleUrl: './map-viewer.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MapViewerComponent implements AfterViewInit, OnDestroy {
  @ViewChild('mapTarget', { static: true }) private mapTarget!: ElementRef<HTMLDivElement>

  protected readonly baseMaps = signal<LayerDefinition[]>([])
  protected readonly activeBaseMapId = signal('')
  protected readonly selectorOpen = signal(false)
  protected readonly configurationError = signal('')
  private map?: Map

  async ngAfterViewInit(): Promise<void> {
    try {
      const configuration = await this.loadConfiguration()
      this.validateConfiguration(configuration)
      const selectedId = configuration.baseMaps.some((item) => item.id === configuration.defaultBaseMapId)
        ? configuration.defaultBaseMapId
        : configuration.baseMaps[0].id

      this.baseMaps.set(configuration.baseMaps)
      this.activeBaseMapId.set(selectedId)
      this.map = new Map({
        target: this.mapTarget.nativeElement,
        layers: configuration.baseMaps.map((definition) => createMapLayer({
          ...definition,
          visible: definition.id === selectedId,
        })),
        controls: defaultControls().extend([new ScaleLine({ bar: true, text: true })]),
        view: new View({ center: fromLonLat([-3.7, 40.4]), zoom: 5.8, minZoom: 2 }),
      })
    } catch (error) {
      console.error('No se pudo iniciar el visor', error)
      this.configurationError.set('No se ha podido cargar la configuración de mapas base.')
    }
  }

  ngOnDestroy(): void {
    this.map?.setTarget(undefined)
  }

  protected toggleSelector(): void {
    this.selectorOpen.update((open) => !open)
  }

  protected selectBaseMap(id: string): void {
    this.map?.getLayers().getArray().forEach((layer) => {
      layer.setVisible(layer.get('catalogId') === id)
    })
    this.activeBaseMapId.set(id)
    this.selectorOpen.set(false)
  }

  protected activeBaseMapTitle(): string {
    return this.baseMaps().find((item) => item.id === this.activeBaseMapId())?.title ?? 'Mapa base'
  }

  private async loadConfiguration(): Promise<MapConfiguration> {
    const response = await fetch('./config/map-config.json', { cache: 'no-store' })
    if (!response.ok) throw new Error(`La configuración respondió ${response.status}`)
    return response.json() as Promise<MapConfiguration>
  }

  private validateConfiguration(configuration: MapConfiguration): void {
    if (!Array.isArray(configuration.baseMaps) || configuration.baseMaps.length === 0) {
      throw new Error('La configuración debe contener al menos un mapa base')
    }
    const ids = new Set<string>()
    configuration.baseMaps.forEach((item) => {
      if (!item.id || !item.title || !item.type) throw new Error('Cada mapa base necesita id, title y type')
      if (ids.has(item.id)) throw new Error(`El identificador ${item.id} está duplicado`)
      ids.add(item.id)
    })
  }
}
