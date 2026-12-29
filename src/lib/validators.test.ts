import { describe, expect, it } from 'vitest'
import {
  accountHint,
  bikHint,
  corrAccountHint,
  dateRangeHint,
  emailHint,
  innHint,
  kppHint,
  isValidAccount,
  isValidBik,
  isValidCorrAccount,
  isValidInn,
  phoneHint,
} from './validators'
import { sampleContract, sampleInvoice, sampleReceipt } from './sample'
import { invoiceToAct } from './sample'
import {
  actDownloadWarnings,
  contractDownloadWarnings,
  invoiceDownloadWarnings,
  receiptDownloadWarnings,
} from './documentWarnings'
import { emptyCounterparty, emptyItem, emptySeller } from './types'

const BIK = '044525225'
const ACCOUNT = '40817810700000000001'
const CORR = '30101810400000000225'

describe('INN checksum', () => {
  it('accepts valid 10-digit and 12-digit INN', () => {
    expect(isValidInn('7707083893')).toBe(true)
    expect(isValidInn('500100732259')).toBe(true)
  })

  it('rejects wrong length and broken checksum', () => {
    expect(isValidInn('123')).toBe(false)
    expect(isValidInn('7707083894')).toBe(false)
    expect(isValidInn('500100732258')).toBe(false)
    expect(innHint('7707083894')).toMatch(/контрольн/i)
  })
})

describe('BIK validation', () => {
  it('accepts a 9-digit BIK', () => {
    expect(isValidBik('044525225')).toBe(true)
    expect(bikHint('044525225')).toBeNull()
  })

  it('hints when BIK is not 9 digits', () => {
    expect(isValidBik('04452522')).toBe(false)
    expect(bikHint('123')).toMatch(/9 цифр/)
  })
})

describe('CBR account control key', () => {
  it('accepts a settlement account whose key matches the BIK', () => {
    expect(isValidAccount(ACCOUNT, BIK)).toBe(true)
    expect(accountHint(ACCOUNT, 'Расчётный счёт', BIK)).toBeNull()
  })

  it('rejects a one-digit typo in the settlement account', () => {
    expect(isValidAccount('40817810000000000001', BIK)).toBe(false)
    expect(accountHint('40817810000000000001', 'Расчётный счёт', BIK)).toMatch(/Контрольный ключ расчётного счёта/)
  })

  it('accepts Sberbank correspondent account for BIK 044525225', () => {
    expect(isValidCorrAccount(CORR, BIK)).toBe(true)
    expect(corrAccountHint(CORR, BIK)).toBeNull()
  })

  it('rejects a one-digit typo in the correspondent account', () => {
    expect(isValidCorrAccount('30101810400000000226', BIK)).toBe(false)
    expect(corrAccountHint('30101810400000000226', BIK)).toMatch(/Контрольный ключ корр\. счёта/)
  })

  it('does not check the key until BIK is 9 digits', () => {
    expect(accountHint('40817810000000000001', 'Расчётный счёт', '04452522')).toBeNull()
    expect(accountHint('123', 'Расчётный счёт', BIK)).toMatch(/20 цифр/)
  })
})

describe('email and phone', () => {
  it('accepts a normal email and flags a broken one', () => {
    expect(emailHint('')).toBeNull()
    expect(emailHint('name@example.com')).toBeNull()
    expect(emailHint('anna@example.ru')).toBeNull()
    expect(emailHint('not-an-email')).toMatch(/электронной почты/)
    expect(emailHint('name@example')).toMatch(/электронной почты/)
  })

  it('accepts Russian phone formats and flags bad lengths', () => {
    expect(phoneHint('')).toBeNull()
    expect(phoneHint('+7 900 000-00-00')).toBeNull()
    expect(phoneHint('89000000000')).toBeNull()
    expect(phoneHint('9000000000')).toBeNull()
    expect(phoneHint('12345')).toMatch(/телефона/)
    expect(phoneHint('12345678901')).toMatch(/телефона/)
  })
})

describe('contract dates', () => {
  it('warns when the end date is before the start date', () => {
    expect(dateRangeHint('2026-12-20', '2026-12-10')).toMatch(/раньше даты начала/)
    expect(dateRangeHint('2026-12-10', '2026-12-20')).toBeNull()
    expect(dateRangeHint('2026-12-10', '2026-12-10')).toBeNull()
    expect(dateRangeHint('', '2026-12-10')).toBeNull()
  })
})

describe('sample documents have no validation warnings', () => {
  it('sample invoice passes INN, BIK, CBR keys, phone and email', () => {
    const sample = sampleInvoice('СЧ-0001')
    expect(sample.seller.account).toBe(ACCOUNT)
    expect(innHint(sample.seller.inn)).toBeNull()
    expect(innHint(sample.buyer.inn)).toBeNull()
    expect(bikHint(sample.seller.bik)).toBeNull()
    expect(accountHint(sample.seller.account, 'Расчётный счёт', sample.seller.bik)).toBeNull()
    expect(corrAccountHint(sample.seller.corrAccount, sample.seller.bik)).toBeNull()
    expect(phoneHint(sample.seller.phone)).toBeNull()
    expect(emailHint(sample.seller.email)).toBeNull()
    expect(invoiceDownloadWarnings(sample)).toEqual([])
  })

  it('sample act, contract and receipt are complete', () => {
    const invoice = sampleInvoice('СЧ-0001')
    expect(actDownloadWarnings(invoiceToAct(invoice, 'АКТ-0001'))).toEqual([])
    const contract = sampleContract('ДОГ-0001')
    expect(contractDownloadWarnings(contract)).toEqual([])
    expect(dateRangeHint(contract.startDate, contract.endDate)).toBeNull()
    expect(receiptDownloadWarnings(sampleReceipt('РАС-0001'))).toEqual([])
  })

  it('lists missing fields on an empty invoice', () => {
    const empty = {
      ...sampleInvoice('СЧ-0001'),
      seller: emptySeller(),
      buyer: emptyCounterparty(),
      items: [emptyItem()],
    }
    expect(invoiceDownloadWarnings(empty)).toEqual(['имя исполнителя', 'имя заказчика', 'сумма счёта', 'телефон для оплаты'])
    expect(invoiceDownloadWarnings({ ...empty, seller: { ...empty.seller, paymentMethod: 'cash' } })).toEqual([
      'имя исполнителя',
      'имя заказчика',
      'сумма счёта',
    ])
    expect(invoiceDownloadWarnings({ ...empty, seller: { ...empty.seller, paymentMethod: 'bank' } })).toEqual([
      'имя исполнителя',
      'имя заказчика',
      'сумма счёта',
    ])
  })

  it('validates optional 9-digit KPP', () => {
    expect(kppHint('')).toBeNull()
    expect(kppHint('770701001')).toBeNull()
    expect(kppHint('12345')).toContain('9 цифр')
  })
})
