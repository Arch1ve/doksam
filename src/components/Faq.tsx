import type { PageSeo } from '../seo'

export function Faq({ page }: { page: PageSeo }) {
  if (!page.faq?.length) return null
  return (
    <section className="faq no-print">
      <h2>Частые вопросы</h2>
      {page.faq.map((item) => (
        <details key={item.question}>
          <summary>{item.question}</summary>
          <p>{item.answer}</p>
        </details>
      ))}
    </section>
  )
}
