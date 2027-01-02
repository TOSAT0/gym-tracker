import './styles/base.css'
import './styles/colors.css'
import './styles/common.css'
import './styles/sizes.css'
import './styles/native.css'
import './styles/glass.css'
import './styles/pixel.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { App } from './App'
import { startAppearance } from './lib/appearance'
import { keepCopied } from './lib/onlineCopy'
import { keepUpdated } from './lib/updates'

// Asks the browser not to delete the data when space is running out.
void navigator.storage?.persist?.()

startAppearance()

const router = createBrowserRouter([{ path: '*', element: <App /> }])
keepUpdated(router)
void keepCopied()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
