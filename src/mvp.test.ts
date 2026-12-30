import { describe, expect, it } from 'vitest'
import { renderRoute } from './entry-server'
import { pages } from './seo'

describe('simplified MVP', () => {
  it('renders one clear home message and primary action', () => {
    const html = renderRoute('/')
    expect(html).toContain('Счёт и акт для самозанятого за минуту')
    expect(html).toContain('Создать счёт')
    expect(html).not.toContain('href="/dlya-')
    expect(pages.home.faq?.length).toBeGreaterThanOrEqual(3)
    expect(pages.home.faq?.length).toBeLessThanOrEqual(4)
  })

  it('keeps links to every tool on the home page', () => {
    const html = renderRoute('/')
    for (const path of ['/schet/', '/akt/', '/dogovor/', '/raspiska/', '/kalkulyator-npd/', '/qr-kod-po-rekvizitam/']) {
      expect(html).toContain(`href="${path}"`)
    }
  })

  it('keeps the tax calculator out of document lists', () => {
    const home = renderRoute('/')
    const docs = home.slice(home.indexOf('class="mvp-docs"'), home.indexOf('class="mvp-useful"'))
    expect(docs).toContain('href="/raspiska/"')
    expect(docs).not.toContain('/kalkulyator-npd/')
    expect(home).toContain('Полезное:')
    const invoice = renderRoute('/schet/')
    const start = invoice.indexOf('aria-label="Другие генераторы"')
    expect(invoice.slice(start, invoice.indexOf('</nav>', start))).not.toContain('/kalkulyator-npd/')
    expect(invoice).toContain('href="/kalkulyator-npd/"')
  })

  it('labels the mobile bar as the document amount (and preview button on invoice)', () => {
    const labels: Record<string, string> = {
      '/akt/': 'Сумма по акту:',
      '/dogovor/': 'Сумма по договору:',
      '/raspiska/': 'Сумма в расписке:',
    }
    for (const [path, label] of Object.entries(labels)) {
      expect(renderRoute(path)).toContain(`class="mobile-bar-label">${label}<`)
    }
    const invoice = renderRoute('/schet/')
    expect(invoice).not.toContain('class="mobile-bar-label">Сумма в счёте:<')
    expect(invoice).not.toContain('class="summary-label">Сумма в счёте<')
    expect(invoice).toContain('>Предпросмотр<')
    expect(invoice).toContain('Как получить оплату')
    expect(invoice).toContain('По номеру телефона')
    expect(invoice).toContain('По реквизитам')
    expect(invoice).toContain('Наличными')
    expect(invoice).not.toContain('QR появится после реквизитов')
  })

  it('offers blank PDF download on all four document generators', () => {
    for (const path of ['/schet/', '/akt/', '/dogovor/', '/raspiska/']) {
      expect(renderRoute(path)).toContain('Скачать пустой бланк PDF')
    }
  })

  it('renders the standalone QR generator and links to it from invoice and guide', () => {
    const qrHtml = renderRoute('/qr-kod-po-rekvizitam/')
    expect(qrHtml).toContain('QR-код для оплаты по реквизитам')
    expect(qrHtml).not.toContain('href="/qr-kod-dlya-oplaty-gost/"')
    expect(qrHtml).toContain('href="/schet/"')
    expect(renderRoute('/schet/')).toContain('href="/qr-kod-po-rekvizitam/"')
    expect(renderRoute('/qr-kod-dlya-oplaty-gost/')).toContain('href="/qr-kod-po-rekvizitam/"')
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
