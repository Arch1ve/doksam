import { Link } from 'react-router-dom'

const items = [
  { to: '/schet', label: 'Счёт на оплату' },
  { to: '/akt', label: 'Акт выполненных работ' },
  { to: '/dogovor', label: 'Договор с самозанятым' },
  { to: '/raspiska', label: 'Расписка' },
  { to: '/kalkulyator-npd', label: 'Калькулятор НПД' },
]

export function Related({ current }: { current: string }) {
  return (
    <nav className="related no-print" aria-label="Другие генераторы">
      {items
        .filter((item) => item.to !== current)
        .map((item) => (
          <Link key={item.to} className="btn-secondary" to={item.to}>
            {item.label}
          </Link>
        ))}
    </nav>
  )
}
