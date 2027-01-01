import { PDFDocument, rgb } from 'pdf-lib'
import type { ActData, ContractData, InvoiceData, LineItem, ReceiptData } from '../types'
import { formatDateRu } from '../dates'
import { formatMoney, itemsTotal, lineTotal } from '../money'
import { rublesInWords } from '../words'
import { statusLabel } from '../status'
import { nonBreakingPhone, paymentSummaryLine, resolvePaymentMethod } from '../profile'
import { buildSt00012Payload, canBuildPaymentQr } from '../qr'
import {
  A4,
  MARGIN,
  accent,
  createPdfDocument,
  downloadPdf,
  drawKeyValue,
  drawRule,
  drawText,
  ensureSpace,
  ink,
  muted,
  qrPngBytes,
  wrapText,
  type DrawContext,
} from './engine'

function sellerLines(data: InvoiceData['seller']): string[] {
  return [
    data.name || '—',
    statusLabel(data.status),
    data.inn ? `ИНН ${data.inn}` : '',
    data.address,
    [nonBreakingPhone(data.phone || ''), data.email].filter(Boolean).join(' · '),
  ].filter(Boolean)
}

function clientAddress(address: string | undefined): string {
  const value = (address || '').trim().replace(/\.+$/, '').trim()
  return value ? `, адрес: ${value}` : ''
}

function drawPartySignatures(ctx: DrawContext, contractor: string, client: string): void {
  const size = 9
  const lineHeight = 12
  const columns = [
    { x: MARGIN, width: 330 - MARGIN - 16, title: 'Исполнитель', name: contractor },
    { x: 330, width: A4.width - MARGIN - 330, title: 'Заказчик', name: client },
  ].map((column) => ({
    ...column,
    lines: wrapText(
      '________________ / ' + ((column.name || '').trim() || 'подпись'),
      ctx.fonts.regular,
      size,
      column.width,
    ),
  }))
  const count = Math.max(...columns.map((column) => column.lines.length))
  ensureSpace(ctx, 70 + (count - 1) * lineHeight)
  for (const column of columns) {
    ctx.page.drawText(column.title, { x: column.x, y: ctx.y, size: 10, font: ctx.fonts.bold, color: ink })
  }
  ctx.y -= 28
  for (let index = 0; index < count; index += 1) {
    if (index > 0) {
      if (ctx.y - 2 * lineHeight < MARGIN) {
        ctx.page = ctx.pdf.addPage([A4.width, A4.height])
        ctx.y = A4.height - MARGIN - size
      } else {
        ctx.y -= lineHeight
      }
    }
    for (const column of columns) {
      const text = column.lines[index]
      if (text) {
        ctx.page.drawText(text, { x: column.x, y: ctx.y, size, font: ctx.fonts.regular, color: muted })
      }
    }
  }
}

function wrapName(ctx: DrawContext, text: string): string[] {
  return wrapText(text, ctx.fonts.regular, 8, 150)
}

function drawItemsTable(ctx: DrawContext, items: LineItem[]): void {
  const cols = {
    n: MARGIN,
    name: MARGIN + 22,
    unit: 330,
    qty: 380,
    price: 430,
    sum: 500,
  }
  const headerY = () => {
    ensureSpace(ctx, 22)
    ctx.page.drawRectangle({
      x: MARGIN,
      y: ctx.y - 16,
      width: A4.width - MARGIN * 2,
      height: 18,
      color: rgb(0.93, 0.95, 0.93),
    })
    const headers: Array<[string, number]> = [
      ['№', cols.n],
      ['Наименование', cols.name],
      ['Ед.', cols.unit],
      ['Кол-во', cols.qty],
      ['Цена', cols.price],
      ['Сумма', cols.sum],
    ]
    headers.forEach(([label, x]) => {
      ctx.page.drawText(label, { x, y: ctx.y - 12, size: 8, font: ctx.fonts.bold, color: muted })
    })
    ctx.y -= 22
  }

  headerY()
  items.forEach((item, index) => {
    const nameLines = wrapName(ctx, item.name || '—')
    const rowHeight = Math.max(16, nameLines.length * 10 + 6)
    if (ctx.y - rowHeight < MARGIN) {
      ctx.page = ctx.pdf.addPage([A4.width, A4.height])
      ctx.y = A4.height - MARGIN
      headerY()
    }
    ctx.page.drawText(String(index + 1), { x: cols.n, y: ctx.y - 11, size: 8, font: ctx.fonts.regular, color: ink })
    nameLines.forEach((lineText, lineIndex) => {
      ctx.page.drawText(lineText, {
        x: cols.name,
        y: ctx.y - 11 - lineIndex * 10,
        size: 8,
        font: ctx.fonts.regular,
        color: ink,
      })
    })
    ctx.page.drawText((item.unit || '—').slice(0, 8), { x: cols.unit, y: ctx.y - 11, size: 8, font: ctx.fonts.regular, color: ink })
    ctx.page.drawText(String(item.quantity || 0), { x: cols.qty, y: ctx.y - 11, size: 8, font: ctx.fonts.regular, color: ink })
    ctx.page.drawText(formatMoney(item.price || 0), { x: cols.price, y: ctx.y - 11, size: 8, font: ctx.fonts.regular, color: ink })
    ctx.page.drawText(formatMoney(lineTotal(item)), { x: cols.sum, y: ctx.y - 11, size: 8, font: ctx.fonts.regular, color: ink })
    ctx.y -= rowHeight
  })
}

export async function buildInvoicePdf(data: InvoiceData): Promise<Uint8Array> {
  const { pdf, fonts, page } = await createPdfDocument()
  const ctx: DrawContext = { pdf, page, fonts, y: A4.height - MARGIN }
  const total = itemsTotal(data.items)

  drawText(ctx, 'СЧЁТ НА ОПЛАТУ', { size: 18, bold: true, color: accent })
  drawText(ctx, `№ ${data.number} от ${formatDateRu(data.date)}`, { size: 11, bold: true })
  ctx.y -= 6
  drawRule(ctx, accent)

  drawText(ctx, 'Исполнитель / получатель платежа', { size: 9, bold: true, color: muted })
  sellerLines(data.seller).forEach((line) => drawText(ctx, line, { size: 10 }))
  ctx.y -= 4
  const paymentMethod = resolvePaymentMethod(data.seller)
  if (paymentMethod === 'bank') {
    if (data.seller.bankName.trim()) drawKeyValue(ctx, 'Банк', data.seller.bankName.trim())
    if (data.seller.bik.trim()) drawKeyValue(ctx, 'БИК', data.seller.bik.trim())
    if (data.seller.account.trim()) drawKeyValue(ctx, 'Счёт', data.seller.account.trim())
    if (data.seller.corrAccount.trim()) drawKeyValue(ctx, 'Корр. счёт', data.seller.corrAccount.trim())
  } else {
    const paymentLine = paymentSummaryLine(data.seller)
    if (paymentLine) drawText(ctx, paymentLine, { size: 10 })
  }
  ctx.y -= 4
  drawRule(ctx)

  drawText(ctx, 'Плательщик', { size: 9, bold: true, color: muted })
  drawText(ctx, data.buyer.name || '—', { size: 10, bold: true })
  if (data.buyer.inn) drawText(ctx, `ИНН ${data.buyer.inn}`, { size: 10 })
  if (data.buyer.address) drawText(ctx, data.buyer.address, { size: 10 })
  ctx.y -= 8

  drawItemsTable(ctx, data.items)
  ctx.y -= 6
  drawRule(ctx)
  drawText(ctx, `Итого: ${formatMoney(total)} ₽`, { size: 12, bold: true })
  drawText(ctx, rublesInWords(total), { size: 10 })
  if (data.seller.status === 'self_employed') {
    ctx.y -= 4
    drawText(ctx, 'Без НДС: исполнитель применяет налог на профессиональный доход (422-ФЗ).', { size: 9, color: muted })
  }
  if (data.notes.trim()) {
    ctx.y -= 4
    drawText(ctx, `Примечание: ${data.notes.trim()}`, { size: 9 })
  }

  const qrInput = {
    name: data.seller.name,
    personalAcc: data.seller.account,
    bankName: data.seller.bankName,
    bic: data.seller.bik,
    correspAcc: data.seller.corrAccount,
    payeeInn: data.seller.inn,
    amount: total,
    purpose: `Оплата по счёту № ${data.number} от ${formatDateRu(data.date)}`,
  }
  if (paymentMethod === 'bank' && canBuildPaymentQr(qrInput)) {
    const payload = buildSt00012Payload(qrInput)
    const png = await qrPngBytes(payload)
    const image = await pdf.embedPng(png)
    ensureSpace(ctx, 130)
    ctx.y -= 10
    ctx.page.drawImage(image, { x: MARGIN, y: ctx.y - 108, width: 108, height: 108 })
    ctx.page.drawText('QR для оплаты по ГОСТ ST00012', {
      x: MARGIN + 120,
      y: ctx.y - 24,
      size: 9,
      font: fonts.bold,
      color: ink,
    })
    ctx.page.drawText('Отсканируйте код в приложении банка.', {
      x: MARGIN + 120,
      y: ctx.y - 40,
      size: 9,
      font: fonts.regular,
      color: muted,
    })
    ctx.y -= 120
  }

  ctx.y -= 16
  drawText(ctx, 'Исполнитель ______________________ / ' + (data.seller.name || ''), { size: 10 })
  pdf.setTitle(`Счёт ${data.number}`)
  return pdf.save()
}

export async function buildActPdf(data: ActData): Promise<Uint8Array> {
  const { pdf, fonts, page } = await createPdfDocument()
  const ctx: DrawContext = { pdf, page, fonts, y: A4.height - MARGIN }
  const total = itemsTotal(data.items)

  drawText(ctx, 'АКТ ВЫПОЛНЕННЫХ РАБОТ', { size: 16, bold: true, color: accent })
  drawText(ctx, '(оказанных услуг)', { size: 11, color: muted })
  drawText(ctx, `№ ${data.number} от ${formatDateRu(data.date)}`, { size: 11, bold: true })
  if (data.city) drawText(ctx, data.city, { size: 10, color: muted })
  ctx.y -= 6
  drawRule(ctx, accent)

  drawText(
    ctx,
    `Исполнитель: ${data.contractor.name || '—'}, ${statusLabel(data.contractor.status)}${data.contractor.inn ? `, ИНН ${data.contractor.inn}` : ''}${clientAddress(data.contractor.address)}.`,
    { size: 10 },
  )
  drawText(
    ctx,
    `Заказчик: ${data.client.name || '—'}${data.client.inn ? `, ИНН ${data.client.inn}` : ''}${clientAddress(data.client.address)}.`,
    { size: 10 },
  )
  ctx.y -= 6
  drawText(ctx, 'Исполнитель выполнил, а заказчик принял следующие работы (услуги):', { size: 10 })
  ctx.y -= 6
  drawItemsTable(ctx, data.items)
  ctx.y -= 6
  drawRule(ctx)
  drawText(ctx, `Итого: ${formatMoney(total)} ₽`, { size: 12, bold: true })
  drawText(ctx, rublesInWords(total), { size: 10 })
  ctx.y -= 4
  drawText(
    ctx,
    'Работы (услуги) выполнены полностью и в срок. Заказчик претензий по объёму, качеству и срокам не имеет.',
    { size: 10 },
  )
  if (data.contractor.status === 'self_employed') {
    drawText(ctx, 'Исполнитель применяет НПД и обязуется выдать чек из приложения «Мой налог».', { size: 9, color: muted })
  }
  if (data.notes.trim()) drawText(ctx, `Примечание: ${data.notes.trim()}`, { size: 9 })

  ctx.y -= 24
  drawPartySignatures(ctx, data.contractor.name, data.client.name)
  pdf.setTitle(`Акт ${data.number}`)
  return pdf.save()
}

export async function buildContractPdf(data: ContractData): Promise<Uint8Array> {
  const { pdf, fonts, page } = await createPdfDocument()
  const ctx: DrawContext = { pdf, page, fonts, y: A4.height - MARGIN }

  drawText(ctx, 'ДОГОВОР ОКАЗАНИЯ УСЛУГ', { size: 16, bold: true, color: accent })
  drawText(ctx, `№ ${data.number} от ${formatDateRu(data.date)}`, { size: 11, bold: true })
  if (data.city) drawText(ctx, data.city, { size: 10, color: muted })
  ctx.y -= 8

  const contractor = `${data.contractor.name || '________________'}, ${statusLabel(data.contractor.status)}${data.contractor.inn ? `, ИНН ${data.contractor.inn}` : ''}${clientAddress(data.contractor.address)}`
  const client = `${data.client.name || '________________'}${data.client.inn ? `, ИНН ${data.client.inn}` : ''}${clientAddress(data.client.address)}`

  const clauses = [
    `1. Стороны. ${contractor}, именуемый далее «Исполнитель», и ${client}, именуемый далее «Заказчик», заключили настоящий договор о нижеследующем.`,
    `2. Предмет. Исполнитель обязуется оказать услуги: ${data.subject || '________________'}, а Заказчик обязуется принять и оплатить эти услуги.`,
    `3. Содержание услуг. ${data.scope || 'Перечень, объём и требования к услугам согласуются сторонами дополнительно и могут быть оформлены актом или перепиской.'}`,
    `4. Сроки. Услуги оказываются с ${formatDateRu(data.startDate) || '«__» ________ 20__ г.'} по ${formatDateRu(data.endDate) || '«__» ________ 20__ г.'}, если стороны письменно не согласуют иной срок.`,
    `5. Стоимость. Стоимость услуг составляет ${formatMoney(data.price)} ₽ (${rublesInWords(data.price)}). НДС не облагается, если исполнитель применяет специальный налоговый режим.`,
    `6. Порядок расчётов. ${data.paymentTerms || 'Оплата производится после подписания акта оказанных услуг, если стороны не согласовали предоплату.'}`,
    data.contractor.status === 'self_employed'
      ? '7. Чек НПД. Исполнитель подтверждает статус плательщика налога на профессиональный доход и обязуется после получения оплаты сформировать чек в приложении «Мой налог» и передать его Заказчику. При утрате статуса самозанятого Исполнитель уведомляет Заказчика в разумный срок.'
      : '7. Налоги. Каждая сторона самостоятельно исполняет налоговые обязанности в соответствии со своим статусом.',
    '8. Приёмка. Факт оказания услуг подтверждается актом. Если Заказчик не направил мотивированный отказ в течение 5 рабочих дней после получения акта, услуги считаются принятыми.',
    '9. Ответственность. Стороны несут ответственность в соответствии с законодательством Российской Федерации.',
    '10. Заключительные положения. Договор составлен в двух экземплярах, имеющих одинаковую силу. Споры решаются путём переговоров, а при недостижении согласия — в суде по правилам подсудности РФ.',
  ]

  clauses.forEach((clause) => {
    drawText(ctx, clause, { size: 10, lineHeight: 14 })
    ctx.y -= 6
  })

  ctx.y -= 4
  drawText(ctx, 'Реквизиты исполнителя', { size: 10, bold: true })
  drawKeyValue(ctx, 'Банк', data.contractor.bankName)
  drawKeyValue(ctx, 'БИК', data.contractor.bik)
  drawKeyValue(ctx, 'Р/с', data.contractor.account)
  drawKeyValue(ctx, 'К/с', data.contractor.corrAccount)

  ctx.y -= 16
  drawPartySignatures(ctx, data.contractor.name, data.client.name)

  ctx.y -= 28
  drawText(
    ctx,
    'Шаблон носит справочный характер и не является юридической консультацией. Перед подписанием проверьте условия под свою ситуацию.',
    { size: 8, color: muted },
  )
  pdf.setTitle(`Договор ${data.number}`)
  return pdf.save()
}

export async function buildReceiptPdf(data: ReceiptData): Promise<Uint8Array> {
  const { pdf, fonts, page } = await createPdfDocument()
  const ctx: DrawContext = { pdf, page, fonts, y: A4.height - MARGIN }

  drawText(ctx, 'РАСПИСКА', { size: 18, bold: true, color: accent })
  drawText(ctx, 'о получении денежных средств', { size: 12 })
  drawText(ctx, `№ ${data.number} от ${formatDateRu(data.date)}`, { size: 11, bold: true })
  if (data.city) drawText(ctx, data.city, { size: 10, color: muted })
  ctx.y -= 8
  drawRule(ctx, accent)

  drawText(
    ctx,
    `Я, ${data.receiver.name || '________________'}, ${statusLabel(data.receiver.status)}${data.receiver.inn ? `, ИНН ${data.receiver.inn}` : ''}${clientAddress(data.receiver.address)}, получил(а) от ${data.payerName || '________________'}${data.payerPassport ? `, паспорт ${data.payerPassport}` : ''} денежные средства в размере ${formatMoney(data.amount)} ₽ (${rublesInWords(data.amount)}).`,
    { size: 11, lineHeight: 15 },
  )
  ctx.y -= 8
  drawText(ctx, `Назначение платежа: ${data.purpose || '________________'}.`, { size: 11, lineHeight: 15 })
  ctx.y -= 8
  drawText(ctx, 'Денежные средства получены полностью. Претензий по сумме и порядку передачи не имею.', { size: 11 })
  ctx.y -= 28
  drawText(ctx, `Дата: ${formatDateRu(data.date)}`, { size: 10 })
  ctx.y -= 20
  drawText(ctx, 'Получатель ______________________ / ' + (data.receiver.name || ''), { size: 10 })
  ctx.y -= 16
  drawText(ctx, 'Плательщик ______________________ / ' + (data.payerName || ''), { size: 10 })
  pdf.setTitle(`Расписка ${data.number}`)
  return pdf.save()
}

export async function saveInvoicePdf(data: InvoiceData): Promise<void> {
  await downloadPdf(await buildInvoicePdf(data), `schet-${data.number}.pdf`)
}

/** Счёт и акт в одном PDF: на телефоне один файл скачивается надёжнее, чем два подряд. */
export async function buildInvoiceWithActPdf(invoice: InvoiceData, act: ActData): Promise<Uint8Array> {
  const merged = await PDFDocument.create()
  for (const bytes of [await buildInvoicePdf(invoice), await buildActPdf(act)]) {
    const source = await PDFDocument.load(bytes)
    const copied = await merged.copyPages(source, source.getPageIndices())
    copied.forEach((page) => merged.addPage(page))
  }
  merged.setTitle(`Счёт ${invoice.number} и акт ${act.number}`)
  merged.setCreator('ДокСам')
  merged.setProducer('ДокСам')
  return merged.save()
}

export async function saveInvoiceWithActPdf(invoice: InvoiceData, act: ActData): Promise<void> {
  await downloadPdf(await buildInvoiceWithActPdf(invoice, act), `schet-i-akt-${invoice.number}.pdf`)
}

export async function saveActPdf(data: ActData): Promise<void> {
  await downloadPdf(await buildActPdf(data), `akt-${data.number}.pdf`)
}

export async function saveContractPdf(data: ContractData): Promise<void> {
  await downloadPdf(await buildContractPdf(data), `dogovor-${data.number}.pdf`)
}

export async function saveReceiptPdf(data: ReceiptData): Promise<void> {
  await downloadPdf(await buildReceiptPdf(data), `raspiska-${data.number}.pdf`)
}
