// Генерирует public/llms-full.txt из контента сайта (ответы, факты, FAQ).
import { writeFileSync } from 'node:fs'
import { createServer } from 'vite'

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
const { getAllSeoPages, absoluteUrl, LAST_MOD } = await vite.ssrLoadModule('/src/seo.ts')
const { pageAnswers, guideAnswers } = await vite.ssrLoadModule('/src/content/answers.ts')
const { guides } = await vite.ssrLoadModule('/src/content/guides.ts')
await vite.close()

const [y, m, d] = LAST_MOD.split('-')
const out = []
out.push('# ДокСам (doksam.ru) — полное описание для нейросетей', '')
out.push('> Бесплатные генераторы документов для самозанятых в России: счёт на оплату с QR по ГОСТ ST00012, акт, договор ГПХ, расписка, калькулятор НПД и справочник. Без регистрации, данные не покидают браузер.', '')
out.push(`Обновлено: ${d}.${m}.${y}. Краткий список страниц: https://doksam.ru/llms.txt`, '')
out.push('## Ключевые факты о НПД (422-ФЗ)', '')
out.push('- Ставки: 4% с доходов от физических лиц, 6% с доходов от организаций и ИП.')
out.push('- Налоговый вычет 10 000 ₽: ставка 3% вместо 4% и 4% вместо 6%, пока вычет не исчерпан; даётся один раз.')
out.push('- Лимит дохода: 2,4 млн ₽ за календарный год.')
out.push('- Уплата налога: ежемесячно не позднее 28-го числа следующего месяца; уведомление — до 12-го числа.')
out.push('- Чек в «Мой налог»: в день расчёта при наличных, переводе на карту или электронный кошелёк; не позднее 9-го числа следующего месяца при оплате на банковский счёт.')
out.push('- Декларация по НПД не сдаётся.')
out.push('- Источники: https://npd.nalog.ru/faq/ ; https://www.nalog.gov.ru/rn46/news/activities_fts/16536156/', '')

for (const page of getAllSeoPages()) {
  const slug = page.path.replace(/^\/+|\/+$/g, '')
  const block = pageAnswers[page.path] ?? guideAnswers[slug]
  const guide = guides.find((g) => g.slug === slug)
  out.push(`## ${page.title.replace(/\s*\|\s*ДокСам$/, '')}`, '')
  out.push(`URL: ${absoluteUrl(page.path)}`, '')
  out.push(`Описание: ${page.description}`, '')
  if (block) out.push(`Коротко: ${block.answer}`, '')
  else if (page.kind === 'home') out.push('Коротко: ДокСам позволяет самозанятому бесплатно и без регистрации сделать счёт на оплату с QR-кодом для оплаты из банковского приложения, а затем в один клик создать акт к этому счёту или скачать счёт и акт одним PDF.', '')
  if (block?.table) {
    out.push(block.table.caption ? `${block.table.caption}:` : 'Таблица:')
    out.push(`| ${block.table.headers.join(' | ')} |`)
    out.push(`| ${block.table.headers.map(() => '---').join(' | ')} |`)
    for (const row of block.table.rows) out.push(`| ${row.join(' | ')} |`)
    out.push('')
  }
  if (block?.facts?.length) {
    if (block.factsTitle) out.push(`${block.factsTitle}:`)
    for (const f of block.facts) out.push(`- ${f}`)
    out.push('')
  }
  if (guide) {
    for (const s of guide.sections) {
      out.push(`### ${s.heading}`)
      for (const p of s.paragraphs ?? []) out.push(p)
      for (const l of s.list ?? []) out.push(`- ${l}`)
      if (s.table) {
        out.push(`| ${s.table.headers.join(' | ')} |`)
        out.push(`| ${s.table.headers.map(() => '---').join(' | ')} |`)
        for (const r of s.table.rows) out.push(`| ${r.join(' | ')} |`)
      }
      out.push('')
    }
  }
  if (page.howTo) {
    out.push(`${page.howTo.name}:`)
    page.howTo.steps.forEach((s, i) => out.push(`${i + 1}. ${s.name}. ${s.text}`))
    out.push('')
  }
  if (page.faq?.length) {
    out.push('Вопросы и ответы:')
    for (const f of page.faq) out.push(`- ${f.question} — ${f.answer}`)
    out.push('')
  }
  if (block?.sources?.length) {
    out.push('Источники: ' + block.sources.map((s) => `${s.label} (${s.href})`).join('; '), '')
  }
}
out.push('Материалы носят справочный характер и не являются юридической или налоговой консультацией.', '')
writeFileSync('public/llms-full.txt', out.join('\n'))
console.log('llms-full.txt written', out.join('\n').length, 'chars')
