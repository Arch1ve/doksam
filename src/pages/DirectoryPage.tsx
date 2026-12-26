import { Link } from 'react-router-dom'
import { Breadcrumbs } from '../components/Breadcrumbs'
import { guides } from '../content/guides'
import { professions } from '../content/professions'
import { usePageSeo } from '../hooks/usePageSeo'
import { pages } from '../seo'

const toolItems = [
  {
    to: '/schet/',
    title: 'Счёт на оплату с QR по ГОСТ',
    text: 'Реквизиты, позиции, сумма прописью, без НДС и QR-код ST00012 в PDF.',
  },
  {
    to: '/akt/',
    title: 'Акт выполненных работ',
    text: 'Закрывающий акт для ООО и ИП с автозаполнением из последнего счёта.',
  },
  {
    to: '/dogovor/',
    title: 'Договор оказания услуг (ГПХ)',
    text: 'Шаблон договора с пунктом о статусе плательщика НПД и чеке из «Мой налог».',
  },
  {
    to: '/kalkulyator-npd/',
    title: 'Калькулятор налога НПД',
    text: 'Ставки 4% и 6%, вычет 10 000 ₽, сумма на руки и обратный расчёт суммы счёта.',
  },
  {
    to: '/raspiska/',
    title: 'Расписка о получении денег',
    text: 'Подтверждение получения наличных или предоплаты: стороны, сумма прописью, дата.',
  },
]

export function DirectoryPage() {
  usePageSeo(pages.spravochnik)

  return (
    <>
      <Breadcrumbs items={[{ label: 'Главная', to: '/' }, { label: 'Справочник' }]} />

      <section className="hero">
        <span className="pill">Справочник самозанятого · 422-ФЗ</span>
        <h1>Инструменты, образцы документов и гайды для самозанятых</h1>
        <p className="lead">
          Все бесплатные генераторы PDF, образцы счёта, акта и договора ГПХ, инструкции по налогу НПД и подборки
          документов для популярных профессий — на одной странице.
        </p>
      </section>

      <section className="professions" aria-label="Бесплатные генераторы и калькулятор">
        <h2>Бесплатные генераторы и калькулятор</h2>
        <div className="grid-tools">
          {toolItems.map((tool) => (
            <article className="card" key={tool.to}>
              <h3>{tool.title}</h3>
              <p>{tool.text}</p>
              <Link className="btn" to={tool.to}>
                Открыть
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section className="professions" aria-label="Образцы документов и инструкции">
        <h2>Образцы документов и инструкции по НПД</h2>
        <p className="lead">
          Подробные разборы с таблицами реквизитов, примерами формулировок и быстрым переходом в генератор.
        </p>
        <div className="grid-professions">
          {guides.map((guide) => (
            <Link key={guide.slug} to={'/' + guide.slug + '/'} className="card profession-card">
              <span className="card-badge">{guide.badge}</span>
              <h3>{guide.short}</h3>
              <p>{guide.lead}</p>
              <span>Читать образец →</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="professions" aria-label="Документы по профессиям">
        <h2>Документы по профессиям</h2>
        <p className="lead">
          Примеры наименований услуг, нюансы работы с физлицами и ООО и готовые ссылки с предзаполнением.
        </p>
        <div className="grid-professions">
          {professions.map((profession) => (
            <Link key={profession.slug} to={'/' + profession.slug + '/'} className="card profession-card">
              <h3>{profession.short}</h3>
              <p>{profession.service}</p>
              <span>Открыть подборку →</span>
            </Link>
          ))}
        </div>
      </section>
    </>
  )
}
