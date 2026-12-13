export interface SecuritySettings {
  pinHash?: string
}

export const SECURITY_STORAGE_KEY = 'anchor-security-v1'

export function readSecuritySettings(): SecuritySettings {
  if (typeof window === 'undefined') {
    return {}
  }

  try {
    const saved = window.localStorage.getItem(SECURITY_STORAGE_KEY)

    if (!saved) {
      return {}
    }

    const parsed = JSON.parse(saved) as { pinHash?: unknown }

    return typeof parsed.pinHash === 'string' && /^[a-f0-9]{64}$/i.test(parsed.pinHash)
      ? { pinHash: parsed.pinHash }
      : {}
  } catch {
    return {}
  }
}

export function writeSecuritySettings(settings: SecuritySettings): void {
  if (typeof window === 'undefined') {
    return
  }

  if (settings.pinHash) {
    window.localStorage.setItem(SECURITY_STORAGE_KEY, JSON.stringify({ pinHash: settings.pinHash }))
  } else {
    window.localStorage.removeItem(SECURITY_STORAGE_KEY)
  }
}

export function isValidPin(pin: string): boolean {
  return /^\d{4,6}$/.test(pin)
}

export async function hashPin(pin: string): Promise<string> {
  if (!isValidPin(pin)) {
    throw new Error('A device PIN must be 4 to 6 digits.')
  }

  if (!globalThis.crypto?.subtle) {
    throw new Error('This device does not support secure PIN storage.')
  }

  const encodedPin = new TextEncoder().encode(pin)
  const digest = await globalThis.crypto.subtle.digest('SHA-256', encodedPin)

  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

export async function verifyPin(pin: string, expectedHash: string): Promise<boolean> {
  if (!isValidPin(pin)) {
    return false
  }

  return (await hashPin(pin)) === expectedHash.toLowerCase()
}

// Wrong-PIN lockout. The PIN is a screen lock, not encryption, but guessing all
// 4-6 digit PINs by hand should still be slow. After FREE_PIN_ATTEMPTS wrong
// tries each further miss locks the form, doubling from 30 s up to 15 min.
// Kept in localStorage so a reload does not reset it.
export const PIN_ATTEMPTS_STORAGE_KEY = 'anchor-pin-attempts-v1'
export const FREE_PIN_ATTEMPTS = 5
const FIRST_LOCKOUT_MS = 30_000
const MAX_LOCKOUT_MS = 15 * 60_000

export interface PinAttempts {
  failures: number
  lockedUntil: number
}

export function lockoutAfter(failures: number): number {
  if (failures < FREE_PIN_ATTEMPTS) return 0
  return Math.min(MAX_LOCKOUT_MS, FIRST_LOCKOUT_MS * 2 ** (failures - FREE_PIN_ATTEMPTS))
}

export function readPinAttempts(): PinAttempts {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(PIN_ATTEMPTS_STORAGE_KEY) ?? '{}') as Partial<PinAttempts>
    return {
      failures: Number.isInteger(parsed.failures) && (parsed.failures ?? 0) > 0 ? parsed.failures ?? 0 : 0,
      lockedUntil: typeof parsed.lockedUntil === 'number' && Number.isFinite(parsed.lockedUntil) ? parsed.lockedUntil : 0,
    }
  } catch {
    return { failures: 0, lockedUntil: 0 }
  }
}

/** Records a wrong PIN and returns the new state (lockedUntil is 0 while tries are still free). */
export function recordPinFailure(now: number = Date.now()): PinAttempts {
  const failures = readPinAttempts().failures + 1
  const lockout = lockoutAfter(failures)
  const next = { failures, lockedUntil: lockout ? now + lockout : 0 }
  try {
    window.localStorage.setItem(PIN_ATTEMPTS_STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Storage unavailable: the lockout lasts only for this page.
  }
  return next
}

export function clearPinAttempts(): void {
  try {
    window.localStorage.removeItem(PIN_ATTEMPTS_STORAGE_KEY)
  } catch {
    // Nothing to clear.
  }
}
