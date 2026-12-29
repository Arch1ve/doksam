import { describe, expect, it } from 'vitest'
import { collapseLineItem, lineTotal } from './money'
import { actForInvoice, actFromInvoice, hasInvoiceContent, isProfileReady, paymentSummaryLine, resolvePaymentMethod, withSavedProfile } from './profile'
import { sampleInvoice } from './sample'
import { emptyCounterparty, emptyItem, emptySeller } from './types'

describe('saved profile', () => {
  const profile = sampleInvoice('СЧ-0001').seller

  it('fills an empty draft with saved details', () => {
    expect(withSavedProfile(emptySeller(), profile)).toEqual(profile)
  })

  it('refreshes a stale draft of the same owner', () => {
    const stale = { ...emptySeller(), name: profile.name, bankName: 'Старый банк' }
    const next = withSavedProfile(stale, profile)
    expect(next.bankName).toBe(profile.bankName)
    expect(next.account).toBe(profile.account)
  })

  it('does not overwrite a different owner in a draft', () => {
    const other = { ...emptySeller(), name: 'Другой человек' }
    expect(withSavedProfile(other, profile)).toEqual(other)
  })

  it('keeps the draft when nothing is saved', () => {
    expect(withSavedProfile(profile, emptySeller())).toEqual(profile)
  })

  it('knows when details are ready to collapse', () => {
    expect(isProfileReady(emptySeller())).toBe(false)
    expect(isProfileReady({ ...emptySeller(), name: 'Имя' })).toBe(true)
    expect(isProfileReady({ ...emptySeller(), name: 'Имя' }, true)).toBe(false)
    expect(isProfileReady({ ...emptySeller(), name: 'Имя', phone: '+7 900 123-45-67', paymentMethod: 'phone' }, true)).toBe(true)
    expect(isProfileReady({ ...emptySeller(), name: 'Имя', paymentMethod: 'cash' }, true)).toBe(true)
    expect(isProfileReady(profile, true)).toBe(true)
  })

  it('migrates legacy saved profiles with bank details to bank and defaults others to phone', () => {
    expect(resolvePaymentMethod({})).toBe('phone')
    expect(resolvePaymentMethod({ account: '40817810700000000001', bik: '044525225' })).toBe('bank')
    expect(resolvePaymentMethod({ account: '40817810700000000001', bik: '044525225', paymentMethod: 'phone' })).toBe('phone')
    expect(resolvePaymentMethod({ paymentMethod: 'cash' })).toBe('cash')
    const legacyDraft = { ...emptySeller(), name: 'Иван', account: '40817810700000000001', bik: '044525225', paymentMethod: undefined }
    expect(withSavedProfile(legacyDraft, emptySeller()).paymentMethod).toBe('bank')
  })

  it('formats payment summary line for phone and cash', () => {
    expect(paymentSummaryLine({ ...emptySeller(), paymentMethod: 'phone', phone: '+7 900 111-22-33', bankName: 'Т-Банк' }))
      .toBe('Оплата переводом по номеру телефона (СБП): +7\u00a0900\u00a0111-22-33, Т-Банк')
    expect(paymentSummaryLine({ ...emptySeller(), paymentMethod: 'phone', phone: '+7 900 111-22-33', bankName: '' }))
      .toBe('Оплата переводом по номеру телефона (СБП): +7\u00a0900\u00a0111-22-33')
    expect(paymentSummaryLine({ ...emptySeller(), paymentMethod: 'cash' })).toBe('Оплата наличными')
    expect(paymentSummaryLine({ ...emptySeller(), paymentMethod: 'bank' })).toBeNull()
  })
})

describe('collapseLineItem', () => {
  it('returns to simple mode and keeps the line total', () => {
    const item = { id: '1', name: 'Правки', unit: 'час', quantity: 3, price: 1500.5 }
    const simple = collapseLineItem(item)
    expect(simple).toEqual({ id: '1', name: 'Правки', unit: 'усл.', quantity: 1, price: 4501.5 })
    expect(lineTotal(simple)).toBe(lineTotal(item))
  })
})

describe('invoice + act bundle', () => {
  it('copies parties, items and date and references the invoice', () => {
    const invoice = { ...sampleInvoice('СЧ-0007'), date: '2026-12-27' }
    const act = actFromInvoice(invoice, 'АКТ-0003')
    expect(act.number).toBe('АКТ-0003')
    expect(act.date).toBe('2026-12-27')
    expect(act.contractor).toEqual(invoice.seller)
    expect(act.client).toEqual(invoice.buyer)
    expect(act.items.map((i) => [i.name, i.quantity, i.price])).toEqual(invoice.items.map((i) => [i.name, i.quantity, i.price]))
    expect(act.notes).toBe('По счёту № СЧ-0007 от 27.12.2026')
  })

  it('reuses the number of an act already made for the same invoice', () => {
    const invoice = sampleInvoice('СЧ-0007')
    const first = actForInvoice(invoice, null, 'АКТ-0001')
    expect(actForInvoice(invoice, first, 'АКТ-0002').number).toBe('АКТ-0001')
    expect(actForInvoice({ ...invoice, number: 'СЧ-0008' }, first, 'АКТ-0002').number).toBe('АКТ-0002')
  })

  it('detects whether the last invoice has content', () => {
    const invoice = sampleInvoice('СЧ-0001')
    expect(hasInvoiceContent(null)).toBe(false)
    expect(hasInvoiceContent(invoice)).toBe(true)
    expect(hasInvoiceContent({ ...invoice, buyer: emptyCounterparty(), items: [emptyItem()] })).toBe(false)
  })
})
