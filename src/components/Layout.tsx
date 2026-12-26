import { NavLink } from 'react-router-dom'
import type { ReactNode } from 'react'

const links = [
  { to: '/schet', label: 'Счёт' },
  { to: '/akt', label: 'Акт' },
  { to: '/dogovor', label: 'Договор' },
  { to: '/raspiska', label: 'Расписка' },
  { to: '/privacy', label: 'Конфиденциальность' },
]

export function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="app-shell">
      <header className="site-header no-print">
        <NavLink to="/" className="brand">
          <span className="brand-mark">Д</span>
          ДокМастер
        </NavLink>
        <nav className="nav" aria-label="Основные разделы">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} className={({ isActive }) => (isActive ? 'active' : undefined)}>
              {link.label}
            </NavLink>
          ))}
        </nav>
      </header>
      <main className="page">{children}</main>
      <footer className="site-footer no-print">
        <span>ДокМастер · документы для самозанятых и фрилансеров</span>
        <NavLink to="/privacy">Данные не покидают браузер</NavLink>
      </footer>
    </div>
  )
}
