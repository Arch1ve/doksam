import { Link } from 'react-router-dom'
import { Breadcrumbs } from '../components/Breadcrumbs'
import { AnswerFacts, AnswerLead } from '../components/AnswerBlock'
import { pageAnswers } from '../content/answers'
import { guides } from '../content/guides'
import { usePageSeo } from '../hooks/usePageSeo'
import { pages } from '../seo'

const toolItems = [
  {
    to: '/schet/',
    badge: 'PDF + QR ГОСТ',
    title: 'Счёт на оплату',
    text: 'Реквизиты, позиции, сумма прописью, без НДС и QR-код ST00012 в PDF.',
  },
  {
    to: '/akt/',
    badge: 'Для ООО и ИП',
    title: 'Акт выполненных работ',
    text: 'Закрывающий акт с автозаполнением сторон и позиций из последнего счёта.',
  },
  {
    to: '/dogovor/',
    badge: '422-ФЗ',
    title: 'Договор оказания услуг (ГПХ)',
    text: 'Шаблон договора с пунктом о статусе плательщика НПД и чеке из «Мой налог».',
  },
  {
    to: '/raspiska/',
    badge: 'Наличные / перевод',
    title: 'Расписка о получении денег',
    text: 'Подтверждение получения оплаты или предоплаты: стороны, сумма прописью, дата.',
  },
]

export function DirectoryPage() {
  usePageSeo(pages.spravochnik)

  return (
    <>
      <Breadcrumbs items={[{ label: 'Главная', to: '/' }, { label: 'Справочник' }]} />

      <section className="page-hero">
        <span className="eyebrow">Справочник самозанятого · 422-ФЗ</span>
        <h1>Инструменты, образцы документов и инструкции по НПД</h1>
        <p className="lead">
          Все бесплатные генераторы PDF, образцы счёта, акта и договора ГПХ, разбор налогов 4%/6%, лимита 2,4 млн ₽
          и платёжного QR-кода ГОСТ ST00012 — на одной странице.
        </p>
        <AnswerLead block={pageAnswers['/spravochnik/']} />
      </section>

      <section className="section-block" aria-label="Бесплатные генераторы документов">
        <div className="section-head">
          <h2>Бесплатные генераторы документов</h2>
        </div>
        <div className="tools-grid">
          {toolItems.map((tool) => (
            <Link className="tool-card" key={tool.to} to={tool.to}>
              <div className="tool-card-top">
                <span className="card-badge">{tool.badge}</span>
              </div>
              <h3>{tool.title}</h3>
              <p>{tool.text}</p>
              <span className="tool-link">Открыть инструмент →</span>
            </Link>
          ))}
        </div>
        <div className="mvp-useful">
          <span className="mvp-useful-label">Полезное:</span>
          <Link to="/kalkulyator-npd/">Калькулятор налога НПД</Link>
        </div>
      </section>

      <section className="section-block" aria-label="Образцы документов и инструкции">
        <div className="section-head">
          <h2>Образцы документов и инструкции по НПД</h2>
          <p>Подробные разборы с таблицами реквизитов, примерами формулировок и быстрым переходом в генератор.</p>
        </div>
        <div className="guides-grid">
          {guides.map((guide) => (
            <Link key={guide.slug} to={`/${guide.slug}/`} className="guide-card">
              <span className="card-badge">{guide.badge}</span>
              <h3>{guide.short}</h3>
              <p>{guide.lead}</p>
              <span className="tool-link">Читать образец →</span>
            </Link>
          ))}
        </div>
      </section>
          <AnswerFacts block={pageAnswers['/spravochnik/']} />
    </>
  )
}
