import { describe, expect, it } from 'vitest'
import { integerToWords, pluralForm, rublesInWords } from './words'

describe('pluralForm', () => {
  it('handles Russian plural rules', () => {
    expect(pluralForm(1, 'рубль', 'рубля', 'рублей')).toBe('рубль')
    expect(pluralForm(2, 'рубль', 'рубля', 'рублей')).toBe('рубля')
    expect(pluralForm(5, 'рубль', 'рубля', 'рублей')).toBe('рублей')
    expect(pluralForm(11, 'рубль', 'рубля', 'рублей')).toBe('рублей')
    expect(pluralForm(21, 'рубль', 'рубля', 'рублей')).toBe('рубль')
  })
})

describe('rublesInWords', () => {
  it('covers required edge cases', () => {
    expect(rublesInWords(0)).toBe('Ноль рублей 00 копеек')
    expect(rublesInWords(1)).toBe('Один рубль 00 копеек')
    expect(rublesInWords(2)).toBe('Два рубля 00 копеек')
    expect(rublesInWords(5)).toBe('Пять рублей 00 копеек')
    expect(rublesInWords(11)).toBe('Одиннадцать рублей 00 копеек')
    expect(rublesInWords(12)).toBe('Двенадцать рублей 00 копеек')
    expect(rublesInWords(19)).toBe('Девятнадцать рублей 00 копеек')
    expect(rublesInWords(21)).toBe('Двадцать один рубль 00 копеек')
    expect(rublesInWords(1000)).toBe('Одна тысяча рублей 00 копеек')
    expect(rublesInWords(1_000_000)).toBe('Один миллион рублей 00 копеек')
  })

  it('formats kopecks with gender and plural agreement', () => {
    expect(rublesInWords(1.01)).toBe('Один рубль 01 копейка')
    expect(rublesInWords(2.02)).toBe('Два рубля 02 копейки')
    expect(rublesInWords(5.05)).toBe('Пять рублей 05 копеек')
    expect(rublesInWords(0.11)).toBe('Ноль рублей 11 копеек')
    expect(rublesInWords(21.21)).toBe('Двадцать один рубль 21 копейка')
  })

  it('uses feminine forms for thousands', () => {
    expect(integerToWords(2000)).toBe('две тысячи')
    expect(rublesInWords(2000)).toBe('Две тысячи рублей 00 копеек')
  })
})
