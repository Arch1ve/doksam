import { digitsOnly } from './validators'
import type { ActData, InvoiceData, PaymentMethod, SellerProfile } from './types'
import { emptySeller } from './types'
import { formatDateRu } from './dates'
import { invoiceToAct } from './sample'

const textKeys = ['name', 'inn', 'bankName', 'bik', 'account', 'corrAccount', 'address', 'phone', 'email'] as const

export function resolvePaymentMethod(seller: Partial<SellerProfile>): PaymentMethod {
  if (seller.paymentMethod === 'phone' || seller.paymentMethod === 'bank' || seller.paymentMethod === 'cash') {
    return seller.paymentMethod
  }
  if (seller.account?.trim() && seller.bik?.trim()) {
    return 'bank'
  }
  return 'phone'
}

// Keep the whole phone number on one line in both the preview and the PDF.
export function nonBreakingPhone(phone: string): string {
  return phone.trim().replace(/\s+/g, '\u00a0')
}

export function paymentSummaryLine(seller: SellerProfile): string | null {
  const method = resolvePaymentMethod(seller)
  if (method === 'cash') return 'Оплата наличными'
  if (method === 'phone') {
    const details = [nonBreakingPhone(seller.phone), seller.bankName.trim()].filter(Boolean).join(', ')
    return details
      ? `Оплата переводом по номеру телефона (СБП): ${details}`
      : 'Оплата переводом по номеру телефона (СБП)'
  }
  return null
}

/** Подставляет сохранённые «мои реквизиты» в черновик документа. */
export function withSavedProfile(current: SellerProfile, profile: SellerProfile): SellerProfile {
  const base: SellerProfile = { ...emptySeller(), ...current, paymentMethod: resolvePaymentMethod(current) }
  if (!profile.name.trim()) return base
  const sameOwner = !base.name.trim() || base.name.trim() === profile.name.trim()
  if (!sameOwner) return base
  const next: SellerProfile = {
    ...base,
    status: profile.status,
    paymentMethod: profile.paymentMethod ?? base.paymentMethod,
  }
  for (const key of textKeys) {
    if (profile[key]?.trim()) next[key] = profile[key]
  }
  return next
}

export function hasBankDetails(seller: SellerProfile): boolean {
  return Boolean(
    seller.bankName.trim() &&
      digitsOnly(seller.bik).length === 9 &&
      digitsOnly(seller.account).length === 20 &&
      digitsOnly(seller.corrAccount).length === 20,
  )
}

export function isProfileReady(seller: SellerProfile, needBank = false): boolean {
  if (!seller.name.trim()) return false
  if (!needBank) return true
  const method = resolvePaymentMethod(seller)
  if (method === 'cash') return true
  if (method === 'phone') return Boolean(seller.phone.trim())
  return hasBankDetails(seller)
}

export function hasInvoiceContent(invoice: InvoiceData | null): invoice is InvoiceData {
  if (!invoice) return false
  return Boolean(invoice.buyer.name.trim() || invoice.items.some((item) => item.name.trim() || item.price > 0))
}

/** Если акт по этому счёту уже создан, сохраняем его номер. */
export function actForInvoice(invoice: InvoiceData, existing: ActData | null, nextNumber: string): ActData {
  const fresh = actFromInvoice(invoice, nextNumber)
  if (existing && fresh.notes && existing.notes === fresh.notes && existing.client.name === invoice.buyer.name) {
    return { ...fresh, number: existing.number }
  }
  return fresh
}

export function actFromInvoice(invoice: InvoiceData, number: string): ActData {
  const act = invoiceToAct(invoice, number)
  return {
    ...act,
    contractor: { ...invoice.seller },
    client: { ...invoice.buyer },
    notes: invoice.number.trim() ? `По счёту № ${invoice.number.trim()} от ${formatDateRu(invoice.date)}` : '',
  }
}
