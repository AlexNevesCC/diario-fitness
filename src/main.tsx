import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import './estilos.css'
import { registerSW } from 'virtual:pwa-register'

// Guarda a app no telemóvel para funcionar sem internet e atualiza-a sozinha quando há versão nova.
registerSW({ immediate: true })
// Pede ao browser para não apagar os dados quando o telemóvel fica com pouco espaço.
void navigator.storage?.persist?.()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
