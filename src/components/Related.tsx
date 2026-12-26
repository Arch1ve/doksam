import { Link } from 'react-router-dom'

const toolItems = [
  { to: '/schet/', label: 'Счёт на оплату' },
  { to: '/akt/', label: 'Акт выполненных работ' },
  { to: '/dogovor/', label: 'Договор с самозанятым' },
  { to: '/raspiska/', label: 'Расписка' },
  { to: '/kalkulyator-npd/', label: 'Калькулятор НПД' },
]

const guidesByTool: Record<string, Array<{ to: string; label: string }>> = {
  '/schet/': [
    { to: '/obrazec-scheta-samozanyatogo/', label: 'Образец счёта 2026' },
    { to: '/kak-vystavit-schet-ooo/', label: 'Как выставить счёт ООО' },
    { to: '/qr-kod-dlya-oplaty-gost/', label: 'QR-код ГОСТ ST00012' },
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
  '/kalkulyator-npd/': [
    { to: '/limit-dohoda-samozanyatogo/', label: 'Лимит 2,4 млн ₽ и вычет' },
    { to: '/kak-vystavit-schet-ooo/', label: 'Как выставить счёт ООО' },
  ],
}

export function Related({ current }: { current: string }) {
  const normalized = current.endsWith('/') ? current : `${current}/`
  const guideLinks = guidesByTool[normalized] ?? []

  return (
    <div className="no-print">
      <nav className="related" aria-label="Другие генераторы">
        {toolItems
          .filter((item) => item.to !== normalized)
          .map((item) => (
            <Link key={item.to} className="btn-secondary" to={item.to}>
              {item.label}
            </Link>
          ))}
      </nav>
      {guideLinks.length ? (
        <nav className="related" aria-label="Полезные образцы и гайды">
          {guideLinks.map((item) => (
            <Link key={item.to} className="btn-ghost" to={item.to}>
              {item.label}
            </Link>
          ))}
          <Link className="btn-ghost" to="/spravochnik/">
            Все образцы и профессии →
          </Link>
        </nav>
      ) : null}
    </div>
  )
}
