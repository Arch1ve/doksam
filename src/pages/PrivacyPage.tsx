import { useState } from 'react'
import { Breadcrumbs } from '../components/Breadcrumbs'
import { usePageSeo } from '../hooks/usePageSeo'
import { clearAllData } from '../lib/storage'
import { pages } from '../seo'

export function PrivacyPage() {
  usePageSeo(pages.privacy)
  const [cleared, setCleared] = useState(false)

  return (
    <>
      <Breadcrumbs items={[{ label: 'Главная', to: '/' }, { label: 'Конфиденциальность' }]} />
      <section className="page-hero">
        <span className="eyebrow">Приватность по умолчанию</span>
        <h1>Данные не покидают браузер</h1>
        <p className="lead">
          ДокСам работает целиком на вашем устройстве. Реквизиты, суммы, заказчики и PDF-файлы не передаются на
          сервер.
        </p>
      </section>

      <article className="panel prose-card">
        <div className="prose-inner">
          <h2>Что хранится локально</h2>
          <p>
            Чтобы не вводить реквизиты каждый раз, браузер сохраняет их в <code>localStorage</code>: профиль
            исполнителя, сохранённых контрагентов, черновики документов и счётчики номеров. Эти данные доступны
            только на этом устройстве и в этом браузере.
          </p>
          <h2>Аналитика без cookies</h2>
          <p>
            Для понимания, какие инструменты полезны, на сайте подключена лёгкая анонимная статистика посещений
            GoatCounter без cookies, без рекламных трекеров и без сбора содержимого ваших документов.
          </p>
          <h2>Очистить сохранённые данные</h2>
          <p>Если вы работали с чужого компьютера или хотите начать с чистого листа, удалите локальные данные.</p>
          <div className="hero-actions">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                clearAllData()
                setCleared(true)
              }}
            >
              Очистить данные в этом браузере
            </button>
            {cleared ? <span className="status-pill status-pill-ok">Локальные данные удалены</span> : null}
          </div>
        </div>
      </article>
    </>
  )
}
