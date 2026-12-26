import { Link, Navigate, useLocation } from 'react-router-dom'
import { Breadcrumbs } from '../components/Breadcrumbs'
import { Faq } from '../components/Faq'
import { usePageSeo } from '../hooks/usePageSeo'
import { professionBySlug, professions } from '../content/professions'
import { pages, professionSeo } from '../seo'

function query(params: Record<string, string>) {
  return new URLSearchParams(params).toString()
}

export function ProfessionPage() {
  const slug = useLocation().pathname.replace(/^\/|\/$/g, '')
  const profession = professionBySlug(slug)
  const seo = profession ? professionSeo(profession) : undefined
  usePageSeo(seo ?? pages.home)
  if (!profession || !seo) return <Navigate to="/" replace />

  const service = profession.service
  return (
    <>
      <Breadcrumbs
        items={[
          { label: 'Главная', to: '/' },
          { label: 'Справочник', to: '/spravochnik/' },
          { label: profession.short },
        ]}
      />
      <section className="hero">
        <h1>{profession.h1}</h1>
        <p className="lead">{profession.lead}</p>
        <div className="toolbar cta-row">
          <Link className="btn" to={`/schet/?${query({ usluga: service })}`}>
            Сделать счёт
          </Link>
          <Link className="btn-secondary" to={`/akt/?${query({ usluga: service })}`}>
            Сделать акт
          </Link>
          <Link className="btn-secondary" to={`/dogovor/?${query({ predmet: profession.subject })}`}>
            Сделать договор
          </Link>
          {profession.slug === 'dlya-repetitora' ? (
            <Link className="btn-secondary" to={`/raspiska/?${query({ usluga: service })}`}>
              Сделать расписку
            </Link>
          ) : null}
          <Link className="btn-secondary" to="/kalkulyator-npd/">
            Калькулятор НПД
          </Link>
        </div>
        <p className="muted-note">
          В генератор подставится пример наименования: «{service}». Его можно изменить под свой заказ.
        </p>
      </section>

      <article className="panel prose guide">
        {profession.sections.map((section) => (
          <section key={section.heading}>
            <h2>{section.heading}</h2>
            {section.paragraphs?.map((text) => <p key={text}>{text}</p>)}
            {section.list ? (
              <ul>
                {section.list.map((item) => <li key={item}>{item}</li>)}
              </ul>
            ) : null}
          </section>
        ))}
        <p className="muted-note">
          Материалы носят справочный характер и не являются юридической или налоговой консультацией.
        </p>
      </article>

      <Faq page={seo} />

      <nav className="related no-print" aria-label="Полезные образцы">
        <Link className="btn-ghost" to="/obrazec-scheta-samozanyatogo/">Образец счёта</Link>
        <Link className="btn-ghost" to="/obrazec-akta-samozanyatogo/">Образец акта</Link>
        <Link className="btn-ghost" to="/obrazec-dogovora-samozanyatogo/">Образец договора ГПХ</Link>
        <Link className="btn-ghost" to="/spravochnik/">Весь справочник →</Link>
      </nav>

      <nav className="related no-print" aria-label="Документы для других профессий">
        {professions
          .filter((item) => item.slug !== profession.slug)
          .map((item) => (
            <Link key={item.slug} className="btn-secondary" to={`/${item.slug}/`}>
              {item.short}
            </Link>
          ))}
      </nav>
    </>
  )
}
