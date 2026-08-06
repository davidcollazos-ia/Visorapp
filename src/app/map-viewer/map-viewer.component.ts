import { AfterViewInit, ChangeDetectionStrategy, Component, ElementRef, OnDestroy, ViewChild, signal } from '@angular/core'
import { NgClass } from '@angular/common'
import Map from 'ol/Map'
import View from 'ol/View'
import { defaults as defaultControls, ScaleLine } from 'ol/control'
import { fromLonLat } from 'ol/proj'
import { layerCatalog } from '../../config/layers'
import { createMapLayer } from '../../map/layerFactory'

@Component({
  selector: 'app-map-viewer',
  standalone: true,
  imports: [NgClass],
  templateUrl: './map-viewer.component.html',
  styleUrl: './map-viewer.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MapViewerComponent implements AfterViewInit, OnDestroy {
  @ViewChild('mapTarget', { static: true }) private mapTarget!: ElementRef<HTMLDivElement>

  protected readonly catalog = layerCatalog
  protected readonly sidebarOpen = signal(true)
  protected readonly activeLayers = signal(new Set(layerCatalog.filter((layer) => layer.visible).map((layer) => layer.id)))
  private map?: Map

  ngAfterViewInit(): void {
    this.map = new Map({
      target: this.mapTarget.nativeElement,
      layers: this.catalog.map(createMapLayer),
      controls: defaultControls().extend([new ScaleLine({ bar: true, text: true })]),
      view: new View({ center: fromLonLat([-3.7, 40.4]), zoom: 5.8, minZoom: 2 }),
    })
  }

  ngOnDestroy(): void {
    this.map?.setTarget(undefined)
  }

  protected toggleSidebar(): void {
    this.sidebarOpen.update((open) => !open)
    setTimeout(() => this.map?.updateSize())
  }

  protected toggleLayer(id: string, visible: boolean): void {
    this.map?.getLayers().getArray().find((layer) => layer.get('catalogId') === id)?.setVisible(visible)
    this.activeLayers.update((current) => {
      const next = new Set(current)
      visible ? next.add(id) : next.delete(id)
      return next
    })
  }
}
