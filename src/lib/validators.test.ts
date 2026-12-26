import { describe, expect, it } from 'vitest'
import { bikHint, innHint, isValidBik, isValidInn } from './validators'

describe('INN checksum', () => {
  it('accepts valid 10-digit and 12-digit INN', () => {
    expect(isValidInn('7707083893')).toBe(true)
    expect(isValidInn('500100732259')).toBe(true)
  })

  it('rejects wrong length and broken checksum', () => {
    expect(isValidInn('123')).toBe(false)
    expect(isValidInn('7707083894')).toBe(false)
    expect(isValidInn('500100732258')).toBe(false)
    expect(innHint('7707083894')).toMatch(/контрольн/i)
  })
})

describe('BIK validation', () => {
  it('accepts a 9-digit BIK', () => {
    expect(isValidBik('044525225')).toBe(true)
    expect(bikHint('044525225')).toBeNull()
  })

  it('hints when BIK is not 9 digits', () => {
    expect(isValidBik('04452522')).toBe(false)
    expect(bikHint('123')).toMatch(/9 цифр/)
  })
})
