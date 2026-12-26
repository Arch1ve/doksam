import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { professions, type Profession } from './src/content/professions.ts'

const SITE_URL = 'https://doksam.ru'

interface RouteMeta {
  title: string
  description: string
  faq?: Array<{ question: string; answer: string }>
  /** Статический текст внутри #root для поисковиков без JavaScript. React заменяет его при запуске. */
  body?: string
}

const routeMeta: Record<string, RouteMeta> = {
  schet: {
    title: 'Счёт на оплату онлайн — самозанятый, PDF и QR по ГОСТ | ДокСам',
    description:
      'Сформируйте счёт на оплату без регистрации: реквизиты, сумма прописью, QR-код ST00012 по ГОСТ и скачивание PDF. Данные остаются в браузере.',
  },
  akt: {
    title: 'Акт выполненных работ онлайн — самозанятый, PDF | ДокСам',
    description:
      'Составьте акт выполненных работ или оказанных услуг: стороны, перечень, сумма прописью, подписи и PDF. Можно заполнить из последнего счёта.',
  },
  dogovor: {
    title: 'Договор оказания услуг с самозанятым — шаблон PDF | ДокСам',
    description:
      'Шаблон договора оказания услуг с самозанятым: стороны, предмет, сроки, оплата и пункт о чеке из «Мой налог». Скачайте PDF в браузере.',
  },
  raspiska: {
    title: 'Расписка о получении денежных средств — PDF онлайн | ДокСам',
    description:
      'Составьте расписку о получении денег: стороны, сумма прописью, назначение платежа, дата и город. Мгновенный PDF без регистрации.',
  },
  'kalkulyator-npd': {
    title: 'Калькулятор налога самозанятого (НПД) 4% и 6% с вычетом — онлайн | ДокСам',
    description:
      'Онлайн-калькулятор НПД: налог самозанятого 4% или 6%, налоговый вычет 10 000 ₽, сумма на руки и обратный расчёт — сколько выставить в счёте. Бесплатно, без регистрации.',
  },
  privacy: {
    title: 'Конфиденциальность — данные остаются в браузере | ДокСам',
    description:
      'ДокСам не отправляет реквизиты на сервер: всё хранится только в localStorage вашего браузера. Без рекламных трекеров и без регистрации; посещения считаются анонимно и без cookies.',
  },
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function professionBody(profession: Profession): string {
  const sections = profession.sections
    .map((section) => {
      const paragraphs = (section.paragraphs ?? []).map((text) => `<p>${escapeHtml(text)}</p>`).join('')
      const list = section.list ? `<ul>${section.list.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>` : ''
      return `<section><h2>${escapeHtml(section.heading)}</h2>${paragraphs}${list}</section>`
    })
    .join('')
  const faq = profession.faq
    .map((item) => `<details><summary>${escapeHtml(item.question)}</summary><p>${escapeHtml(item.answer)}</p></details>`)
    .join('')
  const others = professions
    .filter((item) => item.slug !== profession.slug)
    .map((item) => `<a href="/${item.slug}/">${escapeHtml(item.h1)}</a>`)
    .join(' · ')
  return (
    `<h1>${escapeHtml(profession.h1)}</h1><p>${escapeHtml(profession.lead)}</p>` +
    `<p><a href="/schet/">Сделать счёт</a> · <a href="/akt/">Сделать акт</a> · <a href="/dogovor/">Сделать договор</a> · <a href="/kalkulyator-npd/">Калькулятор НПД</a></p>` +
    `<article>${sections}</article><section><h2>Частые вопросы</h2>${faq}</section><nav>${others}</nav>`
  )
}

for (const profession of professions) {
  routeMeta[profession.slug] = {
    title: profession.title,
    description: profession.description,
    faq: profession.faq,
    body: professionBody(profession),
  }
}

function pageUrl(route: string) {
  return route ? `${SITE_URL}/${route}/` : `${SITE_URL}/`
}

function withRouteMeta(html: string, route: string, meta?: RouteMeta) {
  const url = pageUrl(route)
  let page = html
    .replace(/<link rel="canonical" href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${url}" />`)
    .replace(/<meta property="og:url" content="[^"]*"\s*\/?>/, `<meta property="og:url" content="${url}" />`)
  if (meta) {
    page = page
      .replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(meta.title)}</title>`)
      .replace(
        /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/,
        `<meta name="description" content="${escapeHtml(meta.description)}" />`,
      )
      .replace(
        /<meta property="og:title" content="[^"]*"\s*\/?>/,
        `<meta property="og:title" content="${escapeHtml(meta.title)}" />`,
      )
      .replace(
        /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/,
        `<meta property="og:description" content="${escapeHtml(meta.description)}" />`,
      )
      .replace(
        /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/,
        `<meta name="twitter:title" content="${escapeHtml(meta.title)}" />`,
      )
      .replace(
        /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/,
        `<meta name="twitter:description" content="${escapeHtml(meta.description)}" />`,
      )
    if (meta.faq?.length) {
      const ld = {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        url,
        mainEntity: meta.faq.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: { '@type': 'Answer', text: item.answer },
        })),
      }
      const json = JSON.stringify(ld).replace(/</g, '\\u003c')
      page = page.replace('</head>', `  <script type="application/ld+json" data-doksam-ld="true">${json}</script>\n  </head>`)
    }
    if (meta.body) {
      page = page.replace('<div id="root"></div>', `<div id="root">${meta.body}</div>`)
    }
  }
  return page
}

function seoRoutePages() {
  return {
    name: 'seo-route-pages',
    writeBundle() {
      const dist = resolve('dist')
      const html = readFileSync(resolve(dist, 'index.html'), 'utf8')
      for (const [route, meta] of Object.entries(routeMeta)) {
        const dir = resolve(dist, route)
        mkdirSync(dir, { recursive: true })
        writeFileSync(resolve(dir, 'index.html'), withRouteMeta(html, route, meta))
      }
      // GitHub Pages отдаёт 404.html для неизвестных путей. Это SPA-оболочка:
      // клиентский роутер сам разберёт адрес. Известные маршруты лежат как
      // каталоги с index.html и отвечают HTTP 200.
      writeFileSync(resolve(dist, '404.html'), html)
      writeFileSync(resolve(dist, '.nojekyll'), '')
    },
  }
}

export default defineConfig({
  base: '/',
  plugins: [react(), seoRoutePages()],
  server: {
    host: '127.0.0.1',
    port: 5173,
  },
  preview: {
    host: '127.0.0.1',
    port: 4173,
  },
})
