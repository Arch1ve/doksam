import { Link, Navigate, useLocation } from 'react-router-dom'
import { Breadcrumbs } from '../components/Breadcrumbs'
import { Faq } from '../components/Faq'
import { AnswerFacts, AnswerLead } from '../components/AnswerBlock'
import { guideAnswers } from '../content/answers'
import { guideBySlug, guides } from '../content/guides'
import { usePageSeo } from '../hooks/usePageSeo'
import { guideSeo } from '../seo'

export function GuidePage() {
  const { pathname } = useLocation()
  const slug = pathname.replace(/^\/+|\/+$/g, '')
  const guide = guideBySlug(slug)

  if (!guide) return <Navigate to="/spravochnik/" replace />

  return <GuideView guide={guide} />
}

function GuideView({ guide }: { guide: NonNullable<ReturnType<typeof guideBySlug>> }) {
  const seo = guideSeo(guide)
  usePageSeo(seo)

  const related = guide.relatedGuides
    .map((slug) => guideBySlug(slug))
    .filter((item): item is NonNullable<typeof item> => Boolean(item))

  return (
    <>
      <Breadcrumbs
        items={[
          { label: 'Главная', to: '/' },
          { label: 'Справочник', to: '/spravochnik/' },
          { label: guide.short },
        ]}
      />

      <section className="page-hero">
        <span className="eyebrow">{guide.badge}</span>
        <h1>{guide.h1}</h1>
        <p className="lead">{guide.lead}</p>
        <div className="hero-actions">
          {guide.ctas.map((cta) => (
            <Link key={cta.to} className={cta.primary ? 'btn' : 'btn-secondary'} to={cta.to}>
              {cta.label}
            </Link>
          ))}
        </div>
        <AnswerLead block={guideAnswers[guide.slug]} date={guide.updatedAt} />
      </section>

      <article className="panel prose-card">
        <div className="prose-inner">
          {guide.sections.map((section) => (
            <section key={section.heading}>
              <h2>{section.heading}</h2>
              {section.paragraphs?.map((text) => <p key={text}>{text}</p>)}
              {section.list ? (
                <ul>
                  {section.list.map((item) => <li key={item}>{item}</li>)}
                </ul>
              ) : null}
              {section.table ? (
                <div className="table-wrap">
                  <table className="guide-table">
                    <thead>
                      <tr>
                        {section.table.headers.map((header) => (
                          <th key={header}>{header}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {section.table.rows.map((row) => (
                        <tr key={row[0]}>
                          {row.map((cell, idx) => (
                            <td key={row[0] + '-' + idx}>{cell}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}
              {section.example ? (
                <div className="example-box">
                  <strong>{section.example.label}</strong>
                  <code>{section.example.text}</code>
                </div>
              ) : null}
            </section>
          ))}

          <div className="guide-cta-box no-print">
            <div>
              <strong>Нужен готовый документ в PDF?</strong>
              <p>Заполните реквизиты в генераторе — файл соберётся прямо в браузере без регистрации.</p>
            </div>
            <div className="hero-actions">
              {guide.ctas.map((cta) => (
                <Link key={cta.to} className={cta.primary ? 'btn' : 'btn-secondary'} to={cta.to}>
                  {cta.label}
                </Link>
              ))}
            </div>
          </div>

          <AnswerFacts block={guideAnswers[guide.slug]} showUpdated={false} />
          <p className="muted-note">
            Материал носит справочный характер и не является юридической или налоговой консультацией.
          </p>
        </div>
      </article>

      <Faq page={seo} />

      <section className="related-wrap no-print" aria-label="Другие образцы и гайды">
        <div className="related-group">
          <span className="related-label">Другие образцы и инструкции</span>
          <nav className="related">
            {(related.length ? related : guides.filter((g) => g.slug !== guide.slug).slice(0, 3)).map((item) => (
              <Link key={item.slug} className="chip-link" to={`/${item.slug}/`}>
                {item.short}
              </Link>
            ))}
            <Link className="chip-link chip-link-muted" to="/spravochnik/">
              Весь справочник →
            </Link>
          </nav>
        </div>
      </section>
    </>
  )
}
