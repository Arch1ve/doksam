import { Link } from 'react-router-dom'
import { Faq } from '../components/Faq'
import { guides } from '../content/guides'
import { usePageSeo } from '../hooks/usePageSeo'
import { pages } from '../seo'

const documents = [
  { to: '/schet/', title: 'Счёт на оплату', text: 'С QR-кодом для оплаты из банковского приложения.' },
  { to: '/akt/', title: 'Акт выполненных работ', text: 'Можно создать из счёта в один клик.' },
  { to: '/dogovor/', title: 'Договор с самозанятым', text: 'Предмет, сроки, оплата и пункт о чеке из «Мой налог».' },
  { to: '/raspiska/', title: 'Расписка о получении денег', text: 'Подтверждение оплаты или предоплаты.' },
]

const steps = [
  { title: 'Укажите заказчика и услугу', text: 'Название, что сделали и сколько это стоит.' },
  { title: 'Добавьте свои реквизиты', text: 'Один раз — дальше они подставятся сами.' },
  { title: 'Скачайте PDF', text: 'Счёт готов. Акт к нему — следующим нажатием.' },
]

export function HomePage() {
  usePageSeo(pages.home)

  return (
    <div className="mvp-home">
      <section className="mvp-hero">
        <div className="mvp-hero-copy">
          <h1>Счёт и акт для самозанятого за минуту</h1>
          <p className="mvp-hero-sub">Бесплатно, без регистрации. Данные не уходят с вашего устройства.</p>
          <Link className="btn mvp-cta" to="/schet/">
            Создать счёт
          </Link>
          <p className="mvp-hero-links">
            <span>Или:</span>
            <Link to="/akt/">акт</Link>
            <Link to="/dogovor/">договор</Link>
            <Link to="/raspiska/">расписка</Link>
          </p>
        </div>

        <div className="mvp-hero-art" aria-hidden="true">
          <div className="mvp-paper mvp-paper-back">
            <div className="mvp-paper-title">Акт</div>
          </div>
          <div className="mvp-paper">
            <div className="mvp-paper-head">
              <span className="mvp-paper-title">Счёт на оплату</span>
              <span className="mvp-paper-tag">Без НДС</span>
            </div>
            <div className="mvp-paper-line" />
            <div className="mvp-paper-line short" />
            <div className="mvp-paper-row">
              <span>Оказание услуг</span>
              <span className="num">15 000 ₽</span>
            </div>
            <div className="mvp-paper-foot">
              <div>
                <small>Итого</small>
                <strong className="num">15 000 ₽</strong>
              </div>
              <svg width="56" height="56" viewBox="0 0 29 29" fill="#0f172a">
                <path d="M2 2h7v7H2V2zm1 1v5h5V3H3zm1 1h3v3H4V4zm16-2h7v7h-7V2zm1 1v5h5V3h-5zm1 1h3v3h-3V4zM2 20h7v7H2v-7zm1 1v5h5v-5H3zm1 1h3v3H4v-3zm7-19h2v2h-2V3zm3 0h2v2h-2V3zm3 0h1v2h-1V3zm-5 3h3v2h-3V6zm4 0h2v3h-2V6zM11 9h2v2h-2V9zm3 1h3v2h-3v-2zM2 11h2v2H2v-2zm3 0h3v2H5v-2zm4 0h2v3H9v-3zm4 2h2v2h-2v-2zm3 0h3v2h-3v-2zm4-2h2v2h-2v-2zm3 0h4v2h-4v-2zM2 14h3v2H2v-2zm4 1h2v3H6v-3zm4 0h3v2h-3v-2zm4 1h2v2h-2v-2zm3-1h2v3h-2v-3zm3 0h3v2h-3v-2zm4 0h3v2h-3v-2zM2 17h3v2H2v-2zm9 1h2v2h-2v-2zm3 1h3v2h-3v-2zm4 0h2v2h-2v-2zm3-1h2v2h-2v-2zm3 1h3v2h-3v-2zm-13 2h2v3h-2v-3zm3 1h2v2h-2v-2zm3 1h3v2h-3v-2zm4-1h2v3h-2v-3zm3 1h3v2h-3v-2zm-10 2h2v2h-2v-2zm4 0h2v2h-2v-2zm6 0h3v2h-3v-2z" />
              </svg>
            </div>
          </div>
        </div>
      </section>

      <section className="mvp-section" aria-labelledby="how">
        <h2 id="how">Как это работает</h2>
        <ol className="mvp-steps">
          {steps.map((step, index) => (
            <li key={step.title}>
              <span className="mvp-step-num" aria-hidden="true">{index + 1}</span>
              <div>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="mvp-section" aria-labelledby="docs">
        <h2 id="docs">Какие документы можно сделать</h2>
        <ul className="mvp-docs">
          {documents.map((doc) => (
            <li key={doc.to}>
              <Link to={doc.to}>
                <div className="mvp-doc-text">
                  <h3>{doc.title}</h3>
                  <p>{doc.text}</p>
                </div>
                <span className="mvp-doc-arrow" aria-hidden="true">→</span>
              </Link>
            </li>
          ))}
        </ul>
        <div className="mvp-useful">
          <span className="mvp-useful-label">Полезное:</span>
          <Link to="/qr-kod-po-rekvizitam/">QR-код по реквизитам</Link>
          <Link to="/kalkulyator-npd/">Калькулятор налога НПД</Link>
          <Link to="/spravochnik/">Справочник</Link>
        </div>
      </section>

      <div className="mvp-section mvp-faq">
        <Faq page={pages.home} />
      </div>

      <details className="mvp-about">
        <summary>Подробнее о ДокСаме</summary>
        <div className="mvp-about-body">
          <p>
            ДокСам — бесплатный конструктор документов для самозанятых и ИП. Здесь можно сделать счёт на оплату с
            платёжным QR-кодом по ГОСТ Р 56042-2014 (ST00012), акт выполненных работ, договор ГПХ по 422-ФЗ и расписку
            о получении денег, а также посчитать налог НПД по ставке 4% или 6%.
          </p>
          <p>
            ИНН, БИК и номер счёта проверяются по контрольным числам. Сумма прописью и пометка «Без НДС» подставляются
            автоматически. PDF со встроенным кириллическим шрифтом собирается прямо в браузере, а реквизиты хранятся
            только на вашем устройстве. Шаблоны носят справочный характер: перед подписанием договора проверьте условия
            под свою ситуацию.
          </p>
          <ul>
            {guides.map((guide) => (
              <li key={guide.slug}>
                <Link to={`/${guide.slug}/`}>{guide.short}</Link> — {guide.lead}
              </li>
            ))}
          </ul>
        </div>
      </details>
    </div>
  )
}
