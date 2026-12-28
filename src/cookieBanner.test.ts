import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { renderRoute } from './entry-server'
import { COOKIE_OK_KEY, rememberCookieOk, shouldShowCookieBanner } from './lib/cookieConsent'

const routes = ['/', '/schet/', '/akt/', '/dogovor/', '/raspiska/', '/kalkulyator-npd/', '/privacy/']

describe('cookie notice', () => {
  it('ключ хранения выбора', () => {
    expect(COOKIE_OK_KEY).toBe('doksam-cookie-ok')
  })

  it('показывается, пока выбор не сохранён', () => {
    const store = new Map<string, string>()
    const storage = { getItem: (k: string) => store.get(k) ?? null }
    expect(shouldShowCookieBanner(storage)).toBe(true)
    store.set(COOKIE_OK_KEY, '1')
    expect(shouldShowCookieBanner(storage)).toBe(false)
  })

  it('запоминает выбор в localStorage', () => {
    const store = new Map<string, string>()
    const storage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
    }
    expect(rememberCookieOk(storage)).toBe(true)
    expect(store.get(COOKIE_OK_KEY)).toBe('1')
    expect(shouldShowCookieBanner(storage)).toBe(false)
  })

  it('не падает, если localStorage бросает исключение (приватный режим)', () => {
    const throwing = {
      getItem: () => {
        throw new Error('SecurityError')
      },
      setItem: () => {
        throw new Error('QuotaExceededError')
      },
    }
    expect(() => shouldShowCookieBanner(throwing)).not.toThrow()
    expect(shouldShowCookieBanner(throwing)).toBe(true)
    expect(() => rememberCookieOk(throwing)).not.toThrow()
    expect(rememberCookieOk(throwing)).toBe(false)
  })

  it('не падает без хранилища и без window (SSR)', () => {
    expect(shouldShowCookieBanner(null)).toBe(true)
    expect(rememberCookieOk(null)).toBe(false)
    expect(shouldShowCookieBanner()).toBe(true)
    expect(rememberCookieOk()).toBe(false)
  })

  it('не попадает в пререндер (рендерится только в браузере)', () => {
    for (const path of routes) {
      const html = renderRoute(path)
      expect(html).not.toContain('cookie-banner')
      expect(html).not.toContain('Уведомление о cookies')
    }
  })

  it('текст, ссылка на политику и кнопка «Понятно»', () => {
    const src = readFileSync(resolve('src/components/CookieBanner.tsx'), 'utf8')
    expect(src).toContain('Мы используем cookies и Яндекс Метрику, чтобы понимать, как улучшить сайт.')
    expect(src).toContain('Данные из форм не собираются.')
    expect(src).toContain('<Link to="/privacy/">политике конфиденциальности</Link>')
    expect(src).toContain('Понятно')
    expect(src).toContain('role="region"')
    expect(src).toContain('aria-label="Уведомление о cookies"')
    expect(src).toContain("track('cookie-ok')")
    expect(src).toContain('useEffect')
  })

  it('скрывается при печати', () => {
    const css = readFileSync(resolve('src/index.css'), 'utf8')
    const printBlocks = css.split('@media print').slice(1)
    expect(printBlocks.some((block) => /\.cookie-banner\s*\{[^}]*display:\s*none/.test(block))).toBe(true)
  })
})
