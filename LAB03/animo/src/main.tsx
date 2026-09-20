import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import './index.css'
import App from './App.tsx'

/**
 * Registro del service worker (RNF5).
 *
 * Con `onNeedRefresh` se pregunta antes de recargar: una recarga silenciosa
 * a mitad de un registro o de una sesión de respiración perdería el trabajo.
 */
const updateServiceWorker = registerSW({
  onNeedRefresh() {
    const accepted = window.confirm(
      'Hay una versión nueva de la aplicación. ¿Quieres actualizar ahora?',
    )
    if (accepted) void updateServiceWorker(true)
  },
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
