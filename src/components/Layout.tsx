import { useEffect, type ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { guides } from '../content/guides'

const navItems = [
  { to: '/schet/', label: 'Счёт' },
  { to: '/akt/', label: 'Акт' },
  { to: '/dogovor/', label: 'Договор' },
  { to: '/raspiska/', label: 'Расписка' },
  { to: '/kalkulyator-npd/', label: 'Калькулятор НПД' },
  { to: '/spravochnik/', label: 'Справочник' },
]

export function Layout({ children }: { children: ReactNode }) {
  const { pathname, hash } = useLocation()

  useEffect(() => {
    if (!hash) window.scrollTo(0, 0)
    const activePill = document.querySelector('.nav-mobile-strip a.active')
    if (activePill && typeof activePill.scrollIntoView === 'function') {
      activePill.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'instant' as ScrollBehavior })
    }
  }, [pathname, hash])

  return (
    <div className="app-shell">
      <header className="site-header-wrap no-print">
        <div className="site-header">
          <Link to="/" className="brand" aria-label="ДокСам — на главную">
            <span className="brand-mark" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="8" y1="13" x2="16" y2="13" />
                <line x1="8" y1="17" x2="13" y2="17" />
              </svg>
            </span>
            <span className="brand-text">ДокСам</span>
          </Link>

          <nav className="nav nav-desktop" aria-label="Основная навигация">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => (isActive ? 'active' : undefined)}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <Link to="/schet/" className="header-cta">
            Сделать счёт
          </Link>
        </div>

        <nav className="nav-mobile-strip" aria-label="Быстрая навигация">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => (isActive ? 'active' : undefined)}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </header>

      <main className="page">{children}</main>

      <footer className="site-footer-wrap no-print">
        <div className="site-footer">
          <div className="footer-brand">
            <Link to="/" className="brand">
              <span className="brand-mark brand-mark-sm" aria-hidden="true">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                </svg>
              </span>
              <span className="brand-text">ДокСам</span>
            </Link>
            <p className="footer-desc">
              Бесплатные генераторы документов и калькулятор НПД для самозанятых в РФ. Без регистрации — все данные
              хранятся только в вашем браузере.
            </p>
            <div className="footer-meta">
              <Link to="/privacy/">Конфиденциальность</Link>
              <span>·</span>
              <a href="/rss.xml">RSS</a>
              <span>·</span>
              <span>doksam.ru</span>
            </div>
          </div>

          <div className="footer-col">
            <div className="footer-heading">Инструменты</div>
            <ul>
              {navItems.map((item) => (
                <li key={item.to}>
                  <Link to={item.to}>{item.label}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="footer-col">
            <div className="footer-heading">Образцы и гайды</div>
            <ul>
              {guides.map((guide) => (
                <li key={guide.slug}>
                  <Link to={`/${guide.slug}/`}>{guide.short}</Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </footer>
    </div>
  )
}
