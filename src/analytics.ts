/**
 * Невидимая аналитика действий пользователя.
 *
 * Отправляет только имена событий (kebab-case), никаких значений полей формы
 * и персональных данных. События уходят в GoatCounter как «events»
 * (path = имя события, e=true) и, когда будет подключена Яндекс Метрика,
 * как цели reachGoal.
 *
 * Модуль никогда не бросает исключений: любая ошибка аналитики не должна
 * мешать работе генераторов.
 */

/**
 * Номер счётчика Яндекс Метрики. Пока null — цели в Метрику не отправляются.
 * Чтобы включить: вписать сюда номер счётчика и добавить тег Метрики в index.html.
 */
export const METRIKA_ID: number | null = null

export type DocType = 'schet' | 'akt' | 'dogovor' | 'raspiska'

type GoatVars = { path?: string; title?: string; referrer?: string; event?: boolean }

interface AnalyticsWindow {
  goatcounter?: { count?: (vars?: GoatVars) => void }
  ym?: (id: number, method: string, target: string) => void
  document?: Document
}

interface Pending {
  name: string
  title?: string
}

const queue: Pending[] = []
let listening = false
let pollTimer: ReturnType<typeof setInterval> | null = null
let pollUntil = 0

function win(): AnalyticsWindow | null {
  try {
    return typeof window === 'undefined' ? null : (window as unknown as AnalyticsWindow)
  } catch {
    return null
  }
}

function goatReady(w: AnalyticsWindow): boolean {
  return typeof w.goatcounter?.count === 'function'
}

function sendGoat(w: AnalyticsWindow, item: Pending): void {
  try {
    w.goatcounter?.count?.({ path: item.name, title: item.title ?? item.name, event: true })
  } catch {
    // игнорируем
  }
}

function flush(): void {
  const w = win()
  if (!w || !goatReady(w)) return
  while (queue.length) {
    const item = queue.shift()
    if (item) sendGoat(w, item)
  }
  stopPolling()
}

function stopPolling(): void {
  if (pollTimer !== null) {
    clearInterval(pollTimer)
    pollTimer = null
  }
}

/** Ждём загрузки скрипта GoatCounter: событие load плюс редкий опрос на случай гонки. */
function waitForGoat(w: AnalyticsWindow): void {
  try {
    if (!listening) {
      listening = true
      const script = w.document?.querySelector?.('script[data-goatcounter]')
      script?.addEventListener('load', () => flush(), { once: true })
    }
    if (pollTimer === null && typeof setInterval === 'function') {
      pollUntil = Date.now() + 30000
      pollTimer = setInterval(() => {
        flush()
        if (Date.now() > pollUntil) stopPolling()
      }, 250)
    }
  } catch {
    // игнорируем
  }
}

/**
 * Отправить событие. name — имя в kebab-case, title — необязательная подпись.
 * Никогда не бросает исключений.
 */
export function track(name: string, title?: string): void {
  try {
    if (typeof name !== 'string' || !name) return
    const w = win()
    if (!w) return

    if (goatReady(w)) {
      flush()
      sendGoat(w, { name, title })
    } else {
      queue.push({ name, title })
      waitForGoat(w)
    }

    if (METRIKA_ID !== null && typeof w.ym === 'function') {
      try {
        w.ym(METRIKA_ID, 'reachGoal', name)
      } catch {
        // игнорируем
      }
    }
  } catch {
    // игнорируем
  }
}

/** Только для тестов: очистить очередь. */
export function __resetAnalyticsQueue(): void {
  queue.length = 0
  stopPolling()
  listening = false
}
