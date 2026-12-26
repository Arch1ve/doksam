import { describe, expect, it } from 'vitest'
import { calcNpdFromGross, calcNpdGrossUp, clampBonus, invoiceLink } from './npd'

const base = { useBonus: false, bonusRemaining: 10000 }

describe('НПД: налог с суммы', () => {
  it('4% с дохода от физлица без вычета', () => {
    const r = calcNpdFromGross({ ...base, amount: 10000, client: 'individual' })
    expect(r.tax).toBe(400)
    expect(r.net).toBe(9600)
    expect(r.bonusUsed).toBe(0)
  })

  it('6% с дохода от юрлица или ИП без вычета', () => {
    const r = calcNpdFromGross({ ...base, amount: 10000, client: 'business' })
    expect(r.tax).toBe(600)
    expect(r.net).toBe(9400)
  })

  it('3% для физлица, когда вычет 10 000 ₽ покрывает снижение', () => {
    const r = calcNpdFromGross({ amount: 50000, client: 'individual', useBonus: true, bonusRemaining: 10000 })
    expect(r.tax).toBe(1500)
    expect(r.bonusUsed).toBe(500)
    expect(r.bonusLeft).toBe(9500)
    expect(r.net).toBe(48500)
  })

  it('4% для юрлица, когда вычет 10 000 ₽ покрывает снижение', () => {
    const r = calcNpdFromGross({ amount: 50000, client: 'business', useBonus: true, bonusRemaining: 10000 })
    expect(r.tax).toBe(2000)
    expect(r.bonusUsed).toBe(1000)
    expect(r.net).toBe(48000)
  })

  it('частичный вычет: скидка ограничена остатком вычета (физлицо)', () => {
    const r = calcNpdFromGross({ amount: 50000, client: 'individual', useBonus: true, bonusRemaining: 200 })
    expect(r.bonusUsed).toBe(200)
    expect(r.tax).toBe(1800)
    expect(r.bonusLeft).toBe(0)
    expect(r.net).toBe(48200)
  })

  it('частичный вычет для юрлица', () => {
    const r = calcNpdFromGross({ amount: 50000, client: 'business', useBonus: true, bonusRemaining: 350 })
    expect(r.bonusUsed).toBe(350)
    expect(r.tax).toBe(2650)
  })

  it('вычет исчерпан — ставка возвращается к базовой', () => {
    const r = calcNpdFromGross({ amount: 10000, client: 'business', useBonus: true, bonusRemaining: 0 })
    expect(r.tax).toBe(600)
    expect(r.bonusUsed).toBe(0)
  })

  it('копейки округляются до двух знаков', () => {
    const r = calcNpdFromGross({ ...base, amount: 1234.56, client: 'individual' })
    expect(r.tax).toBe(49.38)
    expect(r.net).toBe(1185.18)
  })

  it('остаток вычета ограничен диапазоном 0…10 000', () => {
    expect(clampBonus(15000)).toBe(10000)
    expect(clampBonus(-5)).toBe(0)
  })
})

describe('НПД: обратный расчёт суммы счёта', () => {
  it('физлицо 4%: чтобы получить 9 600 ₽, выставить 10 000 ₽', () => {
    const r = calcNpdGrossUp({ ...base, amount: 9600, client: 'individual' })
    expect(r.gross).toBe(10000)
    expect(r.tax).toBe(400)
    expect(r.net).toBe(9600)
  })

  it('юрлицо 6%: чтобы получить 9 400 ₽, выставить 10 000 ₽', () => {
    const r = calcNpdGrossUp({ ...base, amount: 9400, client: 'business' })
    expect(r.gross).toBe(10000)
    expect(r.net).toBe(9400)
  })

  it('с полным вычетом используется сниженная ставка', () => {
    const individual = calcNpdGrossUp({ amount: 9700, client: 'individual', useBonus: true, bonusRemaining: 10000 })
    expect(individual.gross).toBe(10000)
    expect(individual.tax).toBe(300)
    const business = calcNpdGrossUp({ amount: 48000, client: 'business', useBonus: true, bonusRemaining: 10000 })
    expect(business.gross).toBe(50000)
    expect(business.bonusUsed).toBe(1000)
  })

  it('частичный вычет в обратном расчёте', () => {
    const r = calcNpdGrossUp({ amount: 47350, client: 'business', useBonus: true, bonusRemaining: 350 })
    expect(r.gross).toBe(50000)
    expect(r.tax).toBe(2650)
    expect(r.bonusUsed).toBe(350)
    expect(r.net).toBe(47350)
  })

  it('на руки совпадает с целью при некруглых суммах', () => {
    for (const client of ['individual', 'business'] as const) {
      for (const bonusRemaining of [0, 37.5, 10000]) {
        for (const target of [1, 999.99, 12345.67, 77777.77, 1500000]) {
          const r = calcNpdGrossUp({ amount: target, client, useBonus: bonusRemaining > 0, bonusRemaining })
          expect(r.net).toBeGreaterThanOrEqual(target)
          expect(r.net - target).toBeLessThan(0.02)
          expect(Math.round((r.gross - r.tax) * 100) / 100).toBe(r.net)
        }
      }
    }
  })

  it('нулевая цель даёт нулевой счёт', () => {
    const r = calcNpdGrossUp({ ...base, amount: 0, client: 'individual' })
    expect(r.gross).toBe(0)
    expect(r.tax).toBe(0)
  })
})

describe('ссылка на счёт', () => {
  it('передаёт сумму и услугу', () => {
    expect(invoiceLink(10309.28, 'Дизайн логотипа')).toBe(
      '/schet/?summa=10309.28&usluga=%D0%94%D0%B8%D0%B7%D0%B0%D0%B9%D0%BD+%D0%BB%D0%BE%D0%B3%D0%BE%D1%82%D0%B8%D0%BF%D0%B0',
    )
    expect(invoiceLink(0)).toBe('/schet/')
  })
})
