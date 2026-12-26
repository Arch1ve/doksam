import { useState } from 'react'
import { Faq } from '../components/Faq'
import { usePageSeo } from '../hooks/usePageSeo'
import { clearAllData } from '../lib/storage'
import { pages } from '../seo'

export function PrivacyPage() {
  usePageSeo(pages.privacy)
  const [cleared, setCleared] = useState(false)

  return (
    <>
      <section className="hero">
        <h1>Конфиденциальность</h1>
        <p className="lead">
          ДокМастер — полностью клиентское приложение. Реквизиты, контрагенты, черновики и номера документов
          хранятся только в localStorage вашего браузера.
        </p>
      </section>
      <section className="panel prose" style={{ marginTop: 20 }}>
        <h2>Что сохраняется локально</h2>
        <p>
          «Мои реквизиты», список контрагентов, последний счёт, черновики форм и счётчики номеров. Эти данные
          нужны, чтобы не вводить одно и то же каждый раз. Они не отправляются на сервер ДокМастера, потому что
          такого сервера хранения нет.
        </p>
        <h2>Чего нет в сервисе</h2>
        <p>
          Нет регистрации, нет облачной базы документов, нет рекламных трекеров и нет аналитики посещений.
          PDF и QR-код собираются на вашем устройстве. Шрифты и скрипты загружаются как обычные файлы сайта.
        </p>
        <h2>Как удалить данные</h2>
        <p>
          Кнопка ниже стирает все ключи ДокМастера в этом браузере. После очистки реквизиты и черновики нужно
          будет ввести заново. Очистка не затрагивает другие сайты.
        </p>
        <button
          type="button"
          className="btn"
          onClick={() => {
            clearAllData()
            setCleared(true)
          }}
        >
          Очистить данные
        </button>
        {cleared ? <p>Локальные данные ДокМастера удалены.</p> : null}
      </section>
      <Faq page={pages.privacy} />
    </>
  )
}
