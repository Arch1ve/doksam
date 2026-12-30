import { describe, expect, it } from 'vitest'
import { absoluteUrl, buildJsonLd, getAllSeoPages, normalizePath } from './seo'
import { renderRoute } from './entry-server'
import { guides } from './content/guides'

describe('SEO route manifest & Schema.org JSON-LD', () => {
  const allPages = getAllSeoPages()

  it('has 17 unique routes with trailing slashes and unique title/description', () => {
    expect(allPages).toHaveLength(17)
    const paths = new Set<string>()
    const titles = new Set<string>()
    const descriptions = new Set<string>()

    for (const page of allPages) {
      expect(page.path).toBe(normalizePath(page.path))
      expect(absoluteUrl(page.path)).toMatch(/^https:\/\/doksam\.ru\/(?:.+\/)?$/)
      expect(paths.has(page.path)).toBe(false)
      expect(titles.has(page.title)).toBe(false)
      expect(descriptions.has(page.description)).toBe(false)
      paths.add(page.path)
      titles.add(page.title)
      descriptions.add(page.description)
    }
  })

  it('emits expected Schema.org JSON-LD types per page kind', () => {
    for (const page of allPages) {
      const types = buildJsonLd(page).map((item) => item['@type'])
      if (page.kind === 'home') {
        expect(types).toContain('WebSite')
        expect(types).toContain('Organization')
        expect(types).toContain('FAQPage')
      } else if (page.kind === 'tool') {
        expect(types).toContain('WebApplication')
        expect(types).toContain('HowTo')
        expect(types).toContain('FAQPage')
        expect(types).toContain('BreadcrumbList')
      } else if (page.kind === 'guide') {
        expect(types).toContain('Article')
        expect(types).toContain('FAQPage')
        expect(types).toContain('BreadcrumbList')
      } else if (page.kind === 'collection') {
        expect(types).toContain('CollectionPage')
        expect(types).toContain('BreadcrumbList')
      }
    }
  })

  it('prerenders non-empty semantic HTML with <h1> and <main> for every route', () => {
    for (const page of allPages) {
      const html = renderRoute(page.path)
      expect(html.length).toBeGreaterThan(500)
      expect(html).toContain('<h1')
      expect(html).toContain('</main>')
    }
  })

  it('keeps article links out of the home, tool and privacy pages and the shared navigation', () => {
    const articlePaths = ['/spravochnik/', ...guides.map((guide) => '/' + guide.slug + '/'), '/dogovor-gph-s-samozanyatym/']
    for (const page of allPages) {
      const html = renderRoute(page.path)
      const shared = [
        html.match(/<header[\s\S]*?<\/header>/)?.[0] ?? '',
        html.match(/<footer[\s\S]*?<\/footer>/)?.[0] ?? '',
      ]
      for (const part of shared) {
        expect(part.length, page.path).toBeGreaterThan(0)
        for (const path of articlePaths) {
          expect(part, page.path).not.toContain('href="' + path + '"')
        }
        for (const tool of ['/schet/', '/akt/', '/dogovor/', '/raspiska/', '/qr-kod-po-rekvizitam/', '/kalkulyator-npd/']) {
          expect(part, page.path).toContain('href="' + tool + '"')
        }
      }
      if (page.kind !== 'guide' && page.kind !== 'collection') {
        for (const path of articlePaths) {
          expect(html, page.path).not.toContain('href="' + path + '"')
        }
      }
    }
  })

  it('keeps the directory and guides available with links to the tools', () => {
    const directory = renderRoute('/spravochnik/')
    for (const guide of guides) {
      const path = '/' + guide.slug + '/'
      expect(allPages.some((page) => page.path === path)).toBe(true)
      expect(directory).toContain('href="' + path + '"')
      const html = renderRoute(path)
      const main = html.match(/<main[\s\S]*?<\/main>/)?.[0] ?? ''
      expect(main, path).toContain('href="/spravochnik/"')
      expect(guide.ctas.length, path).toBeGreaterThan(0)
      for (const cta of guide.ctas) {
        expect(main, path).toContain('href="' + cta.to + '"')
      }
    }
  })
})

describe('Оптимизация под нейросети (answer engines)', () => {
  const decode = (s: string) =>
    s
      .replace(/<!--.*?-->/g, '')
      .replace(/<[^>]+>/g, '')
      .replace(/&quot;/g, '"')
      .replace(/&#x27;/g, "'")
      .replace(/&amp;/g, '&')
      .replace(/\s+/g, ' ')
      .trim()

  it('не показывает блоки «Коротко» и строку «Обновлено:» вверху страниц', () => {
    for (const page of getAllSeoPages()) {
      const html = renderRoute(page.path)
      expect(html, page.path).not.toContain('data-answer="true"')
      expect(html, page.path).not.toContain('answer-lead')
      expect(html, page.path).not.toContain('Обновлено:')
    }
  })

  it('верх страниц совпадает с продакшеном: после шапки сразу идёт форма или содержимое', () => {
    for (const page of getAllSeoPages()) {
      if (page.kind !== 'tool') continue
      const html = renderRoute(page.path)
      expect(html, page.path).not.toContain('Коротко:')
    }
  })

  it('добавляет dateModified во все JSON-LD узлы страницы', () => {
    for (const page of getAllSeoPages()) {
      for (const schema of buildJsonLd(page)) {
        expect(schema.dateModified, page.path + ' ' + String(schema['@type'])).toBe(page.lastmod ?? '2026-12-27')
      }
    }
  })

  it('FAQPage JSON-LD совпадает с видимыми вопросами и ответами', () => {
    for (const page of getAllSeoPages()) {
      const faq = buildJsonLd(page).find((s) => s['@type'] === 'FAQPage') as
        | { mainEntity: Array<{ name: string; acceptedAnswer: { text: string } }> }
        | undefined
      if (!page.faq?.length) {
        expect(faq).toBeUndefined()
        continue
      }
      const html = renderRoute(page.path)
      const faqHtml = html.slice(html.indexOf('<section class="faq'))
      const visible = [...faqHtml.matchAll(/<summary>(.*?)<\/summary>\s*<p>(.*?)<\/p>/gs)].map((m) => [decode(m[1]), decode(m[2])])
      expect(faq?.mainEntity.map((q) => [q.name, q.acceptedAnswer.text])).toEqual(page.faq.map((f) => [f.question, f.answer]))
      for (const item of page.faq) {
        expect(visible, page.path + ' ' + item.question).toContainEqual([item.question, item.answer])
      }
    }
  })

  it('шаги HowTo из JSON-LD видны на страницах инструментов', () => {
    for (const page of getAllSeoPages()) {
      if (page.kind !== 'tool' || !page.howTo) continue
      const text = decode(renderRoute(page.path))
      for (const step of page.howTo.steps) {
        expect(text, page.path).toContain(step.name)
        expect(text, page.path).toContain(step.text)
      }
    }
  })
})
