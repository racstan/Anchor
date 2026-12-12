import { createId } from './anchors'

// Snapshot mode (GLOSSARY.md, docs/adr/0003). Its data never joins AnchorState:
// own storage key, own backup, never in Full mode search, dashboard or AI context.

export type SnapshotIntensity = '' | 'mild' | 'strong' | 'overwhelming'

export const SNAPSHOT_INTENSITIES: Exclude<SnapshotIntensity, ''>[] = ['mild', 'strong', 'overwhelming']

export const PRESET_EMOTIONS = [
  'Joy',
  'Gratitude',
  'Calm',
  'Hope',
  'Love',
  'Awe',
  'Sadness',
  'Grief',
  'Loneliness',
  'Fear',
  'Anxiety',
  'Anger',
  'Shame',
  'Guilt',
  'Confusion',
  'Restlessness',
]

export interface SnapshotAudio {
  // Key of the blob in the Snapshot media store (snapshot-media.ts).
  id: string
  mimeType: string
  durationMs: number
  size: number
}

export interface SnapshotReview {
  insight: string
  pattern: string
  nextAction: string
  reviewedAt: string
}

export interface SnapshotFollowUp {
  id: string
  text: string
  createdAt: string
}

export interface Snapshot {
  id: string
  // When the moment was captured. Set automatically, never edited.
  capturedAt: string
  createdAt: string
  updatedAt: string
  audio?: SnapshotAudio
  emotion: string
  intensity: SnapshotIntensity
  title: string
  happened: string
  wants: string
  environment: string
  tags: string[]
  pinned: boolean
  review?: SnapshotReview
  followUps: SnapshotFollowUp[]
}

export type SnapshotField = 'emotion' | 'intensity' | 'title' | 'happened' | 'wants' | 'environment'

// The order of the card deck after a recording.
export const SNAPSHOT_DECK: SnapshotField[] = ['emotion', 'intensity', 'title', 'happened', 'wants', 'environment']

export const SNAPSHOT_DECK_EMPTY_HINT = 'Fill this in, or swipe left to skip'

/**
 * A deck card can only be kept when it holds something: text that is not just
 * whitespace, a chosen emotion, or one of the three intensities. Keeping an
 * empty card is refused; only a swipe left skips.
 */
export function isDeckCardEmpty(field: SnapshotField, value: string): boolean {
  if (field === 'intensity') return !(SNAPSHOT_INTENSITIES as string[]).includes(value)
  return value.trim() === ''
}

export const SNAPSHOT_FIELD_LABELS: Record<SnapshotField, string> = {
  emotion: 'Emotion',
  intensity: 'Intensity',
  title: 'Title',
  happened: 'What just happened',
  wants: 'What does this feeling want me to do',
  environment: 'Environment',
}

export interface SnapshotState {
  snapshots: Snapshot[]
  // Emotions the person typed that are not in the preset list, newest first.
  customEmotions: string[]
  // id -> ISO time of deletion, as in Vibe mode, so a later sync cannot bring
  // a deleted Snapshot back.
  deleted: Record<string, string>
}

export interface SnapshotSettings {
  // Off by default. Even when on, a Snapshot is sent only when the person runs
  // an AI action on it.
  allowAI: boolean
}

export type SnapshotImportMode = 'merge' | 'replace'

export const SNAPSHOT_STORAGE_KEY = 'anchor-snapshot-state-v1'
export const SNAPSHOT_SETTINGS_STORAGE_KEY = 'anchor-snapshot-settings-v1'
export const SNAPSHOT_PRIVACY_LINE = 'Anchor collects nothing you write or record.'
export const SNAPSHOT_CAPTURE_PATH = '/snapshot/capture'
export const SNAPSHOT_CAPTURE_DEEP_LINK = 'anchor://snapshot/capture'

export const initialSnapshotState: SnapshotState = { snapshots: [], customEmotions: [], deleted: {} }

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isString(value: unknown): value is string {
  return typeof value === 'string'
}

function isIsoTime(value: unknown): value is string {
  return isString(value) && value !== '' && !Number.isNaN(Date.parse(value))
}

function time(value: string): number {
  const parsed = Date.parse(value)
  return Number.isNaN(parsed) ? 0 : parsed
}

function str(value: unknown): string {
  return isString(value) ? value : ''
}

function parseIntensity(value: unknown): SnapshotIntensity {
  return value === 'mild' || value === 'strong' || value === 'overwhelming' ? value : ''
}

export function normalizeTags(tags: unknown): string[] {
  if (!Array.isArray(tags)) return []
  const seen = new Set<string>()
  const result: string[] = []
  for (const raw of tags) {
    if (!isString(raw)) continue
    const tag = raw.trim().replace(/^#/, '').replace(/\s+/g, ' ')
    const key = tag.toLocaleLowerCase()
    if (!tag || seen.has(key)) continue
    seen.add(key)
    result.push(tag)
  }
  return result
}

function parseAudio(value: unknown): SnapshotAudio | undefined {
  if (!isRecord(value) || !isString(value.id) || value.id === '') return undefined
  return {
    id: value.id,
    mimeType: str(value.mimeType) || 'audio/webm',
    durationMs: typeof value.durationMs === 'number' && Number.isFinite(value.durationMs) ? Math.max(0, value.durationMs) : 0,
    size: typeof value.size === 'number' && Number.isFinite(value.size) ? Math.max(0, value.size) : 0,
  }
}

function parseReview(value: unknown): SnapshotReview | undefined {
  if (!isRecord(value) || !isIsoTime(value.reviewedAt)) return undefined
  return { insight: str(value.insight), pattern: str(value.pattern), nextAction: str(value.nextAction), reviewedAt: value.reviewedAt }
}

function parseFollowUps(value: unknown): SnapshotFollowUp[] {
  if (!Array.isArray(value)) return []
  return value
    .filter((entry): entry is Record<string, unknown> => isRecord(entry) && isString(entry.id) && entry.id !== '' && isIsoTime(entry.createdAt))
    .map((entry) => ({ id: entry.id as string, text: str(entry.text), createdAt: entry.createdAt as string }))
    .sort((a, b) => time(a.createdAt) - time(b.createdAt))
}

export function parseSnapshot(value: unknown): Snapshot | undefined {
  if (!isRecord(value) || !isString(value.id) || value.id === '') return undefined
  if (!isIsoTime(value.capturedAt) || !isIsoTime(value.createdAt) || !isIsoTime(value.updatedAt)) return undefined
  return {
    id: value.id,
    capturedAt: value.capturedAt,
    createdAt: value.createdAt,
    updatedAt: value.updatedAt,
    audio: parseAudio(value.audio),
    emotion: str(value.emotion).trim(),
    intensity: parseIntensity(value.intensity),
    title: str(value.title),
    happened: str(value.happened),
    wants: str(value.wants),
    environment: str(value.environment),
    tags: normalizeTags(value.tags),
    pinned: value.pinned === true,
    review: parseReview(value.review),
    followUps: parseFollowUps(value.followUps),
  }
}

function reconcile(state: SnapshotState): SnapshotState {
  const deleted = state.deleted
  const byId = new Map<string, Snapshot>()
  for (const snapshot of state.snapshots) {
    if (snapshot.id in deleted && time(deleted[snapshot.id]) >= time(snapshot.updatedAt)) continue
    byId.set(snapshot.id, snapshot)
  }
  return { snapshots: [...byId.values()], customEmotions: state.customEmotions, deleted }
}

function normalizeEmotions(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  const presets = new Set(PRESET_EMOTIONS.map((emotion) => emotion.toLocaleLowerCase()))
  const seen = new Set<string>()
  const result: string[] = []
  for (const raw of value) {
    if (!isString(raw)) continue
    const emotion = raw.trim()
    const key = emotion.toLocaleLowerCase()
    if (!emotion || presets.has(key) || seen.has(key)) continue
    seen.add(key)
    result.push(emotion)
  }
  return result.slice(0, 24)
}

export function normalizeSnapshotState(value: unknown): SnapshotState {
  if (!isRecord(value)) return { snapshots: [], customEmotions: [], deleted: {} }
  const snapshots = Array.isArray(value.snapshots)
    ? value.snapshots.map(parseSnapshot).filter((snapshot): snapshot is Snapshot => Boolean(snapshot))
    : []
  const deleted: Record<string, string> = {}
  if (isRecord(value.deleted)) {
    for (const [id, at] of Object.entries(value.deleted)) {
      if (isIsoTime(at)) deleted[id] = at
    }
  }
  return reconcile({ snapshots, customEmotions: normalizeEmotions(value.customEmotions), deleted })
}

export function readSnapshotState(): SnapshotState {
  if (typeof window === 'undefined') return normalizeSnapshotState(null)
  try {
    const raw = window.localStorage.getItem(SNAPSHOT_STORAGE_KEY)
    return normalizeSnapshotState(raw ? JSON.parse(raw) : null)
  } catch {
    return normalizeSnapshotState(null)
  }
}

export function writeSnapshotState(state: SnapshotState): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(SNAPSHOT_STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Storage full or unavailable; the in-memory state keeps working.
  }
}

export function readSnapshotSettings(): SnapshotSettings {
  if (typeof window === 'undefined') return { allowAI: false }
  try {
    const raw = window.localStorage.getItem(SNAPSHOT_SETTINGS_STORAGE_KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : null
    return { allowAI: isRecord(parsed) && parsed.allowAI === true }
  } catch {
    return { allowAI: false }
  }
}

export function writeSnapshotSettings(settings: SnapshotSettings): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(SNAPSHOT_SETTINGS_STORAGE_KEY, JSON.stringify({ allowAI: settings.allowAI === true }))
  } catch {
    // Device-only preference; ignore storage failures.
  }
}

export function isSnapshotCaptureUrl(url: string): boolean {
  try {
    const parsed = new URL(url)
    if (parsed.protocol === 'anchor:') {
      return parsed.host === 'snapshot' && parsed.pathname.replace(/\/+$/, '') === '/capture'
    }
    return parsed.pathname.replace(/\/+$/, '') === SNAPSHOT_CAPTURE_PATH
  } catch {
    return false
  }
}

// -------------------------------------------------------------
// Pure state changes
// -------------------------------------------------------------

export function getSnapshot(state: SnapshotState, id: string): Snapshot | undefined {
  return state.snapshots.find((snapshot) => snapshot.id === id)
}

export function isReviewed(snapshot: Snapshot): boolean {
  return Boolean(snapshot.review)
}

export function createSnapshot(capturedAt = new Date().toISOString(), audio?: SnapshotAudio, id = createId('snap')): Snapshot {
  return {
    id,
    capturedAt,
    createdAt: capturedAt,
    updatedAt: capturedAt,
    audio,
    emotion: '',
    intensity: '',
    title: '',
    happened: '',
    wants: '',
    environment: '',
    tags: [],
    pinned: false,
    followUps: [],
  }
}

export function addSnapshot(state: SnapshotState, snapshot: Snapshot): SnapshotState {
  return { ...state, snapshots: [snapshot, ...state.snapshots.filter((existing) => existing.id !== snapshot.id)] }
}

function edit(state: SnapshotState, id: string, change: (snapshot: Snapshot) => Snapshot, now: string): SnapshotState {
  return {
    ...state,
    snapshots: state.snapshots.map((snapshot) => (snapshot.id === id ? { ...change(snapshot), updatedAt: now } : snapshot)),
  }
}

export type SnapshotPatch = Partial<Pick<Snapshot, SnapshotField | 'tags'>>

export function updateSnapshot(state: SnapshotState, id: string, patch: SnapshotPatch, now = new Date().toISOString()): SnapshotState {
  const clean: SnapshotPatch = { ...patch }
  if (clean.emotion !== undefined) clean.emotion = clean.emotion.trim()
  if (clean.intensity !== undefined) clean.intensity = parseIntensity(clean.intensity)
  if (clean.tags !== undefined) clean.tags = normalizeTags(clean.tags)
  let next = edit(state, id, (snapshot) => ({ ...snapshot, ...clean }), now)
  if (clean.emotion) next = rememberEmotion(next, clean.emotion)
  return next
}

export function rememberEmotion(state: SnapshotState, emotion: string): SnapshotState {
  const trimmed = emotion.trim()
  if (!trimmed) return state
  const key = trimmed.toLocaleLowerCase()
  if (PRESET_EMOTIONS.some((preset) => preset.toLocaleLowerCase() === key)) return state
  const rest = state.customEmotions.filter((existing) => existing.toLocaleLowerCase() !== key)
  return { ...state, customEmotions: normalizeEmotions([trimmed, ...rest]) }
}

export function setSnapshotPinned(state: SnapshotState, id: string, pinned: boolean, now = new Date().toISOString()): SnapshotState {
  return edit(state, id, (snapshot) => ({ ...snapshot, pinned }), now)
}

export function saveSnapshotReview(
  state: SnapshotState,
  id: string,
  review: Pick<SnapshotReview, 'insight' | 'pattern' | 'nextAction'>,
  now = new Date().toISOString(),
): SnapshotState {
  return edit(state, id, (snapshot) => ({
    ...snapshot,
    review: {
      insight: review.insight.trim(),
      pattern: review.pattern.trim(),
      nextAction: review.nextAction.trim(),
      // The first save makes the Snapshot Reviewed; later edits keep that date.
      reviewedAt: snapshot.review?.reviewedAt ?? now,
    },
  }), now)
}

export function addSnapshotFollowUp(state: SnapshotState, id: string, text: string, now = new Date().toISOString()): SnapshotState {
  const trimmed = text.trim()
  if (!trimmed) return state
  const followUp: SnapshotFollowUp = { id: createId('follow'), text: trimmed, createdAt: now }
  return edit(state, id, (snapshot) => ({ ...snapshot, followUps: [...snapshot.followUps, followUp] }), now)
}

export function deleteSnapshotFollowUp(state: SnapshotState, id: string, followUpId: string, now = new Date().toISOString()): SnapshotState {
  return edit(state, id, (snapshot) => ({ ...snapshot, followUps: snapshot.followUps.filter((entry) => entry.id !== followUpId) }), now)
}

// Pinned Snapshots cannot be deleted until they are unpinned; they are skipped,
// which also keeps them out of bulk delete. Returns the Snapshots removed so the
// caller can drop their audio.
export function deleteSnapshots(
  state: SnapshotState,
  ids: string[],
  now = new Date().toISOString(),
): { state: SnapshotState; removed: Snapshot[] } {
  const wanted = new Set(ids)
  const removed = state.snapshots.filter((snapshot) => wanted.has(snapshot.id) && !snapshot.pinned)
  if (removed.length === 0) return { state, removed }
  const deleted = { ...state.deleted }
  for (const snapshot of removed) deleted[snapshot.id] = now
  return { state: reconcile({ ...state, deleted }), removed }
}

// -------------------------------------------------------------
// Ordering, search and filters
// -------------------------------------------------------------

// Pinned first, then newest moment first.
export function sortSnapshots(snapshots: Snapshot[]): Snapshot[] {
  return [...snapshots].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1
    return time(b.capturedAt) - time(a.capturedAt)
  })
}

// The Review section: oldest Unreviewed first.
export function getUnreviewedSnapshots(state: SnapshotState): Snapshot[] {
  return state.snapshots.filter((snapshot) => !snapshot.review).sort((a, b) => time(a.capturedAt) - time(b.capturedAt))
}

export function getReviewedSnapshots(state: SnapshotState): Snapshot[] {
  return state.snapshots
    .filter((snapshot) => snapshot.review)
    .sort((a, b) => time(b.review?.reviewedAt ?? b.capturedAt) - time(a.review?.reviewedAt ?? a.capturedAt))
}

export interface SnapshotFilter {
  query?: string
  // Local calendar day, YYYY-MM-DD.
  date?: string
  emotion?: string
  tag?: string
  intensity?: SnapshotIntensity
}

export function localDateKey(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function searchableText(snapshot: Snapshot): string {
  return [snapshot.title, snapshot.happened, snapshot.wants, snapshot.environment, snapshot.emotion, ...snapshot.tags]
    .join('\n')
    .toLocaleLowerCase()
}

export function filterSnapshots(snapshots: Snapshot[], filter: SnapshotFilter): Snapshot[] {
  const words = (filter.query ?? '').toLocaleLowerCase().split(/\s+/).filter(Boolean)
  const emotion = filter.emotion?.trim().toLocaleLowerCase()
  const tag = filter.tag?.trim().toLocaleLowerCase()
  return snapshots.filter((snapshot) => {
    if (filter.date && localDateKey(snapshot.capturedAt) !== filter.date) return false
    if (emotion && snapshot.emotion.toLocaleLowerCase() !== emotion) return false
    if (tag && !snapshot.tags.some((candidate) => candidate.toLocaleLowerCase() === tag)) return false
    if (filter.intensity && snapshot.intensity !== filter.intensity) return false
    if (words.length > 0) {
      const text = searchableText(snapshot)
      if (!words.every((word) => text.includes(word))) return false
    }
    return true
  })
}

export function collectTags(state: SnapshotState): string[] {
  return normalizeTags(state.snapshots.flatMap((snapshot) => snapshot.tags)).sort((a, b) => a.localeCompare(b))
}

export function collectEmotions(state: SnapshotState): string[] {
  const used = state.snapshots.map((snapshot) => snapshot.emotion).filter(Boolean)
  const seen = new Set<string>()
  const result: string[] = []
  for (const emotion of used) {
    const key = emotion.toLocaleLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    result.push(emotion)
  }
  return result.sort((a, b) => a.localeCompare(b))
}

// -------------------------------------------------------------
// Display helpers
// -------------------------------------------------------------

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

// "8:10 pm, 30/11/2026", local time, independent of the locale.
export function formatSnapshotMoment(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const hours = date.getHours()
  const hour12 = hours % 12 === 0 ? 12 : hours % 12
  return `${hour12}:${pad(date.getMinutes())} ${hours < 12 ? 'am' : 'pm'}, ${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`
}

export function formatDuration(ms: number): string {
  const seconds = Math.max(0, Math.round(ms / 1000))
  return `${Math.floor(seconds / 60)}:${pad(seconds % 60)}`
}

export function snapshotDisplayTitle(snapshot: Snapshot): string {
  if (snapshot.title.trim()) return snapshot.title.trim()
  if (snapshot.emotion) return `${snapshot.emotion}${snapshot.intensity ? ` (${snapshot.intensity})` : ''}`
  return snapshot.audio ? 'Voice Snapshot' : 'Snapshot'
}

// -------------------------------------------------------------
// AI (only when allowed, only on the person's request)
// -------------------------------------------------------------

export function buildSnapshotAIPrompt(snapshot: Snapshot): string {
  const lines = [
    `Captured: ${formatSnapshotMoment(snapshot.capturedAt)}`,
    snapshot.emotion && `Emotion: ${snapshot.emotion}${snapshot.intensity ? ` (${snapshot.intensity})` : ''}`,
    snapshot.title && `Title: ${snapshot.title}`,
    snapshot.happened && `What just happened: ${snapshot.happened}`,
    snapshot.wants && `What the feeling wanted me to do: ${snapshot.wants}`,
    snapshot.environment && `Environment: ${snapshot.environment}`,
    snapshot.tags.length > 0 && `Tags: ${snapshot.tags.join(', ')}`,
    ...snapshot.followUps.map((followUp) => `Follow-up (${formatSnapshotMoment(followUp.createdAt)}): ${followUp.text}`),
  ].filter(Boolean)
  return lines.join('\n')
}

// -------------------------------------------------------------
// Merge, export and import
// -------------------------------------------------------------

export function mergeSnapshotState(local: SnapshotState, remote: SnapshotState): SnapshotState {
  const deleted: Record<string, string> = { ...local.deleted }
  for (const [id, at] of Object.entries(remote.deleted)) {
    if (!(id in deleted) || time(at) > time(deleted[id])) deleted[id] = at
  }
  const merged = new Map<string, Snapshot>()
  for (const snapshot of local.snapshots) merged.set(snapshot.id, snapshot)
  for (const snapshot of remote.snapshots) {
    const existing = merged.get(snapshot.id)
    if (!existing || time(snapshot.updatedAt) > time(existing.updatedAt)) merged.set(snapshot.id, snapshot)
  }
  return reconcile({
    snapshots: [...merged.values()],
    customEmotions: normalizeEmotions([...local.customEmotions, ...remote.customEmotions]),
    deleted,
  })
}

export function importSnapshotState(local: SnapshotState, imported: SnapshotState, mode: SnapshotImportMode): SnapshotState {
  return mode === 'replace' ? normalizeSnapshotState(imported) : mergeSnapshotState(local, imported)
}

export interface SnapshotExport {
  format: 'anchor-snapshots'
  version: 1
  exportedAt: string
  state: SnapshotState
}

export const SNAPSHOT_DATA_FILE = 'snapshots.json'

export function serializeSnapshotExport(state: SnapshotState, exportedAt = new Date().toISOString()): string {
  const payload: SnapshotExport = { format: 'anchor-snapshots', version: 1, exportedAt, state: normalizeSnapshotState(state) }
  return JSON.stringify(payload, null, 2)
}

export function parseSnapshotExport(text: string): SnapshotExport {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new Error('This file is not valid JSON.')
  }
  if (!isRecord(parsed) || parsed.format !== 'anchor-snapshots') throw new Error('This is not an Anchor Snapshots export.')
  if (parsed.version !== 1) throw new Error('This Snapshots export version is not supported.')
  if (!isIsoTime(parsed.exportedAt)) throw new Error('This Snapshots export has no valid export time.')
  const state = parsed.state
  if (!isRecord(state) || !Array.isArray(state.snapshots)) throw new Error('This Snapshots export has no Snapshots.')
  if (!state.snapshots.every((snapshot) => parseSnapshot(snapshot))) throw new Error('This Snapshots export contains an invalid Snapshot.')
  return { format: 'anchor-snapshots', version: 1, exportedAt: parsed.exportedAt, state: normalizeSnapshotState(state) }
}

const AUDIO_EXTENSIONS: Record<string, string> = {
  'audio/webm': 'webm',
  'audio/ogg': 'ogg',
  'audio/mp4': 'm4a',
  'audio/mpeg': 'mp3',
  'audio/wav': 'wav',
  'audio/aac': 'aac',
}

export function audioExtension(mimeType: string): string {
  return AUDIO_EXTENSIONS[mimeType.split(';')[0].trim().toLowerCase()] ?? 'webm'
}

function fileSlug(value: string): string {
  return value
    .toLocaleLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
}

// "2026-12-12-2010-a-quiet-evening", unique within one export.
export function snapshotFileBase(snapshot: Snapshot, taken: Set<string>): string {
  const date = new Date(snapshot.capturedAt)
  const stamp = Number.isNaN(date.getTime())
    ? 'undated'
    : `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}`
  const slug = fileSlug(snapshotDisplayTitle(snapshot))
  const base = slug ? `${stamp}-${slug}` : stamp
  let name = base
  for (let n = 2; taken.has(name); n += 1) name = `${base}-${n}`
  taken.add(name)
  return name
}

export function snapshotToText(snapshot: Snapshot, audioFileName?: string): string {
  const section = (label: string, value: string) => (value.trim() ? `${label}\n${value.trim()}\n` : `${label}\n(blank)\n`)
  const parts = [
    `${snapshotDisplayTitle(snapshot)}\n${'='.repeat(Math.min(60, snapshotDisplayTitle(snapshot).length))}\n`,
    `Captured: ${formatSnapshotMoment(snapshot.capturedAt)}`,
    `Emotion: ${snapshot.emotion || '(blank)'}`,
    `Intensity: ${snapshot.intensity || '(blank)'}`,
    `Tags: ${snapshot.tags.length ? snapshot.tags.join(', ') : '(none)'}`,
    `Pinned: ${snapshot.pinned ? 'yes' : 'no'}`,
    audioFileName ? `Audio: ${audioFileName}` : 'Audio: (none)',
    '',
    section('What just happened', snapshot.happened),
    section('What does this feeling want me to do', snapshot.wants),
    section('Environment', snapshot.environment),
  ]
  if (snapshot.review) {
    parts.push(
      `Review (${formatSnapshotMoment(snapshot.review.reviewedAt)})`,
      '-------',
      section('Core insight', snapshot.review.insight),
      section('Pattern', snapshot.review.pattern),
      section('Next action', snapshot.review.nextAction),
    )
  } else {
    parts.push('Review: not yet reviewed', '')
  }
  if (snapshot.followUps.length > 0) {
    parts.push('Follow-ups', '----------')
    for (const followUp of snapshot.followUps) parts.push(`${formatSnapshotMoment(followUp.createdAt)}: ${followUp.text}`)
    parts.push('')
  }
  return `${parts.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd()}\n`
}

export function getSnapshotExportFileName(date = new Date()): string {
  return `anchor-snapshots-${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}.zip`
}
