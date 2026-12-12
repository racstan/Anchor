import { describe, expect, it } from 'vitest'
import { isThemeChoice, readStoredThemeChoice, resolveTheme, themeNeedsPlus } from './theme'

const storage = (value: string | null) => ({ getItem: () => value })

describe('resolveTheme', () => {
  it('follows the system when the choice is System', () => {
    expect(resolveTheme('system', true, false)).toBe('dark')
    expect(resolveTheme('system', false, false)).toBe('light')
  })

  it('never gates Light or Dark behind Plus', () => {
    expect(resolveTheme('light', true, false)).toBe('light')
    expect(resolveTheme('dark', false, false)).toBe('dark')
    expect(themeNeedsPlus('light')).toBe(false)
    expect(themeNeedsPlus('dark')).toBe(false)
    expect(themeNeedsPlus('system')).toBe(false)
  })

  it('shows Dark for Dusk without Plus, Dusk with it', () => {
    expect(resolveTheme('dusk', false, false)).toBe('dark')
    expect(resolveTheme('dusk', false, true)).toBe('dusk')
    expect(themeNeedsPlus('dusk')).toBe(true)
  })
})

describe('readStoredThemeChoice', () => {
  it('defaults to System when nothing valid is stored', () => {
    expect(readStoredThemeChoice(storage(null))).toBe('system')
    expect(readStoredThemeChoice(storage('sepia'))).toBe('system')
    expect(readStoredThemeChoice(undefined)).toBe('system')
  })

  it('keeps a stored choice, including older light/dark/dusk values', () => {
    for (const value of ['system', 'light', 'dark', 'dusk']) expect(readStoredThemeChoice(storage(value))).toBe(value)
  })

  it('survives storage that throws', () => {
    expect(readStoredThemeChoice({ getItem: () => { throw new Error('blocked') } })).toBe('system')
  })
})

describe('isThemeChoice', () => {
  it('accepts only the four choices', () => {
    expect(isThemeChoice('system')).toBe(true)
    expect(isThemeChoice('auto')).toBe(false)
    expect(isThemeChoice(undefined)).toBe(false)
  })
})
