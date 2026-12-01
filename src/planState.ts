import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { readSyncSettings } from './lib/sync'
import {
  activateLicense,
  applyActivation,
  applyLegacyCheck,
  applyValidation,
  clearLicense,
  deactivateLicense,
  hasLegacyGrant,
  hasPlus,
  needsRevalidation,
  planLabel,
  readPlanState,
  validateLicense,
  writePlanState,
} from './lib/plan'
import type { PlanLabel, PlanState, PlusFeature } from './lib/plan'

const RECHECK_POLL_MS = 60 * 60 * 1000

export interface PlanController {
  state: PlanState
  plus: boolean
  /** The time the plan was last evaluated; re-evaluated every minute. */
  now: number
  label: PlanLabel
  legacyGrant: boolean
  /** Reads the latest answer, for callbacks that must not wait for a re-render. */
  isPlus: () => boolean
  /** Runs `action` when Plus is active; otherwise opens the short explainer. */
  gate: (feature: PlusFeature, action: () => void) => void
  showExplainer: (feature: PlusFeature) => void
  explainer: PlusFeature | undefined
  closeExplainer: () => void
  /** "I have a key": closes the explainer and asks the host to show the Plan section. */
  requestKey: () => void
  keyRequest: number
  activate: (licenseKey: string) => Promise<{ ok: boolean; message: string }>
  remove: () => Promise<{ ok: boolean; message: string }>
}

const noop = () => undefined
const fallbackController: PlanController = {
  state: readPlanState(),
  plus: false,
  now: 0,
  label: 'Free',
  legacyGrant: false,
  isPlus: () => false,
  gate: (_feature, action) => action(),
  showExplainer: noop,
  explainer: undefined,
  closeExplainer: noop,
  requestKey: noop,
  keyRequest: 0,
  activate: async () => ({ ok: false, message: 'Plans are unavailable.' }),
  remove: async () => ({ ok: false, message: 'Plans are unavailable.' }),
}

export const PlanContext = createContext<PlanController>(fallbackController)

export function usePlan(): PlanController {
  return useContext(PlanContext)
}

function deviceName(): string {
  const platform = typeof navigator === 'undefined' ? '' : navigator.platform || ''
  return `Anchor${platform ? ` on ${platform}` : ''}`
}

/** Owns the plan state for the whole app. Call it once, in App. */
export function usePlanController(): PlanController {
  const [state, setState] = useState<PlanState>(() => {
    const stored = readPlanState()
    if (stored.legacyChecked) return stored
    // First run of a Plus-aware version: a device with sync already on keeps Plus for a while.
    const next = applyLegacyCheck(stored, readSyncSettings().enabled)
    writePlanState(next)
    return next
  })
  const [now, setNow] = useState(() => Date.now())
  const [explainer, setExplainer] = useState<PlusFeature>()
  const [keyRequest, setKeyRequest] = useState(0)
  const stateRef = useRef(state)

  const commit = useCallback((next: PlanState) => {
    stateRef.current = next
    writePlanState(next)
    setState(next)
  }, [])

  // Time moves on (grace periods, the legacy date), so re-evaluate once a minute.
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000)
    return () => window.clearInterval(timer)
  }, [])

  // Re-validate about weekly when online; an unreachable service changes nothing.
  useEffect(() => {
    let cancelled = false
    let running = false
    const check = async () => {
      const current = stateRef.current
      if (running || !needsRevalidation(current, Date.now()) || (typeof navigator !== 'undefined' && navigator.onLine === false)) return
      running = true
      try {
        const outcome = await validateLicense(current)
        // Ignore the answer if the key changed while we were waiting.
        if (!cancelled && stateRef.current.licenseKey === current.licenseKey) {
          commit(applyValidation(stateRef.current, outcome, Date.now()))
        }
      } finally {
        running = false
      }
    }
    void check()
    const timer = window.setInterval(() => void check(), RECHECK_POLL_MS)
    window.addEventListener('online', check)
    return () => {
      cancelled = true
      window.clearInterval(timer)
      window.removeEventListener('online', check)
    }
  }, [commit])

  const plus = hasPlus(state, now)
  const plusRef = useRef(plus)
  useEffect(() => {
    plusRef.current = plus
  }, [plus])

  const showExplainer = useCallback((feature: PlusFeature) => setExplainer(feature), [])
  const gate = useCallback(
    (feature: PlusFeature, action: () => void) => {
      if (hasPlus(stateRef.current, Date.now())) action()
      else setExplainer(feature)
    },
    [],
  )

  const activate = useCallback(
    async (licenseKey: string) => {
      const key = licenseKey.trim()
      if (!key) return { ok: false, message: 'Paste your licence key first.' }
      const outcome = await activateLicense(key, deviceName())
      if (!outcome.ok) return { ok: false, message: outcome.message }
      if (!outcome.instanceId) return { ok: false, message: 'The licence service did not confirm this device. Try again.' }
      commit(applyActivation(stateRef.current, key, outcome, Date.now()))
      return { ok: true, message: 'Anchor Plus is active on this device.' }
    },
    [commit],
  )

  const remove = useCallback(async () => {
    const current = stateRef.current
    let message = 'The licence key was removed from this device.'
    if (current.licenseKey && current.instanceId) {
      const outcome = await deactivateLicense(current)
      message = outcome.ok
        ? 'The licence key was removed and this device was released, so you can use the key elsewhere.'
        : 'The licence key was removed from this device. It could not be released online, so use it on another device later or contact support if it is full.'
    }
    commit(clearLicense(current))
    return { ok: true, message }
  }, [commit])

  return {
    state,
    plus,
    now,
    label: planLabel(state, now),
    legacyGrant: hasLegacyGrant(state, now),
    isPlus: () => plusRef.current,
    gate,
    showExplainer,
    explainer,
    closeExplainer: () => setExplainer(undefined),
    requestKey: () => {
      setExplainer(undefined)
      setKeyRequest((value) => value + 1)
    },
    keyRequest,
    activate,
    remove,
  }
}

