import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const SITE_URL = 'https://doksam.ru'

const routeMeta: Record<string, { title: string; description: string }> = {
  schet: {
    title: 'Счёт на оплату онлайн — самозанятый, PDF и QR по ГОСТ | ДокМастер',
    description:
      'Сформируйте счёт на оплату без регистрации: реквизиты, сумма прописью, QR-код ST00012 по ГОСТ и скачивание PDF. Данные остаются в браузере.',
  },
  akt: {
    title: 'Акт выполненных работ онлайн — самозанятый, PDF | ДокМастер',
    description:
      'Составьте акт выполненных работ или оказанных услуг: стороны, перечень, сумма прописью, подписи и PDF. Можно заполнить из последнего счёта.',
  },
  dogovor: {
    title: 'Договор оказания услуг с самозанятым — шаблон PDF | ДокМастер',
    description:
      'Шаблон договора оказания услуг с самозанятым: стороны, предмет, сроки, оплата и пункт о чеке из «Мой налог». Скачайте PDF в браузере.',
  },
  raspiska: {
    title: 'Расписка о получении денежных средств — PDF онлайн | ДокМастер',
    description:
      'Составьте расписку о получении денег: стороны, сумма прописью, назначение платежа, дата и город. Мгновенный PDF без регистрации.',
  },
  privacy: {
    title: 'Конфиденциальность — данные остаются в браузере | ДокМастер',
    description:
      'ДокМастер не отправляет реквизиты на сервер: всё хранится только в localStorage вашего браузера. Без трекеров и без регистрации.',
  },
}

function pageUrl(route: string) {
  return route ? `${SITE_URL}/${route}/` : `${SITE_URL}/`
}

function withRouteMeta(html: string, route: string, meta?: { title: string; description: string }) {
  const url = pageUrl(route)
  let page = html
    .replace(/<link rel="canonical" href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${url}" />`)
    .replace(/<meta property="og:url" content="[^"]*"\s*\/?>/, `<meta property="og:url" content="${url}" />`)
  if (meta) {
    page = page
      .replace(/<title>[\s\S]*?<\/title>/, `<title>${meta.title}</title>`)
      .replace(
        /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/,
        `<meta name="description" content="${meta.description}" />`,
      )
      .replace(
        /<meta property="og:title" content="[^"]*"\s*\/?>/,
        `<meta property="og:title" content="${meta.title}" />`,
      )
      .replace(
        /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/,
        `<meta property="og:description" content="${meta.description}" />`,
      )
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
