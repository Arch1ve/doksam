import { parseMoneyInput, roundMoney } from './money'

export interface Prefill {
  /** Сумма для первой позиции, ₽. */
  amount?: number
  /** Наименование услуги для первой позиции. */
  service?: string
  /** Предмет договора. */
  subject?: string
}

function currentParams(): URLSearchParams {
  if (typeof window === 'undefined') return new URLSearchParams()
  return new URLSearchParams(window.location.search)
}

function cleanText(value: string | null): string | undefined {
  const text = (value ?? '').replace(/\s+/g, ' ').trim().slice(0, 300)
  return text || undefined
}

/** Читает подсказки из адреса: ?summa=15000&usluga=...&predmet=... */
export function readPrefill(params: URLSearchParams = currentParams()): Prefill {
  const result: Prefill = {}
  const rawAmount = params.get('summa') ?? params.get('amount')
  if (rawAmount) {
    const amount = roundMoney(parseMoneyInput(rawAmount))
    if (amount > 0 && amount < 1e12) result.amount = amount
  }
  const service = cleanText(params.get('usluga'))
  if (service) result.service = service
  const subject = cleanText(params.get('predmet'))
  if (subject) result.subject = subject
  return result
}

export function hasPrefill(prefill: Prefill): boolean {
  return prefill.amount !== undefined || prefill.service !== undefined || prefill.subject !== undefined
}

/** Убирает параметры подсказки из адресной строки, чтобы обновление страницы не применяло их повторно. */
export function clearPrefillParams(): void {
  if (typeof window === 'undefined' || !window.location.search) return
  const params = new URLSearchParams(window.location.search)
  let changed = false
  for (const key of ['summa', 'amount', 'usluga', 'predmet']) {
    if (params.has(key)) {
      params.delete(key)
      changed = true
    }
  }
  if (!changed) return
  const query = params.toString()
  window.history.replaceState(window.history.state, '', window.location.pathname + (query ? '?' + query : '') + window.location.hash)
}
