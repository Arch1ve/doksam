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

export function accountHint(value: string, label: string): string | null {
  const account = digitsOnly(value)
  if (!account) return null
  if (account.length !== 20) {
    return `${label} обычно содержит 20 цифр.`
  }
  return null
}
