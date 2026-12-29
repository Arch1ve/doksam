import { guides, type Guide } from './content/guides'

export type PageKind = 'home' | 'tool' | 'guide' | 'collection' | 'webpage'

export interface SeoBreadcrumb {
  name: string
  path: string
}

export interface PageSeo {
  title: string
  description: string
  path: string
  kind: PageKind
  ogType?: 'website' | 'article'
  lastmod?: string
  priority?: string
  changefreq?: 'daily' | 'weekly' | 'monthly'
  breadcrumbs?: SeoBreadcrumb[]
  howTo?: {
    name: string
    steps: Array<{ name: string; text: string }>
  }
  faq?: Array<{ question: string; answer: string }>
  rssCategory?: string
}

/** Публичный адрес сайта. Все canonical, og:url, sitemap и JSON-LD строятся от него. */
export const SITE_URL = 'https://doksam.ru'
export const SITE_NAME = 'ДокСам'
export const LAST_MOD = '2026-12-27'

/** Нормализует путь со слэшем в начале и конце (как отдаёт GitHub Pages). */
export function normalizePath(path: string): string {
  if (!path || path === '/') return '/'
  const clean = path.replace(/^\/+|\/+$/g, '')
  return clean ? `/${clean}/` : '/'
}

/** Абсолютный URL страницы со слэшем на конце. */
export function absoluteUrl(path: string): string {
  return `${SITE_URL}${normalizePath(path)}`
}

export const pages: Record<string, PageSeo> = {
  home: {
    path: '/',
    kind: 'home',
    ogType: 'website',
    priority: '1.0',
    changefreq: 'weekly',
    lastmod: LAST_MOD,
    title: 'ДокСам — счета, акты, договоры, расписки и калькулятор НПД для самозанятых',
    description:
      'Бесплатные генераторы документов для самозанятых и фрилансеров: счёт на оплату с QR по ГОСТ, акт, договор, расписка и калькулятор налога НПД. Без регистрации, данные не покидают браузер, мгновенный PDF.',
    faq: [
      {
        question: 'Это правда бесплатно и без регистрации?',
        answer: 'Да. Заполните форму и скачайте PDF. Аккаунт не нужен.',
      },
      {
        question: 'Куда попадают мои реквизиты?',
        answer: 'Никуда. Реквизиты и черновики хранятся только в вашем браузере, PDF собирается на вашем устройстве.',
      },
      {
        question: 'Как сделать акт к счёту?',
        answer: 'На странице счёта нажмите «Создать акт». Стороны, услуги и сумма перенесутся сами. Можно и сразу скачать счёт и акт одним файлом.',
      },
      {
        question: 'Сколько налога платит самозанятый?',
        answer:
          '4% с доходов от физических лиц и 6% с доходов от организаций и ИП. Налоговый вычет 10 000 ₽ снижает ставки до 3% и 4%, пока не закончится. Лимит дохода — 2,4 млн ₽ за календарный год.',
      },
    ],
  },
  schet: {
    path: '/schet/',
    kind: 'tool',
    ogType: 'website',
    priority: '0.9',
    changefreq: 'weekly',
    lastmod: LAST_MOD,
    rssCategory: 'Инструменты',
    title: 'Счёт на оплату онлайн — самозанятый, PDF и QR по ГОСТ | ДокСам',
    description:
      'Сформируйте счёт на оплату без регистрации: реквизиты, сумма прописью, QR-код ST00012 по ГОСТ и скачивание PDF. Данные остаются в браузере.',
    breadcrumbs: [
      { name: 'Главная', path: '/' },
      { name: 'Счёт на оплату', path: '/schet/' },
    ],
    howTo: {
      name: 'Как создать счёт на оплату самозанятому с QR-кодом в PDF',
      steps: [
        { name: 'Заполните реквизиты исполнителя', text: 'Укажите ФИО, ИНН, статус плательщика НПД, 20-значный счёт, БИК и корр. счёт банка — данные сохранятся локально в браузере.' },
        { name: 'Добавьте данные заказчика и позиции', text: 'Введите наименование ООО/ИП или ФИО клиента, перечень услуг, количество и стоимость.' },
        { name: 'Проверьте превью и QR-код ST00012', text: 'Сумма прописью, пометка «Без НДС» и банковский QR по ГОСТ Р 56042-2014 сформируются автоматически.' },
        { name: 'Скачайте PDF-счёт', text: 'Нажмите «Скачать PDF» или распечатайте документ без регистрации.' },
      ],
    },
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
    path: '/akt/',
    kind: 'tool',
    ogType: 'website',
    priority: '0.9',
    changefreq: 'weekly',
    lastmod: LAST_MOD,
    rssCategory: 'Инструменты',
    title: 'Акт выполненных работ онлайн — самозанятый, PDF | ДокСам',
    description:
      'Составьте акт выполненных работ или оказанных услуг: стороны, перечень, сумма прописью, подписи и PDF. Можно заполнить из последнего счёта.',
    breadcrumbs: [
      { name: 'Главная', path: '/' },
      { name: 'Акт выполненных работ', path: '/akt/' },
    ],
    howTo: {
      name: 'Как оформить акт выполненных работ самозанятому в PDF',
      steps: [
        { name: 'Заполните стороны или нажмите «Из последнего счёта»', text: 'Перенесите реквизиты исполнителя, заказчика и позиции из ранее созданного счёта в 1 клик.' },
        { name: 'Укажите основание и перечень услуг', text: 'Проверьте ссылку на договор или счёт, даты и объём выполненных работ.' },
        { name: 'Скачайте готовый PDF-акт', text: 'Проверьте итоговую сумму прописью, пометку «Без НДС» и блоки подписей, затем скачайте PDF.' },
      ],
    },
    faq: [
      {
        question: 'Чем акт отличается от счёта?',
        answer:
          'Счёт просит оплатить работу. Акт подтверждает, что работы или услуги выполнены и приняты заказчиком. Часто их готовят парой.',
      },
      {
        question: 'Можно ли заполнить акт из счёта?',
        answer:
          'Да. На странице счёта нажмите «Создать акт» — стороны, услуги и сумма перенесутся сами.',
      },
    ],
  },
  dogovor: {
    path: '/dogovor/',
    kind: 'tool',
    ogType: 'website',
    priority: '0.9',
    changefreq: 'weekly',
    lastmod: LAST_MOD,
    rssCategory: 'Инструменты',
    title: 'Договор оказания услуг с самозанятым — шаблон PDF | ДокСам',
    description:
      'Шаблон договора оказания услуг с самозанятым: стороны, предмет, сроки, оплата и пункт о чеке из «Мой налог». Скачайте PDF в браузере.',
    breadcrumbs: [
      { name: 'Главная', path: '/' },
      { name: 'Договор с самозанятым', path: '/dogovor/' },
    ],
    howTo: {
      name: 'Как собрать договор оказания услуг (ГПХ) с самозанятым в PDF',
      steps: [
        { name: 'Укажите город, дату и стороны договора', text: 'Введите ФИО и ИНН исполнителя-самозанятого, а также реквизиты заказчика.' },
        { name: 'Опишите конкретный предмет и сроки', text: 'Зафиксируйте измеримый результат работ, стоимость и порядок оплаты.' },
        { name: 'Проверьте пункт о статусе НПД и скачайте PDF', text: 'В шаблоне уже есть пункт о чеке из «Мой налог» по 422-ФЗ — скачайте PDF и подпишите с заказчиком.' },
      ],
    },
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
    path: '/raspiska/',
    kind: 'tool',
    ogType: 'website',
    priority: '0.8',
    changefreq: 'weekly',
    lastmod: LAST_MOD,
    rssCategory: 'Инструменты',
    title: 'Расписка о получении денежных средств — PDF онлайн | ДокСам',
    description:
      'Составьте расписку о получении денег: стороны, сумма прописью, назначение платежа, дата и город. Мгновенный PDF без регистрации.',
    breadcrumbs: [
      { name: 'Главная', path: '/' },
      { name: 'Расписка', path: '/raspiska/' },
    ],
    howTo: {
      name: 'Как составить расписку о получении денег в PDF',
      steps: [
        { name: 'Укажите город, дату и данные сторон', text: 'Заполните ФИО и данные получателя и плательщика.' },
        { name: 'Введите сумму и назначение платежа', text: 'Сумма прописью подставится автоматически без ошибок.' },
        { name: 'Скачайте PDF для подписи', text: 'Распечатайте расписку и подпишите при передаче денежных средств.' },
      ],
    },
    faq: [
      {
        question: 'Когда нужна расписка, а не счёт?',
        answer:
          'Расписка подтверждает, что деньги уже получены. Счёт — просьба оплатить. Для наличных расчётов расписка особенно полезна.',
      },
    ],
  },
  qr: {
    path: '/qr-kod-po-rekvizitam/',
    kind: 'tool',
    ogType: 'website',
    priority: '0.9',
    changefreq: 'weekly',
    lastmod: '2026-12-29',
    rssCategory: 'Инструменты',
    title: 'QR-код для оплаты по реквизитам онлайн (ГОСТ ST00012) — скачать PNG и PDF | ДокСам',
    description:
      'Бесплатный генератор платёжного QR-кода по реквизитам по ГОСТ Р 56042-2014 (ST00012). Скачайте PNG или квитанцию в PDF, проверьте ИНН, БИК и счёт — без регистрации, прямо в браузере.',
    breadcrumbs: [
      { name: 'Главная', path: '/' },
      { name: 'QR-код по реквизитам', path: '/qr-kod-po-rekvizitam/' },
    ],
    howTo: {
      name: 'Как создать QR-код для оплаты по реквизитам (ГОСТ ST00012)',
      steps: [
        { name: 'Введите банковские реквизиты', text: 'Укажите получателя, расчётный счёт, банк, БИК и корр. счёт — форма проверит контрольные ключи.' },
        { name: 'Добавьте ИНН, назначение и сумму', text: 'КПП и сумма необязательны: если сумму не указать, плательщик введёт её сам в приложении банка.' },
        { name: 'Скачайте PNG или PDF-квитанцию', text: 'Сохраните картинку QR, скачайте PDF с реквизитами или сразу распечатайте.' },
      ],
    },
    faq: [
      {
        question: 'В каких банках работает этот QR-код?',
        answer:
          'Код формируется по стандарту ГОСТ Р 56042-2014 (ST00012), который поддерживают Сбер, Т-Банк, Альфа-Банк, ВТБ, Райффайзенбанк и большинство банков РФ.',
      },
      {
        question: 'Обязательно ли указывать сумму платежа?',
        answer:
          'Нет. Если оставить поле суммы пустым, параметр Sum не добавляется в код, и плательщик вводит нужную сумму вручную после сканирования.',
      },
    ],
  },
  npd: {
    path: '/kalkulyator-npd/',
    kind: 'tool',
    ogType: 'website',
    priority: '0.9',
    changefreq: 'weekly',
    lastmod: LAST_MOD,
    rssCategory: 'Инструменты',
    title: 'Калькулятор налога самозанятого (НПД) 4% и 6% с вычетом — онлайн | ДокСам',
    description:
      'Онлайн-калькулятор НПД: налог самозанятого 4% или 6%, налоговый вычет 10 000 ₽, сумма на руки и обратный расчёт — сколько выставить в счёте. Бесплатно, без регистрации.',
    breadcrumbs: [
      { name: 'Главная', path: '/' },
      { name: 'Калькулятор НПД', path: '/kalkulyator-npd/' },
    ],
    howTo: {
      name: 'Как рассчитать налог самозанятого (НПД) с вычетом 10 000 ₽',
      steps: [
        { name: 'Выберите режим расчёта', text: 'Прямой расчёт считает налог с суммы дохода; обратный — сколько выставить в счёте под нужную сумму «на руки».' },
        { name: 'Выберите тип заказчика (4% или 6%)', text: 'Для физлиц применяется ставка 4%, для ООО и ИП — 6%.' },
        { name: 'Учтите остаток вычета 10 000 ₽', text: 'Калькулятор покажет сумму налога, остаток бонуса и позволит в 1 клик перейти в генератор счёта с готовой суммой.' },
      ],
    },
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
  spravochnik: {
    path: '/spravochnik/',
    kind: 'collection',
    ogType: 'website',
    priority: '0.85',
    changefreq: 'weekly',
    lastmod: LAST_MOD,
    rssCategory: 'Справочник',
    title: 'Справочник самозанятого: образцы счёта, акта, договора и инструкции по НПД | ДокСам',
    description:
      'Все бесплатные инструменты ДокСам, образцы счёта, акта и договора ГПХ для самозанятых (422-ФЗ), разбор налогов 4%/6%, вычета 10 000 ₽ и лимита 2,4 млн ₽.',
    breadcrumbs: [
      { name: 'Главная', path: '/' },
      { name: 'Справочник', path: '/spravochnik/' },
    ],
  },
  privacy: {
    path: '/privacy/',
    kind: 'webpage',
    ogType: 'website',
    priority: '0.3',
    changefreq: 'monthly',
    lastmod: LAST_MOD,
    title: 'Конфиденциальность — данные остаются в браузере | ДокСам',
    description:
      'ДокСам не отправляет реквизиты на сервер: всё хранится только в localStorage вашего браузера. Без рекламных трекеров и без регистрации; посещения считаются анонимно и без cookies.',
    breadcrumbs: [
      { name: 'Главная', path: '/' },
      { name: 'Конфиденциальность', path: '/privacy/' },
    ],
  },
}

export function guideSeo(guide: Guide): PageSeo {
  return {
    path: `/${guide.slug}/`,
    kind: 'guide',
    ogType: 'article',
    priority: '0.8',
    changefreq: 'monthly',
    lastmod: guide.updatedAt || LAST_MOD,
    rssCategory: 'Образцы и гайды',
    title: guide.title,
    description: guide.description,
    breadcrumbs: [
      { name: 'Главная', path: '/' },
      { name: 'Справочник', path: '/spravochnik/' },
      { name: guide.short, path: `/${guide.slug}/` },
    ],
    howTo: guide.howToSteps
      ? {
          name: guide.h1,
          steps: guide.howToSteps,
        }
      : undefined,
    faq: guide.faq,
  }
}

/** Единый реестр всех публичных страниц сайта (для prerender, sitemap.xml и rss.xml). */
export function getAllSeoPages(): PageSeo[] {
  return [
    pages.home,
    pages.schet,
    pages.akt,
    pages.dogovor,
    pages.raspiska,
    pages.qr,
    pages.npd,
    pages.spravochnik,
    ...guides.map(guideSeo),
    pages.privacy,
  ]
}

const organizationNode = {
  '@type': 'Organization',
  '@id': `${SITE_URL}/#organization`,
  name: SITE_NAME,
  url: `${SITE_URL}/`,
  logo: {
    '@type': 'ImageObject',
    url: `${SITE_URL}/favicon-120.png`,
    width: 120,
    height: 120,
  },
  image: `${SITE_URL}/og-cover.png`,
}

/** Строит массив объектов Schema.org JSON-LD для конкретной страницы. */
export function buildJsonLd(page: PageSeo): Array<Record<string, unknown>> {
  const url = absoluteUrl(page.path)
  const schemas: Array<Record<string, unknown>> = []

  if (page.kind === 'home') {
    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      name: SITE_NAME,
      url: `${SITE_URL}/`,
      inLanguage: 'ru',
      description: page.description,
      publisher: { '@id': `${SITE_URL}/#organization` },
    })
    schemas.push({
      '@context': 'https://schema.org',
      ...organizationNode,
    })
  }

  if (page.kind === 'tool') {
    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: page.title.replace(/\s*\|\s*ДокСам$/, ''),
      url,
      description: page.description,
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Any',
      inLanguage: 'ru',
      isAccessibleForFree: true,
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'RUB',
      },
      publisher: organizationNode,
    })
  }

  if (page.kind === 'guide') {
    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: page.title.replace(/\s*\|\s*ДокСам$/, ''),
      description: page.description,
      inLanguage: 'ru',
      datePublished: page.lastmod ?? LAST_MOD,
      dateModified: page.lastmod ?? LAST_MOD,
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': url,
      },
      image: `${SITE_URL}/og-cover.png`,
      author: organizationNode,
      publisher: organizationNode,
    })
  }

  if (page.kind === 'collection') {
    const items = [
      pages.schet,
      pages.akt,
      pages.dogovor,
      pages.npd,
      pages.raspiska,
      ...guides.map(guideSeo),
    ]
    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: page.title.replace(/\s*\|\s*ДокСам$/, ''),
      description: page.description,
      url,
      inLanguage: 'ru',
      mainEntity: {
        '@type': 'ItemList',
        itemListElement: items.map((item, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: item.title.replace(/\s*\|\s*ДокСам$/, ''),
          url: absoluteUrl(item.path),
        })),
      },
    })
  }

  if (page.kind === 'webpage') {
    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: page.title.replace(/\s*\|\s*ДокСам$/, ''),
      description: page.description,
      url,
      inLanguage: 'ru',
    })
  }

  if (page.howTo) {
    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'HowTo',
      name: page.howTo.name,
      inLanguage: 'ru',
      step: page.howTo.steps.map((step, idx) => ({
        '@type': 'HowToStep',
        position: idx + 1,
        name: step.name,
        text: step.text,
      })),
    })
  }

  if (page.faq?.length) {
    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      url,
      mainEntity: page.faq.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.answer,
        },
      })),
    })
  }

  if (page.breadcrumbs?.length) {
    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: page.breadcrumbs.map((crumb, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: crumb.name,
        item: absoluteUrl(crumb.path),
      })),
    })
  }

  const dateModified = page.lastmod ?? LAST_MOD
  for (const schema of schemas) {
    if (schema.dateModified === undefined) schema.dateModified = dateModified
  }

  return schemas
}

function setMeta(selector: string, attr: 'name' | 'property', key: string, content: string): void {
  let node = document.head.querySelector<HTMLMetaElement>(selector)
  if (!node) {
    node = document.createElement('meta')
    node.setAttribute(attr, key)
    document.head.appendChild(node)
  }
  node.setAttribute('content', content)
}

/** Применяет SEO-метатеги и JSON-LD на клиенте при SPA-переходах. */
export function applySeo(page: PageSeo): void {
  if (typeof document === 'undefined') return
  const url = absoluteUrl(page.path)
  document.title = page.title
  setMeta('meta[name="description"]', 'name', 'description', page.description)
  setMeta('meta[property="og:type"]', 'property', 'og:type', page.ogType ?? 'website')
  setMeta('meta[property="og:title"]', 'property', 'og:title', page.title)
  setMeta('meta[property="og:description"]', 'property', 'og:description', page.description)
  setMeta('meta[property="og:url"]', 'property', 'og:url', url)
  setMeta('meta[name="twitter:title"]', 'name', 'twitter:title', page.title)
  setMeta('meta[name="twitter:description"]', 'name', 'twitter:description', page.description)

  let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!canonical) {
    canonical = document.createElement('link')
    canonical.rel = 'canonical'
    document.head.appendChild(canonical)
  }
  canonical.href = url

  document.querySelectorAll('script[data-doksam-ld]').forEach((node) => node.remove())
  for (const schema of buildJsonLd(page)) {
    const script = document.createElement('script')
    script.type = 'application/ld+json'
    script.dataset.doksamLd = 'true'
    script.textContent = JSON.stringify(schema)
    document.head.appendChild(script)
  }
}
