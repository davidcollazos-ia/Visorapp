import { bootstrapApplication } from '@angular/platform-browser'
import { provideZonelessChangeDetection } from '@angular/core'
import { AppComponent } from './app/app.component'

function loadRuntimeTheme(): Promise<void> {
  return new Promise((resolve) => {
    const link = document.createElement('link')
    link.rel = 'stylesheet'
    link.href = './config/theme.css'
    link.onload = () => resolve()
    link.onerror = () => {
      console.warn('No se pudo cargar el tema configurado')
      resolve()
    }
    document.head.appendChild(link)
  })
}

loadRuntimeTheme()
  .then(() => bootstrapApplication(AppComponent, {
    providers: [provideZonelessChangeDetection()],
  }))
  .catch((error: unknown) => console.error(error))
