import { describe, expect, it } from 'vitest'
import {
  addSnapshot,
  addSnapshotFollowUp,
  collectTags,
  createSnapshot,
  deleteSnapshots,
  filterSnapshots,
  getSnapshotExportFileName,
  getUnreviewedSnapshots,
  importSnapshotState,
  initialSnapshotState,
  isDeckCardEmpty,
  isSnapshotCaptureUrl,
  localDateKey,
  mergeSnapshotState,
  normalizeSnapshotState,
  parseSnapshotExport,
  saveSnapshotReview,
  serializeSnapshotExport,
  setSnapshotPinned,
  snapshotFileBase,
  snapshotToText,
  sortSnapshots,
  updateSnapshot,
} from './snapshot'
import type { SnapshotState } from './snapshot'

const t = (n: number) => new Date(Date.UTC(2026, 0, 1, 0, 0, n)).toISOString()

function seed(): SnapshotState {
  let state = initialSnapshotState
  state = addSnapshot(state, createSnapshot(t(1), { id: 'a1', mimeType: 'audio/webm', durationMs: 4000, size: 10 }, 's1'))
  state = addSnapshot(state, createSnapshot(t(2), undefined, 's2'))
  state = addSnapshot(state, createSnapshot(t(3), undefined, 's3'))
  return state
}

describe('snapshot state changes', () => {
  it('captures with the moment stamped and blank fields', () => {
    const snapshot = createSnapshot(t(5), undefined, 'x')
    expect(snapshot.capturedAt).toBe(t(5))
    expect(snapshot.title).toBe('')
    expect(snapshot.review).toBeUndefined()
  })

  it('edits fields, cleans tags and remembers custom emotions', () => {
    let state = seed()
    state = updateSnapshot(state, 's1', { emotion: ' Wistful ', intensity: 'strong', tags: ['#home', 'Home', ' night '] }, t(9))
    const snapshot = state.snapshots.find((s) => s.id === 's1')!
    expect(snapshot.emotion).toBe('Wistful')
    expect(snapshot.tags).toEqual(['home', 'night'])
    expect(snapshot.updatedAt).toBe(t(9))
    expect(snapshot.capturedAt).toBe(t(1))
    expect(state.customEmotions).toEqual(['Wistful'])
    state = updateSnapshot(state, 's2', { emotion: 'Joy' }, t(10))
    expect(state.customEmotions).toEqual(['Wistful'])
  })

  it('never deletes a pinned Snapshot, alone or in bulk', () => {
    let state = setSnapshotPinned(seed(), 's2', true, t(5))
    const single = deleteSnapshots(state, ['s2'], t(6))
    expect(single.removed).toHaveLength(0)
    expect(single.state.snapshots).toHaveLength(3)
    const bulk = deleteSnapshots(state, ['s1', 's2', 's3'], t(6))
    expect(bulk.removed.map((s) => s.id).sort()).toEqual(['s1', 's3'])
    state = bulk.state
    expect(state.snapshots.map((s) => s.id)).toEqual(['s2'])
    expect(state.deleted.s1).toBe(t(6))
  })

  it('sorts pinned first, then newest', () => {
    const state = setSnapshotPinned(seed(), 's1', true, t(5))
    expect(sortSnapshots(state.snapshots).map((s) => s.id)).toEqual(['s1', 's3', 's2'])
  })

  it('reviews once, keeps the first review date, and lists oldest Unreviewed first', () => {
    let state = seed()
    expect(getUnreviewedSnapshots(state).map((s) => s.id)).toEqual(['s1', 's2', 's3'])
    state = saveSnapshotReview(state, 's1', { insight: ' tired ', pattern: '', nextAction: 'Sleep earlier' }, t(20))
    state = saveSnapshotReview(state, 's1', { insight: 'very tired', pattern: '', nextAction: 'Sleep earlier' }, t(30))
    const review = state.snapshots.find((s) => s.id === 's1')!.review!
    expect(review.insight).toBe('very tired')
    expect(review.reviewedAt).toBe(t(20))
    expect(getUnreviewedSnapshots(state).map((s) => s.id)).toEqual(['s2', 's3'])
  })

  it('adds dated Follow-ups in order and ignores blanks', () => {
    let state = addSnapshotFollowUp(seed(), 's1', 'Still true', t(40))
    state = addSnapshotFollowUp(state, 's1', '   ', t(41))
    state = addSnapshotFollowUp(state, 's1', 'Less now', t(42))
    expect(state.snapshots.find((s) => s.id === 's1')!.followUps.map((f) => f.text)).toEqual(['Still true', 'Less now'])
  })
})

describe('snapshot search and filters', () => {
  it('matches keywords across title, text fields, tags and environment', () => {
    let state = seed()
    state = updateSnapshot(state, 's1', { title: 'After the call', environment: 'Kitchen' }, t(9))
    state = updateSnapshot(state, 's2', { happened: 'A long call with Mum', tags: ['family'] }, t(9))
    state = updateSnapshot(state, 's3', { wants: 'Walk outside', intensity: 'mild', emotion: 'Calm' }, t(9))
    const ids = (filter: Parameters<typeof filterSnapshots>[1]) => filterSnapshots(state.snapshots, filter).map((s) => s.id).sort()
    expect(ids({ query: 'call' })).toEqual(['s1', 's2'])
    expect(ids({ query: 'kitchen' })).toEqual(['s1'])
    expect(ids({ query: 'family' })).toEqual(['s2'])
    expect(ids({ query: 'walk outside' })).toEqual(['s3'])
    expect(ids({ emotion: 'calm' })).toEqual(['s3'])
    expect(ids({ intensity: 'mild' })).toEqual(['s3'])
    expect(ids({ tag: 'Family' })).toEqual(['s2'])
    expect(ids({ date: localDateKey(t(1)) })).toEqual(['s1', 's2', 's3'])
    expect(ids({ date: '1999-01-01' })).toEqual([])
    expect(collectTags(state)).toEqual(['family'])
  })
})

describe('snapshot merge and backup', () => {
  it('keeps deletions and the latest edit when merging', () => {
    const base = seed()
    const local = deleteSnapshots(updateSnapshot(base, 's2', { title: 'local' }, t(10)), ['s3'], t(11)).state
    const remote = updateSnapshot(base, 's2', { title: 'remote' }, t(12))
    const merged = mergeSnapshotState(local, remote)
    expect(merged.snapshots.map((s) => s.id).sort()).toEqual(['s1', 's2'])
    expect(merged.snapshots.find((s) => s.id === 's2')!.title).toBe('remote')
  })

  it('round-trips an export and imports by merge or replace', () => {
    const state = updateSnapshot(seed(), 's1', { title: 'Hello', tags: ['x'] }, t(9))
    const parsed = parseSnapshotExport(serializeSnapshotExport(state, t(50)))
    expect(parsed.state.snapshots).toHaveLength(3)
    expect(parsed.state.snapshots.find((s) => s.id === 's1')!.audio?.id).toBe('a1')
    const other = addSnapshot(initialSnapshotState, createSnapshot(t(60), undefined, 'z'))
    expect(importSnapshotState(other, parsed.state, 'merge').snapshots).toHaveLength(4)
    expect(importSnapshotState(other, parsed.state, 'replace').snapshots).toHaveLength(3)
    expect(() => parseSnapshotExport('{"format":"anchor-vibe"}')).toThrow(/not an Anchor Snapshots/)
    expect(() => parseSnapshotExport('nope')).toThrow(/not valid JSON/)
  })

  it('drops invalid records when normalizing', () => {
    const state = normalizeSnapshotState({ snapshots: [{ id: 'ok', capturedAt: t(1), createdAt: t(1), updatedAt: t(1) }, { id: '' }, 4] })
    expect(state.snapshots.map((s) => s.id)).toEqual(['ok'])
    expect(state.snapshots[0].tags).toEqual([])
  })

  it('writes readable text and unique file names', () => {
    let state = updateSnapshot(seed(), 's1', { title: 'A quiet evening', happened: 'Sat by the window' }, t(9))
    state = saveSnapshotReview(state, 's1', { insight: 'I need quiet', pattern: '', nextAction: '' }, t(10))
    const snapshot = state.snapshots.find((s) => s.id === 's1')!
    const text = snapshotToText(snapshot, 'x.webm')
    expect(text).toContain('A quiet evening')
    expect(text).toContain('Sat by the window')
    expect(text).toContain('I need quiet')
    expect(text).toContain('Audio: x.webm')
    const taken = new Set<string>()
    const first = snapshotFileBase(snapshot, taken)
    const second = snapshotFileBase(snapshot, taken)
    expect(first).toMatch(/a-quiet-evening$/)
    expect(second).toBe(`${first}-2`)
    expect(getSnapshotExportFileName(new Date(2026, 11, 12))).toBe('anchor-snapshots-2026-12-12.zip')
  })
})

describe('capture entry point', () => {
  it('recognises the capture route and deep link only', () => {
    expect(isSnapshotCaptureUrl('anchor://snapshot/capture')).toBe(true)
    expect(isSnapshotCaptureUrl('https://anchorsapp.pages.dev/snapshot/capture')).toBe(true)
    expect(isSnapshotCaptureUrl('https://anchorsapp.pages.dev/snapshot/capture/')).toBe(true)
    expect(isSnapshotCaptureUrl('anchor://dropbox/callback?code=1')).toBe(false)
    expect(isSnapshotCaptureUrl('https://anchorsapp.pages.dev/snapshot')).toBe(false)
  })
})

describe('deck cards', () => {
  it('counts whitespace, no emotion and no intensity as empty', () => {
    expect(isDeckCardEmpty('title', '')).toBe(true)
    expect(isDeckCardEmpty('happened', '   \n\t ')).toBe(true)
    expect(isDeckCardEmpty('emotion', '')).toBe(true)
    expect(isDeckCardEmpty('emotion', '  ')).toBe(true)
    expect(isDeckCardEmpty('intensity', '')).toBe(true)
    expect(isDeckCardEmpty('intensity', 'loud')).toBe(true)
  })

  it('lets a card with something in it be kept', () => {
    expect(isDeckCardEmpty('title', ' After the meeting ')).toBe(false)
    expect(isDeckCardEmpty('emotion', 'Anxious')).toBe(false)
    expect(isDeckCardEmpty('emotion', 'Homesick')).toBe(false)
    expect(isDeckCardEmpty('intensity', 'mild')).toBe(false)
    expect(isDeckCardEmpty('intensity', 'overwhelming')).toBe(false)
  })
})
