import { createId } from './id'
export type SellerStatus = 'self_employed' | 'ip' | 'individual'
export type PaymentMethod = 'phone' | 'bank' | 'cash'

export interface SellerProfile {
  name: string
  status: SellerStatus
  inn: string
  bankName: string
  bik: string
  account: string
  corrAccount: string
  address: string
  phone: string
  email: string
  paymentMethod?: PaymentMethod
}

export interface Counterparty {
  id: string
  name: string
  inn: string
  address: string
  phone: string
  email: string
}

export interface LineItem {
  id: string
  name: string
  unit: string
  quantity: number
  price: number
}

export interface InvoiceData {
  number: string
  date: string
  seller: SellerProfile
  buyer: Counterparty
  items: LineItem[]
  notes: string
}

export interface ActData {
  number: string
  date: string
  city: string
  contractor: SellerProfile
  client: Counterparty
  items: LineItem[]
  notes: string
}

export interface ContractData {
  number: string
  date: string
  city: string
  contractor: SellerProfile
  client: Counterparty
  subject: string
  scope: string
  startDate: string
  endDate: string
  price: number
  paymentTerms: string
}

export interface ReceiptData {
  number: string
  date: string
  city: string
  receiver: SellerProfile
  payerName: string
  payerPassport: string
  amount: number
  purpose: string
}

export interface DocumentCounters {
  invoice: number
  act: number
  contract: number
  receipt: number
}

export const emptySeller = (): SellerProfile => ({
  name: '',
  status: 'self_employed',
  inn: '',
  bankName: '',
  bik: '',
  account: '',
  corrAccount: '',
  address: '',
  phone: '',
  email: '',
  paymentMethod: 'phone',
})

export const emptyCounterparty = (): Counterparty => ({
  id: '',
  name: '',
  inn: '',
  address: '',
  phone: '',
  email: '',
})

export const emptyItem = (): LineItem => ({
  id: createId(),
  name: '',
  unit: 'усл.',
  quantity: 1,
  price: 0,
})
