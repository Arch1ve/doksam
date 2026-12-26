import { Link } from 'react-router-dom'

export interface BreadcrumbItem {
  label: string
  to?: string
}

export function Breadcrumbs({ items }: { items: BreadcrumbItem[] }) {
  if (items.length <= 1) return null
  return (
    <nav className="breadcrumbs no-print" aria-label="Хлебные крошки">
      <ol>
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1
          return (
            <li key={item.label}>
              {!isLast && item.to ? (
                <Link to={item.to}>{item.label}</Link>
              ) : (
                <span aria-current="page">{item.label}</span>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
