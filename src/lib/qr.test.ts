import { describe, expect, it } from 'vitest'
import { buildSt00012Payload } from './qr'

describe('GOST ST00012 QR payload', () => {
  it('formats required fields and puts the sum in kopecks', () => {
    const payload = buildSt00012Payload({
      name: 'Иванов Иван Иванович',
      personalAcc: '40817810000000000001',
      bankName: 'ПАО Сбербанк',
      bic: '044525225',
      correspAcc: '30101810400000000225',
      payeeInn: '500100732259',
      amount: 1500.5,
    })

    expect(payload).toBe(
      'ST00012|Name=Иванов Иван Иванович|PersonalAcc=40817810000000000001|BankName=ПАО Сбербанк|BIC=044525225|CorrespAcc=30101810400000000225|PayeeINN=500100732259|Sum=150050',
    )
  })

  it('strips separators from field values', () => {
    const payload = buildSt00012Payload({
      name: 'ООО | Ромашка',
      personalAcc: '40817 810 0000 0000 0001',
      bankName: 'Банк',
      bic: '044525225',
      correspAcc: '30101810400000000225',
      payeeInn: '7707083893',
      amount: 10,
    })
    expect(payload.includes('ООО | Ромашка')).toBe(false)
    expect(payload).toContain('Name=ООО Ромашка')
    expect(payload).toContain('PersonalAcc=40817810000000000001')
    expect(payload).toContain('Sum=1000')
  })

  it('supports optional KPP and omitting amount when empty', () => {
    const payload = buildSt00012Payload({
      name: 'ООО Ромашка',
      personalAcc: '40702810000000000001',
      bankName: 'ПАО Сбербанк',
      bic: '044525225',
      correspAcc: '30101810400000000225',
      payeeInn: '7707083893',
      kpp: '770701001',
      purpose: 'Оплата услуг',
    })
    expect(payload).toContain('PayeeINN=7707083893|KPP=770701001|Purpose=Оплата услуг')
    expect(payload).not.toContain('Sum=')
  })
})
