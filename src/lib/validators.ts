export function digitsOnly(value: string): string {
  return value.replace(/\D/g, '')
}

function weightedCheck(digits: string, coefficients: number[]): number {
  const sum = coefficients.reduce((acc, coeff, index) => acc + coeff * Number(digits[index]), 0)
  return (sum % 11) % 10
}

export function isValidInn(value: string): boolean {
  const inn = digitsOnly(value)
  if (!/^\d{10}$|^\d{12}$/.test(inn)) return false
  if (inn.length === 10) {
    return weightedCheck(inn, [2, 4, 10, 3, 5, 9, 4, 6, 8]) === Number(inn[9])
  }
  const n11 = weightedCheck(inn, [7, 2, 4, 10, 3, 5, 9, 4, 6, 8])
  const n12 = weightedCheck(inn, [3, 7, 2, 4, 10, 3, 5, 9, 4, 6, 8])
  return n11 === Number(inn[10]) && n12 === Number(inn[11])
}

export function innHint(value: string): string | null {
  const inn = digitsOnly(value)
  if (!inn) return null
  if (inn.length !== 10 && inn.length !== 12) {
    return 'ИНН должен содержать 10 цифр для организации или 12 цифр для физлица и ИП.'
  }
  if (!isValidInn(inn)) {
    return 'Похоже, контрольная сумма ИНН не сходится. Проверьте номер — это мягкая подсказка, документ всё равно можно скачать.'
  }
  return null
}

export function isValidBik(value: string): boolean {
  const bik = digitsOnly(value)
  return /^\d{9}$/.test(bik)
}

export function bikHint(value: string): string | null {
  const bik = digitsOnly(value)
  if (!bik) return null
  if (!isValidBik(bik)) {
    return 'БИК должен содержать ровно 9 цифр.'
  }
  if (!bik.startsWith('04')) {
    return 'Обычно российский БИК начинается с 04. Проверьте номер банка.'
  }
  return null
}

const CBR_WEIGHTS = [7, 1, 3, 7, 1, 3, 7, 1, 3, 7, 1, 3, 7, 1, 3, 7, 1, 3, 7, 1, 3, 7, 1]

function cbrKeyOk(prefix: string, account: string): boolean {
  const digits = prefix + account
  if (digits.length !== 23 || !/^\d{23}$/.test(digits)) return false
  let sum = 0
  for (let i = 0; i < 23; i += 1) {
    sum += (Number(digits[i]) * CBR_WEIGHTS[i]) % 10
  }
  return sum % 10 === 0
}

/** Контрольный ключ расчётного счёта: последние 3 цифры БИК + 20 цифр счёта. */
export function isValidAccount(account: string, bik: string): boolean {
  const acc = digitsOnly(account)
  const bic = digitsOnly(bik)
  if (acc.length !== 20 || !isValidBik(bic)) return false
  return cbrKeyOk(bic.slice(6, 9), acc)
}

/** Контрольный ключ корр. счёта: «0» + 5-я и 6-я цифры БИК + 20 цифр счёта. */
export function isValidCorrAccount(corrAccount: string, bik: string): boolean {
  const acc = digitsOnly(corrAccount)
  const bic = digitsOnly(bik)
  if (acc.length !== 20 || !isValidBik(bic)) return false
  return cbrKeyOk('0' + bic.slice(4, 6), acc)
}

export function accountHint(value: string, label: string, bik?: string): string | null {
  const account = digitsOnly(value)
  if (!account) return null
  if (account.length !== 20) {
    return `${label} обычно содержит 20 цифр.`
  }
  if (bik && isValidBik(bik) && !isValidAccount(account, bik)) {
    return 'Контрольный ключ расчётного счёта не сходится с БИК — проверьте цифры, банк может отклонить платёж.'
  }
  return null
}

export function corrAccountHint(value: string, bik?: string): string | null {
  const account = digitsOnly(value)
  if (!account) return null
  if (account.length !== 20) {
    return 'Корр. счёт обычно содержит 20 цифр.'
  }
  if (bik && isValidBik(bik) && !isValidCorrAccount(account, bik)) {
    return 'Контрольный ключ корр. счёта не сходится с БИК — проверьте цифры, банк может отклонить платёж.'
  }
  return null
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export function emailHint(value: string): string | null {
  const email = value.trim()
  if (!email) return null
  if (!EMAIL_RE.test(email)) {
    return 'Проверьте формат электронной почты (например, name@example.com).'
  }
  return null
}

export function phoneHint(value: string): string | null {
  if (!value.trim()) return null
  const digits = digitsOnly(value)
  if (digits.length < 10 || digits.length > 15) {
    return 'Проверьте номер телефона (обычно 11 цифр, начиная с +7 или 8).'
  }
  if (digits.length === 11 && digits[0] !== '7' && digits[0] !== '8') {
    return 'Проверьте номер телефона (обычно 11 цифр, начиная с +7 или 8).'
  }
  return null
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

export function dateRangeHint(startDate: string, endDate: string): string | null {
  if (!ISO_DATE.test(startDate) || !ISO_DATE.test(endDate)) return null
  if (endDate < startDate) {
    return 'Дата окончания раньше даты начала работ — проверьте сроки.'
  }
  return null
}

export function kppHint(value: string): string | null {
  const kpp = digitsOnly(value)
  if (!kpp) return null
  if (kpp.length !== 9) {
    return 'КПП организации содержит ровно 9 цифр.'
  }
  return null
}
