import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Check, CircleAlert, X } from 'lucide-react'
import { PlanContext, usePlan } from './planState'
import { trapTab, useInertOutside } from './useInertOutside'
import type { PlanController } from './planState'
import {
  PAYMENTS_LIVE,
  PLAN_CHECKOUT_URLS,
  PLAN_PRICES,
  WAITLIST_URL,
  PLUS_FEATURE_COPY,
  LEGACY_GRANT_LABEL,
  hasLicensePlus,
  planKindLabel,
} from './lib/plan'
import type { PlanKind } from './lib/plan'

const PLAN_KINDS: PlanKind[] = ['monthly', 'yearly', 'lifetime']

// ---------------------------------------------------------------------------
// Small pieces
// ---------------------------------------------------------------------------

export function PlusBadge({ show = true }: { show?: boolean }) {
  if (!show) return null
  return <span className="plus-badge" title="Part of Anchor Plus">Plus</span>
}

/** Before payments are live: the prices, plus a waitlist button once the waitlist exists. */
function PlanPricesWaitlist() {
  return (
    <>
      <div className="plan-links" role="list" aria-label="Anchor Plus prices">
        {PLAN_KINDS.map((kind) => (
          <div key={kind} className="plan-link" role="listitem">
            <strong>{planKindLabel(kind)}</strong>
            <span>{PLAN_PRICES[kind]}</span>
          </div>
        ))}
      </div>
      {WAITLIST_URL ? (
        <div className="plan-actions">
          <a className="primary-button" href={WAITLIST_URL} target="_blank" rel="noopener noreferrer">Join the waitlist</a>
        </div>
      ) : (
        <p className="plan-note">The waitlist opens soon.</p>
      )}
    </>
  )
}

function GetPlusLinks() {
  if (!PAYMENTS_LIVE) return <PlanPricesWaitlist />
  return (
    <div className="plan-links" role="group" aria-label="Get Anchor Plus">
      {PLAN_KINDS.map((kind) => (
        <a key={kind} className="plan-link" href={PLAN_CHECKOUT_URLS[kind]} target="_blank" rel="noopener noreferrer">
          <strong>{planKindLabel(kind)}</strong>
          <span>{PLAN_PRICES[kind]}</span>
        </a>
      ))}
    </div>
  )
}

/** The short "this is part of Plus" dialog. Opened by a locked control; never on launch. */
export function PlusExplainer({ plan }: { plan: PlanController }) {
  const feature = plan.explainer
  const backdropRef = useRef<HTMLDivElement>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  useInertOutside(backdropRef, Boolean(feature))
  useEffect(() => {
    if (!feature) return undefined
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    cardRef.current?.querySelector<HTMLElement>('.modal-close')?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') plan.closeExplainer()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.setTimeout(() => { if (opener?.isConnected) opener.focus() }, 0)
    }
  }, [feature, plan])

  if (!feature) return null
  const copy = PLUS_FEATURE_COPY[feature]

  return (
    <div ref={backdropRef} className="modal-backdrop" onMouseDown={plan.closeExplainer}>
      <div
        ref={cardRef}
        onKeyDown={(event) => { trapTab(event, cardRef.current) }}
        className="modal-card plan-explainer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="plan-explainer-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <p className="eyebrow">Anchor Plus</p>
            <h2 id="plan-explainer-title">{copy.title}</h2>
          </div>
          <button className="icon-button modal-close" type="button" aria-label="Close" onClick={plan.closeExplainer}>
            <X size={18} />
          </button>
        </div>
        <p className="settings-card-copy">{copy.body}</p>
        <p className="settings-card-copy">Everything else, including Full mode, Vibe mode, PIN lock, export and import, and your own AI key, stays free.</p>
        <GetPlusLinks />
        <div className="modal-actions">
          <button className="text-button" type="button" onClick={plan.requestKey}>I have a key</button>
          <button className="secondary-button" type="button" onClick={plan.closeExplainer}>Not now</button>
        </div>
      </div>
    </div>
  )
}

let handledKeyRequest = 0

/** Plan summary, licence key box and "Get Plus" links. Shared by Full and Vibe settings. */
export function PlanCard() {
  const plan = usePlan()
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<{ ok: boolean; message: string }>()
  const inputRef = useRef<HTMLInputElement>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const { keyRequest } = plan

  useEffect(() => {
    if (keyRequest === handledKeyRequest) return
    handledKeyRequest = keyRequest
    rootRef.current?.scrollIntoView?.({ block: 'center' })
    inputRef.current?.focus()
  }, [keyRequest])

  const { state } = plan

  if (!PAYMENTS_LIVE) {
    return (
      <div className="plan-card" id="plan-card" ref={rootRef}>
        <div className="plan-current">
          <strong>Anchor Plus · Early access</strong>
          <span>Every Plus feature (cloud sync, reminders, attachments and the Dusk theme) is free while Anchor Plus gets ready.</span>
        </div>
        <p className="plan-note">When Plus launches, Full mode, Vibe mode, PIN lock, export and import, and your own AI key stay free. Plus will cost:</p>
        <PlanPricesWaitlist />
      </div>
    )
  }

  const licensed = Boolean(state.licenseKey)
  const licensePlus = hasLicensePlus(state, plan.now)
  const stale = licensePlus && state.lastValidatedAt !== null && plan.now - state.lastValidatedAt > 8 * 24 * 60 * 60 * 1000
  const maskedKey = state.licenseKey ? `••••${state.licenseKey.slice(-4)}` : ''

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setBusy(true)
    setResult(undefined)
    const outcome = await plan.activate(draft)
    setResult(outcome)
    if (outcome.ok) setDraft('')
    setBusy(false)
  }

  const remove = async () => {
    setBusy(true)
    setResult(await plan.remove())
    setBusy(false)
  }

  return (
    <div className="plan-card" id="plan-card" ref={rootRef}>
      <div className="plan-current">
        <strong>{plan.label === 'Free' ? 'Free' : licensePlus ? `Anchor Plus · ${planKindLabel(state.kind)}` : 'Anchor Plus'}</strong>
        <span>
          {licensePlus
            ? stale
              ? 'Anchor could not confirm your key recently. Plus keeps working while it retries.'
              : 'Thank you for supporting Anchor.'
            : plan.label === 'Free'
              ? 'Free includes Full mode, Vibe mode, PIN lock, export and import, and your own AI key.'
              : 'Plus is on for this device.'}
        </span>
      </div>

      {plan.legacyGrant && !licensePlus && (
        <p className="plan-note">Cloud sync was already on here, so Plus is free for you until {LEGACY_GRANT_LABEL}. Nothing changes until then.</p>
      )}
      {state.legacyGrant && !plan.legacyGrant && !licensePlus && (
        <p className="plan-note">Your free Plus period ended on {LEGACY_GRANT_LABEL}. Sync is paused until a key is added; your data is untouched.</p>
      )}
      {licensed && state.invalid && (
        <div className="settings-error" role="alert">
          <CircleAlert size={14} /> <span>This key is no longer valid (expired, refunded or disabled), so you are on Free. Your data is untouched.</span>
        </div>
      )}
      {licensed && !state.invalid && !licensePlus && (
        <p className="plan-note">This key has not been confirmed for over 30 days. Connect to the internet and Plus will return.</p>
      )}

      {licensed ? (
        <div className="plan-key-row">
          <span className="plan-key">Key {maskedKey}</span>
          <button className="text-button" type="button" onClick={() => void remove()} disabled={busy}>Remove from this device</button>
        </div>
      ) : null}

      {(!licensePlus) && (
        <form className="plan-key-form" onSubmit={(event) => void submit(event)}>
          <label className="form-field">
            <span>Licence key</span>
            <input
              ref={inputRef}
              value={draft}
              onChange={(event) => { setDraft(event.target.value); setResult(undefined) }}
              placeholder="Paste the key from your receipt"
              autoComplete="off"
              spellCheck={false}
            />
          </label>
          <div className="plan-actions">
            <button className="primary-button" type="submit" disabled={busy || !draft.trim()}>{busy ? 'Checking…' : 'Activate'}</button>
          </div>
        </form>
      )}

      {result && (
        result.ok
          ? <div className="model-success" role="status"><Check size={14} /> {result.message}</div>
          : <div className="settings-error" role="alert"><CircleAlert size={14} /> <span>{result.message}</span></div>
      )}

      {!licensePlus && (
        <>
          <p className="plan-note">Anchor Plus adds cloud sync, reminders, attachments and the Dusk theme. Your key is only checked with the licence service and stays on this device.</p>
          <GetPlusLinks />
        </>
      )}
    </div>
  )
}

export function PlanProvider({ controller, children }: { controller: PlanController; children: ReactNode }) {
  return (
    <PlanContext.Provider value={controller}>
      {children}
      <PlusExplainer plan={controller} />
    </PlanContext.Provider>
  )
}
