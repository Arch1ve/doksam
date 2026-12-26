import { roundMoney } from './money'

/** Тип заказчика определяет ставку НПД. */
export type NpdClient = 'individual' | 'business'

/** Режим расчёта: налог с суммы счёта или сумма счёта под желаемую сумму «на руки». */
export type NpdMode = 'forward' | 'reverse'

export interface NpdInput {
  /** Сумма счёта (forward) или желаемая сумма на руки (reverse), ₽. */
  amount: number
  client: NpdClient
  /** Применять ли налоговый вычет (бонус) 10 000 ₽. */
  useBonus: boolean
  /** Остаток налогового вычета, ₽ (0…10 000). */
  bonusRemaining: number
}

export interface NpdResult {
  /** Сумма, которую нужно выставить в счёте, ₽. */
  gross: number
  /** Налог НПД к уплате, ₽. */
  tax: number
  /** Сколько вычета израсходовано, ₽. */
  bonusUsed: number
  /** Остаток вычета после этого дохода, ₽. */
  bonusLeft: number
  /** Сумма на руки после налога, ₽. */
  net: number
  /** Базовая ставка без вычета: 0.04 или 0.06. */
  baseRate: number
  /** Ставка с учётом вычета: 0.03 или 0.04. */
  reducedRate: number
  /** Эффективная ставка: налог / сумма счёта. */
  effectiveRate: number
}

export const NPD_BONUS_TOTAL = 10000

export const NPD_RATES: Record<NpdClient, { base: number; reduced: number; discount: number }> = {
  individual: { base: 0.04, reduced: 0.03, discount: 0.01 },
  business: { base: 0.06, reduced: 0.04, discount: 0.02 },
}

function clean(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 0
}

export function clampBonus(value: number): number {
  return Math.min(NPD_BONUS_TOTAL, roundMoney(clean(value)))
}

/**
 * Налог с суммы дохода.
 * Вычет уменьшает налог на 1% дохода от физлиц и на 2% дохода от юрлиц/ИП,
 * но не больше остатка вычета.
 */
export function calcNpdFromGross(input: NpdInput): NpdResult {
  const gross = roundMoney(clean(input.amount))
  const rates = NPD_RATES[input.client]
  const bonus = input.useBonus ? clampBonus(input.bonusRemaining) : 0
  const baseTax = roundMoney(gross * rates.base)
  const maxDiscount = roundMoney(gross * rates.discount)
  const bonusUsed = roundMoney(Math.min(bonus, maxDiscount))
  const tax = roundMoney(baseTax - bonusUsed)
  return {
    gross,
    tax,
    bonusUsed,
    bonusLeft: roundMoney(bonus - bonusUsed),
    net: roundMoney(gross - tax),
    baseRate: rates.base,
    reducedRate: rates.reduced,
    effectiveRate: gross > 0 ? tax / gross : rates.base,
  }
}

/**
 * Обратный расчёт: какую сумму выставить, чтобы после налога получить ровно target на руки.
 * Если вычет покрывает всё снижение ставки: gross = net / (1 − reducedRate).
 * Если вычет закончится внутри этого дохода: gross = (net − остаток вычета) / (1 − baseRate).
 * Из-за округления до копеек результат подгоняется так, чтобы «на руки» совпало с целью.
 */
export function calcNpdGrossUp(input: NpdInput): NpdResult {
  const target = roundMoney(clean(input.amount))
  const rates = NPD_RATES[input.client]
  const bonus = input.useBonus ? clampBonus(input.bonusRemaining) : 0
  if (target === 0) return calcNpdFromGross({ ...input, amount: 0 })

  const fullReduced = roundMoney(target / (1 - rates.reduced))
  const reducedDiscount = roundMoney(fullReduced * rates.discount)
  let gross: number
  if (bonus > 0 && reducedDiscount <= bonus) {
    gross = fullReduced
  } else {
    gross = roundMoney((target - bonus) / (1 - rates.base))
  }

  const forward = (amount: number) => calcNpdFromGross({ ...input, amount })
  let result = forward(gross)
  // Подгонка на копейки: ищем ближайшую сумму счёта, при которой на руки ровно target.
  for (let step = 1; step <= 5 && result.net !== target; step += 1) {
    const up = forward(roundMoney(gross + step / 100))
    if (up.net === target) {
      result = up
      break
    }
    const down = forward(roundMoney(gross - step / 100))
    if (down.net === target) {
      result = down
      break
    }
  }
  if (result.net !== target) {
    // Не нашли точного совпадения — берём вариант, где на руки не меньше цели.
    let candidate = result
    for (let step = 1; step <= 5 && candidate.net < target; step += 1) {
      candidate = forward(roundMoney(gross + step / 100))
    }
    result = candidate
  }
  return result
}

export function calcNpd(mode: NpdMode, input: NpdInput): NpdResult {
  return mode === 'reverse' ? calcNpdGrossUp(input) : calcNpdFromGross(input)
}

/** Ссылка на генератор счёта с подставленной суммой и, при наличии, услугой. */
export function invoiceLink(amount: number, service?: string): string {
  const params = new URLSearchParams()
  if (amount > 0) params.set('summa', String(roundMoney(amount)))
  if (service?.trim()) params.set('usluga', service.trim())
  const query = params.toString()
  return query ? '/schet/?' + query : '/schet/'
}
