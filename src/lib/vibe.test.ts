import { describe, expect, it } from 'vitest'
import {
  addVibeItem,
  addVibeList,
  deleteVibeItem,
  deleteVibeList,
  formatVibeTimestamp,
  getOrderedItems,
  getOrderedLists,
  getVibeExportFileName,
  importVibeState,
  initialVibeState,
  mergeVibeState,
  moveId,
  parseVibeExport,
  restoreVibeItem,
  serializeVibeExport,
  setVibeItemOrder,
  setVibeListOrder,
  updateVibeItem,
} from './vibe'
import type { VibeState } from './vibe'

const t = (n: number) => new Date(Date.UTC(2026, 0, 1, 0, 0, n)).toISOString()

function seed(): VibeState {
  let state = initialVibeState
  state = addVibeList(state, 'Books', t(1)).state
  const listId = state.lists[0].id
  state = addVibeItem(state, listId, 'Dune', t(2)).state
  return state
}

describe('vibe state changes', () => {
  it('puts new Lists and Items on top', () => {
    let state = seed()
    const firstListId = state.lists[0].id
    state = addVibeItem(state, firstListId, 'Emma', t(3)).state
    expect(getOrderedItems(state, firstListId).map((i) => i.title)).toEqual(['Emma', 'Dune'])
    state = addVibeList(state, 'Films', t(4)).state
    expect(getOrderedLists(state).map((l) => l.title)).toEqual(['Films', 'Books'])
  })

  it('reordering leaves record updatedAt alone, editing changes it', () => {
    let state = seed()
    const item = state.items[0]
    state = setVibeItemOrder(state, item.listId, [item.id], t(9))
    expect(state.items[0].updatedAt).toBe(t(2))
    expect(state.itemOrders[item.listId].updatedAt).toBe(t(9))
    state = updateVibeItem(state, item.id, { description: 'x' }, t(10))
    expect(state.items[0].updatedAt).toBe(t(10))
    expect(moveId(['a', 'b', 'c'], 'a', 2)).toEqual(['b', 'c', 'a'])
  })

  it('undo restores an Item with its own times and no deletion record', () => {
    const state = seed()
    const item = state.items[0]
    const deleted = deleteVibeItem(state, item.id, t(5))
    expect(deleted.items).toHaveLength(0)
    const restored = restoreVibeItem(deleted, item, 0, t(6))
    expect(restored.items).toEqual([item])
    expect(restored.deleted).toEqual({})
    expect(formatVibeTimestamp(restored.items[0])).toMatch(/^added at /)
  })

  it('deleting a List tombstones its Items', () => {
    const state = seed()
    const next = deleteVibeList(state, state.lists[0].id, t(5))
    expect(next.lists).toHaveLength(0)
    expect(next.items).toHaveLength(0)
    expect(Object.keys(next.deleted)).toHaveLength(2)
  })
})

describe('mergeVibeState', () => {
  it('later edit wins', () => {
    const base = seed()
    const id = base.items[0].id
    const a = updateVibeItem(base, id, { title: 'A' }, t(10))
    const b = updateVibeItem(base, id, { title: 'B' }, t(11))
    expect(mergeVibeState(a, b).items[0].title).toBe('B')
    expect(mergeVibeState(b, a).items[0].title).toBe('B')
  })

  it('delete beats an older edit, newer edit beats delete, both directions', () => {
    const base = seed()
    const id = base.items[0].id
    const deleted = deleteVibeItem(base, id, t(10))
    const olderEdit = updateVibeItem(base, id, { title: 'E' }, t(9))
    const newerEdit = updateVibeItem(base, id, { title: 'E' }, t(11))
    expect(mergeVibeState(deleted, olderEdit).items).toHaveLength(0)
    expect(mergeVibeState(olderEdit, deleted).items).toHaveLength(0)
    expect(mergeVibeState(deleted, newerEdit).items).toHaveLength(1)
    expect(mergeVibeState(newerEdit, deleted).items).toHaveLength(1)
    expect(mergeVibeState(deleted, olderEdit).deleted[id]).toBe(t(10))
  })

  it('a List delete cascades to Items added elsewhere before it', () => {
    const base = seed()
    const listId = base.lists[0].id
    const remote = addVibeItem(base, listId, 'Remote', t(3)).state
    const local = deleteVibeList(base, listId, t(10))
    const merged = mergeVibeState(local, remote)
    expect(merged.lists).toHaveLength(0)
    expect(merged.items).toHaveLength(0)
    expect(merged.itemOrders[listId]).toBeUndefined()
  })

  it('later order wins, then reconciles missing and deleted ids', () => {
    const base = seed()
    const listId = base.lists[0].id
    const withTwo = addVibeItem(base, listId, 'Two', t(3)).state
    const [two, dune] = getOrderedItems(withTwo, listId)
    const reordered = setVibeItemOrder(withTwo, listId, [dune.id, two.id], t(20))
    // The other device added a Three; its order carries an older stamp.
    const remote = addVibeItem(withTwo, listId, 'Three', t(4)).state
    const merged = mergeVibeState(reordered, remote)
    expect(getOrderedItems(merged, listId).map((i) => i.title)).toEqual(['Three', 'Dune', 'Two'])
    const gone = mergeVibeState(merged, deleteVibeItem(merged, dune.id, t(30)))
    expect(getOrderedItems(gone, listId).map((i) => i.title)).toEqual(['Three', 'Two'])
  })

  it('merges List order by timestamp', () => {
    let a = addVibeList(initialVibeState, 'One', t(1)).state
    a = addVibeList(a, 'Two', t(2)).state
    const [two, one] = a.listOrder.ids
    const b = setVibeListOrder(a, [one, two], t(5))
    expect(mergeVibeState(a, b).listOrder.ids).toEqual([one, two])
    expect(mergeVibeState(b, a).listOrder.ids).toEqual([one, two])
  })
})

describe('formatVibeTimestamp', () => {
  const local = (y: number, mo: number, d: number, h: number, mi: number) => new Date(y, mo - 1, d, h, mi).toISOString()
  const edited = (iso: string) => ({ createdAt: t(0), updatedAt: iso })

  it('formats pm', () => {
    expect(formatVibeTimestamp(edited(local(2026, 11, 30, 20, 10)))).toBe('edited at 8:10 pm 30/11/2026')
  })
  it('handles midnight and noon', () => {
    expect(formatVibeTimestamp(edited(local(2026, 11, 30, 0, 5)))).toBe('edited at 12:05 am 30/11/2026')
    expect(formatVibeTimestamp(edited(local(2026, 11, 30, 12, 0)))).toBe('edited at 12:00 pm 30/11/2026')
  })
  it('pads minutes, day and month', () => {
    expect(formatVibeTimestamp(edited(local(2026, 3, 4, 9, 7)))).toBe('edited at 9:07 am 04/03/2026')
  })
  it('says added when never edited', () => {
    const iso = local(2026, 11, 30, 13, 45)
    expect(formatVibeTimestamp({ createdAt: iso, updatedAt: iso })).toBe('added at 1:45 pm 30/11/2026')
  })
})

describe('Vibe backup', () => {
  it('round trips and names the file', () => {
    const state = seed()
    const parsed = parseVibeExport(serializeVibeExport(state, t(1)))
    expect(parsed.format).toBe('anchor-vibe')
    expect(parsed.state).toEqual(state)
    expect(getVibeExportFileName(new Date(2026, 10, 3))).toBe('anchor-vibe-2026-11-03.json')
  })

  it('rejects bad files', () => {
    expect(() => parseVibeExport('nope')).toThrow()
    expect(() => parseVibeExport('{"format":"anchor-workspace"}')).toThrow(/Vibe/)
    const bad = JSON.parse(serializeVibeExport(seed()))
    bad.state.items[0].title = 5
    expect(() => parseVibeExport(JSON.stringify(bad))).toThrow(/Item/)
    bad.version = 2
    expect(() => parseVibeExport(JSON.stringify(bad))).toThrow(/version/)
  })

  it('imports by merge or replace', () => {
    const local = seed()
    const other = addVibeList(initialVibeState, 'Other', t(7)).state
    expect(importVibeState(local, other, 'merge').lists).toHaveLength(2)
    expect(importVibeState(local, other, 'replace').lists).toHaveLength(1)
  })
})
