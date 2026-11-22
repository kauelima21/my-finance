import '@primer/primitives/dist/css/primitives.css'
import '@primer/primitives/dist/css/functional/themes/light.css'
import '@primer/primitives/dist/css/functional/themes/dark.css'
import { BaseStyles, ThemeProvider } from '@primer/react'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { ConnectionsProvider } from './items/ConnectionsProvider'
import { RouterProvider } from './router/RouterProvider'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider colorMode="auto">
      <BaseStyles>
        <RouterProvider>
          <ConnectionsProvider>
            <App />
          </ConnectionsProvider>
        </RouterProvider>
      </BaseStyles>
    </ThemeProvider>
  </StrictMode>,
)
