import { createId } from './id'
import type { ActData, ContractData, InvoiceData, ReceiptData } from './types'
import { todayIso } from './dates'

export function sampleInvoice(number: string): InvoiceData {
  return {
    number,
    date: todayIso(),
    seller: {
      name: 'Иванова Анна Сергеевна',
      status: 'self_employed',
      inn: '500100732259',
      bankName: 'ПАО Сбербанк',
      bik: '044525225',
      account: '40817810700000000001',
      corrAccount: '30101810400000000225',
      address: 'г. Москва',
      phone: '+7 900 000-00-00',
      email: 'anna@example.ru',
      paymentMethod: 'bank',
    },
    buyer: {
      id: '',
      name: 'ООО «Северная мастерская»',
      inn: '7707083893',
      address: 'г. Москва, ул. Примерная, 1',
      phone: '',
      email: '',
    },
    items: [
      { id: createId(), name: 'Дизайн лендинга', unit: 'усл.', quantity: 1, price: 25000 },
      { id: createId(), name: 'Правки макета', unit: 'час', quantity: 3, price: 1500 },
    ],
    notes: 'Оплата в течение 5 рабочих дней.',
  }
}

export function invoiceToAct(invoice: InvoiceData, number: string): ActData {
  return {
    number,
    date: invoice.date,
    city: invoice.seller.address || '',
    contractor: invoice.seller,
    client: invoice.buyer,
    items: invoice.items.map((item) => ({ ...item, id: createId() })),
    notes: invoice.notes,
  }
}

export function sampleContract(number: string): ContractData {
  const invoice = sampleInvoice(number)
  return {
    number,
    date: todayIso(),
    city: 'г. Москва',
    contractor: invoice.seller,
    client: invoice.buyer,
    subject: 'дизайн и вёрстка посадочной страницы',
    scope: 'Исполнитель готовит макет, адаптирует его под мобильные экраны и передаёт исходники Заказчику.',
    startDate: todayIso(),
    endDate: todayIso(),
    price: 29500,
    paymentTerms: '50% предоплата, остаток — после подписания акта и передачи чека из «Мой налог».',
  }
}

export function sampleReceipt(number: string): ReceiptData {
  const invoice = sampleInvoice(number)
  return {
    number,
    date: todayIso(),
    city: 'г. Москва',
    receiver: invoice.seller,
    payerName: 'Петров Сергей Иванович',
    payerPassport: '',
    amount: 15000,
    purpose: 'оплата услуг по дизайну',
  }
}
