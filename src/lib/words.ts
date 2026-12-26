const ONES_M = ['', 'один', 'два', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь', 'девять']
const ONES_F = ['', 'одна', 'две', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь', 'девять']
const TEENS = [
  'десять',
  'одиннадцать',
  'двенадцать',
  'тринадцать',
  'четырнадцать',
  'пятнадцать',
  'шестнадцать',
  'семнадцать',
  'восемнадцать',
  'девятнадцать',
]
const TENS = ['', '', 'двадцать', 'тридцать', 'сорок', 'пятьдесят', 'шестьдесят', 'семьдесят', 'восемьдесят', 'девяносто']
const HUNDREDS = ['', 'сто', 'двести', 'триста', 'четыреста', 'пятьсот', 'шестьсот', 'семьсот', 'восемьсот', 'девятьсот']

type Scale = {
  one: string
  few: string
  many: string
  feminine: boolean
}

const SCALES: Scale[] = [
  { one: '', few: '', many: '', feminine: false },
  { one: 'тысяча', few: 'тысячи', many: 'тысяч', feminine: true },
  { one: 'миллион', few: 'миллиона', many: 'миллионов', feminine: false },
  { one: 'миллиард', few: 'миллиарда', many: 'миллиардов', feminine: false },
]

export function pluralForm(n: number, one: string, few: string, many: string): string {
  const abs = Math.abs(Math.trunc(n))
  const n100 = abs % 100
  const n10 = abs % 10
  if (n100 >= 11 && n100 <= 19) return many
  if (n10 === 1) return one
  if (n10 >= 2 && n10 <= 4) return few
  return many
}

function triadToWords(value: number, feminine: boolean): string {
  const n = value % 1000
  if (n === 0) return ''
  const parts: string[] = []
  const hundreds = Math.floor(n / 100)
  const rest = n % 100
  if (hundreds) parts.push(HUNDREDS[hundreds])
  if (rest >= 10 && rest <= 19) {
    parts.push(TEENS[rest - 10])
  } else {
    const tens = Math.floor(rest / 10)
    const ones = rest % 10
    if (tens) parts.push(TENS[tens])
    if (ones) parts.push((feminine ? ONES_F : ONES_M)[ones])
  }
  return parts.join(' ')
}

export function integerToWords(value: number, feminine = false): string {
  const n = Math.trunc(Math.abs(value))
  if (n === 0) return 'ноль'

  const parts: string[] = []
  let rest = n
  let scaleIndex = 0

  while (rest > 0 && scaleIndex < SCALES.length) {
    const triad = rest % 1000
    if (triad > 0) {
      const scale = SCALES[scaleIndex]
      const words = triadToWords(triad, scaleIndex === 0 ? feminine : scale.feminine)
      const scaleWord =
        scaleIndex === 0 ? '' : pluralForm(triad, scale.one, scale.few, scale.many)
      parts.unshift([words, scaleWord].filter(Boolean).join(' '))
    }
    rest = Math.floor(rest / 1000)
    scaleIndex += 1
  }

  return parts.join(' ')
}

function capitalize(text: string): string {
  if (!text) return text
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export function rublesInWords(amount: number): string {
  const totalKopecks = Math.round(Math.abs(amount) * 100)
  const rubles = Math.floor(totalKopecks / 100)
  const kopecks = totalKopecks % 100
  const rubWords = integerToWords(rubles, false)
  const rubUnit = pluralForm(rubles, 'рубль', 'рубля', 'рублей')
  const kopUnit = pluralForm(kopecks, 'копейка', 'копейки', 'копеек')
  const kopDigits = String(kopecks).padStart(2, '0')
  return capitalize(`${rubWords} ${rubUnit} ${kopDigits} ${kopUnit}`)
}
