import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { invoiceToAct, sampleContract, sampleInvoice, sampleReceipt } from '../sample'
import { buildActPdf, buildContractPdf, buildInvoicePdf, buildInvoiceWithActPdf, buildReceiptPdf } from './documents'
import { buildBlankPdf, buildQrReceiptPdf } from './blanks'
import { createPdfDocument, wrapText } from './engine'
import { paymentSummaryLine } from '../profile'

async function allCurrencyPdfs(): Promise<Record<string, Uint8Array>> {
  const inv = sampleInvoice('СЧ-0010')
  inv.seller = {
    ...inv.seller,
    phone: '+7 900 123-45-67',
    bankName: 'Т-Банк',
    paymentMethod: 'phone',
  }
  return {
    'filled-schet': await buildInvoicePdf(inv),
    'filled-akt': await buildActPdf(invoiceToAct(inv, 'А-0001')),
    'filled-dogovor': await buildContractPdf(sampleContract('Д-0001')),
    'filled-raspiska': await buildReceiptPdf(sampleReceipt('Р-0001')),
    'filled-qr': await buildQrReceiptPdf({
      name: inv.seller.name,
      personalAcc: inv.seller.account,
      bankName: 'ПАО Сбербанк',
      bic: inv.seller.bik,
      correspAcc: inv.seller.corrAccount,
      payeeInn: inv.seller.inn,
      amount: 15000,
      purpose: 'Оплата услуг',
    }),
    'blank-schet': await buildBlankPdf('schet'),
    'blank-akt': await buildBlankPdf('akt'),
    'blank-dogovor': await buildBlankPdf('dogovor'),
    'blank-raspiska': await buildBlankPdf('raspiska'),
    'combined-schet-akt': await buildInvoiceWithActPdf(inv, invoiceToAct(inv, 'А-0001')),
  }
}

describe('currency and phone numbers in PDFs', () => {
  const originalFetch = globalThis.fetch
  beforeAll(() => {
    vi.stubGlobal('fetch', async (url: string | URL) => {
      const name = String(url).split('/').pop()!
      const buf = readFileSync(resolve(process.cwd(), 'public/fonts', name))
      return {
        ok: true,
        arrayBuffer: async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength),
      } as Response
    })
  })
  afterAll(() => {
    vi.unstubAllGlobals()
    globalThis.fetch = originalFetch
  })

  it('keeps the ruble sign and bold and regular fonts in every document', async () => {
    const pdfs = await allCurrencyPdfs()
    for (const [name, bytes] of Object.entries(pdfs)) {
      const text = execFileSync('pdftotext', ['-layout', '-', '-'], { input: Buffer.from(bytes) }).toString('utf8')
      expect(text, name).toContain('₽')
      const fonts = execFileSync('pdffonts', ['-'], { input: Buffer.from(bytes) }).toString('utf8')
      expect(fonts, name).toContain('DokSamSans')
    }
  })

  it('does not split a phone number across PDF lines', async () => {
    const { fonts } = await createPdfDocument()
    const inv = sampleInvoice('1')
    inv.seller.paymentMethod = 'phone'
    inv.seller.phone = '+7 900 123-45-67'
    inv.seller.bankName = 'Т-Банк'
    const text = paymentSummaryLine(inv.seller)!
    for (const width of [180, 200, 220, 240, 260, 280, 300, 320, 360, 511]) {
      const lines = wrapText(text, fonts.regular, 10, width)
      expect(lines.some((line) => line.includes('+7\u00a0900\u00a0123-45-67,')), String(width)).toBe(true)
    }
    expect(wrapText('Один\nДва три', fonts.regular, 10, 511)).toEqual(['Один', 'Два три'])
  })
})
