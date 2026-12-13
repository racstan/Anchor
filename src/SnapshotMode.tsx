import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent, ReactNode } from 'react'
import {
  Anchor as AnchorIcon,
  ArrowLeft,
  BookOpenText,
  Check,
  CircleAlert,
  Download,
  KeyRound,
  Layers,
  LayoutDashboard,
  ListTodo,
  Lock,
  Mic,
  Pin,
  PinOff,
  Search,
  ShieldCheck,
  Sparkles,
  Square,
  Trash2,
  Type,
  Upload,
  X,
} from 'lucide-react'
import {
  addSnapshot,
  addSnapshotFollowUp,
  collectEmotions,
  collectTags,
  createSnapshot,
  deleteSnapshotFollowUp,
  deleteSnapshots,
  filterSnapshots,
  formatDuration,
  formatSnapshotMoment,
  getReviewedSnapshots,
  getSnapshot,
  getSnapshotExportFileName,
  getUnreviewedSnapshots,
  importSnapshotState,
  PRESET_EMOTIONS,
  saveSnapshotReview,
  setSnapshotPinned,
  SNAPSHOT_CAPTURE_PATH,
  SNAPSHOT_DECK,
  SNAPSHOT_DECK_EMPTY_HINT,
  isDeckCardEmpty,
  SNAPSHOT_FIELD_LABELS,
  SNAPSHOT_INTENSITIES,
  SNAPSHOT_PRIVACY_LINE,
  snapshotDisplayTitle,
  sortSnapshots,
  updateSnapshot,
} from './lib/snapshot'
import type {
  Snapshot,
  SnapshotField,
  SnapshotFilter,
  SnapshotImportMode,
  SnapshotIntensity,
  SnapshotReview,
  SnapshotSettings,
  SnapshotState,
} from './lib/snapshot'
import { readSnapshotMedia, removeSnapshotMedia, saveSnapshotMedia } from './lib/snapshot-media'
import { buildSnapshotArchive, readSnapshotArchive } from './lib/snapshot-archive'
import { createId } from './lib/anchors'
import { ThemeToggle } from './ThemeToggle'
import { ConfirmDialog } from './ConfirmDialog'
import { useConfirm } from './useConfirm'
import type { ThemeChoice } from './lib/theme'
import './SnapshotMode.css'

type StateUpdate = (update: (current: SnapshotState) => SnapshotState) => void

export type SnapshotReviewDraft = Pick<SnapshotReview, 'insight' | 'pattern' | 'nextAction'>


// -------------------------------------------------------------
// Recording
// -------------------------------------------------------------

const MIME_CANDIDATES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus', 'audio/aac']

function pickMimeType(): string | undefined {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') return undefined
  return MIME_CANDIDATES.find((type) => MediaRecorder.isTypeSupported(type))
}

function canRecordAudio(): boolean {
  return typeof window !== 'undefined'
    && typeof MediaRecorder !== 'undefined'
    && Boolean(navigator.mediaDevices?.getUserMedia)
}

interface Recording {
  blob: Blob
  mimeType: string
  durationMs: number
  startedAt: string
}

type RecorderPhase = 'idle' | 'starting' | 'recording' | 'saving'

function microphoneError(error: unknown): string {
  const name = error instanceof DOMException ? error.name : ''
  if (name === 'NotAllowedError' || name === 'SecurityError') {
    return 'Anchor is not allowed to use the microphone. Allow it in your browser or device settings, or type instead.'
  }
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'No microphone was found. You can type instead.'
  if (name === 'NotReadableError') return 'The microphone is busy in another app. Close it and try again, or type instead.'
  return error instanceof Error && error.message ? error.message : 'Recording could not start. You can type instead.'
}

// A recording cut off by leaving the screen is still saved through onInterrupted.
function useRecorder(onInterrupted?: (recording: Recording) => void) {
  const interruptedRef = useRef(onInterrupted)
  useEffect(() => {
    interruptedRef.current = onInterrupted
  })
  const [phase, setPhase] = useState<RecorderPhase>('idle')
  const [elapsed, setElapsed] = useState(0)
  const [level, setLevel] = useState(0)
  const [error, setError] = useState<string>()
  const recorderRef = useRef<MediaRecorder | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const startRef = useRef(0)
  const startedAtRef = useRef('')
  const frameRef = useRef(0)
  const timerRef = useRef(0)
  const audioContextRef = useRef<AudioContext | null>(null)

  const release = useCallback(() => {
    window.cancelAnimationFrame(frameRef.current)
    window.clearInterval(timerRef.current)
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    void audioContextRef.current?.close().catch(() => undefined)
    audioContextRef.current = null
    setLevel(0)
  }, [])

  useEffect(() => () => {
    const recorder = recorderRef.current
    if (recorder && recorder.state !== 'inactive') {
      const durationMs = performance.now() - startRef.current
      const startedAt = startedAtRef.current
      recorder.onstop = () => {
        const mimeType = recorder.mimeType || pickMimeType() || 'audio/webm'
        const blob = new Blob(chunksRef.current, { type: mimeType })
        chunksRef.current = []
        release()
        interruptedRef.current?.({ blob, mimeType, durationMs, startedAt })
      }
      recorder.stop()
      recorderRef.current = null
      return
    }
    release()
  }, [release])

  const start = async () => {
    if (!canRecordAudio()) {
      setError('This device cannot record audio here. You can type instead.')
      return
    }
    setError(undefined)
    setPhase('starting')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
      streamRef.current = stream
      const mimeType = pickMimeType()
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined)
      chunksRef.current = []
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data)
      }
      recorderRef.current = recorder
      recorder.start(1000)
      startRef.current = performance.now()
      startedAtRef.current = new Date().toISOString()
      setElapsed(0)
      setPhase('recording')
      timerRef.current = window.setInterval(() => setElapsed(performance.now() - startRef.current), 250)

      // A gentle live level for the ring; recording works without it.
      try {
        const AudioContextClass = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
        if (AudioContextClass) {
          const context = new AudioContextClass()
          audioContextRef.current = context
          const analyser = context.createAnalyser()
          analyser.fftSize = 512
          context.createMediaStreamSource(stream).connect(analyser)
          const samples = new Uint8Array(analyser.fftSize)
          const tick = () => {
            analyser.getByteTimeDomainData(samples)
            let sum = 0
            for (const sample of samples) sum += ((sample - 128) / 128) ** 2
            setLevel(Math.min(1, Math.sqrt(sum / samples.length) * 4))
            frameRef.current = window.requestAnimationFrame(tick)
          }
          tick()
        }
      } catch {
        // No level meter on this device.
      }
    } catch (reason) {
      release()
      setPhase('idle')
      setError(microphoneError(reason))
    }
  }

  const stop = (): Promise<Recording | undefined> => {
    const recorder = recorderRef.current
    if (!recorder || recorder.state === 'inactive') return Promise.resolve(undefined)
    setPhase('saving')
    return new Promise((resolve) => {
      recorder.onstop = () => {
        const mimeType = recorder.mimeType || pickMimeType() || 'audio/webm'
        const blob = new Blob(chunksRef.current, { type: mimeType })
        chunksRef.current = []
        recorderRef.current = null
        release()
        setPhase('idle')
        resolve({ blob, mimeType, durationMs: performance.now() - startRef.current, startedAt: startedAtRef.current })
      }
      recorder.stop()
    })
  }

  const discard = () => {
    const recorder = recorderRef.current
    if (recorder && recorder.state !== 'inactive') {
      recorder.onstop = null
      recorder.stop()
    }
    recorderRef.current = null
    chunksRef.current = []
    release()
    setPhase('idle')
  }

  return { phase, elapsed, level, error, start, stop, discard }
}

interface RecorderProps {
  onStateChange: StateUpdate
  /** `pending` is a typed Snapshot not saved yet: it is saved with its first answer, or on Done. */
  onCaptured: (snapshotId: string, pending?: Snapshot) => void
  compact?: boolean
}

/** Adds a typed Snapshot that has not been saved yet; a no-op once it is in the state. */
function withPending(current: SnapshotState, pending?: Snapshot): SnapshotState {
  return pending && !getSnapshot(current, pending.id) ? addSnapshot(current, pending) : current
}

async function persistRecording(result: Recording, onStateChange: StateUpdate): Promise<{ snapshot: Snapshot; error?: string }> {
  const audioId = createId('audio')
  let audio: Snapshot['audio']
  let error: string | undefined
  if (result.blob.size > 0) {
    try {
      await saveSnapshotMedia(audioId, result.blob)
      audio = { id: audioId, mimeType: result.mimeType, durationMs: Math.round(result.durationMs), size: result.blob.size }
    } catch (reason) {
      error = reason instanceof Error ? reason.message : 'The recording could not be saved on this device.'
    }
  }
  const snapshot = createSnapshot(result.startedAt || new Date().toISOString(), audio)
  onStateChange((current) => addSnapshot(current, snapshot))
  return { snapshot, error }
}

function SnapshotRecorder({ onStateChange, onCaptured, compact = false }: RecorderProps) {
  const recorder = useRecorder((interrupted) => void persistRecording(interrupted, onStateChange))
  const [saveError, setSaveError] = useState<string>()
  const recording = recorder.phase === 'recording'
  const busy = recorder.phase === 'starting' || recorder.phase === 'saving'

  // The Snapshot is saved the moment recording stops.
  const finish = async () => {
    const result = await recorder.stop()
    if (!result) return
    const { snapshot, error } = await persistRecording(result, onStateChange)
    // Without its audio the Snapshot is still kept; stay here so the error is seen.
    if (error) setSaveError(`${error} The moment was kept without its recording.`)
    else onCaptured(snapshot.id)
  }

  // Nothing is saved yet: an empty typed Snapshot would sit unreviewed in the list.
  const typeInstead = () => {
    const snapshot = createSnapshot()
    onCaptured(snapshot.id, snapshot)
  }

  const error = recorder.error ?? saveError
  const ringScale = 1 + recorder.level * 0.35

  return (
    <div className={`snap-recorder ${compact ? 'compact' : ''} ${recording ? 'recording' : ''}`}>
      <div className="snap-record-stage">
        <span className="snap-record-halo" style={{ transform: `scale(${ringScale})` }} aria-hidden="true" />
        <span className="snap-record-halo second" style={{ transform: `scale(${1 + recorder.level * 0.7})` }} aria-hidden="true" />
        <button
          className="snap-record-button"
          type="button"
          onClick={() => void (recording ? finish() : recorder.start())}
          disabled={busy}
          aria-label={recording ? 'Stop and save this Snapshot' : 'Record a Snapshot'}
        >
          {recording ? <Square size={30} fill="currentColor" /> : <Mic size={34} />}
        </button>
      </div>
      <div className="snap-record-caption" aria-live="polite">
        {recording ? (
          <>
            <strong className="snap-record-time">{formatDuration(recorder.elapsed)}</strong>
            <span>Recording. Tap to stop and save.</span>
          </>
        ) : recorder.phase === 'saving' ? (
          <span>Saving…</span>
        ) : recorder.phase === 'starting' ? (
          <span>Waiting for the microphone…</span>
        ) : (
          <>
            <strong>Say it while you still feel it.</strong>
            <span>Tap to record. It saves the moment you stop.</span>
          </>
        )}
      </div>
      <div className="snap-record-secondary">
        {recording ? (
          <button className="text-button" type="button" onClick={recorder.discard}>
            <X size={14} /> Discard
          </button>
        ) : (
          <button className="text-button" type="button" onClick={typeInstead} disabled={busy}>
            <Type size={14} /> Type instead
          </button>
        )}
      </div>
      {error && (
        <p className="snap-error" role="alert"><CircleAlert size={14} /> <span>{error}</span></p>
      )}
    </div>
  )
}

// -------------------------------------------------------------
// Swipe-card deck
// -------------------------------------------------------------

const CARD_PROMPTS: Record<SnapshotField, { title: string; hint: string; tone: string }> = {
  emotion: { title: 'What are you feeling?', hint: 'Pick one, or name it yourself.', tone: 'plum' },
  intensity: { title: 'How strong is it?', hint: 'Right now, not in general.', tone: 'gold' },
  title: { title: 'Give this moment a name', hint: 'A few words you will recognise later.', tone: 'primary' },
  happened: { title: 'What just happened?', hint: 'The facts, as plainly as you can.', tone: 'sky' },
  wants: { title: 'What does this feeling want me to do?', hint: 'Not what you will do. What it wants.', tone: 'coral' },
  environment: { title: 'Where are you?', hint: 'Place, people, sounds, time of day.', tone: 'sage' },
}

const INTENSITY_LABELS: Record<Exclude<SnapshotIntensity, ''>, string> = {
  mild: 'Mild',
  strong: 'Strong',
  overwhelming: 'Overwhelming',
}

const SWIPE_DISTANCE = 110

/** Under reduced motion a decided card is replaced at once instead of flying off (DESIGN.md Motion). */
function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function fieldValue(snapshot: Snapshot, field: SnapshotField): string {
  return snapshot[field]
}

interface DeckProps {
  snapshot: Snapshot
  fields: SnapshotField[]
  customEmotions: string[]
  onKeep: (field: SnapshotField, value: string) => void
  onDone: () => void
}

function SnapshotDeck({ snapshot, fields, customEmotions, onKeep, onDone }: DeckProps) {
  const [index, setIndex] = useState(0)
  const [values, setValues] = useState<Record<SnapshotField, string>>(() => ({
    emotion: snapshot.emotion,
    intensity: snapshot.intensity,
    title: snapshot.title,
    happened: snapshot.happened,
    wants: snapshot.wants,
    environment: snapshot.environment,
  }))
  const [drag, setDrag] = useState(0)
  const [leaving, setLeaving] = useState<'left' | 'right'>()
  const [customEmotion, setCustomEmotion] = useState(() =>
    snapshot.emotion && !PRESET_EMOTIONS.includes(snapshot.emotion) && !customEmotions.includes(snapshot.emotion) ? snapshot.emotion : '',
  )
  const [refused, setRefused] = useState(false)
  const [shaking, setShaking] = useState(false)
  const pointerRef = useRef<{ id: number; x: number; y: number; dragging: boolean } | null>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  const field = fields[index]
  const done = index >= fields.length

  useEffect(() => {
    if (done) onDone()
  }, [done, onDone])

  // Focus the card's text field (or the card) when it arrives.
  useEffect(() => {
    if (done) return
    const frame = window.requestAnimationFrame(() => {
      const target = cardRef.current?.querySelector<HTMLElement>('[data-autofocus]') ?? cardRef.current
      target?.focus({ preventScroll: true })
    })
    return () => window.cancelAnimationFrame(frame)
  }, [index, done])

  const decide = useCallback((direction: 'left' | 'right') => {
    if (done || leaving) return
    if (direction === 'right') {
      // Keeping an empty card is refused: it springs back with a hint. Only a
      // swipe left (✕ or ←) skips.
      if (isDeckCardEmpty(field, values[field])) {
        setDrag(0)
        setRefused(true)
        setShaking(true)
        window.setTimeout(() => setShaking(false), 420)
        return
      }
      const value = values[field].trim()
      if (value !== fieldValue(snapshot, field)) onKeep(field, value)
    }
    setRefused(false)
    if (prefersReducedMotion()) {
      setDrag(0)
      setIndex((current) => current + 1)
      return
    }
    setLeaving(direction)
    window.setTimeout(() => {
      setLeaving(undefined)
      setDrag(0)
      setIndex((current) => current + 1)
    }, 210)
  }, [done, leaving, values, field, snapshot, onKeep])

  const setValue = (value: string) => {
    setRefused(false)
    setValues((current) => ({ ...current, [field]: value }))
  }

  // ← skips and → keeps. Inside a text field they act only at its edges, where
  // the caret could not move anyway, so typing is never interrupted.
  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') {
      const target = event.target as HTMLElement
      if (event.key === 'Enter' && (target.tagName === 'INPUT' || ((event.metaKey || event.ctrlKey) && target.tagName === 'TEXTAREA'))) {
        event.preventDefault()
        decide('right')
      }
      return
    }
    const target = event.target as HTMLElement
    if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
      const { selectionStart, selectionEnd, value } = target
      if (selectionStart !== selectionEnd) return
      if (event.key === 'ArrowLeft' && selectionStart !== 0) return
      if (event.key === 'ArrowRight' && selectionEnd !== value.length) return
    }
    event.preventDefault()
    decide(event.key === 'ArrowRight' ? 'right' : 'left')
  }

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (leaving || event.button !== 0) return
    const target = event.target as HTMLElement
    if (target.closest('input, textarea')) return
    pointerRef.current = { id: event.pointerId, x: event.clientX, y: event.clientY, dragging: false }
  }

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const pointer = pointerRef.current
    if (!pointer || pointer.id !== event.pointerId) return
    const dx = event.clientX - pointer.x
    const dy = event.clientY - pointer.y
    if (!pointer.dragging) {
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) return
      pointer.dragging = true
      event.currentTarget.setPointerCapture(event.pointerId)
    }
    setDrag(dx)
  }

  const onPointerEnd = (event: ReactPointerEvent<HTMLDivElement>) => {
    const pointer = pointerRef.current
    if (!pointer || pointer.id !== event.pointerId) return
    pointerRef.current = null
    if (!pointer.dragging) return
    if (Math.abs(drag) >= SWIPE_DISTANCE) decide(drag > 0 ? 'right' : 'left')
    else setDrag(0)
  }

  if (done) return null

  const prompt = CARD_PROMPTS[field]
  const value = values[field]
  const offset = leaving === 'right' ? 640 : leaving === 'left' ? -640 : drag
  const empty = isDeckCardEmpty(field, value)
  const keepOpacity = empty ? 0 : Math.max(0, Math.min(1, drag / SWIPE_DISTANCE))
  const skipOpacity = Math.max(0, Math.min(1, -drag / SWIPE_DISTANCE))
  const emotionChoices = [...PRESET_EMOTIONS, ...customEmotions]

  return (
    <div className="snap-deck" onKeyDown={handleKeyDown}>
      <div className="snap-deck-progress" aria-label={`Card ${index + 1} of ${fields.length}`}>
        {fields.map((name, position) => (
          <span key={name} className={position < index ? 'past' : position === index ? 'current' : ''} />
        ))}
      </div>

      <div className="snap-deck-stack">
        {fields.slice(index + 1, index + 3).map((name, depth) => (
          <div key={name} className={`snap-card snap-card-behind tone-${CARD_PROMPTS[name].tone}`} style={{ '--depth': depth + 1 } as CSSProperties} aria-hidden="true">
            <span className="snap-card-eyebrow">{SNAPSHOT_FIELD_LABELS[name]}</span>
          </div>
        ))}
        <div
          key={field}
          ref={cardRef}
          className={`snap-card tone-${prompt.tone} ${drag !== 0 && !leaving ? 'dragging' : ''} ${leaving ? `leaving-${leaving}` : ''} ${shaking ? 'refused' : ''}`}
          style={{ transform: `translateX(${offset}px) rotate(${offset / 22}deg)` }}
          tabIndex={-1}
          role="group"
          aria-label={`${SNAPSHOT_FIELD_LABELS[field]}, card ${index + 1} of ${fields.length}`}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
        >
          <span className="snap-stamp keep" style={{ opacity: keepOpacity }} aria-hidden="true">Keep</span>
          <span className="snap-stamp skip" style={{ opacity: skipOpacity }} aria-hidden="true">Skip</span>
          <span className="snap-card-eyebrow">{SNAPSHOT_FIELD_LABELS[field]}</span>
          <h2 className="snap-card-title">{prompt.title}</h2>
          <p className="snap-card-hint">{prompt.hint}</p>
          <p className={`snap-card-refused ${refused ? 'shown' : ''}`} role="status" aria-live="polite">
            {refused ? SNAPSHOT_DECK_EMPTY_HINT : ''}
          </p>

          <div className="snap-card-body">
            {field === 'emotion' && (
              <>
                <div className="snap-chips" role="radiogroup" aria-label="Emotion">
                  {emotionChoices.map((emotion) => (
                    <button
                      key={emotion}
                      type="button"
                      role="radio"
                      aria-checked={value === emotion}
                      className={`snap-chip ${value === emotion ? 'selected' : ''}`}
                      onClick={() => {
                        setValue(value === emotion ? '' : emotion)
                        setCustomEmotion('')
                      }}
                    >
                      {emotion}
                    </button>
                  ))}
                </div>
                <input
                  className="snap-card-input small"
                  value={customEmotion}
                  onChange={(event) => {
                    setCustomEmotion(event.target.value)
                    setValue(event.target.value)
                  }}
                  placeholder="Something else…"
                  aria-label="Name the emotion yourself"
                  maxLength={40}
                />
              </>
            )}
            {field === 'intensity' && (
              <div className="snap-intensity" role="radiogroup" aria-label="Intensity">
                {SNAPSHOT_INTENSITIES.map((level, position) => (
                  <button
                    key={level}
                    type="button"
                    role="radio"
                    aria-checked={value === level}
                    className={`snap-intensity-option ${value === level ? 'selected' : ''}`}
                    onClick={() => setValue(value === level ? '' : level)}
                  >
                    <span className="snap-intensity-bars" aria-hidden="true">
                      {[0, 1, 2].map((bar) => <i key={bar} className={bar <= position ? 'on' : ''} />)}
                    </span>
                    {INTENSITY_LABELS[level]}
                  </button>
                ))}
              </div>
            )}
            {field === 'title' && (
              <input
                data-autofocus
                className="snap-card-input"
                value={value}
                onChange={(event) => setValue(event.target.value)}
                placeholder="Name it"
                aria-label="Title"
                maxLength={120}
              />
            )}
            {(field === 'happened' || field === 'wants' || field === 'environment') && (
              <textarea
                data-autofocus
                className="snap-card-input"
                value={value}
                onChange={(event) => setValue(event.target.value)}
                placeholder="Write as much or as little as you like"
                aria-label={SNAPSHOT_FIELD_LABELS[field]}
                rows={5}
              />
            )}
          </div>
        </div>
      </div>

      <div className="snap-deck-actions">
        <button className="snap-deck-button skip" type="button" onClick={() => decide('left')} aria-label="Skip this card">
          <X size={24} />
        </button>
        <span className="snap-deck-keys" aria-hidden="true">← skip · keep →</span>
        <button className="snap-deck-button keep" type="button" onClick={() => decide('right')} aria-label="Keep this card">
          <Check size={24} />
        </button>
      </div>
      <button className="snap-deck-done secondary-button" type="button" onClick={onDone}>
        Done
      </button>
    </div>
  )
}

// -------------------------------------------------------------
// Audio
// -------------------------------------------------------------

function SnapshotAudioPlayer({ snapshot }: { snapshot: Snapshot }) {
  const [url, setUrl] = useState<string>()
  const [missing, setMissing] = useState(false)
  const audioId = snapshot.audio?.id

  useEffect(() => {
    if (!audioId) return
    let objectUrl: string | undefined
    let cancelled = false
    readSnapshotMedia(audioId)
      .then((blob) => {
        if (cancelled) return
        if (!blob) {
          setMissing(true)
          return
        }
        objectUrl = URL.createObjectURL(blob)
        setUrl(objectUrl)
      })
      .catch(() => {
        if (!cancelled) setMissing(true)
      })
    return () => {
      cancelled = true
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [audioId])

  if (!snapshot.audio) return null
  if (missing) return <p className="snap-note">The recording is not on this device.</p>
  return (
    <div className="snap-audio">
      <span className="snap-audio-icon"><Mic size={16} /></span>
      {url ? <audio controls preload="metadata" src={url} /> : <span className="snap-note">Loading the recording…</span>}
      <span className="snap-audio-length">{formatDuration(snapshot.audio.durationMs)}</span>
    </div>
  )
}

// -------------------------------------------------------------
// Small pieces
// -------------------------------------------------------------

function profileInitial(name: string): string {
  return (name.trim()[0] ?? 'A').toUpperCase()
}

function EmotionPill({ snapshot }: { snapshot: Snapshot }) {
  if (!snapshot.emotion && !snapshot.intensity) return null
  return (
    <span className={`snap-emotion intensity-${snapshot.intensity || 'none'}`}>
      {snapshot.emotion || 'Feeling'}
      {snapshot.intensity && <em>{INTENSITY_LABELS[snapshot.intensity]}</em>}
    </span>
  )
}

function snippet(snapshot: Snapshot): string {
  return (snapshot.happened || snapshot.wants || snapshot.environment).trim().replace(/\s+/g, ' ').slice(0, 160)
}

interface FieldEditorProps {
  label: string
  value: string
  placeholder: string
  multiline?: boolean
  onSave: (value: string) => void
}

// Edits save when the field loses focus, so nothing needs a Save button.
function FieldEditor({ label, value, placeholder, multiline = true, onSave }: FieldEditorProps) {
  const [draft, setDraft] = useState(value)
  const [focused, setFocused] = useState(false)
  const shown = focused ? draft : value
  const commit = () => {
    setFocused(false)
    if (draft !== value) onSave(draft)
  }
  return (
    <label className="snap-field">
      <span>{label}</span>
      {multiline ? (
        <textarea
          value={shown}
          rows={Math.min(8, Math.max(2, shown.split('\n').length + 1))}
          placeholder={placeholder}
          onFocus={() => { setDraft(value); setFocused(true) }}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={commit}
        />
      ) : (
        <input
          value={shown}
          placeholder={placeholder}
          onFocus={() => { setDraft(value); setFocused(true) }}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={commit}
          onKeyDown={(event) => { if (event.key === 'Enter') (event.target as HTMLInputElement).blur() }}
        />
      )}
    </label>
  )
}

function TagEditor({ tags, suggestions, onChange }: { tags: string[]; suggestions: string[]; onChange: (tags: string[]) => void }) {
  const [draft, setDraft] = useState('')
  const add = () => {
    const parts = draft.split(',').map((part) => part.trim()).filter(Boolean)
    if (parts.length) onChange([...tags, ...parts])
    setDraft('')
  }
  const listId = useMemo(() => createId('tags'), [])
  return (
    <div className="snap-field">
      <span>Tags</span>
      <div className="snap-tags">
        {tags.map((tag) => (
          <span key={tag} className="snap-tag">
            #{tag}
            <button type="button" aria-label={`Remove tag ${tag}`} onClick={() => onChange(tags.filter((existing) => existing !== tag))}>
              <X size={12} />
            </button>
          </span>
        ))}
        <input
          className="snap-tag-input"
          value={draft}
          list={listId}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ',') {
              event.preventDefault()
              add()
            }
          }}
          onBlur={add}
          placeholder={tags.length ? 'Add a tag' : 'Add tags, e.g. work, family'}
          aria-label="Add a tag"
        />
        <datalist id={listId}>
          {suggestions.filter((tag) => !tags.includes(tag)).map((tag) => <option key={tag} value={tag} />)}
        </datalist>
      </div>
    </div>
  )
}

// -------------------------------------------------------------
// List
// -------------------------------------------------------------

function SnapshotRow({ snapshot, selecting, selected, onToggleSelect, onOpen }: {
  snapshot: Snapshot
  selecting: boolean
  selected: boolean
  onToggleSelect: () => void
  onOpen: () => void
}) {
  const text = snippet(snapshot)
  return (
    <div className={`snap-row ${snapshot.pinned ? 'pinned' : ''} ${selected ? 'selected' : ''}`}>
      {selecting && (
        snapshot.pinned ? (
          <span className="snap-row-check locked" title="Pinned Snapshots are never deleted. Unpin it first." aria-label="Pinned, cannot be deleted">
            <Lock size={14} />
          </span>
        ) : (
          <input className="snap-row-check" type="checkbox" checked={selected} onChange={onToggleSelect} aria-label={`Select ${snapshotDisplayTitle(snapshot)}`} />
        )
      )}
      <button className="snap-row-main" type="button" onClick={selecting && !snapshot.pinned ? onToggleSelect : onOpen}>
        <span className="snap-row-head">
          <strong>{snapshotDisplayTitle(snapshot)}</strong>
          {snapshot.pinned && <Pin size={14} className="snap-row-pin" aria-label="Pinned" />}
        </span>
        <span className="snap-row-meta">
          <time dateTime={snapshot.capturedAt}>{formatSnapshotMoment(snapshot.capturedAt)}</time>
          {snapshot.audio && <span className="snap-row-audio"><Mic size={12} /> {formatDuration(snapshot.audio.durationMs)}</span>}
          <span className={`snap-status ${snapshot.review ? 'reviewed' : 'unreviewed'}`}>{snapshot.review ? 'Reviewed' : 'Unreviewed'}</span>
        </span>
        {(snapshot.emotion || snapshot.intensity || snapshot.tags.length > 0) && (
          <span className="snap-row-tags">
            <EmotionPill snapshot={snapshot} />
            {snapshot.tags.map((tag) => <span key={tag} className="snap-tag plain">#{tag}</span>)}
          </span>
        )}
        {text && <span className="snap-row-snippet">{text}</span>}
      </button>
    </div>
  )
}

function SnapshotList({ state, onStateChange, onOpen, onCapture }: {
  state: SnapshotState
  onStateChange: StateUpdate
  onOpen: (id: string) => void
  onCapture: () => void
}) {
  const [askConfirm, confirmDialog] = useConfirm()
  const [filter, setFilter] = useState<SnapshotFilter>({})
  const [selecting, setSelecting] = useState(false)
  const [selected, setSelected] = useState<Set<string>>(() => new Set())
  const tags = useMemo(() => collectTags(state), [state])
  const emotions = useMemo(() => collectEmotions(state), [state])
  const shown = useMemo(() => sortSnapshots(filterSnapshots(state.snapshots, filter)), [state, filter])
  const filtering = Boolean(filter.query?.trim() || filter.date || filter.emotion || filter.tag || filter.intensity)
  const deletable = shown.filter((snapshot) => !snapshot.pinned)
  const pinnedCount = shown.length - deletable.length

  const patch = (change: Partial<SnapshotFilter>) => setFilter((current) => ({ ...current, ...change }))

  const toggle = (id: string) => setSelected((current) => {
    const next = new Set(current)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    return next
  })

  const deleteSelected = async () => {
    const ids = [...selected].filter((id) => !getSnapshot(state, id)?.pinned)
    if (ids.length === 0) return
    if (!(await askConfirm({
      eyebrow: 'Delete Snapshots',
      title: `Delete ${ids.length} Snapshot${ids.length === 1 ? '' : 's'}?`,
      children: <p>{ids.length === 1 ? 'Its recording is' : 'Their recordings are'} deleted too. This cannot be undone. Pinned Snapshots are kept.</p>,
      confirmLabel: 'Delete',
      tone: 'danger',
    }))) return
    const audioIds = ids.map((id) => getSnapshot(state, id)?.audio?.id).filter((id): id is string => Boolean(id))
    onStateChange((current) => deleteSnapshots(current, ids).state)
    void removeSnapshotMedia(audioIds).catch(() => undefined)
    setSelected(new Set())
    setSelecting(false)
  }

  if (state.snapshots.length === 0) {
    return (
      <div className="snap-empty">
        <span className="snap-empty-icon"><Layers size={26} /></span>
        <h2>No Snapshots yet</h2>
        <p>When a feeling is strong, record it. You can make sense of it later.</p>
        <button className="primary-button" type="button" onClick={onCapture}><Mic size={16} /> Record a Snapshot</button>
      </div>
    )
  }

  return (
    <div className="snap-page">
      <div className="snap-page-head">
        <div>
          <h1>Snapshots</h1>
          <p className="snap-note">{state.snapshots.length} kept on this device. Pinned ones stay on top.</p>
        </div>
        <button
          className={`secondary-button ${selecting ? 'active' : ''}`}
          type="button"
          onClick={() => {
            setSelecting((current) => !current)
            setSelected(new Set())
          }}
        >
          {selecting ? 'Cancel' : 'Select'}
        </button>
      </div>

      <div className="snap-filters">
        <label className="snap-search">
          <Search size={16} />
          <input
            value={filter.query ?? ''}
            onChange={(event) => patch({ query: event.target.value })}
            placeholder="Search titles, text, tags, places"
            aria-label="Search Snapshots"
            type="search"
          />
        </label>
        <div className="snap-filter-row">
          <label className="snap-filter">
            <span>Date</span>
            <input type="date" value={filter.date ?? ''} onChange={(event) => patch({ date: event.target.value || undefined })} />
          </label>
          <label className="snap-filter">
            <span>Emotion</span>
            <select value={filter.emotion ?? ''} onChange={(event) => patch({ emotion: event.target.value || undefined })}>
              <option value="">Any</option>
              {emotions.map((emotion) => <option key={emotion} value={emotion}>{emotion}</option>)}
            </select>
          </label>
          <label className="snap-filter">
            <span>Intensity</span>
            <select value={filter.intensity ?? ''} onChange={(event) => patch({ intensity: (event.target.value || undefined) as SnapshotIntensity | undefined })}>
              <option value="">Any</option>
              {SNAPSHOT_INTENSITIES.map((level) => <option key={level} value={level}>{INTENSITY_LABELS[level]}</option>)}
            </select>
          </label>
          <label className="snap-filter">
            <span>Tag</span>
            <select value={filter.tag ?? ''} onChange={(event) => patch({ tag: event.target.value || undefined })} disabled={tags.length === 0}>
              <option value="">Any</option>
              {tags.map((tag) => <option key={tag} value={tag}>#{tag}</option>)}
            </select>
          </label>
          {filtering && (
            <button className="text-button" type="button" onClick={() => setFilter({})}>Clear</button>
          )}
        </div>
      </div>

      {selecting && (
        <div className="snap-bulk" role="toolbar" aria-label="Bulk actions">
          <button
            className="text-button"
            type="button"
            onClick={() => setSelected(selected.size === deletable.length ? new Set() : new Set(deletable.map((snapshot) => snapshot.id)))}
            disabled={deletable.length === 0}
          >
            {selected.size === deletable.length && deletable.length > 0 ? 'Select none' : 'Select all'}
          </button>
          <span className="snap-note">
            {selected.size} selected{pinnedCount > 0 ? ` · ${pinnedCount} pinned never deleted` : ''}
          </span>
          <button className="secondary-button danger" type="button" disabled={selected.size === 0} onClick={deleteSelected}>
            <Trash2 size={15} /> Delete
          </button>
        </div>
      )}

      <div className="snap-rows">
        {shown.map((snapshot) => (
          <SnapshotRow
            key={snapshot.id}
            snapshot={snapshot}
            selecting={selecting}
            selected={selected.has(snapshot.id)}
            onToggleSelect={() => toggle(snapshot.id)}
            onOpen={() => onOpen(snapshot.id)}
          />
        ))}
        {shown.length === 0 && <p className="snap-note snap-none">No Snapshots match.</p>}
      </div>
      {confirmDialog}
    </div>
  )
}

// -------------------------------------------------------------
// Detail and Review
// -------------------------------------------------------------

interface DetailProps {
  snapshot: Snapshot
  state: SnapshotState
  onStateChange: StateUpdate
  onBack: () => void
  backLabel: string
  onFillCards: (fields: SnapshotField[]) => void
  aiAllowed: boolean
  aiReady: boolean
  onDraftReview: (snapshot: Snapshot) => Promise<SnapshotReviewDraft>
  onOpenSettings: () => void
  onMakeAnchor: (text: string) => void
  onWriteJournal: (snapshot: Snapshot) => void
  focusReview: boolean
}

function ReviewEditor({ snapshot, onSave, onCancel, aiAllowed, aiReady, onDraftReview, onOpenSettings }: {
  snapshot: Snapshot
  onSave: (review: SnapshotReviewDraft) => void
  onCancel?: () => void
  aiAllowed: boolean
  aiReady: boolean
  onDraftReview: (snapshot: Snapshot) => Promise<SnapshotReviewDraft>
  onOpenSettings: () => void
}) {
  const [draft, setDraft] = useState<SnapshotReviewDraft>(() => ({
    insight: snapshot.review?.insight ?? '',
    pattern: snapshot.review?.pattern ?? '',
    nextAction: snapshot.review?.nextAction ?? '',
  }))
  const [aiBusy, setAIBusy] = useState(false)
  const [aiError, setAIError] = useState<string>()

  const draftWithAI = async () => {
    setAIBusy(true)
    setAIError(undefined)
    try {
      const suggestion = await onDraftReview(snapshot)
      setDraft((current) => ({
        insight: current.insight || suggestion.insight,
        pattern: current.pattern || suggestion.pattern,
        nextAction: current.nextAction || suggestion.nextAction,
      }))
    } catch (error) {
      setAIError(error instanceof Error ? error.message : 'The AI provider could not be reached.')
    } finally {
      setAIBusy(false)
    }
  }

  return (
    <form
      className="snap-review-form"
      onSubmit={(event) => {
        event.preventDefault()
        onSave(draft)
      }}
    >
      <label className="snap-field">
        <span>Core insight</span>
        <textarea rows={2} value={draft.insight} onChange={(event) => setDraft({ ...draft, insight: event.target.value })} placeholder="Now that it has passed, what was it really about?" />
      </label>
      <label className="snap-field">
        <span>Pattern</span>
        <textarea rows={2} value={draft.pattern} onChange={(event) => setDraft({ ...draft, pattern: event.target.value })} placeholder="Have you felt this before? What tends to set it off?" />
      </label>
      <label className="snap-field">
        <span>Next action</span>
        <textarea rows={2} value={draft.nextAction} onChange={(event) => setDraft({ ...draft, nextAction: event.target.value })} placeholder="One concrete thing to do." />
      </label>
      {aiError && <p className="snap-error" role="alert"><CircleAlert size={14} /> <span>{aiError}</span></p>}
      <div className="snap-form-footer">
        <button className="primary-button" type="submit"><Check size={15} /> {snapshot.review ? 'Save Review' : 'Mark Reviewed'}</button>
        {onCancel && <button className="secondary-button" type="button" onClick={onCancel}>Cancel</button>}
        {aiAllowed && (
          aiReady ? (
            <button className="secondary-button snap-ai" type="button" onClick={() => void draftWithAI()} disabled={aiBusy}>
              <Sparkles size={15} /> {aiBusy ? 'Asking AI…' : 'Suggest with AI'}
            </button>
          ) : (
            <button className="text-button" type="button" onClick={onOpenSettings}>Connect an AI provider to get suggestions</button>
          )
        )}
      </div>
      {aiAllowed && aiReady && <p className="snap-note">Suggest with AI sends only this Snapshot's text to your AI provider, never the recording.</p>}
    </form>
  )
}

function SnapshotDetail({
  snapshot, state, onStateChange, onBack, backLabel, onFillCards, aiAllowed, aiReady, onDraftReview, onOpenSettings, onMakeAnchor, onWriteJournal, focusReview,
}: DetailProps) {
  const [askConfirm, confirmDialog] = useConfirm()
  const [editingReview, setEditingReview] = useState(false)
  const [followUp, setFollowUp] = useState('')
  const reviewRef = useRef<HTMLElement>(null)
  const tags = useMemo(() => collectTags(state), [state])
  const emptyFields = SNAPSHOT_DECK.filter((field) => !snapshot[field])

  useEffect(() => {
    if (focusReview) reviewRef.current?.scrollIntoView({ block: 'start' })
  }, [focusReview, snapshot.id])

  const save = (patch: Parameters<typeof updateSnapshot>[2]) => onStateChange((current) => updateSnapshot(current, snapshot.id, patch))

  const remove = async () => {
    if (snapshot.pinned) return
    if (!(await askConfirm({ eyebrow: 'Delete Snapshot', title: 'Delete this Snapshot?', children: <p>Its recording is deleted too. This cannot be undone.</p>, confirmLabel: 'Delete', tone: 'danger' }))) return
    const audioId = snapshot.audio?.id
    onStateChange((current) => deleteSnapshots(current, [snapshot.id]).state)
    if (audioId) void removeSnapshotMedia([audioId]).catch(() => undefined)
    onBack()
  }

  return (
    <div className="snap-page snap-detail">
      <div className="snap-detail-top">
        <button className="secondary-button" type="button" onClick={onBack}><ArrowLeft size={15} /> {backLabel}</button>
        <div className="snap-detail-tools">
          <button
            className={`icon-button ${snapshot.pinned ? 'snap-pinned' : ''}`}
            type="button"
            onClick={() => onStateChange((current) => setSnapshotPinned(current, snapshot.id, !snapshot.pinned))}
            aria-pressed={snapshot.pinned}
            aria-label={snapshot.pinned ? 'Unpin' : 'Pin'}
            title={snapshot.pinned ? 'Unpin' : 'Pin: shown first and never deleted'}
          >
            {snapshot.pinned ? <PinOff size={17} /> : <Pin size={17} />}
          </button>
          <button
            className="icon-button snap-delete"
            type="button"
            onClick={remove}
            disabled={snapshot.pinned}
            aria-label="Delete Snapshot"
            title={snapshot.pinned ? 'Pinned Snapshots cannot be deleted. Unpin it first.' : 'Delete Snapshot'}
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      <header className="snap-detail-head">
        <time dateTime={snapshot.capturedAt}>{formatSnapshotMoment(snapshot.capturedAt)}</time>
        <FieldEditor label="Title" value={snapshot.title} placeholder={snapshotDisplayTitle(snapshot)} multiline={false} onSave={(title) => save({ title })} />
        <div className="snap-detail-badges">
          <EmotionPill snapshot={snapshot} />
          {snapshot.pinned && <span className="snap-status pinned"><Pin size={12} /> Pinned</span>}
          <span className={`snap-status ${snapshot.review ? 'reviewed' : 'unreviewed'}`}>{snapshot.review ? 'Reviewed' : 'Unreviewed'}</span>
        </div>
      </header>

      <SnapshotAudioPlayer snapshot={snapshot} />

      <section className="snap-section">
        <div className="snap-section-head">
          <h2>The moment</h2>
          {emptyFields.length > 0 && (
            <button className="text-button" type="button" onClick={() => onFillCards(emptyFields)}>
              <Layers size={14} /> Fill in {emptyFields.length} skipped with cards
            </button>
          )}
        </div>
        <div className="snap-two">
          <label className="snap-field">
            <span>Emotion</span>
            <input
              list="snap-emotions"
              defaultValue={snapshot.emotion}
              key={`emotion-${snapshot.emotion}`}
              placeholder="Name the feeling"
              onBlur={(event) => { if (event.target.value.trim() !== snapshot.emotion) save({ emotion: event.target.value }) }}
              onKeyDown={(event) => { if (event.key === 'Enter') (event.target as HTMLInputElement).blur() }}
            />
            <datalist id="snap-emotions">
              {[...PRESET_EMOTIONS, ...state.customEmotions].map((emotion) => <option key={emotion} value={emotion} />)}
            </datalist>
          </label>
          <label className="snap-field">
            <span>Intensity</span>
            <select value={snapshot.intensity} onChange={(event) => save({ intensity: event.target.value as SnapshotIntensity })}>
              <option value="">Not set</option>
              {SNAPSHOT_INTENSITIES.map((level) => <option key={level} value={level}>{INTENSITY_LABELS[level]}</option>)}
            </select>
          </label>
        </div>
        <FieldEditor label="What just happened" value={snapshot.happened} placeholder="Skipped. Add it whenever you like." onSave={(happened) => save({ happened })} />
        <FieldEditor label="What does this feeling want me to do" value={snapshot.wants} placeholder="Skipped. Add it whenever you like." onSave={(wants) => save({ wants })} />
        <FieldEditor label="Environment" value={snapshot.environment} placeholder="Skipped. Add it whenever you like." onSave={(environment) => save({ environment })} />
        <TagEditor tags={snapshot.tags} suggestions={tags} onChange={(next) => save({ tags: next })} />
      </section>

      <section className="snap-section snap-review" ref={reviewRef}>
        <div className="snap-section-head">
          <h2>Review</h2>
          {snapshot.review && !editingReview && (
            <button className="text-button" type="button" onClick={() => setEditingReview(true)}>Edit</button>
          )}
        </div>
        {snapshot.review && !editingReview ? (
          <>
            <p className="snap-note">Reviewed {formatSnapshotMoment(snapshot.review.reviewedAt)}</p>
            <dl className="snap-review-view">
              <dt>Core insight</dt><dd>{snapshot.review.insight || <em>Blank</em>}</dd>
              <dt>Pattern</dt><dd>{snapshot.review.pattern || <em>Blank</em>}</dd>
              <dt>Next action</dt><dd>{snapshot.review.nextAction || <em>Blank</em>}</dd>
            </dl>
            <div className="snap-form-footer">
              {snapshot.review.nextAction && (
                <button className="secondary-button" type="button" onClick={() => onMakeAnchor(snapshot.review?.nextAction ?? '')}>
                  <AnchorIcon size={15} /> Make this an Anchor
                </button>
              )}
              <button className="secondary-button" type="button" onClick={() => onWriteJournal(snapshot)}>
                <BookOpenText size={15} /> Write a Journal entry about this
              </button>
            </div>
          </>
        ) : (
          <>
            {!snapshot.review && <p className="snap-note">Look back once the feeling has faded. Any part can stay blank.</p>}
            <ReviewEditor
              key={snapshot.id}
              snapshot={snapshot}
              aiAllowed={aiAllowed}
              aiReady={aiReady}
              onDraftReview={onDraftReview}
              onOpenSettings={onOpenSettings}
              onCancel={snapshot.review ? () => setEditingReview(false) : undefined}
              onSave={(review) => {
                onStateChange((current) => saveSnapshotReview(current, snapshot.id, review))
                setEditingReview(false)
              }}
            />
          </>
        )}
      </section>

      {snapshot.review && (
        <section className="snap-section">
          <div className="snap-section-head"><h2>Follow-ups</h2></div>
          {snapshot.followUps.length === 0 && <p className="snap-note">Add a short dated note whenever you think of this again.</p>}
          <ol className="snap-followups">
            {snapshot.followUps.map((entry) => (
              <li key={entry.id}>
                <time dateTime={entry.createdAt}>{formatSnapshotMoment(entry.createdAt)}</time>
                <p>{entry.text}</p>
                <button
                  className="icon-button"
                  type="button"
                  aria-label="Delete this Follow-up"
                  onClick={async () => {
                    if (await askConfirm({ eyebrow: 'Follow-up', title: 'Delete this Follow-up?', confirmLabel: 'Delete', tone: 'danger' })) onStateChange((current) => deleteSnapshotFollowUp(current, snapshot.id, entry.id))
                  }}
                >
                  <X size={14} />
                </button>
              </li>
            ))}
          </ol>
          <form
            className="snap-followup-form"
            onSubmit={(event) => {
              event.preventDefault()
              if (!followUp.trim()) return
              onStateChange((current) => addSnapshotFollowUp(current, snapshot.id, followUp))
              setFollowUp('')
            }}
          >
            <input value={followUp} onChange={(event) => setFollowUp(event.target.value)} placeholder="Add a Follow-up" aria-label="New Follow-up" />
            <button className="secondary-button" type="submit" disabled={!followUp.trim()}>Add</button>
          </form>
        </section>
      )}
      {confirmDialog}
    </div>
  )
}

function ReviewQueue({ state, onOpen }: { state: SnapshotState; onOpen: (id: string) => void }) {
  const [tab, setTab] = useState<'unreviewed' | 'reviewed'>('unreviewed')
  const unreviewed = useMemo(() => getUnreviewedSnapshots(state), [state])
  const reviewed = useMemo(() => getReviewedSnapshots(state), [state])
  const shown = tab === 'unreviewed' ? unreviewed : reviewed
  return (
    <div className="snap-page">
      <div className="snap-page-head">
        <div>
          <h1>Review</h1>
          <p className="snap-note">The oldest Unreviewed Snapshots come first. Give them time to settle.</p>
        </div>
      </div>
      <div className="theme-choice snap-tabs" role="tablist" aria-label="Review status">
        <button role="tab" aria-selected={tab === 'unreviewed'} className={tab === 'unreviewed' ? 'selected' : ''} type="button" onClick={() => setTab('unreviewed')}>
          Unreviewed <span className="snap-count">{unreviewed.length}</span>
        </button>
        <button role="tab" aria-selected={tab === 'reviewed'} className={tab === 'reviewed' ? 'selected' : ''} type="button" onClick={() => setTab('reviewed')}>
          Reviewed <span className="snap-count">{reviewed.length}</span>
        </button>
      </div>
      <div className="snap-rows">
        {shown.map((snapshot) => (
          <SnapshotRow key={snapshot.id} snapshot={snapshot} selecting={false} selected={false} onToggleSelect={() => undefined} onOpen={() => onOpen(snapshot.id)} />
        ))}
        {shown.length === 0 && (
          <p className="snap-note snap-none">{tab === 'unreviewed' ? 'Nothing waiting. Every Snapshot has been reviewed.' : 'No Reviews yet.'}</p>
        )}
      </div>
    </div>
  )
}

// -------------------------------------------------------------
// Settings
// -------------------------------------------------------------

function downloadBytes(bytes: Uint8Array, fileName: string, type: string) {
  const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function SnapshotSettingsView({ state, onStateChange, settings, onSettingsChange, hasPin, onLockNow, onOpenFullSettings, onBack, onNotify }: {
  state: SnapshotState
  onStateChange: StateUpdate
  settings: SnapshotSettings
  onSettingsChange: (settings: SnapshotSettings) => void
  hasPin: boolean
  onLockNow: () => void
  onOpenFullSettings: () => void
  onBack: () => void
  onNotify: (message: string) => void
}) {
  const [askConfirm, confirmDialog] = useConfirm()
  const [confirmAI, setConfirmAI] = useState(false)
  const [importMode, setImportMode] = useState<SnapshotImportMode>('merge')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ text: string; error: boolean }>()
  const fileRef = useRef<HTMLInputElement>(null)
  const captureUrl = typeof window === 'undefined' ? SNAPSHOT_CAPTURE_PATH : `${window.location.origin}${SNAPSHOT_CAPTURE_PATH}`

  const exportZip = async () => {
    setBusy(true)
    try {
      const { zip, missingAudio } = await buildSnapshotArchive(state, readSnapshotMedia)
      downloadBytes(zip, getSnapshotExportFileName(), 'application/zip')
      setMessage({
        text: missingAudio > 0
          ? `Export downloaded. ${missingAudio} recording${missingAudio === 1 ? ' was' : 's were'} not on this device.`
          : 'Export downloaded. It is readable by anyone who has the file, so keep it somewhere private.',
        error: false,
      })
    } catch (error) {
      setMessage({ text: error instanceof Error ? error.message : 'The export could not be made.', error: true })
    } finally {
      setBusy(false)
    }
  }

  const importFile = async (file: File) => {
    setBusy(true)
    try {
      const imported = await readSnapshotArchive(new Uint8Array(await file.arrayBuffer()))
      if (importMode === 'replace' && !(await askConfirm({ eyebrow: 'Import', title: 'Replace every Snapshot on this device?', children: <p>Snapshots not in the file are removed.</p>, confirmLabel: 'Replace', tone: 'danger' }))) return
      for (const [id, data] of imported.media) {
        const snapshot = imported.state.snapshots.find((candidate) => candidate.audio?.id === id)
        await saveSnapshotMedia(id, new Blob([data as BlobPart], { type: snapshot?.audio?.mimeType ?? 'audio/webm' }))
      }
      onStateChange((current) => importSnapshotState(current, imported.state, importMode))
      const count = imported.state.snapshots.length
      setMessage({ text: `${importMode === 'merge' ? 'Merged' : 'Restored'} ${count} Snapshot${count === 1 ? '' : 's'} and ${imported.media.size} recording${imported.media.size === 1 ? '' : 's'}.`, error: false })
      onNotify(importMode === 'merge' ? 'Snapshots merged.' : 'Snapshots restored.')
    } catch (error) {
      setMessage({ text: error instanceof Error ? error.message : 'Could not read that file.', error: true })
    } finally {
      setBusy(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  return (
    <div className="snap-page snap-settings">
      <div className="snap-detail-top">
        <button className="secondary-button" type="button" onClick={onBack}><ArrowLeft size={15} /> Back</button>
        <h1>Snapshot settings</h1>
      </div>

      <section className="settings-card snap-privacy">
        <h2><ShieldCheck size={18} /> Privacy</h2>
        <p><strong>{SNAPSHOT_PRIVACY_LINE}</strong></p>
        <p className="snap-note">
          Snapshots and their recordings stay on this device. They are never part of Full mode search, the dashboard,
          backups or AI, and they do not sync.
        </p>
      </section>

      <section className="settings-card">
        <h2>AI</h2>
        <label className="notification-toggle-row">
          <input
            type="checkbox"
            checked={settings.allowAI}
            onChange={(event) => {
              if (event.target.checked) setConfirmAI(true)
              else onSettingsChange({ ...settings, allowAI: false })
            }}
          />
          <span className="sync-toggle-track" aria-hidden="true" />
          <span>
            <strong>Allow AI on Snapshots</strong>
            <small>
              {settings.allowAI
                ? 'On. A Snapshot is sent to your AI provider only when you run an AI action on it.'
                : 'Off. Snapshots are never sent to AI.'}
            </small>
          </span>
        </label>
      </section>

      <section className="settings-card">
        <h2>PIN lock</h2>
        <p className="snap-note">
          {hasPin
            ? 'Snapshot mode uses your device PIN. Only the capture screen opens without it, and it shows no past Snapshots.'
            : 'Set a device PIN to keep your Snapshots private. The capture screen still opens without it.'}
        </p>
        <div className="snap-form-footer">
          {hasPin && <button className="secondary-button" type="button" onClick={onLockNow}><KeyRound size={14} /> Lock now</button>}
          <button className="secondary-button" type="button" onClick={onOpenFullSettings}>{hasPin ? 'Change PIN' : 'Set a PIN'}</button>
        </div>
      </section>

      <section className="settings-card">
        <h2>Quick capture</h2>
        <p className="snap-note">
          Opens straight to the recorder, without the PIN and without your past Snapshots. On Android, press and hold
          the Anchor icon and choose <strong>Capture a Snapshot</strong>, or drag it to your home screen. Anywhere else,
          bookmark this address:
        </p>
        <code className="snap-code">{captureUrl}</code>
      </section>

      <section className="settings-card">
        <h2>Export and import</h2>
        <p className="snap-note">
          A ZIP with one readable text file per Snapshot, its recording beside it, and <code>snapshots.json</code>,
          which imports back. Anyone with the file can read it.
        </p>
        <div className="snap-form-footer">
          <button className="secondary-button" type="button" onClick={() => void exportZip()} disabled={busy || state.snapshots.length === 0}>
            <Download size={15} /> Export ZIP
          </button>
        </div>
        <div className="snap-import">
          <div className="theme-choice" role="group" aria-label="Import mode">
            <button className={importMode === 'merge' ? 'selected' : ''} type="button" onClick={() => setImportMode('merge')}>Merge</button>
            <button className={importMode === 'replace' ? 'selected' : ''} type="button" onClick={() => setImportMode('replace')}>Replace</button>
          </div>
          <input
            ref={fileRef}
            className="snap-file-input"
            type="file"
            accept=".zip,application/zip,.json,application/json"
            aria-label="Choose a Snapshots export"
            onChange={(event) => {
              const file = event.target.files?.[0]
              if (file) void importFile(file)
            }}
          />
          <button className="secondary-button" type="button" onClick={() => fileRef.current?.click()} disabled={busy}>
            <Upload size={15} /> Import
          </button>
        </div>
        {message && (
          <p className={message.error ? 'snap-error' : 'snap-note'} role={message.error ? 'alert' : 'status'}>{message.text}</p>
        )}
      </section>

      {confirmAI && (
        <ConfirmDialog
          eyebrow="Allow AI on Snapshots"
          title="Your Snapshots would leave this device"
          confirmLabel="Allow AI"
          cancelLabel="Keep it off"
          onCancel={() => setConfirmAI(false)}
          onConfirm={() => {
            setConfirmAI(false)
            onSettingsChange({ ...settings, allowAI: true })
            onNotify('AI is allowed on Snapshots.')
          }}
        >
          <p>
            When you run an AI action on a Snapshot, its text goes to the AI provider you connected in Settings.
            <strong> Anchor cannot control what AI providers do with it</strong>: they may store it, log it or use it
            under their own terms.
          </p>
          <p className="snap-note">Nothing is sent until you ask. Recordings are never sent. You can turn this off at any time.</p>
        </ConfirmDialog>
      )}
      {confirmDialog}
    </div>
  )
}

// -------------------------------------------------------------
// Capture-only screen (no PIN, no past Snapshots)
// -------------------------------------------------------------

export interface SnapshotCaptureProps {
  rootClassName: string
  customEmotions: string[]
  onStateChange: StateUpdate
  onOpenSnapshots: () => void
}

export function SnapshotCapture({ rootClassName, customEmotions, onStateChange, onOpenSnapshots }: SnapshotCaptureProps) {
  // Only the Snapshot captured on this screen is ever shown here.
  const [captured, setCaptured] = useState<Snapshot>()
  const [pending, setPending] = useState<Snapshot>()
  const [stage, setStage] = useState<'record' | 'deck' | 'saved'>('record')

  const keep = (field: SnapshotField, value: string) => {
    if (!captured) return
    onStateChange((current) => updateSnapshot(withPending(current, pending), captured.id, { [field]: value }))
  }
  const finishDeck = useCallback(() => {
    onStateChange((current) => withPending(current, pending))
    setStage('saved')
  }, [onStateChange, pending])

  return (
    <div className={`snap-app snap-capture-only ${rootClassName}`}>
      <h1 className="visually-hidden">Capture a Snapshot</h1>
      <header className="topbar snap-topbar">
        <div className="snap-brand">
          <span className="brand-mark" aria-hidden="true"><AnchorIcon size={19} strokeWidth={2.5} /></span>
          <strong>Anchor</strong>
          <span className="snap-pill">Capture</span>
        </div>
        <div className="topbar-actions">
          <button className="secondary-button" type="button" onClick={onOpenSnapshots}>
            <Lock size={14} /> Open Snapshots
          </button>
        </div>
      </header>
      <main className="snap-scroll snap-capture-main">
        {stage === 'record' && (
          <SnapshotRecorder
            onStateChange={onStateChange}
            onCaptured={(id, typed) => {
              setCaptured(typed ?? createSnapshot(new Date().toISOString(), undefined, id))
              setPending(typed)
              setStage('deck')
            }}
          />
        )}
        {stage === 'deck' && captured && (
          <SnapshotDeck snapshot={captured} fields={SNAPSHOT_DECK} customEmotions={customEmotions} onKeep={keep} onDone={finishDeck} />
        )}
        {stage === 'saved' && (
          <div className="snap-empty">
            <span className="snap-empty-icon saved"><Check size={26} /></span>
            <h2>Saved</h2>
            <p>It is kept on this device. Review it once the feeling has faded.</p>
            <div className="snap-form-footer centered">
              <button className="primary-button" type="button" onClick={() => { setCaptured(undefined); setStage('record') }}>
                <Mic size={16} /> Record another
              </button>
              <button className="secondary-button" type="button" onClick={onOpenSnapshots}><Lock size={14} /> Open Snapshots</button>
            </div>
          </div>
        )}
      </main>
      <p className="snap-capture-privacy">{SNAPSHOT_PRIVACY_LINE}</p>
    </div>
  )
}

// -------------------------------------------------------------
// Snapshot mode shell
// -------------------------------------------------------------

export interface SnapshotModeProps {
  state: SnapshotState
  onStateChange: StateUpdate
  settings: SnapshotSettings
  onSettingsChange: (settings: SnapshotSettings) => void
  profileName: string
  rootClassName: string
  themeChoice: ThemeChoice
  onThemeChoose: (choice: ThemeChoice) => void
  plusLocked: boolean
  onSwitchMode: (mode: 'full' | 'vibe') => void
  hasPin: boolean
  onLockNow: () => void
  onOpenFullSettings: () => void
  aiReady: boolean
  onDraftReview: (snapshot: Snapshot) => Promise<SnapshotReviewDraft>
  onMakeAnchor: (text: string) => void
  onWriteJournal: (snapshot: Snapshot) => void
  notice?: string
}

type SnapshotView =
  | { name: 'capture' }
  | { name: 'list' }
  | { name: 'review' }
  | { name: 'settings' }
  | { name: 'deck'; id: string; fields: SnapshotField[]; then: 'capture' | 'detail'; pending?: Snapshot }
  | { name: 'detail'; id: string; from: 'list' | 'review' | 'capture'; focusReview?: boolean }

export default function SnapshotMode(props: SnapshotModeProps) {
  const { state, onStateChange } = props
  const [view, setView] = useState<SnapshotView>({ name: 'capture' })
  const [localNotice, setLocalNotice] = useState<string>()
  const unreviewedCount = useMemo(() => state.snapshots.filter((snapshot) => !snapshot.review).length, [state])

  useEffect(() => {
    if (!localNotice) return
    const timeout = window.setTimeout(() => setLocalNotice(undefined), 3200)
    return () => window.clearTimeout(timeout)
  }, [localNotice])

  const deckSnapshot = view.name === 'deck' ? getSnapshot(state, view.id) ?? view.pending : undefined
  const detailSnapshot = view.name === 'detail' ? getSnapshot(state, view.id) : undefined

  const keep = useCallback((field: SnapshotField, value: string) => {
    if (view.name !== 'deck') return
    onStateChange((current) => updateSnapshot(withPending(current, view.pending), view.id, { [field]: value }))
  }, [view, onStateChange])

  const finishDeck = useCallback(() => {
    if (view.name !== 'deck') return
    if (view.pending) onStateChange((current) => withPending(current, view.pending))
    if (view.then === 'detail') setView({ name: 'detail', id: view.id, from: 'list' })
    else {
      setLocalNotice('Snapshot saved. Review it once the feeling has faded.')
      setView({ name: 'capture' })
    }
  }, [view, onStateChange])

  const tab = view.name === 'detail' ? view.from : view.name === 'deck' ? 'capture' : view.name
  const notice = localNotice ?? props.notice
  const recent = useMemo(() => sortSnapshots(state.snapshots).filter((snapshot) => !snapshot.pinned).slice(0, 3), [state])

  let content: ReactNode
  if (view.name === 'deck' && deckSnapshot) {
    content = (
      <SnapshotDeck
        key={`${view.id}-${view.fields.join()}`}
        snapshot={deckSnapshot}
        fields={view.fields}
        customEmotions={state.customEmotions}
        onKeep={keep}
        onDone={finishDeck}
      />
    )
  } else if (view.name === 'detail' && detailSnapshot) {
    content = (
      <SnapshotDetail
        key={detailSnapshot.id}
        snapshot={detailSnapshot}
        state={state}
        onStateChange={onStateChange}
        backLabel={view.from === 'review' ? 'Review' : view.from === 'capture' ? 'Capture' : 'Snapshots'}
        onBack={() => setView({ name: view.from } as SnapshotView)}
        onFillCards={(fields) => setView({ name: 'deck', id: detailSnapshot.id, fields, then: 'detail' })}
        aiAllowed={props.settings.allowAI}
        aiReady={props.aiReady}
        onDraftReview={props.onDraftReview}
        onOpenSettings={props.onOpenFullSettings}
        onMakeAnchor={props.onMakeAnchor}
        onWriteJournal={props.onWriteJournal}
        focusReview={Boolean(view.focusReview)}
      />
    )
  } else if (view.name === 'list') {
    content = <SnapshotList state={state} onStateChange={onStateChange} onOpen={(id) => setView({ name: 'detail', id, from: 'list' })} onCapture={() => setView({ name: 'capture' })} />
  } else if (view.name === 'review') {
    content = <ReviewQueue state={state} onOpen={(id) => setView({ name: 'detail', id, from: 'review', focusReview: true })} />
  } else if (view.name === 'settings') {
    content = (
      <SnapshotSettingsView
        state={state}
        onStateChange={onStateChange}
        settings={props.settings}
        onSettingsChange={props.onSettingsChange}
        hasPin={props.hasPin}
        onLockNow={props.onLockNow}
        onOpenFullSettings={props.onOpenFullSettings}
        onBack={() => setView({ name: 'capture' })}
        onNotify={setLocalNotice}
      />
    )
  } else {
    content = (
      <div className="snap-capture-home">
        <SnapshotRecorder
          onStateChange={onStateChange}
          onCaptured={(id, typed) => setView({ name: 'deck', id, pending: typed, fields: SNAPSHOT_DECK, then: 'capture' })}
        />
        {recent.length > 0 && (
          <div className="snap-recent">
            <div className="snap-section-head">
              <h2>Recent</h2>
              <button className="text-button" type="button" onClick={() => setView({ name: 'list' })}>All Snapshots</button>
            </div>
            <div className="snap-rows">
              {recent.map((snapshot) => (
                <SnapshotRow key={snapshot.id} snapshot={snapshot} selecting={false} selected={false} onToggleSelect={() => undefined} onOpen={() => setView({ name: 'detail', id: snapshot.id, from: 'capture' })} />
              ))}
            </div>
          </div>
        )}
      </div>
    )
  }

  // The list and a Snapshot's page have their own visible h1; the other views get a hidden one.
  const hasOwnHeading = view.name === 'detail' || (view.name === 'list' && state.snapshots.length > 0)

  return (
    <div className={`snap-app ${props.rootClassName}`}>
      {!hasOwnHeading && <h1 className="visually-hidden">Snapshots</h1>}
      <header className="topbar snap-topbar">
        <div className="snap-brand">
          <span className="brand-mark" aria-hidden="true"><AnchorIcon size={19} strokeWidth={2.5} /></span>
          <strong>Anchor</strong>
          <span className="snap-pill">Snapshots</span>
        </div>
        <nav className="snap-nav" aria-label="Snapshot mode">
          <button type="button" aria-label="Capture" className={tab === 'capture' ? 'active' : ''} aria-current={tab === 'capture' ? 'page' : undefined} onClick={() => setView({ name: 'capture' })}>
            <Mic size={16} /> <span>Capture</span>
          </button>
          <button type="button" aria-label="Snapshots" className={tab === 'list' ? 'active' : ''} aria-current={tab === 'list' ? 'page' : undefined} onClick={() => setView({ name: 'list' })}>
            <Layers size={16} /> <span>Snapshots</span>
          </button>
          <button type="button" aria-label={unreviewedCount > 0 ? `Review, ${unreviewedCount} unreviewed` : 'Review'} className={tab === 'review' ? 'active' : ''} aria-current={tab === 'review' ? 'page' : undefined} onClick={() => setView({ name: 'review' })}>
            <Check size={16} /> <span>Review</span>
            {unreviewedCount > 0 && <span className="snap-count">{unreviewedCount}</span>}
          </button>
        </nav>
        <div className="topbar-actions">
          <button className="icon-button" type="button" aria-label="Switch to Full mode" title="Switch to Full mode" onClick={() => props.onSwitchMode('full')}>
            <LayoutDashboard size={18} />
          </button>
          <button className="icon-button snap-hide-small" type="button" aria-label="Switch to Vibe mode" title="Switch to Vibe mode" onClick={() => props.onSwitchMode('vibe')}>
            <ListTodo size={18} />
          </button>
          <ThemeToggle choice={props.themeChoice} onChoose={props.onThemeChoose} plusLocked={props.plusLocked} />
          <button className="top-avatar" type="button" aria-label="Open Snapshot settings" onClick={() => setView({ name: 'settings' })}>
            {profileInitial(props.profileName)}
          </button>
        </div>
      </header>

      <main className="snap-scroll">{content}</main>

      {notice && (
        <div className="toast" role="status">
          <span className="toast-check"><Check size={14} /></span>
          {notice}
        </div>
      )}
    </div>
  )
}
