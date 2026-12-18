import type { Money } from './shopify/types'

// Money math in whole cents, so totals never pick up floating-point drift
// (0.1 + 0.2 style errors). Shopify sends amounts as decimal strings.

export function toCents(amount: string): number {
  const match = /^(-)?(\d+)(?:\.(\d{1,2})\d*)?$/.exec(amount.trim())
  if (!match) throw new Error(`Not a money amount: "${amount}"`)
  const [, sign, whole, fraction = ''] = match
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'))
  return sign ? -cents : cents
}

export function fromCents(cents: number): string {
  const sign = cents < 0 ? '-' : ''
  const abs = Math.abs(Math.round(cents))
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`
}

export function money(cents: number, currencyCode = 'USD'): Money {
  return { amount: fromCents(cents), currencyCode }
}

export function lineTotalCents(unit: Money, quantity: number): number {
  return toCents(unit.amount) * quantity
}

export function sumCents(values: number[]): number {
  return values.reduce((total, value) => total + value, 0)
}

const formatters = new Map<string, Intl.NumberFormat>()

export function formatMoney(value: Money, { trimZeroCents = true } = {}): string {
  const cents = toCents(value.amount)
  const showCents = !(trimZeroCents && cents % 100 === 0)
  const key = `${value.currencyCode}:${showCents}`
  let formatter = formatters.get(key)
  if (!formatter) {
    formatter = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: value.currencyCode,
      minimumFractionDigits: showCents ? 2 : 0,
      maximumFractionDigits: showCents ? 2 : 0,
    })
    formatters.set(key, formatter)
  }
  return formatter.format(cents / 100)
}
