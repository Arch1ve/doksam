import { professions } from './content/professions'

export interface PageSeo {
  title: string
  description: string
  path: string
  faq?: Array<{ question: string; answer: string }>
}

/** Публичный адрес сайта. Все canonical, og:url и JSON-LD строятся от него. */
export const SITE_URL = 'https://doksam.ru'

/** Абсолютный URL страницы. GitHub Pages отдаёт каталоги со слэшем на конце, поэтому canonical тоже со слэшем. */
export function absoluteUrl(path: string): string {
  if (!path || path === '/') return `${SITE_URL}/`
  const clean = path.startsWith('/') ? path : `/${path}`
  return `${SITE_URL}${clean.endsWith('/') ? clean : `${clean}/`}`
}

export const pages: Record<string, PageSeo> = {
  home: {
    path: '/',
    title: 'ДокСам — счета, акты, договоры, расписки и калькулятор НПД для самозанятых',
    description:
      'Бесплатные генераторы документов для самозанятых и фрилансеров: счёт на оплату с QR по ГОСТ, акт, договор, расписка и калькулятор налога НПД. Без регистрации, данные не покидают браузер, мгновенный PDF.',
    faq: [
      {
        question: 'Нужна ли регистрация, чтобы сделать счёт или акт?',
        answer:
          'Нет. ДокСам работает сразу в браузере: заполните форму, проверьте превью и скачайте PDF. Аккаунт не создаётся.',
      },
      {
        question: 'Куда попадают мои реквизиты и данные клиентов?',
        answer:
          'Никуда, кроме вашего браузера. Реквизиты, контрагенты и черновики сохраняются в localStorage. Сервера для хранения документов нет, рекламных трекеров тоже нет.',
      },
      {
        question: 'Можно ли оплатить счёт по QR-коду?',
        answer:
          'Да. Если заполнены обязательные банковские реквизиты, счёт получает QR по ГОСТ ST00012. Сумма в коде указывается в копейках, как требует стандарт.',
      },
      {
        question: 'Подходит ли сервис самозанятым на НПД?',
        answer:
          'Да. В счёте и акте можно указать статус самозанятого, а в договоре есть пункт о выдаче чека из приложения «Мой налог».',
      },
      {
        question: 'Это юридическая консультация?',
        answer:
          'Нет. Шаблоны носят справочный характер. Перед подписанием договора проверьте условия под свою ситуацию или обратитесь к юристу.',
      },
    ],
  },
  schet: {
    path: '/schet',
    title: 'Счёт на оплату онлайн — самозанятый, PDF и QR по ГОСТ | ДокСам',
    description:
      'Сформируйте счёт на оплату без регистрации: реквизиты, сумма прописью, QR-код ST00012 по ГОСТ и скачивание PDF. Данные остаются в браузере.',
    faq: [
      {
        question: 'Какие реквизиты нужны для счёта самозанятого?',
        answer:
          'Обычно указывают ФИО, статус плательщика НПД, ИНН, банк, БИК, расчётный счёт и корреспондентский счёт. Покупатель видит, куда переводить оплату.',
      },
      {
        question: 'Почему сумма в QR указана в копейках?',
        answer:
          'Так требует ГОСТ Р 56042-2014: поле Sum — целое число копеек без запятой. 1 500,50 ₽ записываются как 150050.',
      },
    ],
  },
  akt: {
    path: '/akt',
    title: 'Акт выполненных работ онлайн — самозанятый, PDF | ДокСам',
    description:
      'Составьте акт выполненных работ или оказанных услуг: стороны, перечень, сумма прописью, подписи и PDF. Можно заполнить из последнего счёта.',
    faq: [
      {
        question: 'Чем акт отличается от счёта?',
        answer:
          'Счёт просит оплатить работу. Акт подтверждает, что работы или услуги выполнены и приняты заказчиком. Часто их готовят парой.',
      },
      {
        question: 'Можно ли заполнить акт из счёта?',
        answer:
          'Да. Если счёт уже сохранялся в этом браузере, кнопка «Заполнить из последнего счёта» перенесёт стороны, позиции и суммы.',
      },
    ],
  },
  dogovor: {
    path: '/dogovor',
    title: 'Договор оказания услуг с самозанятым — шаблон PDF | ДокСам',
    description:
      'Шаблон договора оказания услуг с самозанятым: стороны, предмет, сроки, оплата и пункт о чеке из «Мой налог». Скачайте PDF в браузере.',
    faq: [
      {
        question: 'Зачем в договоре пункт про «Мой налог»?',
        answer:
          'Заказчику нужен чек самозанятого, чтобы подтвердить расход. Пункт фиксирует обязанность исполнителя сформировать чек после оплаты.',
      },
      {
        question: 'Можно ли подписывать этот шаблон без правок?',
        answer:
          'Шаблон справочный. Проверьте предмет, сроки, стоимость и ответственность под вашу сделку. Это не юридическая консультация.',
      },
    ],
  },
  raspiska: {
    path: '/raspiska',
    title: 'Расписка о получении денежных средств — PDF онлайн | ДокСам',
    description:
      'Составьте расписку о получении денег: стороны, сумма прописью, назначение платежа, дата и город. Мгновенный PDF без регистрации.',
    faq: [
      {
        question: 'Когда нужна расписка, а не счёт?',
        answer:
          'Расписка подтверждает, что деньги уже получены. Счёт — просьба оплатить. Для наличных расчётов расписка особенно полезна.',
      },
    ],
  },
  npd: {
    path: '/kalkulyator-npd',
    title: 'Калькулятор налога самозанятого (НПД) 4% и 6% с вычетом — онлайн | ДокСам',
    description:
      'Онлайн-калькулятор НПД: налог самозанятого 4% или 6%, налоговый вычет 10 000 ₽, сумма на руки и обратный расчёт — сколько выставить в счёте. Бесплатно, без регистрации.',
    faq: [
      {
        question: 'Какая ставка налога у самозанятого?',
        answer:
          '4% с доходов от физических лиц и 6% с доходов от организаций и индивидуальных предпринимателей.',
      },
      {
        question: 'Как работает налоговый вычет 10 000 ₽?',
        answer:
          'Вычет уменьшает налог: ставка 4% становится 3%, а 6% — 4%. Из вычета списывается 1% суммы дохода от физлиц и 2% суммы дохода от компаний и ИП, пока 10 000 ₽ не закончатся.',
      },
      {
        question: 'Как посчитать, сколько выставить в счёте, чтобы получить нужную сумму на руки?',
        answer:
          'Разделите желаемую сумму на (1 − ставка). При 4% делите на 0,96, при 6% — на 0,94, с вычетом — на 0,97 и 0,96. Калькулятор делает это в режиме обратного расчёта и учитывает остаток вычета.',
      },
      {
        question: 'Когда самозанятый платит налог?',
        answer:
          'Налог начисляется за календарный месяц. Уведомление приходит в «Мой налог» до 12-го числа следующего месяца, оплатить нужно до 28-го числа.',
      },
    ],
  },
  privacy: {
    path: '/privacy',
    title: 'Конфиденциальность — данные остаются в браузере | ДокСам',
    description:
      'ДокСам не отправляет реквизиты на сервер: всё хранится только в localStorage вашего браузера. Без рекламных трекеров и без регистрации; посещения считаются анонимно и без cookies.',
  },
}

for (const profession of professions) {
  pages[profession.slug] = {
    path: '/' + profession.slug,
    title: profession.title,
    description: profession.description,
    faq: profession.faq,
  }
}

function upsertMeta(selector: string, attributes: Record<string, string>) {
  let element = document.head.querySelector(selector)
  if (!element) {
    element = document.createElement('meta')
    document.head.appendChild(element)
  }
  Object.entries(attributes).forEach(([key, value]) => element!.setAttribute(key, value))
}

export function applySeo(page: PageSeo) {
  const url = absoluteUrl(page.path)
  document.title = page.title
  upsertMeta('meta[name="description"]', { name: 'description', content: page.description })
  upsertMeta('meta[property="og:title"]', { property: 'og:title', content: page.title })
  upsertMeta('meta[property="og:description"]', { property: 'og:description', content: page.description })
  upsertMeta('meta[property="og:url"]', { property: 'og:url', content: url })
  upsertMeta('meta[property="og:image"]', { property: 'og:image', content: `${SITE_URL}/og-cover.png` })
  upsertMeta('meta[name="twitter:card"]', { name: 'twitter:card', content: 'summary_large_image' })
  upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title', content: page.title })
  upsertMeta('meta[name="twitter:description"]', { name: 'twitter:description', content: page.description })
  upsertMeta('meta[name="twitter:image"]', { name: 'twitter:image', content: `${SITE_URL}/og-cover.png` })
  let canonical = document.head.querySelector('link[rel="canonical"]')
  if (!canonical) {
    canonical = document.createElement('link')
    canonical.setAttribute('rel', 'canonical')
    document.head.appendChild(canonical)
  }
  canonical.setAttribute('href', url)

  document.querySelectorAll('script[data-doksam-ld]').forEach((node) => node.remove())

  const appLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'ДокСам',
    url: absoluteUrl('/'),
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'RUB', url: absoluteUrl('/') },
    description: pages.home.description,
    inLanguage: 'ru',
  }
  appendJsonLd(appLd)

  if (page.path !== '/') {
    appendJsonLd({
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: page.title,
      description: page.description,
      url,
      inLanguage: 'ru',
      isPartOf: { '@type': 'WebSite', name: 'ДокСам', url: absoluteUrl('/') },
    })
  }

  if (page.faq?.length) {
    appendJsonLd({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      url,
      mainEntity: page.faq.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: { '@type': 'Answer', text: item.answer },
      })),
    })
  }
}

function appendJsonLd(data: unknown) {
  const script = document.createElement('script')
  script.type = 'application/ld+json'
  script.dataset.doksamLd = 'true'
  script.textContent = JSON.stringify(data)
  document.head.appendChild(script)
}
