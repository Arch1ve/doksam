import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { invoiceToAct, sampleContract, sampleInvoice, sampleReceipt } from '../sample'
import { buildActPdf, buildContractPdf, buildInvoiceWithActPdf, buildReceiptPdf } from './documents'

function pdfText(bytes: Uint8Array, clip?: number[]): string {
  const args = clip ? ['-f', '1', '-l', '1', '-x', String(clip[0]), '-W', String(clip[1]), '-y', '0', '-H', '1000'] : []
  return execFileSync('pdftotext', ['-layout', ...args, '-', '-'], { input: Buffer.from(bytes) })
    .toString('utf8')
    .replace(/\s+/g, ' ')
}

async function documents(address: string, inn = '500100732259', longNames = false) {
  const inv = sampleInvoice('СЧ-0010')
  const act = invoiceToAct(inv, 'А-0001')
  const contract = sampleContract('Д-0001')
  const receipt = sampleReceipt('Р-0001')
  for (const person of [inv.seller, act.contractor, contract.contractor, receipt.receiver]) {
    person.address = address
    person.inn = inn
    if (longNames) person.name = 'Общество с ограниченной ответственностью «Исполнитель с длинным названием компании»'
  }
  if (longNames) {
    act.client.name = 'Общество с ограниченной ответственностью «Заказчик с длинным названием организации»'
    contract.client.name = act.client.name
  }
  return {
    act: await buildActPdf(act),
    contract: await buildContractPdf(contract),
    combined: await buildInvoiceWithActPdf(inv, act),
    receipt: await buildReceiptPdf(receipt),
  }
}

describe('contractor address and signature names', () => {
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

  it('includes the contractor address in acts, combined documents, contracts and receipts', async () => {
    const address = 'г. Самара, ул. Молодогвардейская, 87'
    for (const inn of ['500100732259', '']) {
      const docs = await documents('  ' + address + '. ', inn)
      const act = pdfText(docs.act)
      const contract = pdfText(docs.contract)
      const combined = pdfText(docs.combined)
      const receipt = pdfText(docs.receipt)
      expect(act).toContain('адрес: ' + address + '. Заказчик:')
      expect(combined.slice(combined.indexOf('АКТ ВЫПОЛНЕННЫХ РАБОТ'))).toContain('адрес: ' + address + '. Заказчик:')
      expect(contract).toContain('адрес: ' + address + ', именуемый далее «Исполнитель»')
      expect(receipt).toContain('адрес: ' + address + ', получил(а)')
    }
  })

  it('omits an empty contractor address', async () => {
    const docs = await documents('   ')
    for (const bytes of [docs.act, docs.contract, docs.receipt]) {
      const text = pdfText(bytes)
      expect(text).not.toContain('адрес: .')
    }
    expect(pdfText(docs.act)).toContain('Исполнитель: Иванова Анна Сергеевна, Самозанятый, плательщик НПД, ИНН 500100732259. Заказчик:')
    expect(pdfText(docs.contract)).toContain('ИНН 500100732259, именуемый далее «Исполнитель»')
    expect(pdfText(docs.receipt)).toContain('ИНН 500100732259, получил(а)')
  })

  it('prints both party names in the signature blocks of acts and contracts', async () => {
    const docs = await documents('')
    for (const bytes of [docs.act, docs.contract]) {
      const text = pdfText(bytes)
      expect(text).toContain('________________ / Иванова Анна Сергеевна')
      expect(text).toContain('________________ / ООО «Северная мастерская»')
      expect(text).not.toContain('________________ / подпись')
    }
    expect(pdfText(docs.combined)).toContain('________________ / ООО «Северная мастерская»')
  })

  it('wraps long signature names within their columns', async () => {
    const docs = await documents('', '500100732259', true)
    for (const bytes of [docs.act, docs.contract]) {
      const left = pdfText(bytes, [0, 325])
      const right = pdfText(bytes, [325, 271])
      expect(left).toContain('________________ / Общество с ограниченной ответственностью «Исполнитель с длинным названием компании»')
      expect(right).toContain('________________ / Общество с ограниченной ответственностью «Заказчик с длинным названием организации»')
    }
  })

  it('keeps blank signature lines when party names are missing', async () => {
    const inv = sampleInvoice('1')
    const act = invoiceToAct(inv, '2')
    act.contractor = { ...act.contractor, name: '' }
    act.client = { ...act.client, name: ' ' }
    const text = pdfText(await buildActPdf(act))
    expect(text.split('________________ / подпись').length - 1).toBe(2)
  })
})
