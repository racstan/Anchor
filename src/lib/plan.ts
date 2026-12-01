// Anchor Plus: plan state, licence-key checks and the single place that decides what is unlocked.
// Gating is honest client-side gating (the repo is public); keep every check in `hasPlus`.
// This state is device-only: never synced, never exported.

import { isLicenseAction } from './license-endpoints'
import type { LicenseAction } from './license-endpoints'

export const PLAN_STORAGE_KEY = 'anchor-plan-v1'

export type PlanKind = 'monthly' | 'yearly' | 'lifetime'

/**
 * Payments are not live yet (Lemon Squeezy is closing to new stores; the next provider is not chosen).
 * While this is false every device gets every Plus feature as early access, and the app shows the
 * prices with a waitlist instead of checkout links. Flip it to true once a provider and checkout exist.
 */
export const PAYMENTS_LIVE = false

/** Where "Join the waitlist" goes: the form on the landing page (emails land in Cloudflare KV). Empty hides the button. */
export const WAITLIST_URL = 'https://anchor-landing.racstan.workers.dev/#waitlist'

/** Checkout links. TODO: replace the placeholders once the payment provider's products exist. */
export const PLAN_CHECKOUT_URLS: Record<PlanKind, string> = {
  monthly: 'https://anchor.lemonsqueezy.com/checkout/buy/TODO-monthly',
  yearly: 'https://anchor.lemonsqueezy.com/checkout/buy/TODO-yearly',
  lifetime: 'https://anchor.lemonsqueezy.com/checkout/buy/TODO-lifetime',
}

export const PLAN_PRICES: Record<PlanKind, string> = {
  monthly: '$3.99 / month',
  yearly: '$34.99 / year',
  lifetime: '$89 once (launch offer)',
}

/**
 * Maps a Lemon Squeezy variant to a plan kind. TODO: fill `variantIds` once the variants exist;
 * until then the variant/product name is matched against `nameHints` (lower case).
 */
export const PLAN_VARIANT_MAP: Record<PlanKind, { variantIds: number[]; nameHints: string[] }> = {
  monthly: { variantIds: [], nameHints: ['monthly', 'month'] },
  yearly: { variantIds: [], nameHints: ['yearly', 'annual', 'year'] },
  lifetime: { variantIds: [], nameHints: ['lifetime'] },
}

export const LEGACY_GRANT_END_MS = Date.UTC(2027, 2, 31, 23, 59, 59, 999)
export const LEGACY_GRANT_LABEL = '31 March 2027'
export const REVALIDATE_AFTER_MS = 7 * 24 * 60 * 60 * 1000
export const OFFLINE_GRACE_MS = 30 * 24 * 60 * 60 * 1000

export type PlusFeature = 'sync' | 'reminders' | 'attachments' | 'dusk'

export const PLUS_FEATURE_COPY: Record<PlusFeature, { title: string; body: string }> = {
  sync: {
    title: 'Cloud sync is part of Anchor Plus',
    body: 'Keep your workspace in step across devices through your own Dropbox or WebDAV. Your data stays yours.',
  },
  reminders: {
    title: 'Reminders are part of Anchor Plus',
    body: 'Schedule gentle notifications at fixed times, on chosen weekdays, or on a repeating interval.',
  },
  attachments: {
    title: 'Adding attachments is part of Anchor Plus',
    body: 'Attach images and files to anchors and journal entries. Anything already attached stays viewable.',
  },
  dusk: {
    title: 'The Dusk theme is part of Anchor Plus',
    body: 'A violet dusk theme for evenings. Light and Dark stay free.',
  },
}

export interface PlanState {
  licenseKey: string | null
  instanceId: string | null
  kind: PlanKind | null
  /** Last time the licence was confirmed valid (ms since epoch). */
  lastValidatedAt: number | null
  /** The service said the key is invalid, expired or refunded. */
  invalid: boolean
  /** True once the first-run legacy check has been made on this device. */
  legacyChecked: boolean
  legacyGrant: boolean
}

export const EMPTY_PLAN_STATE: PlanState = {
  licenseKey: null,
  instanceId: null,
  kind: null,
  lastValidatedAt: null,
  invalid: false,
  legacyChecked: false,
  legacyGrant: false,
}

function asKind(value: unknown): PlanKind | null {
  return value === 'monthly' || value === 'yearly' || value === 'lifetime' ? value : null
}

function asText(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null
}

export function normalizePlanState(value: unknown): PlanState {
  if (!value || typeof value !== 'object') return { ...EMPTY_PLAN_STATE }
  const raw = value as Record<string, unknown>
  return {
    licenseKey: asText(raw.licenseKey),
    instanceId: asText(raw.instanceId),
    kind: asKind(raw.kind),
    lastValidatedAt: typeof raw.lastValidatedAt === 'number' && Number.isFinite(raw.lastValidatedAt) ? raw.lastValidatedAt : null,
    invalid: raw.invalid === true,
    legacyChecked: raw.legacyChecked === true,
    legacyGrant: raw.legacyGrant === true,
  }
}

export function readPlanState(): PlanState {
  if (typeof window === 'undefined') return { ...EMPTY_PLAN_STATE }
  try {
    const raw = window.localStorage.getItem(PLAN_STORAGE_KEY)
    return raw ? normalizePlanState(JSON.parse(raw)) : { ...EMPTY_PLAN_STATE }
  } catch {
    return { ...EMPTY_PLAN_STATE }
  }
}

export function writePlanState(state: PlanState): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(PLAN_STORAGE_KEY, JSON.stringify(normalizePlanState(state)))
  } catch {
    // Storage can be unavailable; the plan then simply isn't remembered.
  }
}

// ---------------------------------------------------------------------------
// The one gate
// ---------------------------------------------------------------------------

export function hasLegacyGrant(state: PlanState, now: number): boolean {
  return state.legacyGrant && now <= LEGACY_GRANT_END_MS
}

export function hasLicensePlus(state: PlanState, now: number): boolean {
  if (!state.licenseKey || !state.instanceId || state.invalid || state.lastValidatedAt === null) return false
  return now - state.lastValidatedAt <= OFFLINE_GRACE_MS
}

export function hasPlus(state: PlanState, now: number = Date.now(), paymentsLive: boolean = PAYMENTS_LIVE): boolean {
  if (!paymentsLive) return true
  return hasLicensePlus(state, now) || hasLegacyGrant(state, now)
}

export type PlanLabel = 'Plus' | 'Plus (legacy grant)' | 'Plus (early access)' | 'Free'

export function planLabel(state: PlanState, now: number = Date.now(), paymentsLive: boolean = PAYMENTS_LIVE): PlanLabel {
  if (!paymentsLive) return 'Plus (early access)'
  if (hasLicensePlus(state, now)) return 'Plus'
  if (hasLegacyGrant(state, now)) return 'Plus (legacy grant)'
  return 'Free'
}

export function planKindLabel(kind: PlanKind | null): string {
  if (kind === 'monthly') return 'Monthly'
  if (kind === 'yearly') return 'Yearly'
  if (kind === 'lifetime') return 'Lifetime'
  return 'Plus'
}

/** Dusk needs Plus; a Free device that was on Dusk shows Dark instead. */
export function effectiveTheme<T extends string>(theme: T, plus: boolean): T | 'dark' {
  return theme === 'dusk' && !plus ? 'dark' : theme
}

export function needsRevalidation(state: PlanState, now: number): boolean {
  if (!state.licenseKey || !state.instanceId || state.invalid) return false
  return state.lastValidatedAt === null || now - state.lastValidatedAt >= REVALIDATE_AFTER_MS
}

/**
 * First run of a Plus-aware version: a device that already had sync enabled keeps Plus until
 * LEGACY_GRANT_END_MS. Recorded once; later calls return the state unchanged.
 */
export function applyLegacyCheck(state: PlanState, syncWasEnabled: boolean): PlanState {
  if (state.legacyChecked) return state
  return { ...state, legacyChecked: true, legacyGrant: syncWasEnabled }
}

// ---------------------------------------------------------------------------
// Licence responses
// ---------------------------------------------------------------------------

export type LicenseOutcome =
  | { ok: true; instanceId: string | null; kind: PlanKind | null }
  | { ok: false; reason: 'invalid' | 'unreachable'; message: string }

const INVALID_STATUSES = ['expired', 'disabled', 'refunded', 'inactive']

export function planKindFromMeta(meta: unknown): PlanKind | null {
  if (!meta || typeof meta !== 'object') return null
  const { variant_id: variantId, variant_name: variantName, product_name: productName } = meta as Record<string, unknown>
  const kinds = Object.keys(PLAN_VARIANT_MAP) as PlanKind[]

  if (typeof variantId === 'number') {
    const byId = kinds.find((kind) => PLAN_VARIANT_MAP[kind].variantIds.includes(variantId))
    if (byId) return byId
  }
  const names = [variantName, productName].filter((name): name is string => typeof name === 'string').join(' ').toLowerCase()
  if (!names) return null
  // Check lifetime first so "Plus lifetime" never matches a shorter hint.
  const order: PlanKind[] = ['lifetime', 'yearly', 'monthly']
  return order.find((kind) => PLAN_VARIANT_MAP[kind].nameHints.some((hint) => names.includes(hint))) ?? null
}

/** Turns a Lemon Squeezy License API response body into an outcome. Never throws. */
export function parseLicenseResponse(action: LicenseAction, body: unknown): LicenseOutcome {
  if (!body || typeof body !== 'object') {
    return { ok: false, reason: 'unreachable', message: 'The licence service sent an unexpected answer.' }
  }
  const data = body as Record<string, unknown>
  const successFlag = action === 'activate' ? data.activated : action === 'validate' ? data.valid : data.deactivated
  const error = typeof data.error === 'string' && data.error ? data.error : null
  const licenseKey = data.license_key && typeof data.license_key === 'object' ? (data.license_key as Record<string, unknown>) : null
  const status = typeof licenseKey?.status === 'string' ? licenseKey.status.toLowerCase() : ''
  const expiresAt = typeof licenseKey?.expires_at === 'string' ? Date.parse(licenseKey.expires_at) : null

  if (successFlag !== true) {
    return { ok: false, reason: 'invalid', message: error ?? 'This licence key is not valid.' }
  }
  if (action !== 'deactivate') {
    if (INVALID_STATUSES.includes(status) && !(action === 'activate' && status === 'inactive')) {
      return { ok: false, reason: 'invalid', message: `This licence key is ${status}.` }
    }
    if (expiresAt !== null && Number.isFinite(expiresAt) && expiresAt < Date.now()) {
      return { ok: false, reason: 'invalid', message: 'This licence key has expired.' }
    }
  }

  const instance = data.instance && typeof data.instance === 'object' ? (data.instance as Record<string, unknown>) : null
  return {
    ok: true,
    instanceId: typeof instance?.id === 'string' ? instance.id : null,
    kind: planKindFromMeta(data.meta),
  }
}

export function applyActivation(state: PlanState, licenseKey: string, outcome: Extract<LicenseOutcome, { ok: true }>, now: number): PlanState {
  return {
    ...state,
    licenseKey: licenseKey.trim(),
    instanceId: outcome.instanceId,
    kind: outcome.kind,
    lastValidatedAt: now,
    invalid: false,
  }
}

/** Applies a validation result: success refreshes the check, "invalid" drops to Free, unreachable changes nothing. */
export function applyValidation(state: PlanState, outcome: LicenseOutcome, now: number): PlanState {
  if (outcome.ok) return { ...state, lastValidatedAt: now, invalid: false, kind: outcome.kind ?? state.kind }
  if (outcome.reason === 'invalid') return { ...state, invalid: true }
  return state
}

export function clearLicense(state: PlanState): PlanState {
  return { ...state, licenseKey: null, instanceId: null, kind: null, lastValidatedAt: null, invalid: false }
}

// ---------------------------------------------------------------------------
// Network (through the /api/license relay)
// ---------------------------------------------------------------------------

async function callRelay(action: LicenseAction, fields: Record<string, string>): Promise<LicenseOutcome> {
  if (!isLicenseAction(action)) return { ok: false, reason: 'invalid', message: 'Unsupported action.' }
  try {
    const response = await fetch('/api/license', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, ...fields }),
    })
    let body: unknown
    try {
      body = await response.json()
    } catch {
      return { ok: false, reason: 'unreachable', message: 'The licence service sent an unexpected answer.' }
    }
    if (response.status >= 500) return { ok: false, reason: 'unreachable', message: 'The licence service is unavailable right now.' }
    return parseLicenseResponse(action, body)
  } catch {
    return { ok: false, reason: 'unreachable', message: 'Could not reach the licence service. Check your connection.' }
  }
}

export function activateLicense(licenseKey: string, deviceName: string): Promise<LicenseOutcome> {
  return callRelay('activate', { license_key: licenseKey.trim(), instance_name: deviceName })
}

export function validateLicense(state: PlanState): Promise<LicenseOutcome> {
  return callRelay('validate', { license_key: state.licenseKey ?? '', instance_id: state.instanceId ?? '' })
}

export function deactivateLicense(state: PlanState): Promise<LicenseOutcome> {
  return callRelay('deactivate', { license_key: state.licenseKey ?? '', instance_id: state.instanceId ?? '' })
}
