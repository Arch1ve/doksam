import { rgb } from 'pdf-lib'
import type { DocType } from '../../analytics'
import { formatMoney } from '../money'
import { buildSt00012Payload, canBuildPaymentQr, type PaymentQrInput } from '../qr'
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
  line,
  muted,
  qrPngBytes,
  type DrawContext,
} from './engine'

function drawFillLine(ctx: DrawContext, label: string, labelWidth = 140): void {
  ensureSpace(ctx, 18)
  const size = 10
  ctx.page.drawText(label, {
    x: MARGIN,
    y: ctx.y - size,
    size,
    font: ctx.fonts.regular,
    color: muted,
  })
  const startX = MARGIN + labelWidth
  ctx.page.drawLine({
    start: { x: startX, y: ctx.y - size - 2 },
    end: { x: A4.width - MARGIN, y: ctx.y - size - 2 },
    thickness: 0.7,
    color: line,
  })
  ctx.y -= 18
}

function drawBlankLines(ctx: DrawContext, count: number): void {
  for (let i = 0; i < count; i += 1) {
    ensureSpace(ctx, 18)
    ctx.page.drawLine({
      start: { x: MARGIN, y: ctx.y - 12 },
      end: { x: A4.width - MARGIN, y: ctx.y - 12 },
      thickness: 0.7,
      color: line,
    })
    ctx.y -= 18
  }
}

function drawBlankTable(ctx: DrawContext, rows = 5): void {
  const cols = [
    { label: '№', x: MARGIN, w: 24 },
    { label: 'Наименование', x: MARGIN + 24, w: 240 },
    { label: 'Ед.', x: MARGIN + 264, w: 46 },
    { label: 'Кол-во', x: MARGIN + 310, w: 50 },
    { label: 'Цена', x: MARGIN + 360, w: 72 },
    { label: 'Сумма', x: MARGIN + 432, w: A4.width - MARGIN * 2 - 432 },
  ]
  ensureSpace(ctx, 22 + rows * 20)
  ctx.page.drawRectangle({
    x: MARGIN,
    y: ctx.y - 16,
    width: A4.width - MARGIN * 2,
    height: 18,
    color: rgb(0.93, 0.95, 0.93),
  })
  for (const col of cols) {
    ctx.page.drawText(col.label, { x: col.x + 3, y: ctx.y - 12, size: 8, font: ctx.fonts.bold, color: muted })
  }
  ctx.y -= 18

  for (let r = 0; r < rows; r += 1) {
    const topY = ctx.y
    const bottomY = ctx.y - 20
    ctx.page.drawLine({ start: { x: MARGIN, y: bottomY }, end: { x: A4.width - MARGIN, y: bottomY }, thickness: 0.6, color: line })
    ctx.page.drawText(String(r + 1), { x: MARGIN + 4, y: topY - 14, size: 8, font: ctx.fonts.regular, color: muted })
    for (const col of cols) {
      ctx.page.drawLine({ start: { x: col.x, y: topY }, end: { x: col.x, y: bottomY }, thickness: 0.5, color: line })
    }
    ctx.page.drawLine({ start: { x: A4.width - MARGIN, y: topY }, end: { x: A4.width - MARGIN, y: bottomY }, thickness: 0.5, color: line })
    ctx.y = bottomY
  }
  ctx.y -= 8
}

function drawSignaturePair(ctx: DrawContext, leftTitle: string, rightTitle: string): void {
  ensureSpace(ctx, 56)
  const rightX = MARGIN + 265
  ctx.page.drawText(leftTitle, { x: MARGIN, y: ctx.y - 10, size: 10, font: ctx.fonts.bold, color: ink })
  ctx.page.drawText(rightTitle, { x: rightX, y: ctx.y - 10, size: 10, font: ctx.fonts.bold, color: ink })
  ctx.y -= 32
  ctx.page.drawLine({ start: { x: MARGIN, y: ctx.y }, end: { x: MARGIN + 230, y: ctx.y }, thickness: 0.7, color: line })
  ctx.page.drawLine({ start: { x: rightX, y: ctx.y }, end: { x: A4.width - MARGIN, y: ctx.y }, thickness: 0.7, color: line })
  ctx.y -= 12
  ctx.page.drawText('подпись / расшифровка', { x: MARGIN, y: ctx.y, size: 8, font: ctx.fonts.regular, color: muted })
  ctx.page.drawText('подпись / расшифровка', { x: rightX, y: ctx.y, size: 8, font: ctx.fonts.regular, color: muted })
  ctx.y -= 14
}

export async function buildBlankPdf(doc: DocType): Promise<Uint8Array> {
  const { pdf, fonts, page } = await createPdfDocument()
  const ctx: DrawContext = { pdf, page, fonts, y: A4.height - MARGIN }

  if (doc === 'schet') {
    drawText(ctx, 'СЧЁТ НА ОПЛАТУ', { size: 18, bold: true, color: accent })
    drawText(ctx, '№ ____________ от «____» __________________ 20___ г.', { size: 11, bold: true })
    ctx.y -= 6
    drawRule(ctx, accent)

    drawText(ctx, 'Исполнитель / получатель платежа', { size: 9, bold: true, color: muted })
    ctx.y -= 2
    drawFillLine(ctx, 'ФИО / наименование')
    drawFillLine(ctx, 'ИНН / статус (НПД, ИП)')
    drawFillLine(ctx, 'Банк')
    drawFillLine(ctx, 'БИК')
    drawFillLine(ctx, 'Расчётный счёт')
    drawFillLine(ctx, 'Корр. счёт')
    ctx.y -= 4
    drawRule(ctx)

    drawText(ctx, 'Плательщик', { size: 9, bold: true, color: muted })
    ctx.y -= 2
    drawFillLine(ctx, 'Наименование / ФИО')
    drawFillLine(ctx, 'ИНН')
    drawFillLine(ctx, 'Адрес')
    ctx.y -= 6

    drawBlankTable(ctx, 5)
    drawFillLine(ctx, 'Итого к оплате (₽)', 130)
    drawFillLine(ctx, 'Сумма прописью', 130)
    drawText(ctx, 'Без НДС (исполнитель применяет налог на профессиональный доход по 422-ФЗ).', { size: 9, color: muted })
    ctx.y -= 16
    drawFillLine(ctx, 'Исполнитель (подпись / ФИО)', 170)
    return pdf.save()
  }

  if (doc === 'akt') {
    drawText(ctx, 'АКТ ВЫПОЛНЕННЫХ РАБОТ (ОКАЗАННЫХ УСЛУГ)', { size: 15, bold: true, color: accent })
    drawText(ctx, '№ ____________ от «____» __________________ 20___ г.', { size: 11, bold: true })
    ctx.y -= 6
    drawRule(ctx, accent)

    drawFillLine(ctx, 'Основание (договор / счёт)', 160)
    drawFillLine(ctx, 'Исполнитель (ФИО, ИНН)', 160)
    drawFillLine(ctx, 'Заказчик (название, ИНН)', 160)
    ctx.y -= 6

    drawBlankTable(ctx, 5)
    drawFillLine(ctx, 'Итого (₽)', 130)
    drawFillLine(ctx, 'Сумма прописью', 130)
    ctx.y -= 6
    drawText(ctx, 'Вышеперечисленные работы (услуги) выполнены полностью и в срок. Заказчик претензий по объёму, качеству и срокам оказания услуг не имеет.', { size: 10 })
    ctx.y -= 18
    drawSignaturePair(ctx, 'Исполнитель', 'Заказчик')
    return pdf.save()
  }

  if (doc === 'dogovor') {
    drawText(ctx, 'ДОГОВОР ОКАЗАНИЯ УСЛУГ', { size: 17, bold: true, color: accent })
    drawText(ctx, '№ ____________   г. ____________________   «____» __________________ 20___ г.', { size: 10, bold: true })
    ctx.y -= 6
    drawRule(ctx, accent)

    drawFillLine(ctx, 'Заказчик (название / ФИО, ИНН)', 180)
    drawFillLine(ctx, 'Исполнитель (ФИО, ИНН, плательщик НПД)', 215)
    ctx.y -= 6

    drawText(ctx, '1. Предмет договора', { size: 11, bold: true })
    drawText(ctx, 'Исполнитель обязуется оказать Заказчику следующие услуги, а Заказчик — принять и оплатить их:', { size: 9, color: muted })
    drawBlankLines(ctx, 3)

    drawText(ctx, '2. Сроки оказания услуг', { size: 11, bold: true })
    drawFillLine(ctx, 'Начало и окончание', 130)

    drawText(ctx, '3. Стоимость и порядок оплаты', { size: 11, bold: true })
    drawFillLine(ctx, 'Стоимость услуг (₽, без НДС)', 170)
    drawFillLine(ctx, 'Сумма прописью', 130)
    drawFillLine(ctx, 'Порядок оплаты', 130)

    drawText(ctx, '4. Налоговый статус и чек', { size: 11, bold: true })
    drawText(ctx, 'Исполнитель применяет специальный налоговый режим НПД (422-ФЗ), НДС не облагается. После получения оплаты Исполнитель формирует и передаёт Заказчику чек из приложения «Мой налог».', { size: 9 })
    ctx.y -= 8

    drawText(ctx, '5. Реквизиты и подписи сторон', { size: 11, bold: true })
    ctx.y -= 4
    drawFillLine(ctx, 'Реквизиты Исполнителя (счёт, банк, БИК)', 215)
    drawFillLine(ctx, 'Реквизиты Заказчика (адрес / контакты)', 215)
    ctx.y -= 10
    drawSignaturePair(ctx, 'Исполнитель', 'Заказчик')
    return pdf.save()
  }

  // raspiska
  drawText(ctx, 'РАСПИСКА О ПОЛУЧЕНИИ ДЕНЕЖНЫХ СРЕДСТВ', { size: 15, bold: true, color: accent })
  drawText(ctx, 'г. ____________________   «____» __________________ 20___ г.', { size: 10, bold: true })
  ctx.y -= 6
  drawRule(ctx, accent)

  drawFillLine(ctx, 'Я (ФИО получателя)', 150)
  drawFillLine(ctx, 'Паспорт (серия, номер, кем и когда выдан)', 225)
  drawFillLine(ctx, 'Адрес регистрации', 150)
  ctx.y -= 4
  drawFillLine(ctx, 'получил(а) от (ФИО плательщика)', 190)
  drawFillLine(ctx, 'Паспорт плательщика (при необходимости)', 225)
  ctx.y -= 4
  drawFillLine(ctx, 'денежные средства в размере (₽)', 190)
  drawFillLine(ctx, 'Сумма прописью', 150)
  ctx.y -= 4
  drawText(ctx, 'Назначение (в счёт чего переданы деньги):', { size: 10, color: muted })
  drawBlankLines(ctx, 2)
  ctx.y -= 6
  drawText(ctx, 'Денежные средства получены полностью, претензий не имею.', { size: 10 })
  ctx.y -= 24
  drawFillLine(ctx, 'Подпись и расшифровка получателя', 200)
  drawFillLine(ctx, 'Дата', 80)
  return pdf.save()
}

export async function saveBlankPdf(doc: DocType): Promise<void> {
  const bytes = await buildBlankPdf(doc)
  await downloadPdf(bytes, `blank-${doc}.pdf`)
}

export async function buildQrReceiptPdf(input: PaymentQrInput): Promise<Uint8Array> {
  const { pdf, fonts, page } = await createPdfDocument()
  const ctx: DrawContext = { pdf, page, fonts, y: A4.height - MARGIN }

  drawText(ctx, 'КВИТАНЦИЯ С QR-КОДОМ ДЛЯ ОПЛАТЫ', { size: 16, bold: true, color: accent })
  drawText(ctx, 'Стандарт ГОСТ Р 56042-2014 (ST00012)', { size: 10, color: muted })
  ctx.y -= 6
  drawRule(ctx, accent)

  drawKeyValue(ctx, 'Получатель', input.name)
  if (input.payeeInn.trim()) drawKeyValue(ctx, 'ИНН', input.payeeInn)
  if (input.kpp?.trim()) drawKeyValue(ctx, 'КПП', input.kpp)
  drawKeyValue(ctx, 'Расчётный счёт', input.personalAcc)
  drawKeyValue(ctx, 'Банк', input.bankName)
  drawKeyValue(ctx, 'БИК', input.bic)
  drawKeyValue(ctx, 'Корр. счёт', input.correspAcc)
  if (input.purpose?.trim()) drawKeyValue(ctx, 'Назначение платежа', input.purpose)
  if (input.amount !== undefined && input.amount > 0) {
    drawKeyValue(ctx, 'Сумма', `${formatMoney(input.amount)} ₽`)
  }

  if (canBuildPaymentQr(input)) {
    ctx.y -= 10
    drawRule(ctx)
    const payload = buildSt00012Payload(input)
    const pngBytes = await qrPngBytes(payload)
    const qrImage = await pdf.embedPng(pngBytes)
    const qrSize = 160
    ensureSpace(ctx, qrSize + 26)
    ctx.page.drawImage(qrImage, {
      x: MARGIN,
      y: ctx.y - qrSize,
      width: qrSize,
      height: qrSize,
    })
    ctx.page.drawText('Оплата по QR-коду (ГОСТ ST00012)', {
      x: MARGIN + qrSize + 18,
      y: ctx.y - 24,
      size: 11,
      font: ctx.fonts.bold,
      color: ink,
    })
    ctx.page.drawText('Откройте приложение вашего банка,', {
      x: MARGIN + qrSize + 18,
      y: ctx.y - 44,
      size: 10,
      font: ctx.fonts.regular,
      color: muted,
    })
    ctx.page.drawText('выберите «Оплата по QR» и наведите', {
      x: MARGIN + qrSize + 18,
      y: ctx.y - 59,
      size: 10,
      font: ctx.fonts.regular,
      color: muted,
    })
    ctx.page.drawText('камеру на код — реквизиты заполнятся сами.', {
      x: MARGIN + qrSize + 18,
      y: ctx.y - 74,
      size: 10,
      font: ctx.fonts.regular,
      color: muted,
    })
    ctx.y -= qrSize + 16
  }

  return pdf.save()
}

export async function saveQrReceiptPdf(input: PaymentQrInput): Promise<void> {
  const bytes = await buildQrReceiptPdf(input)
  await downloadPdf(bytes, 'qr-kvitanciya.pdf')
}
