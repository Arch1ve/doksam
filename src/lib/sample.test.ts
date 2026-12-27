import { describe, expect, it } from 'vitest'
import { invoiceToAct, sampleInvoice } from './sample'

describe('invoiceToAct', () => {
  it('transfers seller, buyer, items, notes and uses seller address for city', () => {
    const inv = sampleInvoice('СЧ-0042')
    inv.seller.address = 'г. Казань'
    const act = invoiceToAct(inv, 'АКТ-0042')
    expect(act.number).toBe('АКТ-0042')
    expect(act.city).toBe('г. Казань')
    expect(act.contractor.name).toBe(inv.seller.name)
    expect(act.client.name).toBe(inv.buyer.name)
    expect(act.items).toHaveLength(inv.items.length)
    expect(act.notes).toBe(inv.notes)
  })

  it('leaves city empty if seller address is empty', () => {
    const inv = sampleInvoice('СЧ-0043')
    inv.seller.address = ''
    const act = invoiceToAct(inv, 'АКТ-0043')
    expect(act.city).toBe('')
  })
})
