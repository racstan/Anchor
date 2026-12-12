import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  initialState,
  isQuotaExceededError,
  mergeExternalAnchorState,
  normalizeAnchorState,
  safeEvidenceUrl,
  STORAGE_KEY,
  writeAnchorState,
} from './anchors'
import type { AnchorState } from './anchors'
import { buildRecoveryBackup, parseWorkspaceExport, PROFILE_STORAGE_KEY } from './workspace'

function memoryStorage(entries: Record<string, string> = {}, setItem?: (key: string, value: string) => void): Storage {
  const data = new Map(Object.entries(entries))
  return {
    get length() { return data.size },
    key: (index: number) => Array.from(data.keys())[index] ?? null,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: setItem ?? ((key: string, value: string) => { data.set(key, value) }),
    removeItem: (key: string) => { data.delete(key) },
    clear: () => data.clear(),
  }
}

const clone = (): AnchorState => normalizeAnchorState(JSON.parse(JSON.stringify(initialState)) as AnchorState)

afterEach(() => vi.unstubAllGlobals())

describe('saving when storage is full', () => {
  it('recognises quota errors across engines', () => {
    expect(isQuotaExceededError(new DOMException('full', 'QuotaExceededError'))).toBe(true)
    expect(isQuotaExceededError({ name: 'NS_ERROR_DOM_QUOTA_REACHED' })).toBe(true)
    expect(isQuotaExceededError({ code: 22 })).toBe(true)
    expect(isQuotaExceededError(new Error('other'))).toBe(false)
    expect(isQuotaExceededError(undefined)).toBe(false)
  })

  it('reports quota instead of throwing', () => {
    vi.stubGlobal('window', { localStorage: memoryStorage({}, () => { throw new DOMException('full', 'QuotaExceededError') }) })
    expect(() => writeAnchorState(clone())).not.toThrow()
    expect(writeAnchorState(clone())).toBe('quota')
  })

  it('reports other storage failures', () => {
    vi.stubGlobal('window', { localStorage: memoryStorage({}, () => { throw new Error('denied') }) })
    expect(writeAnchorState(clone())).toBe('failed')
  })

  it('reports a normal save', () => {
    const storage = memoryStorage()
    vi.stubGlobal('window', { localStorage: storage })
    expect(writeAnchorState(clone())).toBe('saved')
    expect(storage.getItem(STORAGE_KEY)).toBeTruthy()
  })
})

describe('two tabs', () => {
  it('takes the other tab’s copy as is when this tab adds nothing', () => {
    const current = clone()
    const other = clone()
    other.notes = [...other.notes, { id: 'n-other', serialNumber: 99, title: 'From tab B', body: '', createdAt: '2026-12-12T10:00:00.000Z', updatedAt: '2026-12-12T10:00:00.000Z' } as unknown as AnchorState['notes'][number]]
    other.anchors = [...other.anchors].reverse()
    const raw = JSON.stringify(normalizeAnchorState(other))
    const merged = mergeExternalAnchorState(current, raw)
    expect(merged).toBeDefined()
    expect(JSON.stringify(merged)).toBe(raw)
  })

  it('keeps this tab’s newer edits and settles on one copy', () => {
    const tabA = clone()
    const tabB = clone()
    const [first] = tabA.anchors
    tabA.anchors = tabA.anchors.map((anchor) => anchor.id === first.id ? { ...anchor, title: 'Edited in A', updatedAt: '2099-01-01T00:00:00.000Z' } : anchor)
    const fromB = JSON.stringify(normalizeAnchorState(tabB))

    const mergedInA = mergeExternalAnchorState(tabA, fromB)!
    expect(mergedInA.anchors.find((anchor) => anchor.id === first.id)?.title).toBe('Edited in A')

    // A saves its merge; B folds it in and must adopt it exactly, so no ping-pong follows.
    const fromA = JSON.stringify(normalizeAnchorState(mergedInA))
    const mergedInB = mergeExternalAnchorState(tabB, fromA)!
    expect(JSON.stringify(mergedInB)).toBe(fromA)
  })

  it('keeps a delete made in the other tab', () => {
    const current = clone()
    const [gone] = current.anchors
    const other = clone()
    other.anchors = other.anchors.filter((anchor) => anchor.id !== gone.id)
    other.deleted = { [gone.id]: '2099-01-01T00:00:00.000Z' }
    const merged = mergeExternalAnchorState(current, JSON.stringify(other))!
    expect(merged.anchors.some((anchor) => anchor.id === gone.id)).toBe(false)
  })

  it('ignores missing or unreadable values', () => {
    expect(mergeExternalAnchorState(clone(), null)).toBeUndefined()
    expect(mergeExternalAnchorState(clone(), '{broken')).toBeUndefined()
    expect(mergeExternalAnchorState(clone(), '{"anchors":1}')).toBeUndefined()
  })
})

describe('evidence links', () => {
  it('allows only http and https', () => {
    expect(safeEvidenceUrl('https://example.com/study')).toBe('https://example.com/study')
    expect(safeEvidenceUrl('http://example.com')).toBe('http://example.com/')
    expect(safeEvidenceUrl('  example.com/paper  ')).toBe('https://example.com/paper')
    expect(safeEvidenceUrl('javascript:alert(1)')).toBeUndefined()
    expect(safeEvidenceUrl('JavaScript:alert(1)')).toBeUndefined()
    expect(safeEvidenceUrl('data:text/html,hi')).toBeUndefined()
    expect(safeEvidenceUrl('file:///etc/passwd')).toBeUndefined()
    expect(safeEvidenceUrl('')).toBeUndefined()
  })

  it('drops unsafe links when loading saved or imported data', () => {
    const state = clone()
    const [first, second] = state.anchors
    state.anchors = state.anchors.map((anchor) => {
      if (anchor.id === first.id) return { ...anchor, evidence: { label: 'bad', url: 'javascript:alert(1)' } }
      if (anchor.id === second.id) return { ...anchor, evidence: { label: 'ok', url: 'https://example.com' } }
      return anchor
    })
    const normalized = normalizeAnchorState(state)
    expect(normalized.anchors.find((anchor) => anchor.id === first.id)?.evidence).toBeUndefined()
    expect(normalized.anchors.find((anchor) => anchor.id === second.id)?.evidence?.url).toBe('https://example.com/')
  })
})

describe('crash recovery backup', () => {
  it('builds an importable workspace file from storage', () => {
    const state = clone()
    const storage = memoryStorage({
      [STORAGE_KEY]: JSON.stringify(state),
      [PROFILE_STORAGE_KEY]: JSON.stringify({ name: 'Sam' }),
    })
    const parsed = parseWorkspaceExport(buildRecoveryBackup(storage))
    expect(parsed.state.anchors.length).toBe(state.anchors.length)
    expect(parsed.profile.name).toBe('Sam')
  })

  it('falls back to a raw copy when the workspace cannot be read', () => {
    const storage = memoryStorage({ [STORAGE_KEY]: '{broken', 'anchor-other-v1': 'x', unrelated: 'y' })
    const backup = JSON.parse(buildRecoveryBackup(storage)) as { format: string; storage: Record<string, string> }
    expect(backup.format).toBe('anchor-raw-storage')
    expect(backup.storage).toEqual({ [STORAGE_KEY]: '{broken', 'anchor-other-v1': 'x' })
  })
})
