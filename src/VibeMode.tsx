import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent, RefObject, KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent, ReactNode } from 'react'
import {
  Anchor as AnchorIcon,
  PanelLeftClose,
  PanelLeftOpen,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  CircleAlert,
  Cloud,
  Command,
  Download,
  GripVertical,
  KeyRound,
  Plus,
  RefreshCw,
  Search,
  SearchX,
  Trash2,
  Upload,
  LayoutDashboard,
  ListChecks,
} from 'lucide-react'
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
  moveId,
  parseVibeExport,
  renameVibeList,
  restoreVibeItem,
  serializeVibeExport,
  setVibeItemOrder,
  setVibeListOrder,
  updateVibeItem,
} from './lib/vibe'
import type { VibeImportMode, VibeItem, VibeList, VibeState } from './lib/vibe'
import { createId } from './lib/anchors'
import { isValidPin } from './lib/security'
import { PlanCard, PlusBadge } from './PlanUI'
import { usePlan } from './planState'
import { ThemeChoiceGroup, ThemeToggle } from './ThemeToggle'
import { useConfirm } from './useConfirm'
import { useStoredBoolean } from './useStoredBoolean'
import type { ThemeChoice } from './lib/theme'
import './VibeMode.css'


export interface VibeModeProps {
  state: VibeState
  onStateChange: (update: (current: VibeState) => VibeState) => void
  profileName: string
  rootClassName: string
  themeChoice: ThemeChoice
  onThemeChoose: (choice: ThemeChoice) => void
  plusLocked: boolean
  onSwitchMode: () => void
  syncEnabled: boolean
  syncProvider: string
  syncBusy: boolean
  syncStatus?: 'idle' | 'syncing' | 'success' | 'error'
  syncMessage?: string
  syncedAtLabel?: string
  onSync: () => void
  syncConnected: boolean
  onToggleSync: (enabled: boolean) => void
  onConnectDropbox: () => Promise<void>
  onOpenFullSettings: () => void
  hasPin: boolean
  onSaveProfileName: (name: string) => void
  onSavePin: (pin: string) => Promise<void>
  onRemovePin: () => void
  onLockNow: () => void
  notice?: string
}

function profileInitial(name: string): string {
  return (name.trim()[0] ?? 'A').toUpperCase()
}

// -------------------------------------------------------------
// Text helpers: highlighting and links
// -------------------------------------------------------------

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function Highlighted({ value, query }: { value: string; query?: string }) {
  const needle = query?.trim()
  if (!needle) return <>{value}</>
  const parts = value.split(new RegExp(`(${escapeRegExp(needle)})`, 'gi'))
  return (
    <>
      {parts.map((part, index) =>
        index % 2 === 1 ? <mark key={index}>{part}</mark> : <span key={index}>{part}</span>,
      )}
    </>
  )
}

const URL_PATTERN = /(https?:\/\/[^\s<]+)/g

function LinkedText({ value, query }: { value: string; query?: string }) {
  const parts = value.split(URL_PATTERN)
  return (
    <>
      {parts.map((part, index) => {
        if (index % 2 === 0) return <Highlighted key={index} value={part} query={query} />
        // Trailing punctuation belongs to the sentence, not the link.
        const trailing = part.match(/[.,;:!?)\]'"]+$/)?.[0] ?? ''
        const href = trailing ? part.slice(0, -trailing.length) : part
        return (
          <span key={index}>
            <a href={href} target="_blank" rel="noopener noreferrer">
              <Highlighted value={href} query={query} />
            </a>
            {trailing}
          </span>
        )
      })}
    </>
  )
}

// -------------------------------------------------------------
// Edit in place
// -------------------------------------------------------------

interface InlineEditProps {
  value: string
  onSave: (value: string) => void
  multiline?: boolean
  allowEmpty?: boolean
  placeholder: string
  ariaLabel: string
  className?: string
  children?: ReactNode
}

function InlineEdit({ value, onSave, multiline = false, allowEmpty = false, placeholder, ariaLabel, className = '', children }: InlineEditProps) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(value)
  const cancelledRef = useRef(false)

  const start = () => {
    cancelledRef.current = false
    setDraft(value)
    setEditing(true)
  }

  const commit = () => {
    setEditing(false)
    if (cancelledRef.current) return
    const next = multiline ? draft.replace(/\s+$/, '') : draft.trim()
    if (next === value || (!allowEmpty && next === '')) return
    onSave(next)
  }

  const resize = (element: HTMLTextAreaElement | null) => {
    if (!element) return
    element.style.height = 'auto'
    element.style.height = `${element.scrollHeight}px`
  }

  if (editing) {
    return multiline ? (
      <textarea
        className={`vibe-edit vibe-edit-multiline ${className}`}
        value={draft}
        aria-label={ariaLabel}
        placeholder={placeholder}
        autoFocus
        rows={2}
        ref={resize}
        onChange={(event) => {
          setDraft(event.target.value)
          resize(event.target)
        }}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            cancelledRef.current = true
            event.currentTarget.blur()
          }
        }}
      />
    ) : (
      <input
        className={`vibe-edit ${className}`}
        value={draft}
        aria-label={ariaLabel}
        placeholder={placeholder}
        autoFocus
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === 'Enter') event.currentTarget.blur()
          if (event.key === 'Escape') {
            cancelledRef.current = true
            event.currentTarget.blur()
          }
        }}
      />
    )
  }

  return (
    <div
      className={`vibe-editable ${className} ${value ? '' : 'is-empty'}`}
      role="button"
      tabIndex={0}
      aria-label={`${ariaLabel}. Edit`}
      onClick={(event) => {
        if ((event.target as HTMLElement).closest('a')) return
        start()
      }}
      onKeyDown={(event) => {
        if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) {
          event.preventDefault()
          start()
        }
      }}
    >
      {value ? (children ?? value) : placeholder}
    </div>
  )
}

// -------------------------------------------------------------
// Drag to reorder (pointer events) and keyboard reorder
// -------------------------------------------------------------

function useSortable(ids: string[], onReorder: (next: string[]) => void, containerRef: RefObject<HTMLDivElement | null>) {
  const [drag, setDrag] = useState<{ id: string; dropIndex: number } | null>(null)
  const dragRef = useRef<{ id: string; dropIndex: number } | null>(null)

  const update = (next: { id: string; dropIndex: number } | null) => {
    dragRef.current = next
    setDrag(next)
  }

  const gripProps = (id: string) => ({
    'data-grip': true,
    onPointerDown: (event: ReactPointerEvent<HTMLButtonElement>) => {
      if (event.button !== 0) return
      event.preventDefault()
      event.currentTarget.setPointerCapture(event.pointerId)
      update({ id, dropIndex: ids.indexOf(id) })
    },
    onPointerMove: (event: ReactPointerEvent<HTMLButtonElement>) => {
      const current = dragRef.current
      const container = containerRef.current
      if (!current || !container) return
      const vertical = !getComputedStyle(container).flexDirection.startsWith('row')
      const pointer = vertical ? event.clientY : event.clientX
      const others = Array.from(container.children).filter(
        (child): child is HTMLElement => child instanceof HTMLElement && Boolean(child.dataset.sortId) && child.dataset.sortId !== id,
      )
      let dropIndex = 0
      for (const element of others) {
        const rect = element.getBoundingClientRect()
        const middle = vertical ? rect.top + rect.height / 2 : rect.left + rect.width / 2
        if (middle < pointer) dropIndex += 1
      }
      const bounds = container.getBoundingClientRect()
      if (vertical) {
        if (event.clientY < bounds.top + 36) container.scrollBy({ top: -14 })
        else if (event.clientY > bounds.bottom - 36) container.scrollBy({ top: 14 })
      } else if (event.clientX < bounds.left + 36) container.scrollBy({ left: -14 })
      else if (event.clientX > bounds.right - 36) container.scrollBy({ left: 14 })
      if (dropIndex !== current.dropIndex) update({ id, dropIndex })
    },
    onPointerUp: (event: ReactPointerEvent<HTMLButtonElement>) => {
      const current = dragRef.current
      if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
      update(null)
      if (current && current.dropIndex !== ids.indexOf(id)) onReorder(moveId(ids, id, current.dropIndex))
    },
    onPointerCancel: () => update(null),
    onKeyDown: (event: ReactKeyboardEvent<HTMLButtonElement>) => {
      if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown' && event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
      event.preventDefault()
      const index = ids.indexOf(id)
      const forward = event.key === 'ArrowDown' || event.key === 'ArrowRight'
      const target = index + (forward ? 1 : -1)
      if (target < 0 || target >= ids.length) return
      onReorder(moveId(ids, id, target))
      window.requestAnimationFrame(() => {
        containerRef.current?.querySelector<HTMLElement>(`[data-sort-id="${CSS.escape(id)}"] [data-grip]`)?.focus()
      })
    },
  })

  const rowClass = (id: string): string => {
    if (!drag) return ''
    if (drag.id === id) return 'is-dragging'
    const others = ids.filter((existing) => existing !== drag.id)
    if (others[drag.dropIndex] === id) return 'drop-before'
    if (drag.dropIndex >= others.length && others[others.length - 1] === id) return 'drop-after'
    return ''
  }

  return { gripProps, rowClass }
}

// -------------------------------------------------------------
// Items
// -------------------------------------------------------------

interface VibeItemRowProps {
  item: VibeItem
  expanded: boolean
  highlight?: string
  className: string
  gripProps: Record<string, unknown>
  onToggle: () => void
  onSaveTitle: (title: string) => void
  onSaveDescription: (description: string) => void
  onDelete: () => void
}

function VibeItemRow({ item, expanded, highlight, className, gripProps, onToggle, onSaveTitle, onSaveDescription, onDelete }: VibeItemRowProps) {
  return (
    <div className={`vibe-item ${className}`} data-sort-id={item.id} data-item-id={item.id}>
      <div className="vibe-item-main">
        <button className="vibe-grip" type="button" aria-label={`Reorder ${item.title}. Use the arrow keys to move it.`} {...gripProps}>
          <GripVertical size={16} />
        </button>
        <div className="vibe-item-body">
          <InlineEdit value={item.title} onSave={onSaveTitle} placeholder="Untitled" ariaLabel="Item title" className="vibe-item-title">
            <Highlighted value={item.title} query={highlight} />
          </InlineEdit>
          <span className="vibe-stamp">{formatVibeTimestamp(item)}</span>
        </div>
        <button
          className="vibe-icon-button"
          type="button"
          aria-expanded={expanded}
          aria-label={expanded ? `Collapse Description of ${item.title}` : `Expand Description of ${item.title}`}
          onClick={onToggle}
        >
          {expanded ? <ChevronDown size={17} /> : <ChevronRight size={17} />}
        </button>
        <button className="vibe-icon-button vibe-delete" type="button" aria-label={`Delete ${item.title}`} onClick={onDelete}>
          <Trash2 size={15} />
        </button>
      </div>
      {expanded && (
        <div className="vibe-description">
          <InlineEdit
            value={item.description}
            onSave={onSaveDescription}
            multiline
            allowEmpty
            placeholder="Add a Description"
            ariaLabel="Description"
            className="vibe-description-text"
          >
            <LinkedText value={item.description} query={highlight} />
          </InlineEdit>
        </div>
      )}
    </div>
  )
}

// -------------------------------------------------------------
// Search
// -------------------------------------------------------------

type VibeSearchResult =
  | { kind: 'list'; key: string; list: VibeList }
  | { kind: 'item'; key: string; list: VibeList; item: VibeItem; snippet: string }

function snippetAround(text: string, needle: string): string {
  const index = text.toLowerCase().indexOf(needle.toLowerCase())
  if (index === -1) return text.slice(0, 80)
  const start = Math.max(0, index - 24)
  const end = Math.min(text.length, index + needle.length + 48)
  return `${start > 0 ? '…' : ''}${text.slice(start, end).replace(/\s+/g, ' ')}${end < text.length ? '…' : ''}`
}

function searchVibe(state: VibeState, query: string): VibeSearchResult[] {
  const needle = query.trim().toLowerCase()
  if (!needle) return []
  const results: VibeSearchResult[] = []
  for (const list of getOrderedLists(state)) {
    if (list.title.toLowerCase().includes(needle)) results.push({ kind: 'list', key: list.id, list })
    for (const item of getOrderedItems(state, list.id)) {
      const inTitle = item.title.toLowerCase().includes(needle)
      const inDescription = item.description.toLowerCase().includes(needle)
      if (inTitle || inDescription) {
        results.push({
          kind: 'item',
          key: item.id,
          list,
          item,
          snippet: inDescription ? snippetAround(item.description, needle) : '',
        })
      }
    }
  }
  return results.slice(0, 30)
}

interface VibeSearchPaletteProps {
  results: VibeSearchResult[]
  query: string
  hasLists: boolean
  onSelect: (result: VibeSearchResult) => void
}

function VibeSearchPalette({ results, query, hasLists, onSelect }: VibeSearchPaletteProps) {
  const hasQuery = query.trim().length > 0
  return (
    <div className="search-palette" role="dialog" aria-label="Vibe search">
      <div className="search-palette-header">
        <span>
          <Search size={14} />
          {hasQuery ? 'Matching Lists and Items' : 'Quick find'}
        </span>
        <small>{hasQuery ? `${results.length} found` : '⌘ K anytime'}</small>
      </div>
      {hasQuery ? (
        results.length > 0 ? (
          <div className="search-results">
            {results.map((result) => (
              <button className="search-result" type="button" key={result.key} onClick={() => onSelect(result)}>
                <span className="search-result-mark" />
                <span className="search-result-copy">
                  {result.kind === 'list' ? (
                    <>
                      <strong><Highlighted value={result.list.title} query={query} /></strong>
                      <small>List</small>
                    </>
                  ) : (
                    <>
                      <strong><Highlighted value={result.item.title} query={query} /></strong>
                      <small>
                        {result.list.title}
                        {result.snippet && <> <span>·</span> <Highlighted value={result.snippet} query={query} /></>}
                      </small>
                    </>
                  )}
                </span>
                <ArrowUpRight size={15} />
              </button>
            ))}
          </div>
        ) : (
          <div className="search-palette-empty">
            <div className="search-empty-graphic"><SearchX size={21} /></div>
            <strong>Nothing matches that.</strong>
            <span>Try a shorter word.</span>
          </div>
        )
      ) : (
        <div className="search-palette-message">
          <strong>{hasLists ? 'Search your Lists.' : 'Nothing to search yet.'}</strong>
          <span>List names, Item titles and Descriptions all count.</span>
        </div>
      )}
    </div>
  )
}

// -------------------------------------------------------------
// Vibe settings
// -------------------------------------------------------------

type VibeSettingsProps = Pick<
  VibeModeProps,
  | 'state' | 'onStateChange' | 'profileName' | 'themeChoice' | 'onThemeChoose' | 'plusLocked' | 'syncEnabled' | 'syncProvider' | 'syncBusy'
  | 'syncStatus' | 'syncMessage' | 'syncedAtLabel' | 'onSync' | 'syncConnected' | 'onToggleSync' | 'onConnectDropbox' | 'onOpenFullSettings' | 'hasPin' | 'onSaveProfileName'
  | 'onSavePin' | 'onRemovePin' | 'onLockNow'
> & { onBack: () => void; onNotify: (message: string) => void }

function VibeSettings({
  state, onStateChange, profileName, themeChoice, onThemeChoose, plusLocked, syncEnabled, syncProvider, syncBusy, syncStatus, syncMessage,
  syncedAtLabel, onSync, syncConnected, onToggleSync, onConnectDropbox, onOpenFullSettings, hasPin, onSaveProfileName, onSavePin, onRemovePin, onLockNow, onBack, onNotify,
}: VibeSettingsProps) {
  const [askConfirm, confirmDialog] = useConfirm()
  const plan = usePlan()
  const [name, setName] = useState(profileName)
  const [pin, setPin] = useState('')
  const [pinConfirmation, setPinConfirmation] = useState('')
  const [pinError, setPinError] = useState<string>()
  const [pinBusy, setPinBusy] = useState(false)
  const [importMode, setImportMode] = useState<VibeImportMode>('merge')
  const [backupMessage, setBackupMessage] = useState<{ text: string; error: boolean }>()
  const fileRef = useRef<HTMLInputElement>(null)

  const saveName = (event: FormEvent) => {
    event.preventDefault()
    if (!name.trim()) return
    onSaveProfileName(name.trim())
  }

  const savePin = async (event: FormEvent) => {
    event.preventDefault()
    if (!isValidPin(pin)) {
      setPinError('A PIN must be 4 to 6 digits.')
      return
    }
    if (pin !== pinConfirmation) {
      setPinError('The two PINs do not match.')
      return
    }
    setPinBusy(true)
    try {
      await onSavePin(pin)
      setPin('')
      setPinConfirmation('')
      setPinError(undefined)
    } catch (error) {
      setPinError(error instanceof Error ? error.message : 'Could not save the PIN.')
    } finally {
      setPinBusy(false)
    }
  }

  const exportBackup = () => {
    const file = new Blob([serializeVibeExport(state)], { type: 'application/json' })
    const url = URL.createObjectURL(file)
    const link = document.createElement('a')
    link.href = url
    link.download = getVibeExportFileName()
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 0)
    setBackupMessage({ text: 'Backup downloaded.', error: false })
  }

  const importBackup = async (file: File) => {
    try {
      const imported = parseVibeExport(await file.text())
      if (importMode === 'replace' && !(await askConfirm({ eyebrow: 'Import backup', title: 'Replace every List and Item?', children: <p>Everything in Vibe mode is replaced with this backup.</p>, confirmLabel: 'Replace', tone: 'danger' }))) return
      onStateChange((current) => importVibeState(current, imported.state, importMode))
      setBackupMessage({
        text: importMode === 'merge'
          ? `Merged ${imported.state.lists.length} Lists into Vibe mode.`
          : `Restored ${imported.state.lists.length} Lists.`,
        error: false,
      })
      onNotify(importMode === 'merge' ? 'Backup merged.' : 'Backup restored.')
    } catch (error) {
      setBackupMessage({ text: error instanceof Error ? error.message : 'Could not read that file.', error: true })
    } finally {
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const [connecting, setConnecting] = useState(false)
  const [connectError, setConnectError] = useState<string>()

  const connectDropbox = async () => {
    setConnecting(true)
    setConnectError(undefined)
    try {
      // On the web this leaves the page for Dropbox and comes back signed in.
      await onConnectDropbox()
    } catch (error) {
      setConnectError(error instanceof Error ? error.message : 'Dropbox could not be opened right now.')
      setConnecting(false)
    }
  }

  const syncLabel = !syncEnabled
    ? 'Cloud sync is off.'
    : syncBusy
      ? syncMessage || 'Syncing…'
      : syncStatus === 'error'
        ? syncMessage || 'The last sync failed.'
        : syncedAtLabel
          ? `Synced with ${syncProvider} (${syncedAtLabel}).`
          : `Connected to ${syncProvider}.`

  return (
    <div className="vibe-settings">
      <div className="vibe-settings-head">
        <button className="secondary-button" type="button" onClick={onBack}>Back to Lists</button>
        <h1>Vibe settings</h1>
      </div>

      <section className="settings-card">
        <h2>Profile</h2>
        <form className="vibe-form" onSubmit={saveName}>
          <label className="form-field">
            <span>Your name</span>
            <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Your name" autoComplete="name" />
          </label>
          <div className="vibe-form-footer">
            <button className="secondary-button" type="submit"><Check size={15} /> Save name</button>
          </div>
        </form>
      </section>

      <section className="settings-card">
        <h2>Theme</h2>
        <ThemeChoiceGroup choice={themeChoice} onChoose={onThemeChoose} plusLocked={plusLocked} />
      </section>

      <section className="settings-card">
        <h2>Plan</h2>
        <PlanCard />
      </section>

      <section className="settings-card">
        <h2>PIN lock</h2>
        <p className="vibe-note">One device PIN covers Full mode and Vibe mode.</p>
        <form className="vibe-form" onSubmit={(event) => void savePin(event)}>
          <label className="form-field">
            <span>{hasPin ? 'New PIN' : 'Device PIN'} <em>4–6 digits</em></span>
            <input
              type="password"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={6}
              value={pin}
              onChange={(event) => { setPin(event.target.value.replace(/\D/g, '').slice(0, 6)); setPinError(undefined) }}
              autoComplete="new-password"
            />
          </label>
          <label className="form-field">
            <span>Confirm PIN</span>
            <input
              type="password"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={6}
              value={pinConfirmation}
              onChange={(event) => { setPinConfirmation(event.target.value.replace(/\D/g, '').slice(0, 6)); setPinError(undefined) }}
              autoComplete="new-password"
            />
          </label>
          {pinError && <div className="settings-error" role="alert"><CircleAlert size={14} /> <span>{pinError}</span></div>}
          <div className="vibe-form-footer">
            <button className="primary-button" type="submit" disabled={pinBusy}>{hasPin ? 'Change PIN' : 'Set PIN'}</button>
            {hasPin && (
              <>
                <button className="secondary-button" type="button" onClick={onLockNow}><KeyRound size={14} /> Lock now</button>
                <button className="text-button" type="button" onClick={onRemovePin}>Remove PIN</button>
              </>
            )}
          </div>
        </form>
      </section>

      <section className="settings-card">
        <h2>Cloud sync <PlusBadge show={!plan.plus} /></h2>
        {!plan.plus && (
          <p className="vibe-note">
            Cloud sync is part of Anchor Plus. <button className="text-button" type="button" onClick={() => plan.showExplainer('sync')}>See what Plus includes</button>
          </p>
        )}
        {syncConnected && (
          <label className="notification-toggle-row">
            <input
              type="checkbox"
              checked={syncEnabled}
              disabled={syncBusy}
              onChange={(event) => onToggleSync(event.target.checked)}
            />
            <span className="sync-toggle-track" aria-hidden="true" />
            <span>
              <strong>{syncEnabled ? 'Cloud sync is on' : 'Cloud sync is paused'}</strong>
              <small>Syncs your Lists and your Full mode workspace with {syncProvider === 'webdav' ? 'WebDAV' : 'Dropbox'}.</small>
            </span>
          </label>
        )}
        {(!syncConnected || syncEnabled) && (
          <p className="vibe-note" role="status">{syncConnected ? syncLabel : 'Connect Dropbox to keep your Lists on every device.'}</p>
        )}
        {connectError && <p className="settings-error" role="alert">{connectError}</p>}
        <div className="vibe-form-footer">
          {!syncConnected && (
            <button className="primary-button" type="button" onClick={() => void connectDropbox()} disabled={connecting}>
              <Cloud size={15} /> {connecting ? 'Opening Dropbox…' : 'Connect Dropbox'}
            </button>
          )}
          {syncEnabled && (
            <button className="primary-button" type="button" onClick={onSync} disabled={syncBusy}>
              <RefreshCw size={15} className={syncBusy ? 'spin' : ''} /> Sync now
            </button>
          )}
          <button className="secondary-button" type="button" onClick={onOpenFullSettings}>
            More sync options in Full mode
          </button>
        </div>
      </section>

      <section className="settings-card">
        <h2>Vibe backup</h2>
        <p className="vibe-note">Only your Lists and Items. Full mode has its own backup.</p>
        <div className="vibe-form-footer">
          <button className="secondary-button" type="button" onClick={exportBackup}><Download size={15} /> Export</button>
        </div>
        <div className="vibe-import">
          <div className="theme-choice vibe-import-mode" role="group" aria-label="Import mode">
            <button className={importMode === 'merge' ? 'selected' : ''} type="button" onClick={() => setImportMode('merge')}>Merge</button>
            <button className={importMode === 'replace' ? 'selected' : ''} type="button" onClick={() => setImportMode('replace')}>Replace</button>
          </div>
          <input
            ref={fileRef}
            className="vibe-file-input"
            type="file"
            accept="application/json,.json"
            aria-label="Choose a Vibe backup file"
            onChange={(event) => {
              const file = event.target.files?.[0]
              if (file) void importBackup(file)
            }}
          />
          <button className="secondary-button" type="button" onClick={() => fileRef.current?.click()}><Upload size={15} /> Import</button>
        </div>
        {backupMessage && (
          <p className={backupMessage.error ? 'settings-error' : 'vibe-note'} role={backupMessage.error ? 'alert' : 'status'}>
            {backupMessage.text}
          </p>
        )}
      </section>
      {confirmDialog}
    </div>
  )
}

// -------------------------------------------------------------
// Vibe mode shell
// -------------------------------------------------------------

interface UndoToast {
  id: number
  message: string
  undo: () => void
}

export default function VibeMode(props: VibeModeProps) {
  const [askConfirm, confirmDialog] = useConfirm()
  const { state, onStateChange, profileName, rootClassName, onSwitchMode } = props
  const [view, setView] = useState<'lists' | 'settings'>('lists')
  // The Lists rail can be hidden (button or Ctrl/Cmd+B); the choice is remembered.
  const [listsCollapsed, setListsCollapsed] = useStoredBoolean('anchor-vibe-lists-collapsed-v1', false)
  // "I have a key" in the Plus explainer brings the Plan card into view.
  const { keyRequest } = usePlan()
  const seenKeyRequest = useRef(keyRequest)
  useEffect(() => {
    if (keyRequest !== seenKeyRequest.current) {
      seenKeyRequest.current = keyRequest
      setView('settings')
    }
  }, [keyRequest])
  const [activeListId, setActiveListId] = useState<string>()
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set())
  const [newItemTitle, setNewItemTitle] = useState('')
  const [newListTitle, setNewListTitle] = useState('')
  const [creatingFirst, setCreatingFirst] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [highlight, setHighlight] = useState<{ itemId: string; query: string }>()
  const [undoToast, setUndoToast] = useState<UndoToast>()
  const [localNotice, setLocalNotice] = useState<string>()
  const searchInputRef = useRef<HTMLInputElement>(null)
  const searchWrapRef = useRef<HTMLDivElement>(null)
  const scrollTargetRef = useRef<string | undefined>(undefined)
  const toastCounterRef = useRef(0)

  const lists = useMemo(() => getOrderedLists(state), [state])
  const activeList = lists.find((list) => list.id === activeListId) ?? lists[0]
  const items = useMemo(() => (activeList ? getOrderedItems(state, activeList.id) : []), [state, activeList])
  const results = useMemo(() => searchVibe(state, query), [state, query])

  const listContainerRef = useRef<HTMLDivElement>(null)
  const itemContainerRef = useRef<HTMLDivElement>(null)
  const listSort = useSortable(lists.map((list) => list.id), (ids) => onStateChange((current) => setVibeListOrder(current, ids)), listContainerRef)
  const itemSort = useSortable(items.map((item) => item.id), (ids) => {
    if (activeList) onStateChange((current) => setVibeItemOrder(current, activeList.id, ids))
  }, itemContainerRef)

  // Scroll to a search result once its List is open and the row exists.
  useLayoutEffect(() => {
    const target = scrollTargetRef.current
    if (!target) return
    const element = document.querySelector<HTMLElement>(`[data-item-id="${CSS.escape(target)}"]`)
    if (element) {
      scrollTargetRef.current = undefined
      element.scrollIntoView({ block: 'center' })
    }
  })

  useEffect(() => {
    if (!undoToast) return
    const timeout = window.setTimeout(() => setUndoToast(undefined), 5000)
    return () => window.clearTimeout(timeout)
  }, [undoToast])

  useEffect(() => {
    if (!localNotice) return
    const timeout = window.setTimeout(() => setLocalNotice(undefined), 3200)
    return () => window.clearTimeout(timeout)
  }, [localNotice])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && !event.shiftKey && !event.altKey && event.key.toLowerCase() === 'b') {
        event.preventDefault()
        setListsCollapsed((collapsed) => !collapsed)
        return
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setSearchOpen(true)
        window.requestAnimationFrame(() => searchInputRef.current?.focus())
      }
      if (event.key === 'Escape') setSearchOpen(false)
    }
    const handlePointerDown = (event: PointerEvent) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(event.target as Node)) setSearchOpen(false)
    }
    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('pointerdown', handlePointerDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('pointerdown', handlePointerDown)
    }
  }, [setListsCollapsed])

  const openList = (listId: string) => {
    setActiveListId(listId)
    setHighlight(undefined)
    setView('lists')
  }

  const itemInputRef = useRef<HTMLInputElement>(null)
  const focusItemInputRef = useRef(false)
  useEffect(() => {
    if (!focusItemInputRef.current || !itemInputRef.current) return
    focusItemInputRef.current = false
    itemInputRef.current.focus()
  })

  const submitList = (title: string, reset: () => void) => {
    const trimmed = title.trim()
    if (!trimmed) return
    const id = createId('vlist')
    onStateChange((current) => addVibeList(current, trimmed, new Date().toISOString(), id).state)
    reset()
    setCreatingFirst(false)
    setActiveListId(id)
    setHighlight(undefined)
    setView('lists')
    // A new List is for adding Items: put the cursor there.
    focusItemInputRef.current = true
  }

  const submitItem = () => {
    const title = newItemTitle.trim()
    if (!title || !activeList) return
    onStateChange((current) => addVibeItem(current, activeList.id, title).state)
    setNewItemTitle('')
  }

  const toggleExpanded = (itemId: string) => {
    setExpanded((current) => {
      const next = new Set(current)
      if (next.has(itemId)) next.delete(itemId)
      else next.add(itemId)
      return next
    })
  }

  const deleteItem = (item: VibeItem) => {
    const index = items.findIndex((candidate) => candidate.id === item.id)
    onStateChange((current) => deleteVibeItem(current, item.id))
    toastCounterRef.current += 1
    setUndoToast({
      id: toastCounterRef.current,
      message: 'Item deleted',
      undo: () => {
        onStateChange((current) => restoreVibeItem(current, item, index))
        setUndoToast(undefined)
      },
    })
  }

  const deleteList = async (list: VibeList) => {
    const count = state.items.filter((item) => item.listId === list.id).length
    const detail = count > 0 ? `Its ${count} Item${count === 1 ? '' : 's'} will be deleted too.` : 'The List is empty.'
    if (!(await askConfirm({ eyebrow: 'Delete List', title: `Delete “${list.title || 'Untitled'}”?`, children: <p>{detail}</p>, confirmLabel: 'Delete List', tone: 'danger' }))) return
    onStateChange((current) => deleteVibeList(current, list.id))
    setActiveListId(undefined)
  }

  const selectResult = (result: VibeSearchResult) => {
    setActiveListId(result.list.id)
    setView('lists')
    if (result.kind === 'item') {
      setExpanded((current) => new Set(current).add(result.item.id))
      setHighlight({ itemId: result.item.id, query: query.trim() })
      scrollTargetRef.current = result.item.id
    } else {
      setHighlight(undefined)
    }
    setSearchOpen(false)
    setQuery('')
  }

  const allExpanded = items.length > 0 && items.every((item) => expanded.has(item.id))
  const notice = localNotice ?? props.notice

  return (
    <div className={`vibe-app ${rootClassName}`}>
      <header className="topbar vibe-topbar">
        <div className="vibe-brand">
          <span className="brand-mark" aria-hidden="true"><AnchorIcon size={19} strokeWidth={2.5} /></span>
          <strong>Anchor</strong>
          <span className="vibe-pill">Vibe</span>
        </div>
        <div className="topbar-actions">
          <div className="top-search-wrap" ref={searchWrapRef}>
            <label
              className={`top-search ${searchOpen ? 'search-active' : ''}`}
              onClick={() => {
                setSearchOpen(true)
                window.requestAnimationFrame(() => searchInputRef.current?.focus())
              }}
            >
              <Search size={16} />
              <input
                ref={searchInputRef}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onFocus={() => setSearchOpen(true)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && results[0]) selectResult(results[0])
                }}
                placeholder="Search your Lists"
                aria-label="Search your Lists"
              />
              <kbd>
                <Command size={11} /> K
              </kbd>
            </label>
            {searchOpen && <VibeSearchPalette results={results} query={query} hasLists={lists.length > 0} onSelect={selectResult} />}
          </div>
          {props.syncEnabled && (
            <button
              className={`icon-button sync-button ${props.syncStatus || 'idle'} ${props.syncBusy ? 'syncing' : ''}`}
              type="button"
              onClick={props.onSync}
              disabled={props.syncBusy}
              title={props.syncBusy ? props.syncMessage || 'Syncing…' : 'Sync now'}
              aria-label="Cloud sync"
            >
              {props.syncBusy ? <RefreshCw className="spin" size={17} /> : <Cloud size={17} />}
              {props.syncStatus === 'success' && <span className="sync-status-dot success" />}
              {props.syncStatus === 'error' && <span className="sync-status-dot error" />}
            </button>
          )}
          <button className="icon-button" type="button" aria-label="Switch to Full mode" title="Switch to Full mode" onClick={onSwitchMode}>
            <LayoutDashboard size={18} />
          </button>
          <ThemeToggle choice={props.themeChoice} onChoose={props.onThemeChoose} plusLocked={props.plusLocked} />
          <button className="top-avatar" type="button" aria-label="Open Vibe settings" onClick={() => setView('settings')}>
            {profileInitial(profileName)}
          </button>
        </div>
      </header>

      {view === 'settings' ? (
        <div className="vibe-scroll">
          <VibeSettings
            state={state}
            onStateChange={onStateChange}
            profileName={profileName}
            themeChoice={props.themeChoice}
            onThemeChoose={props.onThemeChoose}
            plusLocked={props.plusLocked}
            syncEnabled={props.syncEnabled}
            syncProvider={props.syncProvider}
            syncBusy={props.syncBusy}
            syncStatus={props.syncStatus}
            syncMessage={props.syncMessage}
            syncedAtLabel={props.syncedAtLabel}
            onSync={props.onSync}
            syncConnected={props.syncConnected}
            onToggleSync={props.onToggleSync}
            onConnectDropbox={props.onConnectDropbox}
            onOpenFullSettings={props.onOpenFullSettings}
            hasPin={props.hasPin}
            onSaveProfileName={props.onSaveProfileName}
            onSavePin={props.onSavePin}
            onRemovePin={props.onRemovePin}
            onLockNow={props.onLockNow}
            onBack={() => setView('lists')}
            onNotify={setLocalNotice}
          />
        </div>
      ) : !activeList ? (
        <main className="vibe-empty">
          <span className="vibe-empty-icon" aria-hidden="true"><ListChecks size={26} /></span>
          <h1>No Lists yet</h1>
          <p>Make a List for anything you want to keep: groceries, ideas, things to try.</p>
          {creatingFirst ? (
            <form
              className="vibe-first-form"
              onSubmit={(event) => {
                event.preventDefault()
                submitList(newListTitle, () => setNewListTitle(''))
              }}
            >
              <input
                className="vibe-add-input"
                value={newListTitle}
                onChange={(event) => setNewListTitle(event.target.value)}
                onBlur={() => { if (!newListTitle.trim()) setCreatingFirst(false) }}
                placeholder="Name your List, then press Enter"
                aria-label="List name"
                autoFocus
              />
            </form>
          ) : (
            <button className="primary-button" type="button" onClick={() => setCreatingFirst(true)}>
              <Plus size={16} /> Create your first List
            </button>
          )}
        </main>
      ) : (
        <main className={`vibe-body ${listsCollapsed ? 'lists-collapsed' : ''}`}>
          <h1 className="visually-hidden">Lists</h1>
          <nav className="vibe-lists" id="vibe-lists" aria-label="Lists" hidden={listsCollapsed}>
            <form
              className="vibe-add-list"
              onSubmit={(event) => {
                event.preventDefault()
                submitList(newListTitle, () => setNewListTitle(''))
              }}
            >
              <Plus size={15} />
              <input
                className="vibe-add-input"
                value={newListTitle}
                onChange={(event) => setNewListTitle(event.target.value)}
                placeholder="New List"
                aria-label="New List name"
              />
            </form>
            <div className="vibe-list-names" ref={listContainerRef}>
              {lists.map((list) => (
                <div
                  key={list.id}
                  className={`vibe-list-name ${list.id === activeList.id ? 'active' : ''} ${listSort.rowClass(list.id)}`}
                  data-sort-id={list.id}
                >
                  <button className="vibe-grip" type="button" aria-label={`Reorder List ${list.title}. Use the arrow keys to move it.`} {...listSort.gripProps(list.id)}>
                    <GripVertical size={15} />
                  </button>
                  <button className="vibe-list-pick" type="button" aria-current={list.id === activeList.id ? 'true' : undefined} onClick={() => openList(list.id)}>
                    {list.title || 'Untitled'}
                  </button>
                </div>
              ))}
            </div>
          </nav>

          <section className="vibe-panel" aria-label={activeList.title}>
            <div className="vibe-panel-head">
              <button
                className="vibe-icon-button vibe-rail-toggle"
                type="button"
                aria-controls="vibe-lists"
                aria-expanded={!listsCollapsed}
                aria-label={listsCollapsed ? 'Show Lists' : 'Hide Lists'}
                title={listsCollapsed ? 'Show Lists (Ctrl+B)' : 'Hide Lists (Ctrl+B)'}
                onClick={() => setListsCollapsed((collapsed) => !collapsed)}
              >
                {listsCollapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
              </button>
              <InlineEdit
                value={activeList.title}
                onSave={(title) => onStateChange((current) => renameVibeList(current, activeList.id, title))}
                placeholder="Untitled"
                ariaLabel="List title"
                className="vibe-list-title"
              />
              <div className="vibe-panel-tools">
                <button
                  className="vibe-icon-button"
                  type="button"
                  disabled={items.length === 0}
                  aria-label={allExpanded ? 'Collapse all' : 'Expand all'}
                  title={allExpanded ? 'Collapse all' : 'Expand all'}
                  onClick={() => setExpanded(allExpanded ? new Set() : new Set(items.map((item) => item.id)))}
                >
                  {allExpanded ? <ChevronsDownUp size={17} /> : <ChevronsUpDown size={17} />}
                </button>
                <button className="vibe-icon-button vibe-delete" type="button" aria-label={`Delete List ${activeList.title}`} title="Delete List" onClick={() => deleteList(activeList)}>
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
            <form
              className="vibe-add-item"
              onSubmit={(event) => {
                event.preventDefault()
                submitItem()
              }}
            >
              <Plus size={16} />
              <input
                ref={itemInputRef}
                className="vibe-add-input"
                value={newItemTitle}
                onChange={(event) => setNewItemTitle(event.target.value)}
                placeholder="Add an Item, then press Enter"
                aria-label="New Item title"
              />
            </form>
            <div className="vibe-items" ref={itemContainerRef}>
              {items.map((item) => (
                <VibeItemRow
                  key={item.id}
                  item={item}
                  expanded={expanded.has(item.id)}
                  highlight={highlight?.itemId === item.id ? highlight.query : undefined}
                  className={itemSort.rowClass(item.id)}
                  gripProps={itemSort.gripProps(item.id)}
                  onToggle={() => toggleExpanded(item.id)}
                  onSaveTitle={(title) => onStateChange((current) => updateVibeItem(current, item.id, { title }))}
                  onSaveDescription={(description) => onStateChange((current) => updateVibeItem(current, item.id, { description }))}
                  onDelete={() => deleteItem(item)}
                />
              ))}
              {items.length === 0 && <p className="vibe-items-empty">No Items yet.</p>}
            </div>
          </section>
        </main>
      )}

      {undoToast && (
        <div className="toast vibe-toast" role="status" key={undoToast.id}>
          <span>{undoToast.message}</span>
          <button className="vibe-undo" type="button" onClick={undoToast.undo}>Undo</button>
        </div>
      )}
      {notice && !undoToast && (
        <div className="toast" role="status">
          <span className="toast-check"><Check size={14} /></span>
          {notice}
        </div>
      )}
      {confirmDialog}
    </div>
  )
}
