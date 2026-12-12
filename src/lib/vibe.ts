import { createId } from './anchors'

export interface VibeList {
  id: string
  title: string
  createdAt: string
  updatedAt: string
}

export interface VibeItem {
  id: string
  listId: string
  title: string
  description: string
  createdAt: string
  updatedAt: string
}

export interface VibeOrder {
  ids: string[]
  updatedAt: string
}

export interface VibeState {
  lists: VibeList[]
  items: VibeItem[]
  listOrder: VibeOrder
  itemOrders: Record<string, VibeOrder>
  // id -> ISO time of deletion. Tombstones are kept forever so a delete on one
  // device is not undone by another device's older copy.
  deleted: Record<string, string>
}

export type AppMode = 'full' | 'vibe' | 'snapshot'
export type VibeImportMode = 'merge' | 'replace'

export const VIBE_STORAGE_KEY = 'anchor-vibe-state-v1'
export const APP_MODE_STORAGE_KEY = 'anchor-app-mode-v1'

const EPOCH = new Date(0).toISOString()

export const initialVibeState: VibeState = {
  lists: [],
  items: [],
  listOrder: { ids: [], updatedAt: EPOCH },
  itemOrders: {},
  deleted: {},
}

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

function isVibeList(value: unknown): value is VibeList {
  return isRecord(value) && isString(value.id) && value.id !== '' && isString(value.title)
    && isIsoTime(value.createdAt) && isIsoTime(value.updatedAt)
}

function isVibeItem(value: unknown): value is VibeItem {
  return isRecord(value) && isString(value.id) && value.id !== '' && isString(value.listId)
    && isString(value.title) && isString(value.description)
    && isIsoTime(value.createdAt) && isIsoTime(value.updatedAt)
}

function parseOrder(value: unknown): VibeOrder | null {
  if (!isRecord(value) || !Array.isArray(value.ids) || !value.ids.every(isString) || !isIsoTime(value.updatedAt)) {
    return null
  }
  return { ids: [...new Set(value.ids as string[])], updatedAt: value.updatedAt }
}

function reconcileIds(orderIds: string[], records: Array<{ id: string; createdAt: string }>): string[] {
  const byId = new Map(records.map((record) => [record.id, record]))
  const kept: string[] = []
  const seen = new Set<string>()
  for (const id of orderIds) {
    if (byId.has(id) && !seen.has(id)) {
      kept.push(id)
      seen.add(id)
    }
  }
  const missing = records
    .filter((record) => !seen.has(record.id))
    .sort((a, b) => time(b.createdAt) - time(a.createdAt))
    .map((record) => record.id)
  return [...missing, ...kept]
}

// Drops records that are tombstoned (and not edited after), orphan Items, and
// makes every order list exactly the ids that exist, new ones on top.
function reconcile(state: VibeState): VibeState {
  const deleted = state.deleted
  const lists = state.lists.filter((list) => !(list.id in deleted && time(deleted[list.id]) >= time(list.updatedAt)))
  const listIds = new Set(lists.map((list) => list.id))
  const items = state.items.filter(
    (item) => listIds.has(item.listId) && !(item.id in deleted && time(deleted[item.id]) >= time(item.updatedAt)),
  )

  const listOrder = {
    ids: reconcileIds(state.listOrder.ids, lists),
    updatedAt: state.listOrder.updatedAt,
  }
  const itemOrders: Record<string, VibeOrder> = {}
  for (const list of lists) {
    const existing = state.itemOrders[list.id]
    itemOrders[list.id] = {
      ids: reconcileIds(existing?.ids ?? [], items.filter((item) => item.listId === list.id)),
      updatedAt: existing?.updatedAt ?? EPOCH,
    }
  }

  return { lists, items, listOrder, itemOrders, deleted }
}

export function normalizeVibeState(value: unknown): VibeState {
  if (!isRecord(value)) return { ...initialVibeState, itemOrders: {}, deleted: {} }

  const lists = Array.isArray(value.lists) ? value.lists.filter(isVibeList) : []
  const items = Array.isArray(value.items) ? value.items.filter(isVibeItem) : []
  const listOrder = parseOrder(value.listOrder) ?? { ids: [], updatedAt: EPOCH }
  const itemOrders: Record<string, VibeOrder> = {}
  if (isRecord(value.itemOrders)) {
    for (const [listId, raw] of Object.entries(value.itemOrders)) {
      const order = parseOrder(raw)
      if (order) itemOrders[listId] = order
    }
  }
  const deleted: Record<string, string> = {}
  if (isRecord(value.deleted)) {
    for (const [id, at] of Object.entries(value.deleted)) {
      if (isIsoTime(at)) deleted[id] = at
    }
  }

  return reconcile({ lists, items, listOrder, itemOrders, deleted })
}

export function readVibeState(): VibeState {
  if (typeof window === 'undefined') return normalizeVibeState(null)
  try {
    const raw = window.localStorage.getItem(VIBE_STORAGE_KEY)
    return normalizeVibeState(raw ? JSON.parse(raw) : null)
  } catch {
    return normalizeVibeState(null)
  }
}

export function writeVibeState(state: VibeState): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(VIBE_STORAGE_KEY, JSON.stringify(normalizeVibeState(state)))
  } catch {
    // Storage full or unavailable; the in-memory state keeps working.
  }
}

export function readAppMode(): AppMode {
  if (typeof window === 'undefined') return 'full'
  try {
    const stored = window.localStorage.getItem(APP_MODE_STORAGE_KEY)
    return stored === 'vibe' || stored === 'snapshot' ? stored : 'full'
  } catch {
    return 'full'
  }
}

export function writeAppMode(mode: AppMode): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(APP_MODE_STORAGE_KEY, mode)
  } catch {
    // Device-only preference; ignore storage failures.
  }
}

// -------------------------------------------------------------
// Pure state changes
// -------------------------------------------------------------

export function getOrderedLists(state: VibeState): VibeList[] {
  const byId = new Map(state.lists.map((list) => [list.id, list]))
  return state.listOrder.ids.map((id) => byId.get(id)).filter((list): list is VibeList => Boolean(list))
}

export function getOrderedItems(state: VibeState, listId: string): VibeItem[] {
  const byId = new Map(state.items.filter((item) => item.listId === listId).map((item) => [item.id, item]))
  return (state.itemOrders[listId]?.ids ?? []).map((id) => byId.get(id)).filter((item): item is VibeItem => Boolean(item))
}

export function addVibeList(
  state: VibeState,
  title: string,
  now = new Date().toISOString(),
  id = createId('vlist'),
): { state: VibeState; list: VibeList } {
  const list: VibeList = { id, title: title.trim(), createdAt: now, updatedAt: now }
  return {
    list,
    state: {
      ...state,
      lists: [...state.lists, list],
      listOrder: { ids: [list.id, ...state.listOrder.ids], updatedAt: now },
      itemOrders: { ...state.itemOrders, [list.id]: { ids: [], updatedAt: now } },
    },
  }
}

export function renameVibeList(state: VibeState, listId: string, title: string, now = new Date().toISOString()): VibeState {
  return {
    ...state,
    lists: state.lists.map((list) => (list.id === listId ? { ...list, title: title.trim(), updatedAt: now } : list)),
  }
}

export function addVibeItem(
  state: VibeState,
  listId: string,
  title: string,
  now = new Date().toISOString(),
): { state: VibeState; item: VibeItem } {
  const item: VibeItem = { id: createId('vitem'), listId, title: title.trim(), description: '', createdAt: now, updatedAt: now }
  const order = state.itemOrders[listId]
  return {
    item,
    state: {
      ...state,
      items: [...state.items, item],
      itemOrders: { ...state.itemOrders, [listId]: { ids: [item.id, ...(order?.ids ?? [])], updatedAt: now } },
    },
  }
}

export function updateVibeItem(
  state: VibeState,
  itemId: string,
  patch: Partial<Pick<VibeItem, 'title' | 'description'>>,
  now = new Date().toISOString(),
): VibeState {
  return {
    ...state,
    items: state.items.map((item) => (item.id === itemId ? { ...item, ...patch, updatedAt: now } : item)),
  }
}

export function deleteVibeItem(state: VibeState, itemId: string, now = new Date().toISOString()): VibeState {
  return reconcile({ ...state, deleted: { ...state.deleted, [itemId]: now } })
}

export function deleteVibeList(state: VibeState, listId: string, now = new Date().toISOString()): VibeState {
  const deleted = { ...state.deleted, [listId]: now }
  for (const item of state.items) {
    if (item.listId === listId) deleted[item.id] = now
  }
  return reconcile({ ...state, deleted })
}

// Restores an Item removed by deleteVibeItem (undo). Undo is not an edit, so the
// Item keeps its own times; the local deletion record is dropped instead. Undo
// lasts a few seconds and sync never runs on every change, so the deletion has
// normally not reached another device yet.
export function restoreVibeItem(state: VibeState, item: VibeItem, index: number, now = new Date().toISOString()): VibeState {
  const ids = (state.itemOrders[item.listId]?.ids ?? []).filter((id) => id !== item.id)
  ids.splice(Math.min(Math.max(index, 0), ids.length), 0, item.id)
  const deleted = { ...state.deleted }
  delete deleted[item.id]
  return reconcile({
    ...state,
    items: [...state.items.filter((existing) => existing.id !== item.id), item],
    itemOrders: { ...state.itemOrders, [item.listId]: { ids, updatedAt: now } },
    deleted,
  })
}

export function moveId(ids: string[], id: string, toIndex: number): string[] {
  const from = ids.indexOf(id)
  if (from === -1) return ids
  const next = ids.filter((existing) => existing !== id)
  next.splice(Math.min(Math.max(toIndex, 0), next.length), 0, id)
  return next
}

// Reordering touches only the order's updatedAt, never a record's.
export function setVibeListOrder(state: VibeState, ids: string[], now = new Date().toISOString()): VibeState {
  return { ...state, listOrder: { ids, updatedAt: now } }
}

export function setVibeItemOrder(state: VibeState, listId: string, ids: string[], now = new Date().toISOString()): VibeState {
  return { ...state, itemOrders: { ...state.itemOrders, [listId]: { ids, updatedAt: now } } }
}

// -------------------------------------------------------------
// Merge
// -------------------------------------------------------------

function mergeRecords<T extends { id: string; updatedAt: string }>(local: T[], remote: T[]): T[] {
  const merged = new Map<string, T>()
  for (const record of local) merged.set(record.id, record)
  for (const record of remote) {
    const existing = merged.get(record.id)
    if (!existing || time(record.updatedAt) > time(existing.updatedAt)) merged.set(record.id, record)
  }
  return [...merged.values()]
}

function laterOrder(a: VibeOrder | undefined, b: VibeOrder | undefined): VibeOrder | undefined {
  if (!a) return b
  if (!b) return a
  return time(b.updatedAt) > time(a.updatedAt) ? b : a
}

export function mergeVibeState(local: VibeState, remote: VibeState): VibeState {
  const deleted: Record<string, string> = { ...local.deleted }
  for (const [id, at] of Object.entries(remote.deleted)) {
    if (!(id in deleted) || time(at) > time(deleted[id])) deleted[id] = at
  }

  const itemOrders: Record<string, VibeOrder> = {}
  for (const listId of new Set([...Object.keys(local.itemOrders), ...Object.keys(remote.itemOrders)])) {
    const order = laterOrder(local.itemOrders[listId], remote.itemOrders[listId])
    if (order) itemOrders[listId] = order
  }

  return reconcile({
    lists: mergeRecords(local.lists, remote.lists),
    items: mergeRecords(local.items, remote.items),
    listOrder: laterOrder(local.listOrder, remote.listOrder) ?? { ids: [], updatedAt: EPOCH },
    itemOrders,
    deleted,
  })
}

// -------------------------------------------------------------
// Timestamp line
// -------------------------------------------------------------

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

// "edited at 8:10 pm 30/11/2026", local time, independent of the locale.
export function formatVibeTimestamp(item: Pick<VibeItem, 'createdAt' | 'updatedAt'>): string {
  const edited = item.updatedAt !== item.createdAt
  const date = new Date(edited ? item.updatedAt : item.createdAt)
  if (Number.isNaN(date.getTime())) return ''
  const hours = date.getHours()
  const hour12 = hours % 12 === 0 ? 12 : hours % 12
  const meridiem = hours < 12 ? 'am' : 'pm'
  return `${edited ? 'edited' : 'added'} at ${hour12}:${pad(date.getMinutes())} ${meridiem} ${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`
}

// -------------------------------------------------------------
// Backup
// -------------------------------------------------------------

export interface VibeExport {
  format: 'anchor-vibe'
  version: 1
  exportedAt: string
  state: VibeState
}

export function serializeVibeExport(state: VibeState, exportedAt = new Date().toISOString()): string {
  const payload: VibeExport = { format: 'anchor-vibe', version: 1, exportedAt, state: normalizeVibeState(state) }
  return JSON.stringify(payload, null, 2)
}

export function parseVibeExport(text: string): VibeExport {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new Error('This file is not valid JSON.')
  }
  if (!isRecord(parsed) || parsed.format !== 'anchor-vibe') {
    throw new Error('This is not an Anchor Vibe backup.')
  }
  if (parsed.version !== 1) {
    throw new Error('This Vibe backup version is not supported.')
  }
  if (!isIsoTime(parsed.exportedAt)) {
    throw new Error('This Vibe backup has no valid export time.')
  }
  const state = parsed.state
  if (!isRecord(state) || !Array.isArray(state.lists) || !Array.isArray(state.items)) {
    throw new Error('This Vibe backup has no Lists or Items.')
  }
  if (!state.lists.every(isVibeList)) throw new Error('This Vibe backup contains an invalid List.')
  if (!state.items.every(isVibeItem)) throw new Error('This Vibe backup contains an invalid Item.')
  if (!parseOrder(state.listOrder)) throw new Error('This Vibe backup has an invalid List order.')
  if (!isRecord(state.itemOrders) || !Object.values(state.itemOrders).every((order) => parseOrder(order))) {
    throw new Error('This Vibe backup has an invalid Item order.')
  }
  if (!isRecord(state.deleted) || !Object.values(state.deleted).every(isIsoTime)) {
    throw new Error('This Vibe backup has an invalid deletion record.')
  }
  return {
    format: 'anchor-vibe',
    version: 1,
    exportedAt: parsed.exportedAt,
    state: normalizeVibeState(state),
  }
}

export function getVibeExportFileName(date = new Date()): string {
  return `anchor-vibe-${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}.json`
}

export function importVibeState(local: VibeState, imported: VibeState, mode: VibeImportMode): VibeState {
  return mode === 'replace' ? normalizeVibeState(imported) : mergeVibeState(local, imported)
}
