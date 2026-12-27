import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const distDir = resolve('dist')
const base = process.env.DOKSAM_BASE || '/'
const ssrDir = resolve('.ssr-temp')
const ssrEntry = pathToFileURL(resolve(ssrDir, 'entry-server.js')).href

const {
  SITE_NAME,
  SITE_URL,
  LAST_MOD,
  absoluteUrl,
  buildJsonLd,
  getAllSeoPages,
  renderRoute,
} = await import(ssrEntry)

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function escapeXml(text) {
  return escapeHtml(text).replace(/'/g, '&apos;')
}

function withRouteSeo(templateHtml, page, appHtml) {
  const url = absoluteUrl(page.path)
  const ogType = page.ogType ?? 'website'

  let html = templateHtml
    .replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(page.title)}</title>`)
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/,
      `<meta name="description" content="${escapeHtml(page.description)}" />`,
    )
    .replace(
      /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/,
      `<link rel="canonical" href="${url}" />`,
    )
    .replace(
      /<meta\s+property="og:type"\s+content="[^"]*"\s*\/?>/,
      `<meta property="og:type" content="${ogType}" />`,
    )
    .replace(
      /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/,
      `<meta property="og:url" content="${url}" />`,
    )
    .replace(
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/,
      `<meta property="og:title" content="${escapeHtml(page.title)}" />`,
    )
    .replace(
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/,
      `<meta property="og:description" content="${escapeHtml(page.description)}" />`,
    )
    .replace(
      /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/,
      `<meta name="twitter:title" content="${escapeHtml(page.title)}" />`,
    )
    .replace(
      /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/,
      `<meta name="twitter:description" content="${escapeHtml(page.description)}" />`,
    )

  const schemas = buildJsonLd(page)
  if (schemas.length > 0) {
    const ldScripts = schemas
      .map((schema) => {
        const json = JSON.stringify(schema).replace(/</g, '\\u003c')
        return `    <script type="application/ld+json" data-doksam-ld="true">${json}</script>`
      })
      .join('\n')
    html = html.replace('</head>', `${ldScripts}\n  </head>`)
  }

  html = html.replace('<div id="root"></div>', () => `<div id="root">${appHtml}</div>`)
  return html
}

const templateHtml = readFileSync(resolve(distDir, 'index.html'), 'utf8')
const allPages = getAllSeoPages()

// Save clean SPA shell for GitHub Pages 404 fallback + .nojekyll
writeFileSync(resolve(distDir, '404.html'), templateHtml)
writeFileSync(resolve(distDir, '.nojekyll'), '')

for (const page of allPages) {
  const appHtml = renderRoute(page.path)
  if (!appHtml || !appHtml.includes('<h1')) {
    throw new Error(`Prerender failed for ${page.path}: missing <h1> in rendered HTML`)
  }
  const finalHtml = withRouteSeo(templateHtml, page, appHtml)
  if (page.path === '/') {
    writeFileSync(resolve(distDir, 'index.html'), finalHtml)
  } else {
    const slug = page.path.replace(/^\/+|\/+$/g, '')
    const outDir = resolve(distDir, slug)
    mkdirSync(outDir, { recursive: true })
    writeFileSync(resolve(outDir, 'index.html'), finalHtml)
  }
}

// Старые адреса удалённых страниц: постоянное перенаправление на главную (meta refresh + JS), noindex.
const removedPaths = [
  'dlya-dizaynera',
  'dlya-fotografa',
  'dlya-kopiraytera',
  'dlya-marketologa',
  'dlya-mastera-remonta',
  'dlya-perevodchika',
  'dlya-programmista',
  'dlya-psihologa',
  'dlya-repetitora',
  'dlya-smm',
]
const redirectHtml = `<!doctype html>
<html lang="ru">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="robots" content="noindex, follow" />
    <meta http-equiv="refresh" content="0; url=${base}" />
    <link rel="canonical" href="https://doksam.ru/" />
    <title>ДокСам — страница переехала</title>
    <script>location.replace('${base}' + location.search + location.hash)</script>
  </head>
  <body>
    <p>Страница переехала. <a href="${base}">Перейти на главную ДокСам</a>.</p>
  </body>
</html>
`
for (const slug of removedPaths) {
  const outDir = resolve(distDir, slug)
  mkdirSync(outDir, { recursive: true })
  writeFileSync(resolve(outDir, 'index.html'), redirectHtml)
}

// Generate sitemap.xml
const sitemapLines = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...allPages.map(
    (page) =>
      `  <url><loc>${escapeXml(absoluteUrl(page.path))}</loc><lastmod>${page.lastmod ?? LAST_MOD}</lastmod><changefreq>${page.changefreq ?? 'monthly'}</changefreq><priority>${page.priority ?? '0.7'}</priority></url>`,
  ),
  '</urlset>',
  '',
]
writeFileSync(resolve(distDir, 'sitemap.xml'), sitemapLines.join('\n'))

// Generate rss.xml (RSS 2.0)
const pubDate = new Date(`${LAST_MOD}T00:00:00+03:00`).toUTCString()
const rssItems = allPages
  .filter((page) => page.path !== '/' && page.path !== '/privacy/')
  .map((page) => {
    const link = absoluteUrl(page.path)
    const category = page.rssCategory ? `      <category>${escapeXml(page.rssCategory)}</category>\n` : ''
    return [
      '    <item>',
      `      <title>${escapeXml(page.title.replace(/\s*\|\s*ДокСам$/, ''))}</title>`,
      `      <link>${escapeXml(link)}</link>`,
      `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
      `      <description>${escapeXml(page.description)}</description>`,
      `      <pubDate>${pubDate}</pubDate>`,
      category ? category.trimEnd() : null,
      '    </item>',
    ]
      .filter(Boolean)
      .join('\n')
  })

const rssXml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
  '  <channel>',
  `    <title>${escapeXml(SITE_NAME)} — инструменты и справочник для самозанятых</title>`,
  `    <link>${SITE_URL}/</link>`,
  `    <atom:link href="${SITE_URL}/rss.xml" rel="self" type="application/rss+xml" />`,
  '    <description>Бесплатные генераторы документов (счёт с QR по ГОСТ, акт, договор, расписка), калькулятор НПД и справочник для самозанятых в РФ.</description>',
  '    <language>ru-RU</language>',
  `    <lastBuildDate>${pubDate}</lastBuildDate>`,
  ...rssItems,
  '  </channel>',
  '</rss>',
  '',
].join('\n')
writeFileSync(resolve(distDir, 'rss.xml'), rssXml)

rmSync(ssrDir, { recursive: true, force: true })
console.log(`Prerendered ${allPages.length} routes + generated sitemap.xml and rss.xml`)
