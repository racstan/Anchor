import { describe, expect, it } from 'vitest'
import { hashPin, isValidPin, verifyPin } from './security'

describe('device PINs', () => {
  it('accepts only four to six digits', () => {
    expect(isValidPin('1234')).toBe(true)
    expect(isValidPin('123456')).toBe(true)
    expect(isValidPin('123')).toBe(false)
    expect(isValidPin('1234567')).toBe(false)
    expect(isValidPin('12ab')).toBe(false)
  })

  it('stores a digest and verifies the original PIN', async () => {
    const digest = await hashPin('4821')

    expect(digest).toHaveLength(64)
    expect(digest).not.toBe('4821')
    expect(await verifyPin('4821', digest)).toBe(true)
    expect(await verifyPin('4822', digest)).toBe(false)
  })
})

describe('wrong-PIN lockout', () => {
  it('allows five free tries, then doubles from 30 seconds up to 15 minutes', async () => {
    const { lockoutAfter } = await import('./security')
    expect([1, 4].map(lockoutAfter)).toEqual([0, 0])
    expect(lockoutAfter(5)).toBe(30_000)
    expect(lockoutAfter(6)).toBe(60_000)
    expect(lockoutAfter(7)).toBe(120_000)
    expect(lockoutAfter(20)).toBe(15 * 60_000)
  })
})
