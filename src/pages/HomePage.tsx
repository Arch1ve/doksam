import { Link } from 'react-router-dom'
import { Faq } from '../components/Faq'
import { guides } from '../content/guides'
import { professions } from '../content/professions'
import { usePageSeo } from '../hooks/usePageSeo'
import { pages } from '../seo'

const tools = [
  {
    to: '/schet/',
    title: 'Счёт на оплату',
    text: 'Реквизиты, позиции, сумма прописью и QR для оплаты по ГОСТ ST00012.',
  },
  {
    to: '/akt/',
    title: 'Акт выполненных работ',
    text: 'Закрывающий документ с перечнем услуг, итогом и блоками подписей.',
  },
  {
    to: '/dogovor/',
    title: 'Договор с самозанятым',
    text: 'Стороны, предмет, сроки, оплата и обязательный пункт про чек из «Мой налог».',
  },
  {
    to: '/kalkulyator-npd/',
    title: 'Калькулятор налога НПД',
    text: 'Налог 4% или 6% с вычетом 10 000 ₽, сумма на руки и расчёт суммы счёта под нужную сумму «на руки».',
  },
  {
    to: '/raspiska/',
    title: 'Расписка',
    text: 'Подтверждение получения денег: сумма прописью, назначение, дата и город.',
  },
]

export function HomePage() {
  usePageSeo(pages.home)

  return (
    <>
      <section className="hero">
        <h1>Документы для самозанятых — сразу в PDF</h1>
        <p className="lead">
          ДокСам помогает быстро собрать счёт, акт, договор и расписку и посчитать налог НПД. Без регистрации, без рекламы и без
          отправки реквизитов на сервер. Всё считается в браузере: сумма прописью, проверка ИНН и БИК, живое
          превью листа A4.
        </p>
        <div className="pills">
          <span className="pill">Без регистрации</span>
          <span className="pill">Данные не покидают браузер</span>
          <span className="pill">Мгновенный PDF + QR по ГОСТ</span>
        </div>
        <div className="toolbar">
          <Link className="btn" to="/schet/">
            Сделать счёт
          </Link>
          <Link className="btn-secondary" to="/akt/">
            Сделать акт
          </Link>
          <Link className="btn-secondary" to="/kalkulyator-npd/">
            Посчитать налог НПД
          </Link>
        </div>
      </section>

      <section className="grid-tools">
        {tools.map((tool) => (
          <article className="card" key={tool.to}>
            <h2>{tool.title}</h2>
            <p>{tool.text}</p>
            <Link className="btn" to={tool.to}>
              Открыть
            </Link>
          </article>
        ))}
      </section>

      <section className="professions">
        <h2>Образцы документов и инструкции</h2>
        <p className="prose">
          Готовые образцы счёта, акта и договора ГПХ по 422-ФЗ, разбор налогов 4%/6% и формата платёжного QR-кода ГОСТ ST00012.
        </p>
        <div className="grid-professions">
          {guides.map((guide) => (
            <Link className="card profession-card" key={guide.slug} to={`/${guide.slug}/`}>
              <span className="card-badge">{guide.badge}</span>
              <h3>{guide.short}</h3>
              <span>Открыть образец →</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="professions">
        <h2>По профессиям</h2>
        <p className="prose">
          Какие документы нужны именно вам, как формулировать услуги в счёте и акте и какую ставку налога
          применять — короткие разборы для разных профессий.
        </p>
        <div className="grid-professions">
          {professions.map((profession) => (
            <Link className="card profession-card" key={profession.slug} to={`/${profession.slug}/`}>
              <h3>{profession.h1}</h3>
              <span>Читать разбор →</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="faq">
        <h2>Как пользоваться</h2>
        <p className="prose">
          Заполните свои реквизиты один раз — они сохранятся в браузере и подставятся в следующие документы.
          Контрагентов можно выбрать из списка. Номера счетов, актов, договоров и расписок увеличиваются
          автоматически. Если нужно начать с чистого листа, на странице конфиденциальности есть кнопка
          «Очистить данные».
        </p>
        <p className="prose">
          Сервис рассчитан на самозанятых, ИП и фрилансеров, которым нужен аккуратный документ здесь и сейчас:
          с телефона или с компьютера, без кабинета банка и без CRM. PDF собирается на устройстве со встроенным
          кириллическим шрифтом, поэтому файл открывается одинаково в почте, мессенджере и на печати.
        </p>
      </section>

      <Faq page={pages.home} />
    </>
  )
}
