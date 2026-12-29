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

const guidesByTool: Record<string, Array<{ to: string; label: string }>> = {
  '/schet/': [
    { to: '/obrazec-scheta-samozanyatogo/', label: 'Образец счёта 2026' },
    { to: '/kak-vystavit-schet-ooo/', label: 'Как выставить счёт ООО' },
    { to: '/qr-kod-po-rekvizitam/', label: 'Генератор QR-кода' },
    { to: '/qr-kod-dlya-oplaty-gost/', label: 'QR-код ГОСТ ST00012' },
    { to: '/schet-oferta-samozanyatogo/', label: 'Счёт-оферта без договора' },
  ],
  '/akt/': [
    { to: '/obrazec-akta-samozanyatogo/', label: 'Образец акта самозанятого' },
    { to: '/kak-vystavit-schet-ooo/', label: 'Как выставить счёт ООО' },
  ],
  '/dogovor/': [
    { to: '/obrazec-dogovora-samozanyatogo/', label: 'Образец договора ГПХ' },
    { to: '/kak-vystavit-schet-ooo/', label: 'Работа с ООО и ИП' },
  ],
  '/raspiska/': [
    { to: '/obrazec-dogovora-samozanyatogo/', label: 'Образец договора ГПХ' },
    { to: '/limit-dohoda-samozanyatogo/', label: 'Налоги 4%/6% и лимит' },
  ],
  '/qr-kod-po-rekvizitam/': [
    { to: '/qr-kod-dlya-oplaty-gost/', label: 'Формат QR ГОСТ ST00012' },
    { to: '/obrazec-scheta-samozanyatogo/', label: 'Образец счёта 2026' },
  ],
  '/kalkulyator-npd/': [
    { to: '/limit-dohoda-samozanyatogo/', label: 'Лимит 2,4 млн ₽ и вычет' },
    { to: '/kak-annulirovat-chek-samozanyatogo/', label: 'Как аннулировать чек' },
    { to: '/kak-vystavit-schet-ooo/', label: 'Как выставить счёт ООО' },
  ],
}

export function Related({ current }: { current: string }) {
  const normalized = current.endsWith('/') ? current : `${current}/`
  const guideLinks = guidesByTool[normalized] ?? []

  return (
    <section className="related-wrap no-print" aria-label="Другие инструменты и образцы">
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
      {guideLinks.length ? (
        <div className="related-group">
          <span className="related-label">Полезное</span>
          <nav className="related" aria-label="Полезное">
            {normalized !== '/kalkulyator-npd/' ? (
              <Link className="chip-link chip-link-muted" to="/kalkulyator-npd/">
                Калькулятор налога НПД
              </Link>
            ) : null}
            {guideLinks.map((item) => (
              <Link key={item.to} className="chip-link chip-link-muted" to={item.to}>
                {item.label}
              </Link>
            ))}
            <Link className="chip-link chip-link-muted" to="/spravochnik/">
              Весь справочник →
            </Link>
          </nav>
        </div>
      ) : null}
    </section>
  )
}
