import type { ActData, ContractData, InvoiceData, ReceiptData } from './types'
import { itemsTotal } from './money'
import { resolvePaymentMethod } from './profile'

function missing(label: string, value: string): string | null {
  return value.trim() ? null : label
}

export function invoiceDownloadWarnings(data: InvoiceData): string[] {
  return [
    missing('имя исполнителя', data.seller.name),
    missing('имя заказчика', data.buyer.name),
    itemsTotal(data.items) === 0 ? 'сумма счёта' : null,
    resolvePaymentMethod(data.seller) === 'phone' ? missing('телефон для оплаты', data.seller.phone) : null,
  ].filter((item): item is string => Boolean(item))
}

export function actDownloadWarnings(data: ActData): string[] {
  return [
    missing('имя исполнителя', data.contractor.name),
    missing('имя заказчика', data.client.name),
    itemsTotal(data.items) === 0 ? 'сумма акта' : null,
  ].filter((item): item is string => Boolean(item))
}

export function contractDownloadWarnings(data: ContractData): string[] {
  return [
    missing('имя исполнителя', data.contractor.name),
    missing('имя заказчика', data.client.name),
    missing('предмет договора', data.subject),
    data.price === 0 ? 'стоимость' : null,
  ].filter((item): item is string => Boolean(item))
}

export function receiptDownloadWarnings(data: ReceiptData): string[] {
  return [
    missing('имя получателя', data.receiver.name),
    missing('имя плательщика', data.payerName),
    data.amount === 0 ? 'сумма' : null,
  ].filter((item): item is string => Boolean(item))
}
