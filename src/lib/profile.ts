import { digitsOnly } from './validators'
import type { ActData, InvoiceData, SellerProfile } from './types'
import { emptySeller } from './types'
import { formatDateRu } from './dates'
import { invoiceToAct } from './sample'

const textKeys = ['name', 'inn', 'bankName', 'bik', 'account', 'corrAccount', 'address', 'phone', 'email'] as const

/** Подставляет сохранённые «мои реквизиты» в черновик документа. */
export function withSavedProfile(current: SellerProfile, profile: SellerProfile): SellerProfile {
  const base = { ...emptySeller(), ...current }
  if (!profile.name.trim()) return base
  const sameOwner = !base.name.trim() || base.name.trim() === profile.name.trim()
  if (!sameOwner) return base
  const next = { ...base, status: profile.status }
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
  return needBank ? hasBankDetails(seller) : true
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

/** Акт по счёту: те же стороны и услуги, в примечании — ссылка на счёт. */
export function actFromInvoice(invoice: InvoiceData, number: string): ActData {
  const act = invoiceToAct(invoice, number)
  return {
    ...act,
    contractor: { ...invoice.seller },
    client: { ...invoice.buyer },
    notes: invoice.number.trim() ? `По счёту № ${invoice.number.trim()} от ${formatDateRu(invoice.date)}` : '',
  }
}
