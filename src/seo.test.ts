import { describe, expect, it } from 'vitest'
import { absoluteUrl, buildJsonLd, getAllSeoPages, normalizePath } from './seo'
import { renderRoute } from './entry-server'

describe('SEO route manifest & Schema.org JSON-LD', () => {
  const allPages = getAllSeoPages()

  it('has 24 unique routes with trailing slashes and unique title/description', () => {
    expect(allPages).toHaveLength(24)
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
      } else if (page.kind === 'guide' || page.kind === 'profession') {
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
      expect(html).toContain('href="/spravochnik/"')
    }
  })
})
