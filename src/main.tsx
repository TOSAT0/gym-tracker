import '@fontsource/barlow/latin-400.css'
import '@fontsource/barlow/latin-600.css'
import '@fontsource/barlow/latin-700.css'
import '@fontsource/barlow-condensed/latin-600.css'
import './styles.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { App } from './App'
import { keepCopied } from './lib/onlineCopy'
import { keepUpdated } from './lib/updates'

// Chiede al browser di non cancellare i dati quando lo spazio scarseggia.
void navigator.storage?.persist?.()

const router = createBrowserRouter([{ path: '*', element: <App /> }])
keepUpdated(router)
void keepCopied()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
