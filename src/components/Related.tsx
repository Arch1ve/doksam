import { Link } from 'react-router-dom'
import { track } from '../analytics'

const toolItems = [
  { to: '/schet/', label: 'Счёт на оплату' },
  { to: '/akt/', label: 'Акт выполненных работ' },
  { to: '/dogovor/', label: 'Договор с самозанятым' },
  { to: '/raspiska/', label: 'Расписка' },
]

/** Короткое имя инструмента для событий goto-<from>-<to>. */
const toolSlug: Record<string, string> = {
  '/schet/': 'schet',
  '/akt/': 'akt',
  '/dogovor/': 'dogovor',
  '/raspiska/': 'raspiska',
  '/kalkulyator-npd/': 'npd',
  '/qr-kod-po-rekvizitam/': 'qr',
}

const usefulByTool: Record<string, Array<{ to: string; label: string }>> = {
  '/schet/': [{ to: '/qr-kod-po-rekvizitam/', label: 'Генератор QR-кода' }],
}

export function Related({ current }: { current: string }) {
  const normalized = current.endsWith('/') ? current : `${current}/`
  const usefulLinks = usefulByTool[normalized] ?? []

  return (
    <section className="related-wrap no-print" aria-label="Другие инструменты">
      <div className="related-group">
        <span className="related-label">{normalized === '/kalkulyator-npd/' || normalized === '/qr-kod-po-rekvizitam/' ? 'Документы' : 'Другие документы'}</span>
        <nav className="related" aria-label="Другие генераторы">
          {toolItems
            .filter((item) => item.to !== normalized)
            .map((item) => (
              <Link
                key={item.to}
                className="chip-link"
                to={item.to}
                onClick={() => {
                  const from = toolSlug[normalized]
                  const to = toolSlug[item.to]
                  if (from && to) track(`goto-${from}-${to}`)
                }}
              >
                {item.label}
              </Link>
            ))}
        </nav>
      </div>
      {normalized !== '/kalkulyator-npd/' || usefulLinks.length ? (
        <div className="related-group">
          <span className="related-label">Полезное</span>
          <nav className="related" aria-label="Полезное">
            {normalized !== '/kalkulyator-npd/' ? (
              <Link className="chip-link chip-link-muted" to="/kalkulyator-npd/">
                Калькулятор налога НПД
              </Link>
            ) : null}
            {usefulLinks.map((item) => (
              <Link key={item.to} className="chip-link chip-link-muted" to={item.to}>
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      ) : null}
    </section>
  )
}
