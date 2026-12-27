import type { LineItem } from './types'

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

export function lineTotal(item: Pick<LineItem, 'quantity' | 'price'>): number {
  const quantity = Number.isFinite(item.quantity) && item.quantity > 0 ? item.quantity : 0
  const price = Number.isFinite(item.price) && item.price > 0 ? item.price : 0
  return roundMoney(quantity * price)
}

/** Возвращает позицию в простой вид: количество 1, а сумма строки становится ценой. */
export function collapseLineItem(item: LineItem): LineItem {
  return { ...item, unit: 'усл.', quantity: 1, price: lineTotal(item) }
}

export function itemsTotal(items: Array<Pick<LineItem, 'quantity' | 'price'>>): number {
  return roundMoney(items.reduce((sum, item) => sum + lineTotal(item), 0))
}

export function toKopecks(amount: number): number {
  return Math.round(roundMoney(amount) * 100)
}

export function formatMoney(amount: number): string {
  return new Intl.NumberFormat('ru-RU', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(roundMoney(amount))
}

export function formatMoneyRub(amount: number): string {
  return `${formatMoney(amount)} ₽`
}

export function parseMoneyInput(value: string): number {
  const normalized = value.replace(/\s/g, '').replace(',', '.')
  const parsed = Number(normalized)
  return Number.isFinite(parsed) ? parsed : 0
}
