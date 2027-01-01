import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { invoiceToAct, sampleContract, sampleInvoice } from '../sample'
import { buildActPdf, buildContractPdf, buildInvoiceWithActPdf } from './documents'

function pdfText(bytes: Uint8Array): string {
  return execFileSync('pdftotext', ['-layout', '-', '-'], { input: Buffer.from(bytes) })
    .toString('utf8')
    .replace(/\s+/g, ' ')
}

async function customerDocuments(address: string, inn = '7707083893', contractorAddress?: string): Promise<Record<string, string>> {
  const inv = sampleInvoice('СЧ-0010')
  const act = invoiceToAct(inv, 'А-0001')
  const contract = sampleContract('Д-0001')
  act.client = { ...act.client, address, inn }
  contract.client = { ...contract.client, address, inn }
  inv.buyer = { ...inv.buyer, address, inn }
  if (contractorAddress !== undefined) {
    act.contractor = { ...act.contractor, address: contractorAddress }
    contract.contractor = { ...contract.contractor, address: contractorAddress }
    inv.seller = { ...inv.seller, address: contractorAddress }
  }
  return {
    act: pdfText(await buildActPdf(act)),
    contract: pdfText(await buildContractPdf(contract)),
    combined: pdfText(await buildInvoiceWithActPdf(inv, act)),
  }
}

describe('customer address in acts and contracts', () => {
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

  it('includes the customer address entered in the form', async () => {
    const address = 'г. Казань, ул. Баумана, 12'
    const docs = await customerDocuments(`  ${address}.  `)
    expect(docs.act).toContain(`Заказчик: ООО «Северная мастерская», ИНН 7707083893, адрес: ${address}.`)
    expect(docs.contract).toContain(`ИНН 7707083893, адрес: ${address}, именуемый далее «Заказчик»`)
    const combinedAct = docs.combined.slice(docs.combined.indexOf('АКТ ВЫПОЛНЕННЫХ РАБОТ'))
    expect(combinedAct).toContain(`адрес: ${address}.`)
  })

  it('includes the address when the customer has no INN', async () => {
    const docs = await customerDocuments('г. Тула, ул. Ленина, 3', '')
    expect(docs.act).toContain('ООО «Северная мастерская», адрес: г. Тула, ул. Ленина, 3.')
    expect(docs.contract).toContain('ООО «Северная мастерская», адрес: г. Тула, ул. Ленина, 3, именуемый')
  })

  it('omits an empty customer address', async () => {
    const docs = await customerDocuments('   ', '7707083893', '')
    for (const text of Object.values(docs)) {
      expect(text).not.toContain('адрес:')
    }
    expect(docs.act).toContain('Заказчик: ООО «Северная мастерская», ИНН 7707083893.')
    expect(docs.contract).toContain('ИНН 7707083893, именуемый далее «Заказчик»')
  })
})
