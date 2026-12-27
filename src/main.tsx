import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { ErrorBoundary } from './components/ErrorBoundary'
import './index.css'

const rootElement = document.getElementById('root')!
// Если скрипт не запустится или упадёт при первом рендере, остаётся читаемый SSR-HTML.
const prerenderedHtml = rootElement.innerHTML

createRoot(rootElement).render(
  <StrictMode>
    <ErrorBoundary fallbackHtml={prerenderedHtml}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </ErrorBoundary>
  </StrictMode>,
)
