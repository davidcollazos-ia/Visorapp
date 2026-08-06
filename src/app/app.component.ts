import { ChangeDetectionStrategy, Component } from '@angular/core'
import { MapViewerComponent } from './map-viewer/map-viewer.component'

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [MapViewerComponent],
  template: '<app-map-viewer />',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppComponent {}
