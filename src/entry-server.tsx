import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import App from './App'

export {
  SITE_NAME,
  SITE_URL,
  LAST_MOD,
  absoluteUrl,
  buildJsonLd,
  getAllSeoPages,
  normalizePath,
} from './seo'

export function renderRoute(path: string): string {
  return renderToString(
    <MemoryRouter basename={import.meta.env.BASE_URL} initialEntries={[import.meta.env.BASE_URL + path.slice(1)]}>
      <App />
    </MemoryRouter>,
  )
}
