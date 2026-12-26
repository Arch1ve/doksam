import type { SellerStatus } from './types'

export function statusLabel(status: SellerStatus): string {
  if (status === 'ip') return 'Индивидуальный предприниматель'
  if (status === 'individual') return 'Физическое лицо'
  return 'Самозанятый, плательщик НПД'
}

export function statusShort(status: SellerStatus): string {
  if (status === 'ip') return 'ИП'
  if (status === 'individual') return 'Физлицо'
  return 'Самозанятый'
}
