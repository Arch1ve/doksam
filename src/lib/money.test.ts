import { describe, expect, it } from 'vitest'
import { itemsTotal, lineTotal, toKopecks } from './money'

describe('line-item totals', () => {
  it('multiplies quantity by price and rounds to kopecks', () => {
    expect(lineTotal({ quantity: 2, price: 1500.5 })).toBe(3001)
    expect(lineTotal({ quantity: 1.5, price: 10.1 })).toBe(15.15)
  })

  it('sums several positions', () => {
    expect(
      itemsTotal([
        { quantity: 2, price: 100 },
        { quantity: 3, price: 50.5 },
        { quantity: 1, price: 0.1 },
      ]),
    ).toBe(351.6)
  })

  it('converts rubles to kopecks for payment QR', () => {
    expect(toKopecks(1500)).toBe(150000)
    expect(toKopecks(1500.5)).toBe(150050)
    expect(toKopecks(0)).toBe(0)
  })

  it('clamps negative quantity and price to zero', () => {
    expect(lineTotal({ quantity: -2, price: 1000 })).toBe(0)
    expect(lineTotal({ quantity: 2, price: -500 })).toBe(0)
    expect(itemsTotal([{ quantity: -1, price: 100 }, { quantity: 2, price: 300 }])).toBe(600)
  })
})
