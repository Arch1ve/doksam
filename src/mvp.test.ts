import { describe, expect, it } from 'vitest'
import { renderRoute } from './entry-server'
import { pages } from './seo'

describe('simplified MVP', () => {
  it('renders one clear home message and primary action', () => {
    const html = renderRoute('/')
    expect(html).toContain('Счёт и акт для самозанятого за минуту')
    expect(html).toContain('Создать счёт')
    expect(html).not.toContain('href="/dlya-')
    expect(pages.home.faq).toHaveLength(3)
  })

  it('keeps links to every tool on the home page', () => {
    const html = renderRoute('/')
    for (const path of ['/schet/', '/akt/', '/dogovor/', '/raspiska/', '/kalkulyator-npd/', '/spravochnik/']) {
      expect(html).toContain(`href="${path}"`)
    }
  })

  it('offers the invoice + act bundle on the invoice page', () => {
    const html = renderRoute('/schet/')
    expect(html).toContain('href="/akt/?from=schet"')
    expect(html).toContain('Скачать счёт и акт')
    expect(html).toContain('Мои реквизиты')
  })

  it('uses three ordered steps in every generator', () => {
    for (const path of ['/schet/', '/akt/', '/dogovor/', '/raspiska/']) {
      const html = renderRoute(path)
      expect(html.match(/form-card mvp-step/g)).toHaveLength(3)
      expect(html).toContain('Скачать PDF')
    }
  })
})
