import { describe, expect, it } from 'vitest'
import { formatMoney, fromCents, lineTotalCents, sumCents, toCents } from '~/lib/money'

describe('money', () => {
  it('parses Shopify decimal strings into exact cents', () => {
    expect(toCents('240.00')).toBe(24000)
    expect(toCents('0.1')).toBe(10)
    expect(toCents('19.99')).toBe(1999)
    expect(toCents('5')).toBe(500)
    expect(toCents('-3.5')).toBe(-350)
    expect(() => toCents('abc')).toThrow()
  })

  it('round-trips cents to strings', () => {
    expect(fromCents(24000)).toBe('240.00')
    expect(fromCents(5)).toBe('0.05')
    expect(fromCents(-350)).toBe('-3.50')
  })

  it('totals lines without floating point drift', () => {
    // 0.1 + 0.2 in floats is 0.30000000000000004; in cents it is 30.
    expect(sumCents([toCents('0.10'), toCents('0.20')])).toBe(30)
    expect(lineTotalCents({ amount: '19.99', currencyCode: 'USD' }, 3)).toBe(5997)
  })

  it('formats for display', () => {
    expect(formatMoney({ amount: '240.00', currencyCode: 'USD' })).toBe('$240')
    expect(formatMoney({ amount: '59.97', currencyCode: 'USD' })).toBe('$59.97')
    expect(formatMoney({ amount: '1240.00', currencyCode: 'USD' }, { trimZeroCents: false })).toBe('$1,240.00')
  })
})
