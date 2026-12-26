import { Link, NavLink } from 'react-router-dom'
import type { ReactNode } from 'react'
import { guides } from '../content/guides'
import { professions } from '../content/professions'

const links = [
  { to: '/schet/', label: 'Счёт' },
  { to: '/akt/', label: 'Акт' },
  { to: '/dogovor/', label: 'Договор' },
  { to: '/raspiska/', label: 'Расписка' },
  { to: '/kalkulyator-npd/', label: 'Калькулятор НПД' },
  { to: '/spravochnik/', label: 'Справочник' },
]

export function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="app-shell">
      <header className="site-header no-print">
        <NavLink to="/" className="brand">
          <span className="brand-mark">Д</span>
          ДокСам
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
        <div className="footer-brand">
          <span>ДокСам · doksam.ru · документы для самозанятых и фрилансеров</span>
          <span className="footer-meta-links">
            <NavLink to="/privacy/">Данные не покидают браузер</NavLink>
            <a href="/rss.xml">RSS</a>
          </span>
        </div>
        <nav className="footer-links" aria-label="Инструменты">
          <span className="footer-title">Инструменты:</span>
          {links.map((link) => (
            <Link key={link.to} to={link.to}>
              {link.label}
            </Link>
          ))}
        </nav>
        <nav className="footer-links" aria-label="Образцы и инструкции">
          <span className="footer-title">Образцы и гайды:</span>
          {guides.map((guide) => (
            <Link key={guide.slug} to={`/${guide.slug}/`}>
              {guide.short}
            </Link>
          ))}
        </nav>
        <nav className="footer-links" aria-label="По профессиям">
          <span className="footer-title">По профессиям:</span>
          {professions.map((profession) => (
            <Link key={profession.slug} to={`/${profession.slug}/`}>
              {profession.short}
            </Link>
          ))}
        </nav>
      </footer>
    </div>
  )
}
