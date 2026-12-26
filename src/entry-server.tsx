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
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}
