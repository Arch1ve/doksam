import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { sampleInvoice } from '../sample'
import { emptySeller } from '../types'
import { buildInvoicePdf } from './documents'
import { buildBlankPdf } from './blanks'

function pdfToText(bytes: Uint8Array): string {
  return execFileSync('pdftotext', ['-', '-'], { input: Buffer.from(bytes) }).toString('utf8')
}

describe('invoice PDF payment methods and blanks', () => {
  const fontsDir = resolve(process.cwd(), 'public/fonts')
  const origFetch = globalThis.fetch

  beforeAll(() => {
    vi.stubGlobal('fetch', async (url: string | URL) => {
      const target = String(url)
      const file = target.includes('Bold') ? 'DokSamSans-Bold.ttf' : 'DokSamSans-Regular.ttf'
      const buf = readFileSync(resolve(fontsDir, file))
      return {
        ok: true,
        arrayBuffer: async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength),
      } as Response
    })
  })

  afterAll(() => {
    globalThis.fetch = origFetch
  })

  it('prints SBP phone payment line without bank rows or QR when paymentMethod is phone', async () => {
    const inv = sampleInvoice('СЧ-0010')
    inv.seller = {
      ...emptySeller(),
      name: 'Иванова Анна Сергеевна',
      status: 'self_employed',
      inn: '500100732259',
      phone: '+7 900 123-45-67',
      bankName: 'Т-Банк',
      paymentMethod: 'phone',
    }
    const text = pdfToText(await buildInvoicePdf(inv))
    expect(text).toContain('Оплата переводом по номеру телефона (СБП): +7 900 123-45-67, Т-Банк')
    expect(text).not.toContain('БИК')
    expect(text).not.toContain('Корр. счёт')
    expect(text).not.toContain('Расчётный счёт')
    expect(text).not.toContain('ГОСТ ST00012')
  })

  it('prints bank details with «Счёт» and GOST QR when paymentMethod is bank', async () => {
    const inv = sampleInvoice('СЧ-0011')
    inv.seller.paymentMethod = 'bank'
    const text = pdfToText(await buildInvoicePdf(inv))
    expect(text).toContain('ПАО Сбербанк')
    expect(text).toContain('БИК')
    expect(text).toContain('Счёт')
    expect(text).toContain('Корр. счёт')
    expect(text).not.toContain('Расчётный счёт')
    expect(text).toContain('QR для оплаты по ГОСТ ST00012')
  })

  it('omits empty bank rows in bank mode', async () => {
    const inv = sampleInvoice('СЧ-0012')
    inv.seller = {
      ...emptySeller(),
      name: 'Петров Пётр Петрович',
      bankName: 'Т-Банк',
      paymentMethod: 'bank',
    }
    const text = pdfToText(await buildInvoicePdf(inv))
    expect(text).toContain('Банк')
    expect(text).toContain('Т-Банк')
    expect(text).not.toContain('БИК')
    expect(text).not.toContain('Корр. счёт')
    expect(text).not.toContain('ГОСТ ST00012')
  })

  it('prints cash line without bank rows or QR when paymentMethod is cash', async () => {
    const inv = sampleInvoice('СЧ-0013')
    inv.seller.paymentMethod = 'cash'
    const text = pdfToText(await buildInvoicePdf(inv))
    expect(text).toContain('Оплата наличными')
    expect(text).not.toContain('БИК')
    expect(text).not.toContain('Корр. счёт')
    expect(text).not.toContain('ГОСТ ST00012')
  })

  it('simplifies payment lines in blank invoice and renames contract blank line', async () => {
    const schetText = pdfToText(await buildBlankPdf('schet'))
    expect(schetText).toContain('ИНН / статус (НПД, ИП)')
    expect(schetText).toContain('Способ оплаты (телефон и банк, реквизиты или наличными)')
    expect(schetText).not.toContain('БИК')
    expect(schetText).not.toContain('Расчётный счёт')
    expect(schetText).not.toContain('Корр. счёт')

    const dogovorText = pdfToText(await buildBlankPdf('dogovor'))
    expect(dogovorText).toContain('Реквизиты / способ оплаты')
    expect(dogovorText).not.toContain('Реквизиты Исполнителя (счёт, банк, БИК)')
  })
})
