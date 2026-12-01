import { describe, expect, it } from 'vitest'
import { licenseEndpointFor, licenseFormFor } from './license-endpoints'
import {
  EMPTY_PLAN_STATE,
  LEGACY_GRANT_END_MS,
  OFFLINE_GRACE_MS,
  REVALIDATE_AFTER_MS,
  applyActivation,
  applyLegacyCheck,
  applyValidation,
  clearLicense,
  effectiveTheme,
  hasPlus,
  needsRevalidation,
  normalizePlanState,
  parseLicenseResponse,
  planLabel,
} from './plan'
import type { PlanState } from './plan'

const NOW = Date.UTC(2026, 11, 1)
const DAY = 24 * 60 * 60 * 1000

const active = (overrides: Partial<PlanState> = {}): PlanState => ({
  ...EMPTY_PLAN_STATE,
  licenseKey: 'key',
  instanceId: 'inst',
  kind: 'yearly',
  lastValidatedAt: NOW,
  ...overrides,
})

describe('early access before payments are live', () => {
  it('unlocks Plus for every device and says so', () => {
    expect(hasPlus(EMPTY_PLAN_STATE, NOW, false)).toBe(true)
    expect(planLabel(EMPTY_PLAN_STATE, NOW, false)).toBe('Plus (early access)')
  })
})

describe('hasPlus', () => {
  it('is false on Free', () => {
    expect(hasPlus(EMPTY_PLAN_STATE, NOW, true)).toBe(false)
    expect(planLabel(EMPTY_PLAN_STATE, NOW, true)).toBe('Free')
  })

  it('is true for an active key and for lifetime', () => {
    expect(hasPlus(active(), NOW, true)).toBe(true)
    expect(hasPlus(active({ kind: 'lifetime' }), NOW + 5 * DAY, true)).toBe(true)
  })

  it('keeps working for 30 days after the last successful check, then drops', () => {
    expect(hasPlus(active(), NOW + OFFLINE_GRACE_MS, true)).toBe(true)
    expect(hasPlus(active(), NOW + OFFLINE_GRACE_MS + 1, true)).toBe(false)
  })

  it('drops to Free for an invalid key', () => {
    expect(hasPlus(active({ invalid: true }), NOW, true)).toBe(false)
  })

  it('needs an instance and a validation time', () => {
    expect(hasPlus(active({ instanceId: null }), NOW, true)).toBe(false)
    expect(hasPlus(active({ lastValidatedAt: null }), NOW, true)).toBe(false)
  })

  it('honours the legacy grant until 2027-03-31 only', () => {
    const legacy = { ...EMPTY_PLAN_STATE, legacyChecked: true, legacyGrant: true }
    expect(hasPlus(legacy, NOW, true)).toBe(true)
    expect(planLabel(legacy, NOW, true)).toBe('Plus (legacy grant)')
    expect(hasPlus(legacy, LEGACY_GRANT_END_MS, true)).toBe(true)
    expect(hasPlus(legacy, LEGACY_GRANT_END_MS + 1, true)).toBe(false)
  })

  it('lets a valid key outlive the legacy grant', () => {
    const both = active({ legacyChecked: true, legacyGrant: true })
    expect(hasPlus(both, LEGACY_GRANT_END_MS + 1, true)).toBe(false) // grace expired by then
    expect(hasPlus({ ...both, lastValidatedAt: LEGACY_GRANT_END_MS }, LEGACY_GRANT_END_MS + DAY, true)).toBe(true)
  })
})

describe('legacy check', () => {
  it('records the grant once', () => {
    const first = applyLegacyCheck(EMPTY_PLAN_STATE, true)
    expect(first.legacyGrant).toBe(true)
    expect(applyLegacyCheck(first, false)).toBe(first)
  })

  it('gives nothing to a device without sync', () => {
    expect(applyLegacyCheck(EMPTY_PLAN_STATE, false).legacyGrant).toBe(false)
  })
})

describe('state handling', () => {
  it('normalises junk', () => {
    expect(normalizePlanState(null)).toEqual(EMPTY_PLAN_STATE)
    expect(normalizePlanState({ licenseKey: 5, kind: 'weekly', lastValidatedAt: 'x' })).toEqual(EMPTY_PLAN_STATE)
  })

  it('schedules weekly re-validation', () => {
    expect(needsRevalidation(active(), NOW + REVALIDATE_AFTER_MS - 1)).toBe(false)
    expect(needsRevalidation(active(), NOW + REVALIDATE_AFTER_MS)).toBe(true)
    expect(needsRevalidation(EMPTY_PLAN_STATE, NOW)).toBe(false)
  })

  it('refreshes on success, drops on invalid, ignores unreachable', () => {
    const state = active({ lastValidatedAt: NOW - 8 * DAY })
    expect(applyValidation(state, { ok: true, instanceId: null, kind: null }, NOW).lastValidatedAt).toBe(NOW)
    expect(applyValidation(state, { ok: false, reason: 'invalid', message: '' }, NOW).invalid).toBe(true)
    expect(applyValidation(state, { ok: false, reason: 'unreachable', message: '' }, NOW)).toBe(state)
  })

  it('activates and clears', () => {
    const next = applyActivation(EMPTY_PLAN_STATE, ' abc ', { ok: true, instanceId: 'i1', kind: 'monthly' }, NOW)
    expect(next).toMatchObject({ licenseKey: 'abc', instanceId: 'i1', kind: 'monthly', lastValidatedAt: NOW })
    expect(clearLicense(next).licenseKey).toBeNull()
  })

  it('falls back from Dusk without Plus', () => {
    expect(effectiveTheme('dusk', false)).toBe('dark')
    expect(effectiveTheme('dusk', true)).toBe('dusk')
    expect(effectiveTheme('light', false)).toBe('light')
  })
})

describe('parseLicenseResponse', () => {
  const meta = { variant_id: 5, variant_name: 'Plus Yearly', product_name: 'Anchor Plus' }

  it('parses a successful activation', () => {
    const outcome = parseLicenseResponse('activate', {
      activated: true,
      error: null,
      license_key: { status: 'active', expires_at: null },
      instance: { id: 'abc' },
      meta,
    })
    expect(outcome).toEqual({ ok: true, instanceId: 'abc', kind: 'yearly' })
  })

  it('accepts a fresh inactive key on activation', () => {
    expect(parseLicenseResponse('activate', { activated: true, license_key: { status: 'inactive' }, instance: { id: 'a' }, meta }).ok).toBe(true)
  })

  it('detects lifetime and monthly by name', () => {
    const kind = (variant_name: string) => {
      const outcome = parseLicenseResponse('validate', { valid: true, license_key: { status: 'active' }, meta: { variant_name } })
      return outcome.ok ? outcome.kind : 'fail'
    }
    expect(kind('Lifetime')).toBe('lifetime')
    expect(kind('Monthly')).toBe('monthly')
    expect(kind('Mystery')).toBeNull()
  })

  it('reports the activation limit error', () => {
    expect(parseLicenseResponse('activate', { activated: false, error: 'This license key has reached the activation limit.' })).toEqual({
      ok: false,
      reason: 'invalid',
      message: 'This license key has reached the activation limit.',
    })
  })

  it('rejects expired, refunded and disabled keys even when "valid"', () => {
    for (const status of ['expired', 'refunded', 'disabled']) {
      expect(parseLicenseResponse('validate', { valid: true, license_key: { status } }).ok).toBe(false)
    }
    expect(parseLicenseResponse('validate', { valid: true, license_key: { status: 'active', expires_at: '2020-01-01T00:00:00.000000Z' } }).ok).toBe(false)
  })

  it('treats junk as unreachable', () => {
    expect(parseLicenseResponse('validate', null)).toMatchObject({ ok: false, reason: 'unreachable' })
  })
})

describe('relay allow-list', () => {
  it('allows only the three Lemon Squeezy endpoints', () => {
    expect(licenseEndpointFor('activate')).toBe('https://api.lemonsqueezy.com/v1/licenses/activate')
    expect(licenseEndpointFor('validate')).toBe('https://api.lemonsqueezy.com/v1/licenses/validate')
    expect(licenseEndpointFor('deactivate')).toBe('https://api.lemonsqueezy.com/v1/licenses/deactivate')
    expect(licenseEndpointFor('../orders')).toBeNull()
    expect(licenseEndpointFor('https://evil.example')).toBeNull()
    expect(licenseEndpointFor(undefined)).toBeNull()
  })

  it('forwards only the fields each action needs', () => {
    expect(licenseFormFor('activate', { license_key: 'k', instance_name: 'n', extra: 'x' })?.toString()).toBe('license_key=k&instance_name=n')
    expect(licenseFormFor('activate', { license_key: 'k' })).toBeNull()
    expect(licenseFormFor('deactivate', { license_key: 'k' })).toBeNull()
    expect(licenseFormFor('validate', { license_key: 'k' })?.toString()).toBe('license_key=k')
    expect(licenseFormFor('validate', { license_key: 'k', instance_id: 'i' })?.toString()).toBe('license_key=k&instance_id=i')
  })
})
