import { toKopecks } from './money'
import { digitsOnly } from './validators'

export interface PaymentQrInput {
  name: string
  personalAcc: string
  bankName: string
  bic: string
  correspAcc: string
  payeeInn: string
  kpp?: string
  amount?: number
  purpose?: string
}

function sanitizeField(value: string, maxLength: number): string {
  return value.replace(/\|/g, ' ').replace(/\s+/g, ' ').trim().slice(0, maxLength)
}

export function buildSt00012Payload(input: PaymentQrInput): string {
  const fields = [
    'ST00012',
    `Name=${sanitizeField(input.name, 160)}`,
    `PersonalAcc=${digitsOnly(input.personalAcc).slice(0, 20)}`,
    `BankName=${sanitizeField(input.bankName, 45)}`,
    `BIC=${digitsOnly(input.bic).slice(0, 9)}`,
    `CorrespAcc=${digitsOnly(input.correspAcc).slice(0, 20)}`,
  ]
  const inn = digitsOnly(input.payeeInn).slice(0, 12)
  if (inn) {
    fields.push(`PayeeINN=${inn}`)
  }
  const kpp = digitsOnly(input.kpp ?? '').slice(0, 9)
  if (kpp) {
    fields.push(`KPP=${kpp}`)
  }
  if (input.amount !== undefined && input.amount > 0) {
    fields.push(`Sum=${toKopecks(input.amount)}`)
  }
  if (input.purpose?.trim()) {
    fields.push(`Purpose=${sanitizeField(input.purpose, 210)}`)
  }
  return fields.join('|')
}

export function canBuildPaymentQr(input: PaymentQrInput): boolean {
  return Boolean(
    input.name.trim() &&
      digitsOnly(input.personalAcc).length === 20 &&
      input.bankName.trim() &&
      digitsOnly(input.bic).length === 9 &&
      digitsOnly(input.correspAcc).length === 20,
  )
}
