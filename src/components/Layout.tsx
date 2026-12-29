import { useEffect, useState, type ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { guides } from '../content/guides'

const docItems = [
  { to: '/schet/', label: 'Счёт' },
  { to: '/akt/', label: 'Акт' },
  { to: '/dogovor/', label: 'Договор' },
  { to: '/raspiska/', label: 'Расписка' },
]

const usefulItems = [
  { to: '/qr-kod-po-rekvizitam/', label: 'QR-код' },
  { to: '/kalkulyator-npd/', label: 'Калькулятор НПД' },
  { to: '/spravochnik/', label: 'Справочник' },
]

const generatorPaths = ['/schet', '/akt', '/dogovor', '/raspiska']

export function Layout({ children }: { children: ReactNode }) {
  const { pathname, hash } = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const isGenerator = generatorPaths.includes(pathname.replace(/\/+$/, ''))

  useEffect(() => {
    if (!hash) window.scrollTo(0, 0)
    setMenuOpen(false)
  }, [pathname, hash])

  useEffect(() => {
    if (!menuOpen) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menuOpen])

  return (
    <div className={isGenerator ? 'app-shell app-shell-generator' : 'app-shell'}>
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
            {docItems.map((item) => (
              <NavLink key={item.to} to={item.to} className={({ isActive }) => (isActive ? 'active' : undefined)}>
                {item.label}
              </NavLink>
            ))}
            <span className="nav-divider" aria-hidden="true" />
            {usefulItems.map((item) => (
              <NavLink key={item.to} to={item.to} className={({ isActive }) => (isActive ? 'active nav-useful' : 'nav-useful')}>
                {item.label}
              </NavLink>
            ))}
          </nav>

          <button
            type="button"
            className="menu-toggle"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? 'Закрыть' : 'Меню'}
          </button>
        </div>

        <nav id="mobile-menu" className="mobile-menu" aria-label="Меню" hidden={!menuOpen}>
          <span className="menu-group">Документы</span>
          {docItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => (isActive ? 'active' : undefined)}
              onClick={() => setMenuOpen(false)}
            >
              {item.label}
            </NavLink>
          ))}
          <span className="menu-group">Полезное</span>
          {usefulItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => (isActive ? 'active' : undefined)}
              onClick={() => setMenuOpen(false)}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </header>

      <main className="page">{children}</main>

      <footer className="site-footer-wrap no-print">
        <div className="site-footer mvp-footer">
          <nav className="mvp-footer-links" aria-label="Документы">
            <span className="mvp-useful-label">Документы:</span>
            {docItems.map((item) => (
              <Link key={item.to} to={item.to}>
                {item.label}
              </Link>
            ))}
          </nav>
          <nav className="mvp-footer-links" aria-label="Полезное">
            <span className="mvp-useful-label">Полезное:</span>
            {usefulItems.map((item) => (
              <Link key={item.to} to={item.to}>
                {item.label}
              </Link>
            ))}
          </nav>
          <details className="mvp-footer-guides">
            <summary>Статьи и образцы документов</summary>
            <ul>
              {guides.map((guide) => (
                <li key={guide.slug}>
                  <Link to={`/${guide.slug}/`}>{guide.short}</Link>
                </li>
              ))}
            </ul>
          </details>
          <div className="footer-meta">
            <span>© ДокСам</span>
            <span>·</span>
            <Link to="/privacy/">Конфиденциальность</Link>
            <span>·</span>
            <a href={`${import.meta.env.BASE_URL}rss.xml`}>RSS</a>
          </div>
        </div>
      </footer>
    </div>
  )
}
