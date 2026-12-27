import { Link } from 'react-router-dom'
import { Faq } from '../components/Faq'
import { guides } from '../content/guides'
import { usePageSeo } from '../hooks/usePageSeo'
import { pages } from '../seo'

const tools = [
  {
    to: '/schet/',
    badge: 'Популярное',
    title: 'Счёт на оплату с QR',
    text: 'Реквизиты, позиции, сумма прописью, пометка «Без НДС» и платёжный QR по ГОСТ ST00012.',
    cta: 'Выставить счёт',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="8" y1="13" x2="16" y2="13" />
        <line x1="8" y1="17" x2="13" y2="17" />
      </svg>
    ),
  },
  {
    to: '/akt/',
    badge: 'Для ООО и ИП',
    title: 'Акт выполненных работ',
    text: 'Закрывающий документ с перечнем услуг, итогом, подписями и переносом из последнего счёта.',
    cta: 'Сделать акт',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 11l3 3L22 4" />
        <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
      </svg>
    ),
  },
  {
    to: '/dogovor/',
    badge: '422-ФЗ',
    title: 'Договор с самозанятым',
    text: 'Договор ГПХ: стороны, предмет, сроки, порядок оплаты и обязательный пункт про чек из «Мой налог».',
    cta: 'Собрать договор',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 20h9" />
        <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
      </svg>
    ),
  },
  {
    to: '/kalkulyator-npd/',
    badge: '4% и 6%',
    title: 'Калькулятор налога НПД',
    text: 'Учитывает вычет 10 000 ₽, считает сумму на руки и сколько выставить в счёте, чтобы получить нужную сумму.',
    cta: 'Посчитать налог',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="4" y="2" width="16" height="20" rx="2" />
        <line x1="8" y1="6" x2="16" y2="6" />
        <line x1="8" y1="11" x2="8" y2="11.01" />
        <line x1="12" y1="11" x2="12" y2="11.01" />
        <line x1="16" y1="11" x2="16" y2="11.01" />
        <line x1="8" y1="15" x2="8" y2="15.01" />
        <line x1="12" y1="15" x2="12" y2="15.01" />
        <line x1="16" y1="15" x2="16" y2="15.01" />
      </svg>
    ),
  },
  {
    to: '/raspiska/',
    badge: 'Наличные / перевод',
    title: 'Расписка о получении денег',
    text: 'Подтверждение получения оплаты или предоплаты: стороны, сумма прописью, назначение, дата и город.',
    cta: 'Оформить расписку',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="6" width="20" height="12" rx="2" />
        <circle cx="12" cy="12" r="2" />
        <path d="M6 12h.01M18 12h.01" />
      </svg>
    ),
  },
]

function HeroInvoiceMockup() {
  return (
    <div className="hero-mockup-wrap" aria-hidden="true">
      <div className="hero-sheet">
        <div className="hero-sheet-top">
          <div>
            <div className="hero-sheet-kicker">СЧЁТ НА ОПЛАТУ</div>
            <div className="hero-sheet-num">№ СЧ-0014 от 27.12.2026</div>
          </div>
          <span className="hero-sheet-badge">Без НДС · НПД</span>
        </div>

        <div className="hero-sheet-parties">
          <div>
            <div className="hero-sheet-label">Исполнитель</div>
            <div className="hero-sheet-val">Исполнитель (самозанятый)</div>
            <div className="hero-sheet-sub">ИНН 500100732259 · Самозанятый</div>
          </div>
          <div>
            <div className="hero-sheet-label">Заказчик</div>
            <div className="hero-sheet-val">ООО «Компания-заказчик»</div>
            <div className="hero-sheet-sub">ИНН 7707083893</div>
          </div>
        </div>

        <table className="hero-sheet-table">
          <thead>
            <tr>
              <th>Услуга</th>
              <th className="num">Кол-во</th>
              <th className="num">Сумма</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Выполнение работ по договору</td>
              <td className="num">1 усл.</td>
              <td className="num">25 000,00 ₽</td>
            </tr>
            <tr>
              <td>Консультации и сопровождение</td>
              <td className="num">3 ч.</td>
              <td className="num">4 500,00 ₽</td>
            </tr>
          </tbody>
        </table>

        <div className="hero-sheet-bottom">
          <div>
            <div className="hero-sheet-label">Итого к оплате</div>
            <div className="hero-sheet-total num">29 500,00 ₽</div>
            <div className="hero-sheet-words">Двадцать девять тысяч пятьсот рублей 00 копеек</div>
          </div>
          <div className="hero-sheet-qr">
            <svg width="64" height="64" viewBox="0 0 29 29" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect width="29" height="29" rx="3" fill="#FFFFFF" />
              <path
                fill="#0F172A"
                d="M2 2h7v7H2V2zm1 1v5h5V3H3zm1 1h3v3H4V4zm16-2h7v7h-7V2zm1 1v5h5V3h-5zm1 1h3v3h-3V4zM2 20h7v7H2v-7zm1 1v5h5v-5H3zm1 1h3v3H4v-3zm7-19h2v2h-2V3zm3 0h2v2h-2V3zm3 0h1v2h-1V3zm-5 3h3v2h-3V6zm4 0h2v3h-2V6zM11 9h2v2h-2V9zm3 1h3v2h-3v-2zM2 11h2v2H2v-2zm3 0h3v2H5v-2zm4 0h2v3H9v-3zm4 2h2v2h-2v-2zm3 0h3v2h-3v-2zm4-2h2v2h-2v-2zm3 0h4v2h-4v-2zM2 14h3v2H2v-2zm4 1h2v3H6v-3zm4 0h3v2h-3v-2zm4 1h2v2h-2v-2zm3-1h2v3h-2v-3zm3 0h3v2h-3v-2zm4 0h3v2h-3v-2zM2 17h3v2H2v-2zm9 1h2v2h-2v-2zm3 1h3v2h-3v-2zm4 0h2v2h-2v-2zm3-1h2v2h-2v-2zm3 1h3v2h-3v-2zm-13 2h2v3h-2v-3zm3 1h2v2h-2v-2zm3 1h3v2h-3v-2zm4-1h2v3h-2v-3zm3 1h3v2h-3v-2zm-10 2h2v2h-2v-2zm4 0h2v2h-2v-2zm6 0h3v2h-3v-2z"
              />
            </svg>
            <span>ГОСТ ST00012</span>
          </div>
        </div>
      </div>
    </div>
  )
}

export function HomePage() {
  usePageSeo(pages.home)

  return (
    <>
      <section className="hero-split">
        <div className="hero-copy">
          <span className="eyebrow">Для самозанятых и ИП · 422-ФЗ · Бесплатно</span>
          <h1>Документы для самозанятых — сразу в PDF за 30 секунд</h1>
          <p className="lead">
            Соберите счёт с платёжным QR-кодом по ГОСТ, акт, договор ГПХ или расписку и посчитайте налог НПД.
            Всё работает прямо в браузере: без регистрации, рекламы и отправки реквизитов на сервер.
          </p>

          <div className="trust-list">
            <span className="trust-item">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
              Без регистрации
            </span>
            <span className="trust-item">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
              PDF + QR по ГОСТ
            </span>
            <span className="trust-item">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
              Данные только у вас в браузере
            </span>
          </div>

          <div className="hero-actions">
            <Link className="btn btn-lg" to="/schet/">
              Выставить счёт за 30 сек
            </Link>
            <Link className="btn-secondary btn-lg" to="/kalkulyator-npd/">
              Калькулятор НПД 4% / 6%
            </Link>
          </div>
        </div>

        <HeroInvoiceMockup />
      </section>

      <section className="section-block" aria-label="Генераторы документов и калькулятор">
        <div className="section-head">
          <h2>Инструменты</h2>
          <p>Выберите документ — реквизиты сохранятся локально и подставятся в следующие формы.</p>
        </div>
        <div className="tools-grid">
          {tools.map((tool) => (
            <Link className="tool-card" key={tool.to} to={tool.to}>
              <div className="tool-card-top">
                <span className="tool-icon" aria-hidden="true">
                  {tool.icon}
                </span>
                <span className="card-badge">{tool.badge}</span>
              </div>
              <h3>{tool.title}</h3>
              <p>{tool.text}</p>
              <span className="tool-link">{tool.cta} →</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="section-block" aria-label="Как это работает">
        <div className="section-head">
          <h2>Как работает ДокСам</h2>
          <p>Никаких кабинетов и подписок — от открытия страницы до готового PDF проходит меньше минуты.</p>
        </div>
        <div className="steps-grid">
          <div className="step-card">
            <span className="step-num">1</span>
            <h3>Заполните реквизиты один раз</h3>
            <p>
              ИНН, БИК и счёт проверяются по контрольным числам и сохраняются в localStorage вашего браузера для
              будущих документов.
            </p>
          </div>
          <div className="step-card">
            <span className="step-num">2</span>
            <h3>Проверьте живой лист A4</h3>
            <p>
              Сумма прописью, пометка «Без НДС (НПД)» и платёжный QR-код ГОСТ ST00012 собираются на лету прямо на
              экране.
            </p>
          </div>
          <div className="step-card">
            <span className="step-num">3</span>
            <h3>Скачайте PDF или создайте акт</h3>
            <p>
              Файл со встроенным кириллическим шрифтом одинаково открывается на телефоне, в почте и на печати. Из
              счёта в 1 клик собирается акт.
            </p>
          </div>
        </div>
      </section>

      <section className="section-block" aria-label="Образцы документов и инструкции">
        <div className="section-head section-head-row">
          <div>
            <h2>Образцы документов и инструкции</h2>
            <p>Разборы реквизитов счёта, акта и договора ГПХ по 422-ФЗ, налогов 4%/6% и формата QR ГОСТ ST00012.</p>
          </div>
          <Link className="btn-ghost" to="/spravochnik/">
            Все материалы →
          </Link>
        </div>
        <div className="guides-grid">
          {guides.map((guide) => (
            <Link className="guide-card" key={guide.slug} to={`/${guide.slug}/`}>
              <span className="card-badge">{guide.badge}</span>
              <h3>{guide.short}</h3>
              <p>{guide.lead}</p>
              <span className="tool-link">Открыть образец →</span>
            </Link>
          ))}
        </div>
      </section>

      <Faq page={pages.home} />
    </>
  )
}
