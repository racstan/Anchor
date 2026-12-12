import { describe, expect, it } from 'vitest'
import { mergeAnchorStates, normalizeAnchorState, recordDeletions } from './anchors'
import type { AnchorState, Note } from './anchors'
import { mergeSyncState } from './sync'
import { mergeWorkspaceState, parseWorkspaceExport, replaceWorkspaceState, serializeWorkspaceExport } from './workspace'

const T1 = '2026-01-01T00:00:00.000Z'
const T2 = '2026-01-02T00:00:00.000Z'
const T3 = '2026-01-03T00:00:00.000Z'

function note(id: string, content: string, updatedAt: string): Note {
  return { id, title: id, content, createdAt: T1, updatedAt }
}

function workspace(notes: Note[], deleted?: Record<string, string>): AnchorState {
  return { anchors: [], projects: [], decisions: [], notes, journals: [], deleted }
}

describe('deletion records', () => {
  it('a delete on one device is not undone by the other device at sync', () => {
    const deviceA = workspace([], recordDeletions(undefined, ['n1'], T2))
    const deviceB = workspace([note('n1', 'old', T1)])

    expect(mergeSyncState(deviceA, deviceB).notes).toEqual([])
    expect(mergeSyncState(deviceB, deviceA).notes).toEqual([])
    expect(mergeSyncState(deviceB, deviceA).deleted).toEqual({ n1: T2 })
  })

  it('an edit made after the delete brings the record back', () => {
    const deviceA = workspace([], { n1: T2 })
    const deviceB = workspace([note('n1', 'edited later', T3)])

    expect(mergeSyncState(deviceA, deviceB).notes.map((n) => n.content)).toEqual(['edited later'])
  })

  it('normalize drops records deleted after their last edit and ignores bad deletion times', () => {
    const state = normalizeAnchorState(workspace(
      [note('n1', 'a', T1), note('n2', 'b', T1)],
      { n1: T2, n2: 'not a date' } as Record<string, string>,
    ))

    expect(state.notes.map((n) => n.id)).toEqual(['n2'])
    expect(state.deleted).toEqual({ n1: T2 })
  })

  it('recordDeletions keeps the later time', () => {
    expect(recordDeletions({ n1: T3 }, ['n1', 'n2'], T2)).toEqual({ n1: T3, n2: T2 })
  })

  it('deletion records survive a backup round trip', () => {
    const raw = serializeWorkspaceExport(workspace([], { n1: T2 }), { name: 'Maya' })
    expect(parseWorkspaceExport(raw).state.deleted).toEqual({ n1: T2 })
  })
})

describe('merging two copies', () => {
  it('the newer edit wins in both directions, for sync and backup merge alike', () => {
    const newer = workspace([note('n1', 'newer', T3)])
    const older = workspace([note('n1', 'older', T2)])

    for (const merge of [mergeSyncState, mergeWorkspaceState, mergeAnchorStates]) {
      expect(merge(newer, older).notes[0].content).toBe('newer')
      expect(merge(older, newer).notes[0].content).toBe('newer')
    }
  })
})

describe('backup Replace', () => {
  it('records deletions for records the backup does not have', () => {
    const current = workspace([note('n1', 'keep', T1), note('n2', 'gone', T1)])
    const backup = workspace([note('n1', 'from backup', T1)])

    const replaced = replaceWorkspaceState(current, backup, T3)
    expect(replaced.notes.map((n) => n.content)).toEqual(['from backup'])
    expect(replaced.deleted).toEqual({ n2: T3 })

    // The cloud copy still has n2: sync must not bring it back.
    expect(mergeSyncState(replaced, current).notes.map((n) => n.id)).toEqual(['n1'])
  })

  it('a record restored after it was deleted here stays restored after sync', () => {
    const current = workspace([], { n1: T2 })
    const backup = workspace([note('n1', 'restored', T1)])
    const cloud = workspace([], { n1: T2 })

    const replaced = replaceWorkspaceState(current, backup, T3)
    expect(replaced.notes.map((n) => n.content)).toEqual(['restored'])
    expect(replaced.deleted).toEqual({})
    expect(mergeSyncState(replaced, cloud).notes.map((n) => n.content)).toEqual(['restored'])
  })
})
