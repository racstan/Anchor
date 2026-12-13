import { Suspense, lazy, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { Dispatch, FormEvent, SetStateAction } from 'react'
import {
  Anchor as AnchorIcon,
  ArrowLeft,
  ArrowUpRight,
  Bell,
  BookOpenText,
  Bot,
  Brain,
  Check,
  CheckCheck,
  ChartNoAxesCombined,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CircleAlert,
  CirclePlus,
  Cloud,
  Download,
  Command,
  Compass,
  Copy,
  ExternalLink,
  FileText,
  FolderKanban,
  FolderOpen,
  GitFork,
  Globe,
  HeartHandshake,
  Image as ImageIcon,
  KeyRound,
  Layers3,
  Lightbulb,
  Link2,
  Menu,
  MessageCircle,
  Minus,
  MoreHorizontal,
  Music2,
  NotebookPen,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Palette,
  Paperclip,
  PenLine,
  Pin,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  SearchX,
  Send,
  Settings2,
  ShieldCheck,
  Sparkle,
  Sparkles,
  SlidersHorizontal,
  SquarePen,
  Sunrise,
  Trash2,
  Upload,
  Zap,
  UserRound,
  Video as VideoIcon,
  AudioLines,
  WandSparkles,
  Waypoints,
  X,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import {
  createId,
  filterAnchors,
  formatAnchorSerial,
  formatEntitySerial,
  formatTimestamp,
  formatUpdatedAt,
  matchSearchText,
  getProject,
  getProjectAnchorCount,
  nextSerialNumber,
  readAnchorState,
  recordDeletions,
  withoutDeletionRecord,
  writeAnchorState,
  safeEvidenceUrl,
  mergeExternalAnchorState,
  STORAGE_KEY as ANCHOR_STATE_STORAGE_KEY,
} from './lib/anchors'
import {
  clearAnchorAttachmentFiles,
  readAnchorAttachmentFile,
  removeAnchorAttachmentFile,
  saveAnchorAttachmentFile,
} from './lib/attachments'
import type {
  AccentColor,
  Anchor,
  AnchorFilter,
  AnchorScope,
  AnchorState,
  ChatMessage,
  EntitySerialPrefix,
  Decision,
  EvidenceSource,
  AnchorAttachment,
  JournalEntry,
  Note,
  Project,
} from './lib/anchors'
import {
  AI_PROVIDERS,
  completeAIChat,
  DEFAULT_AI_SETTINGS,
  runAIToolAgent,
  discoverModels,
  isAIReady,
  parseAIObject,
  readAISettings,
  writeAISettings,
} from './lib/ai'
import type { AIMessage, AIModel, AISettings } from './lib/ai'
import { createWorkspaceToolset } from './lib/ai-tools'
import type { WorkspaceToolset } from './lib/ai-tools'
import {
  mergeWorkspacePreferences,
  mergeWorkspaceProfile,
  mergeWorkspaceState,
  replaceWorkspaceState,
  parseWorkspaceExport,
  readUserProfile,
  serializeWorkspaceExport,
  writeUserProfile,
} from './lib/workspace'
import type { UserProfile, WorkspacePreferences } from './lib/workspace'
import { listDrafts, readDraft, removeDraft, writeDraft } from './lib/drafts'
import type { DraftKind } from './lib/drafts'
import type { SnapshotReviewDraft } from './SnapshotMode'

// Vibe and Snapshot modes load only when opened, so Full mode does not download them.
const VibeMode = lazy(() => import('./VibeMode'))
const SnapshotMode = lazy(() => import('./SnapshotMode'))
const SnapshotCapture = lazy(() => import('./SnapshotMode').then((module) => ({ default: module.SnapshotCapture })))

function ModeLoading() {
  return <div className="mode-loading" role="status" aria-label="Loading" />
}
import {
  buildSnapshotAIPrompt,
  isSnapshotCaptureUrl,
  readSnapshotSettings,
  readSnapshotState,
  snapshotDisplayTitle,
  formatSnapshotMoment,
  writeSnapshotSettings,
  writeSnapshotState,
} from './lib/snapshot'
import type { Snapshot, SnapshotSettings, SnapshotState } from './lib/snapshot'
import { clearSnapshotMedia } from './lib/snapshot-media'
import { PlanCard, PlanProvider, PlusBadge } from './PlanUI'
import { usePlan, usePlanController } from './planState'
import { readStoredThemeChoice, resolveTheme, THEME_STORAGE_KEY, type ResolvedTheme, type ThemeChoice } from './lib/theme'
import { ThemeChoiceGroup, ThemeToggle } from './ThemeToggle'
import { useSystemDark } from './useSystemDark'
import { useStoredBoolean } from './useStoredBoolean'
import { mergeVibeState, readAppMode, readVibeState, writeAppMode, writeVibeState } from './lib/vibe'
import type { AppMode, VibeState } from './lib/vibe'
import { clearPinAttempts, hashPin, isValidPin, readPinAttempts, readSecuritySettings, recordPinFailure, verifyPin, writeSecuritySettings } from './lib/security'
import type { SecuritySettings } from './lib/security'
import { getDailyGreeting } from './lib/greetings'
import {
  checkAppUpdate,
  CURRENT_APP_VERSION,
  getAppPlatform,
  isNativeApp,
} from './lib/updater'
import type { AppUpdateInfo, AppUpdateProgress } from './lib/updater'
import {
  completeDropboxOAuth,
  DEFAULT_DROPBOX_APP_KEY,
  DEFAULT_VAULT_NAME,
  executeVibeSync,
  executeWorkspaceSync,
  getDropboxNativeCallbackUrl,
  isDropboxNativeCallbackUrl,
  isNativeDropboxOAuthState,
  normalizeSyncSettings,
  readSyncSettings,
  revokeDropboxAccess,
  startDropboxOAuth,
  testDropboxConnection,
  writeSyncSettings,
} from './lib/sync'
import type { SyncPhase, SyncProviderType, SyncSettings } from './lib/sync'
import {
  getNextReminderDate,
  normalizeNotificationSettings,
  notificationsHaveReminder,
  notifyAIResponse,
  readNotificationSettings,
  requestNotificationPermission,
  scheduleNativeReminderNotifications,
  sendAppNotification,
  writeNotificationSettings,
} from './lib/notifications'
import type { NotificationContent, NotificationSettings } from './lib/notifications'
import {
  CATEGORY_LABELS,
  downloadAndExpandPhilosophyVault,
  getCachedPhilosophyVault,
  getDailyPhilosophy,
  getRandomPhilosophy,
} from './lib/philosophy'
import type { PhilosophyCategory, PhilosophyThought } from './lib/philosophy'
import { FOCUSABLE_SELECTOR, trapTab, useInertOutside } from './useInertOutside'
import { useConfirm } from './useConfirm'
import './App.css'

type View = 'home' | 'dashboard' | 'all' | 'global' | 'projects' | 'notes' | 'journal' | 'decide' | 'walkthrough' | 'settings'
type AnchorContentFilter = 'all' | 'pinned' | 'unPinned' | 'withEvidence' | 'withAttachment' | 'recent'
type AnchorSort = 'updatedDesc' | 'updatedAsc' | 'createdDesc' | 'titleAsc' | 'titleDesc'

type AnchorFormData = Pick<Anchor, 'title' | 'body' | 'scope' | 'tag' | 'color' | 'pinned'> & {
  projectId?: string
  evidence?: EvidenceSource
  attachments: AnchorAttachment[]
}

type AnchorAgentEditableFields = Pick<Anchor, 'title' | 'body' | 'tag' | 'color' | 'pinned'>

type AnchorAgentNewAnchor = AnchorAgentEditableFields

interface AnchorAgentUpdateChange {
  action: 'update'
  anchorId: string
  changes: Partial<AnchorAgentEditableFields>
  reason: string
}

interface AnchorAgentAddChange {
  action: 'add'
  anchor: AnchorAgentNewAnchor
  reason: string
}

interface AnchorAgentDeleteChange {
  action: 'delete'
  anchorId: string
  reason: string
}

type AnchorAgentChange = AnchorAgentUpdateChange | AnchorAgentAddChange | AnchorAgentDeleteChange

interface AnchorAgentPlan {
  summary: string
  changes: AnchorAgentChange[]
}

interface AnchorAgentContext {
  text: string
  anchors: Anchor[]
  omittedCount: number
}

type ProjectFormData = Pick<Project, 'name' | 'description' | 'color'>
type Theme = ResolvedTheme
type ImportMode = 'replace' | 'merge'

interface AppRoute {
  view: View
  projectId?: string
  anchorId?: string
  filter?: AnchorFilter
}

function decodeRouteSegment(value: string): string {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

function readAppRoute(pathname = typeof window === 'undefined' ? '/' : window.location.pathname): AppRoute {
  const segments = pathname.split('/').filter(Boolean).map(decodeRouteSegment)
  const [first, second, third, fourth] = segments

  if (first === 'today' && second === 'anchors' && third) {
    return { view: 'home', anchorId: third }
  }
  if (first === 'wisdom') {
    return { view: 'dashboard' }
  }
  if (first === 'global') {
    return second === 'anchors' && third
      ? { view: 'global', anchorId: third }
      : { view: 'global' }
  }
  if (first === 'anchors') {
    if (second === 'projects' && third) return { view: 'all', filter: 'projects', anchorId: third }
    if (second === 'projects') return { view: 'all', filter: 'projects' }
    return { view: 'all', anchorId: second }
  }
  if (first === 'projects') {
    if (second && third === 'anchors' && fourth) {
      return { view: 'projects', projectId: second, anchorId: fourth }
    }
    return { view: 'projects', projectId: second }
  }
  if (first === 'notes') {
    return { view: 'notes' }
  }
  if (first === 'journal') {
    return { view: 'journal' }
  }
  if (first === 'decisions' || first === 'decide') {
    return { view: 'decide' }
  }
  if (first === 'walkthrough' || first === 'guide') {
    return { view: 'walkthrough' }
  }
  if (first === 'settings') {
    return { view: 'settings' }
  }

  return { view: 'home' }
}

function appRoutePath(route: AppRoute): string {
  const projectId = route.projectId ? encodeURIComponent(route.projectId) : ''
  const anchorId = route.anchorId ? encodeURIComponent(route.anchorId) : ''

  if (route.anchorId) {
    if (route.view === 'home') return `/today/anchors/${anchorId}`
    if (route.view === 'global') return `/global/anchors/${anchorId}`
    if (route.view === 'projects' && projectId) return `/projects/${projectId}/anchors/${anchorId}`
    if (route.view === 'all' && route.filter === 'projects') return `/anchors/projects/${anchorId}`
    return `/anchors/${anchorId}`
  }

  if (route.view === 'home') return '/today'
  if (route.view === 'dashboard') return '/wisdom'
  if (route.view === 'global') return '/global'
  if (route.view === 'projects') return projectId ? `/projects/${projectId}` : '/projects'
  if (route.view === 'notes') return '/notes'
  if (route.view === 'journal') return '/journal'
  if (route.view === 'all' && route.filter === 'projects') return '/anchors/projects'
  if (route.view === 'decide') return '/decisions'
  if (route.view === 'walkthrough') return '/walkthrough'
  if (route.view === 'settings') return '/settings'
  return '/anchors'
}

function themeClassNames(theme: Theme): string {
  if (theme === 'light') return 'theme-light'
  return theme === 'dusk' ? 'theme-dusk theme-dark' : 'theme-dark'
}

function viewLabel(view: View): string {
  if (view === 'home') return 'Today'
  if (view === 'dashboard') return 'Wisdom & Philosophy'
  if (view === 'all') return 'All anchors'
  if (view === 'global') return 'Global context'
  if (view === 'projects') return 'Projects'
  if (view === 'notes') return 'Notes'
  if (view === 'journal') return 'Journal'
  if (view === 'decide') return 'Decision space'
  if (view === 'walkthrough') return 'Walkthrough'
  return 'Settings'
}

interface AppNotification {
  id: string
  anchorId: string
  title: string
  body: string
  color: AccentColor
  updatedAt: string
  isRead: boolean
}

interface AnchorComposerDraft {
  title: string
  body: string
  tag: string
  scope: AnchorScope
  projectId: string
  color: AccentColor
  pinned: boolean
  evidenceLabel: string
  evidenceUrl: string
  attachments: AnchorAttachment[]
}

interface ProjectComposerDraft {
  name: string
  description: string
  color: AccentColor
}

interface NoteDraft {
  title: string
  content: string
}

interface DecisionDraft {
  activeDecisionId?: string
  activeDecisionSerialNumber?: number
  projectId: string
  projectImported: boolean
  importedNoteIds: string[]
  importedAnchorIds: string[]
  title: string
  situation: string
  additionalContext: string
  messages: ChatMessage[]
  chatInput: string
}

const SIDEBAR_STORAGE_KEY = 'anchor-sidebar-collapsed-v1'
const WORKSPACE_PREFERENCES_UPDATED_AT_KEY = 'anchor-workspace-preferences-updated-at-v1'
const NOTIFICATIONS_STORAGE_KEY = 'anchor-read-notifications-v1'
const SPOTLIGHT_STORAGE_KEY = 'anchor-spotlight-v1'

const colorOptions: AccentColor[] = ['coral', 'sage', 'sky', 'gold', 'plum']

const colorLabels: Record<AccentColor, string> = {
  coral: 'Indigo',
  sage: 'Mint',
  sky: 'Azure',
  gold: 'Gold',
  plum: 'Violet',
}

const notificationWeekdays = [
  { value: 1, label: 'Sunday' },
  { value: 2, label: 'Monday' },
  { value: 3, label: 'Tuesday' },
  { value: 4, label: 'Wednesday' },
  { value: 5, label: 'Thursday' },
  { value: 6, label: 'Friday' },
  { value: 7, label: 'Saturday' },
]

function displayName(name: string): string {
  return name.trim() || 'friend'
}

function profileInitial(name: string): string {
  const trimmedName = name.trim()

  return trimmedName ? trimmedName.charAt(0).toUpperCase() : '?'
}

function anchorReference(anchor: Anchor, projects: Project[] = []): string {
  const projectName = anchor.projectId
    ? getProject(projects, anchor.projectId)?.name ?? anchor.projectId
    : ''
  return formatAnchorSerial(anchor, projectName)
}

function serializeDraftValue(value: unknown): string {
  try {
    return JSON.stringify(value) ?? ''
  } catch {
    return ''
  }
}

function useAutosavedDraft<T>(
  key: string,
  kind: DraftKind,
  initialValue: T,
  shouldPersist: (value: T) => boolean,
): [T, Dispatch<SetStateAction<T>>, boolean, (nextValue?: T) => void] {
  const [initialStoredDraft] = useState(() => readDraft<T>(key, kind))
  const [value, setValue] = useState<T>(() => initialStoredDraft?.data ?? initialValue)
  const [hasDraft, setHasDraft] = useState(() => Boolean(initialStoredDraft))
  const valueRef = useRef(value)
  const shouldPersistRef = useRef(shouldPersist)
  const suppressPersistenceRef = useRef(false)
  const clearedSnapshotRef = useRef<string | undefined>(undefined)

  useLayoutEffect(() => {
    valueRef.current = value
    shouldPersistRef.current = shouldPersist
  }, [value, shouldPersist])

  const persistDraft = useCallback((updateStatus: boolean) => {
    const currentValue = valueRef.current
    const serializedValue = serializeDraftValue(currentValue)

    if (suppressPersistenceRef.current && serializedValue === clearedSnapshotRef.current) {
      return
    }

    suppressPersistenceRef.current = false

    if (shouldPersistRef.current(currentValue)) {
      const saved = writeDraft(key, kind, currentValue)
      if (updateStatus) {
        setHasDraft(saved)
      }
      return
    }

    removeDraft(key)
    if (updateStatus) {
      setHasDraft(false)
    }
  }, [key, kind])

  useEffect(() => {
    const timer = window.setTimeout(() => persistDraft(true), 260)

    return () => {
      window.clearTimeout(timer)
      // Flush on navigation/unmount so a very recent keystroke is not lost.
      persistDraft(false)
    }
  }, [value, persistDraft])

  useEffect(() => {
    const flushDraft = () => persistDraft(false)
    window.addEventListener('pagehide', flushDraft)

    return () => window.removeEventListener('pagehide', flushDraft)
  }, [persistDraft])

  const clearDraft = useCallback((nextValue?: T) => {
    const valueToKeepOutOfStorage = nextValue === undefined ? valueRef.current : nextValue
    valueRef.current = valueToKeepOutOfStorage
    suppressPersistenceRef.current = true
    clearedSnapshotRef.current = serializeDraftValue(valueToKeepOutOfStorage)
    removeDraft(key)
    setHasDraft(false)
  }, [key])

  return [value, setValue, hasDraft, clearDraft]
}

interface DraftNoticeProps {
  onDiscard: () => void
}

function DraftNotice({ onDiscard }: DraftNoticeProps) {
  return (
    <div className="draft-notice" role="status">
      <span className="draft-notice-icon"><Check size={13} /></span>
      <span className="draft-notice-copy">
        <strong>Draft saved automatically</strong>
        <span>Saved on this device until you save or discard it.</span>
      </span>
      <button className="draft-notice-discard" type="button" onClick={onDiscard}>Discard</button>
    </div>
  )
}

async function copyTextToClipboard(value: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(value)
    return
  }

  const textArea = document.createElement('textarea')
  textArea.value = value
  textArea.setAttribute('readonly', '')
  textArea.style.position = 'fixed'
  textArea.style.opacity = '0'
  document.body.appendChild(textArea)

  try {
    textArea.select()
    if (!document.execCommand('copy')) {
      throw new Error('Clipboard access was not available.')
    }
  } finally {
    textArea.remove()
  }
}

function readStoredBoolean(key: string, fallback: boolean): boolean {
  if (typeof window === 'undefined') {
    return fallback
  }

  try {
    return window.localStorage.getItem(key) === 'true'
  } catch {
    return fallback
  }
}

function readStoredIds(key: string): string[] {
  if (typeof window === 'undefined') {
    return []
  }

  try {
    const value = JSON.parse(window.localStorage.getItem(key) ?? '[]')

    return Array.isArray(value) && value.every((item) => typeof item === 'string') ? value : []
  } catch {
    return []
  }
}

function readStoredTimestamp(key: string): string | undefined {
  if (typeof window === 'undefined') {
    return undefined
  }

  try {
    const value = window.localStorage.getItem(key)
    return value?.trim() || undefined
  } catch {
    return undefined
  }
}

function describeSyncPhase(phase: SyncPhase): string {
  if (phase === 'pulling') return 'Pulling the latest vault changes…'
  if (phase === 'merging') return 'Merging local and remote changes…'
  return 'Pushing the merged vault…'
}

function buildWorkspacePreferences(
  settings: AISettings,
  theme: ThemeChoice,
  sidebarCollapsed: boolean,
  notificationSettings: NotificationSettings,
  updatedAt?: string,
): WorkspacePreferences {
  return {
    updatedAt,
    theme,
    sidebarCollapsed,
    notifications: notificationSettings,
    ai: {
      providerId: settings.providerId,
      model: settings.model,
      baseUrl: settings.baseUrl,
      accountId: settings.accountId,
      apiKey: settings.apiKey,
    },
  }
}

function isToday(value: string | undefined): boolean {
  return value !== undefined && new Date(value).toDateString() === new Date().toDateString()
}

function todayKey(): string {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')

  return `${now.getFullYear()}-${month}-${day}`
}

function readSpotlightId(): string | undefined {
  if (typeof window === 'undefined') {
    return undefined
  }

  try {
    const savedRotation = JSON.parse(window.localStorage.getItem(SPOTLIGHT_STORAGE_KEY) ?? 'null') as { day?: string; anchorId?: string } | null

    return savedRotation?.day === todayKey() ? savedRotation.anchorId : undefined
  } catch {
    return undefined
  }
}

function writeSpotlightId(anchorId: string): void {
  if (typeof window === 'undefined') {
    return
  }

  window.localStorage.setItem(SPOTLIGHT_STORAGE_KEY, JSON.stringify({ day: todayKey(), anchorId }))
}

function pickRandomAnchorId(anchors: Anchor[], currentId?: string): string | undefined {
  const choices = anchors.filter((anchor) => anchor.id !== currentId)

  if (choices.length === 0) {
    return anchors[0]?.id
  }

  return choices[Math.floor(Math.random() * choices.length)]?.id
}

function getInitialSpotlightId(): string | undefined {
  const pinnedAnchors = readAnchorState().anchors.filter((anchor) => anchor.pinned && !isToday(anchor.lastSeenAt))
  const savedId = readSpotlightId()

  if (savedId && pinnedAnchors.some((anchor) => anchor.id === savedId)) {
    return savedId
  }

  const randomId = pickRandomAnchorId(pinnedAnchors)

  if (randomId) {
    writeSpotlightId(randomId)
  }

  return randomId
}

function buildNotifications(
  anchors: Anchor[],
  projects: Project[],
  readNotificationIds: string[],
): AppNotification[] {
  return anchors
    .filter((anchor) => anchor.pinned)
    .sort((first, second) => second.updatedAt.localeCompare(first.updatedAt))
    .map((anchor) => {
      const project = getProject(projects, anchor.projectId)
      const id = `anchor-reminder:${anchor.id}`

      return {
        id,
        anchorId: anchor.id,
        title: anchor.title,
        body: project ? `A reminder from ${project.name}.` : 'A reminder you chose to keep everywhere.',
        color: anchor.color,
        updatedAt: anchor.updatedAt,
        isRead: readNotificationIds.includes(id) || isToday(anchor.lastSeenAt),
      }
    })
}

function buildReminderNotificationContent(
  anchors: Anchor[],
  settings: NotificationSettings,
): NotificationContent | null {
  const pinnedAnchors = anchors.filter((anchor) => anchor.pinned)
  const anchor = settings.anchorReminders && pinnedAnchors.length > 0
    ? pinnedAnchors[Math.floor(Date.now() / 86_400_000) % pinnedAnchors.length]
    : undefined
  const thought = settings.thoughtReminders ? getDailyPhilosophy() : undefined

  if (!anchor && !thought) return null

  if (anchor && thought) {
    return {
      title: 'A gentle moment for you',
      body: `${anchor.title}\n\n${thought.quote} — ${thought.author}`,
    }
  }
  if (anchor) {
    return {
      title: 'A reminder worth returning to',
      body: anchor.title,
    }
  }
  return {
    title: 'A thought for today',
    body: `${thought?.quote ?? ''} — ${thought?.author ?? 'Anchor'}`,
  }
}

interface OnboardingViewProps {
  theme: Theme
  onComplete: (name: string, keepExamples: boolean, mode: AppMode, pin?: string) => Promise<void>
  onRestoreFromDropbox: () => Promise<void>
  restoreStatus?: SyncSettings['lastSyncStatus']
  restoreMessage?: string
}

function OnboardingView({ theme, onComplete, onRestoreFromDropbox, restoreStatus, restoreMessage }: OnboardingViewProps) {
  const [name, setName] = useState('')
  const [starterChoice, setStarterChoice] = useState<'examples' | 'fresh'>('fresh')
  const [modeChoice, setModeChoice] = useState<AppMode>('full')
  const [pin, setPin] = useState('')
  const [pinConfirmation, setPinConfirmation] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isRestoring, setIsRestoring] = useState(false)
  const [restoreError, setRestoreError] = useState<string>()
  const [error, setError] = useState<string>()
  const restoreInProgress = isRestoring && restoreStatus !== 'success' && restoreStatus !== 'error'

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmedName = name.trim()

    if (!trimmedName) {
      setError('Tell me what to call you, and I’ll remember it.')
      return
    }

    if (pin && !isValidPin(pin)) {
      setError('Your optional PIN must be 4 to 6 digits.')
      return
    }

    if (pin && pin !== pinConfirmation) {
      setError('Those PINs do not match yet.')
      return
    }

    setIsSubmitting(true)
    setError(undefined)

    try {
      await onComplete(trimmedName, modeChoice === 'full' && starterChoice === 'examples', modeChoice, pin || undefined)
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Anchor could not finish setting up this device.')
      setIsSubmitting(false)
    }
  }

  const handleRestoreFromDropbox = async () => {
    setIsRestoring(true)
    setRestoreError(undefined)

    try {
      // Native OAuth stays busy until the deep-link callback updates the status;
      // web OAuth navigates away from this page before this promise resolves.
      await onRestoreFromDropbox()
    } catch (restoreFailure) {
      setRestoreError(restoreFailure instanceof Error ? restoreFailure.message : 'Dropbox could not be opened right now.')
      setIsRestoring(false)
    }
  }

  const isAndroidNative = isNativeApp() && getAppPlatform() === 'android'

  return (
    <div className={`onboarding-shell ${themeClassNames(theme)} ${isAndroidNative ? 'native-android' : ''}`}>
      <main className="onboarding-card">
        <div className="onboarding-brand">
          <span className="brand-mark" aria-hidden="true"><AnchorIcon size={19} strokeWidth={2.5} /></span>
          <span>anchor</span>
        </div>
        <div className="onboarding-symbol"><Sparkles size={22} /></div>
        <p className="eyebrow">A steady place to return to</p>
        <h1>Let&apos;s make this yours.</h1>
        <p className="onboarding-copy">Before we put anything down, what should Anchor call you?</p>
        <form className="onboarding-form" onSubmit={handleSubmit}>
          <OnboardingChoiceGroup
            label="Where would you like to start?"
            value={modeChoice}
            onChange={setModeChoice}
            options={[
              { value: 'full', title: 'Full Anchor', detail: 'Anchors, projects, decisions, notes and your journal.' },
              { value: 'vibe', title: 'Vibe mode', detail: 'Just Lists of Items. Switch any time from the top bar.' },
              { value: 'snapshot', title: 'Snapshot mode', detail: 'Record a strong feeling in one tap, review it once it has passed. Private to this device.' },
            ]}
          />
          {modeChoice === 'full' && (
            <OnboardingChoiceGroup
              label="How would you like to begin?"
              value={starterChoice}
              onChange={setStarterChoice}
              options={[
                { value: 'fresh', title: 'A blank room', detail: 'Start with only what matters to you.' },
                { value: 'examples', title: 'A few examples', detail: 'A few anchors, a note, a journal entry and a decision to explore.' },
              ]}
            />
          )}
          <label className="form-field" htmlFor="onboarding-name">
            <span>Your name</span>
            <input
              id="onboarding-name"
              value={name}
              onChange={(event) => {
                setName(event.target.value)
                setError(undefined)
              }}
              placeholder="e.g. Maya"
              autoComplete="name"
              autoFocus
            />
          </label>
          <label className="form-field" htmlFor="onboarding-pin">
            <span>Device PIN <em>optional · 4–6 digits</em></span>
            <input
              id="onboarding-pin"
              type="password"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={6}
              value={pin}
              onChange={(event) => {
                setPin(event.target.value.replace(/\D/g, '').slice(0, 6))
                setError(undefined)
              }}
              placeholder="Leave blank to skip"
              autoComplete="new-password"
            />
          </label>
          {pin && (
            <label className="form-field" htmlFor="onboarding-pin-confirmation">
              <span>Confirm your PIN</span>
              <input
                id="onboarding-pin-confirmation"
                type="password"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={6}
                value={pinConfirmation}
                onChange={(event) => {
                  setPinConfirmation(event.target.value.replace(/\D/g, '').slice(0, 6))
                  setError(undefined)
                }}
                placeholder="Enter it once more"
                autoComplete="new-password"
              />
            </label>
          )}
          {error && <div className="settings-error" role="alert"><CircleAlert size={14} /> <span>{error}</span></div>}
          {/* Sticks to the bottom of the screen while the form scrolls, so it is always in reach. */}
          <div className="onboarding-submit-bar">
            <button className="primary-button onboarding-submit" type="submit" disabled={isSubmitting || restoreInProgress}>
              {isSubmitting ? 'Setting up…' : 'Enter my space'} <ArrowUpRight size={16} />
            </button>
          </div>
        </form>
        <div className="onboarding-restore">
          <p>
            <span>Already set up on another device?</span>{' '}
            <button className="text-button onboarding-restore-link" type="button" onClick={() => void handleRestoreFromDropbox()} disabled={isSubmitting || restoreInProgress}>
              <Cloud size={14} /> {restoreInProgress ? 'Opening Dropbox…' : 'Load from Dropbox'}
            </button>
          </p>
          {restoreError && <div className="settings-error" role="alert"><CircleAlert size={14} /> <span>{restoreError}</span></div>}
          {restoreStatus === 'syncing' && !restoreError && <div className="onboarding-restore-status"><RefreshCw className="spin" size={14} /> <span>Loading your saved Anchor workspace…</span></div>}
          {restoreStatus === 'error' && restoreMessage && !restoreError && <div className="settings-error" role="alert"><CircleAlert size={14} /> <span>{restoreMessage}</span></div>}
        </div>
        <p className="onboarding-note"><ShieldCheck size={14} /> Your device PIN and provider credentials stay on this device. Your profile and workspace can travel with your Dropbox vault.</p>
      </main>
    </div>
  )
}

interface OnboardingChoice<T extends string> {
  value: T
  title: string
  detail: string
}

/** A radiogroup of large choice cards: arrow keys move and select, Tab enters at the choice. */
function OnboardingChoiceGroup<T extends string>({ label, value, onChange, options }: {
  label: string
  value: T
  onChange: (value: T) => void
  options: OnboardingChoice<T>[]
}) {
  const labelId = useId()
  const groupRef = useRef<HTMLDivElement>(null)
  const move = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    const step = event.key === 'ArrowDown' || event.key === 'ArrowRight' ? 1 : event.key === 'ArrowUp' || event.key === 'ArrowLeft' ? -1 : 0
    if (!step) return
    event.preventDefault()
    const next = (index + step + options.length) % options.length
    onChange(options[next].value)
    groupRef.current?.querySelectorAll<HTMLButtonElement>('[role="radio"]')[next]?.focus()
  }
  return (
    <div className="onboarding-choice-group" role="radiogroup" aria-labelledby={labelId} ref={groupRef}>
      <span className="onboarding-choice-label" id={labelId}>{label}</span>
      {options.map((option, index) => (
        <button
          key={option.value}
          className={`onboarding-choice ${value === option.value ? 'selected' : ''}`}
          type="button"
          role="radio"
          aria-checked={value === option.value}
          tabIndex={value === option.value ? 0 : -1}
          onClick={() => onChange(option.value)}
          onKeyDown={(event) => move(event, index)}
        >
          <span className="onboarding-choice-mark" aria-hidden="true" />
          <span><strong>{option.title}</strong><small>{option.detail}</small></span>
        </button>
      ))}
    </div>
  )
}

interface PinLockViewProps {
  theme: Theme
  name: string
  onUnlock: (pin: string) => Promise<boolean>
  onReset: () => void
}

function formatWait(seconds: number): string {
  return seconds < 60 ? `${seconds} seconds` : `${Math.ceil(seconds / 60)} minutes`
}

function PinLockView({ theme, name, onUnlock, onReset }: PinLockViewProps) {
  const [pin, setPin] = useState('')
  const [error, setError] = useState<string>()
  const [isChecking, setIsChecking] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const waitSeconds = Math.ceil((readPinAttempts().lockedUntil - Date.now()) / 1000)
    if (waitSeconds > 0) {
      setPin('')
      setError(`Too many wrong PINs. Try again in ${formatWait(waitSeconds)}.`)
      return
    }

    if (!isValidPin(pin)) {
      setError('Enter the 4 to 6 digit PIN you set for this device.')
      return
    }

    setIsChecking(true)
    setError(undefined)

    try {
      const unlocked = await onUnlock(pin)

      if (unlocked) {
        clearPinAttempts()
      } else {
        setPin('')
        const attempts = recordPinFailure()
        const lockSeconds = Math.ceil((attempts.lockedUntil - Date.now()) / 1000)
        setError(lockSeconds > 0
          ? `Too many wrong PINs. Try again in ${formatWait(lockSeconds)}.`
          : 'That PIN did not open this space. Try again.')
      }
    } catch {
      setError('Anchor could not check that PIN. Please try again.')
    } finally {
      setIsChecking(false)
    }
  }

  const isAndroidNative = isNativeApp() && getAppPlatform() === 'android'

  return (
    <div className={`pin-lock-shell onboarding-shell ${themeClassNames(theme)} ${isAndroidNative ? 'native-android' : ''}`}>
      <main className="onboarding-card pin-lock-card">
        <div className="onboarding-brand">
          <span className="brand-mark" aria-hidden="true"><AnchorIcon size={19} strokeWidth={2.5} /></span>
          <span>anchor</span>
        </div>
        <div className="onboarding-symbol"><KeyRound size={22} /></div>
        <p className="eyebrow">Welcome back, {displayName(name)}</p>
        <h1>Your space is resting.</h1>
        <p className="onboarding-copy">Enter your optional device PIN to continue. It never leaves this device.</p>
        <form className="onboarding-form" onSubmit={handleSubmit}>
          <label className="form-field" htmlFor="unlock-pin">
            <span>Device PIN</span>
            <input
              id="unlock-pin"
              type="password"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={6}
              value={pin}
              onChange={(event) => {
                setPin(event.target.value.replace(/\D/g, '').slice(0, 6))
                setError(undefined)
              }}
              autoComplete="current-password"
              autoFocus
            />
          </label>
          {error && <div className="settings-error" role="alert"><CircleAlert size={14} /> <span>{error}</span></div>}
          <button className="primary-button onboarding-submit" type="submit" disabled={isChecking}>
            {isChecking ? 'Checking…' : 'Unlock Anchor'} <ArrowUpRight size={16} />
          </button>
        </form>
        <button className="pin-reset-button" type="button" onClick={onReset}>Forgot your PIN? Reset this device</button>
      </main>
    </div>
  )
}

function App() {
  const plan = usePlanController()

  return (
    <PlanProvider controller={plan}>
      <AnchorApp />
    </PlanProvider>
  )
}

function AnchorApp() {
  const plan = usePlan()
  const [initialRoute] = useState<AppRoute>(() => readAppRoute())
  const [state, setState] = useState<AnchorState>(() => readAnchorState())
  const [appMode, setAppMode] = useState<AppMode>(() => readAppMode())
  const [vibe, setVibe] = useState<VibeState>(() => readVibeState())
  const [snapshots, setSnapshots] = useState<SnapshotState>(() => readSnapshotState())
  const [snapshotSettings, setSnapshotSettings] = useState<SnapshotSettings>(() => readSnapshotSettings())
  // The capture-only screen (home-screen shortcut or /snapshot/capture) skips the PIN.
  const [captureOnly, setCaptureOnly] = useState(() => typeof window !== 'undefined' && isSnapshotCaptureUrl(window.location.href))
  const [composerInitialTitle, setComposerInitialTitle] = useState<string>()
  const [journalFocusId, setJournalFocusId] = useState<string>()
  const [journalDraft, setJournalDraft] = useState<{ title: string; content: string }>()
  const [profile, setProfile] = useState<UserProfile>(() => readUserProfile())
  const [security, setSecurity] = useState<SecuritySettings>(() => readSecuritySettings())
  const [isLocked, setIsLocked] = useState(() => Boolean(readSecuritySettings().pinHash))
  const [aiSettings, setAISettings] = useState<AISettings>(() => readAISettings())
  const [availableModels, setAvailableModels] = useState<AIModel[]>([])
  const [modelsLoading, setModelsLoading] = useState(false)
  const [modelsError, setModelsError] = useState<string>()
  const [activeView, setActiveView] = useState<View>(() => initialRoute.view)
  const [activeProjectId, setActiveProjectId] = useState<string | undefined>(() => initialRoute.projectId)
  const [activeAnchorId, setActiveAnchorId] = useState<string | undefined>(() => initialRoute.anchorId)
  const [listFilter, setListFilter] = useState<AnchorFilter>(() => initialRoute.filter ?? (initialRoute.view === 'global' ? 'global' : 'all'))
  const [query, setQuery] = useState('')
  const [searchActiveIndex, setSearchActiveIndex] = useState(-1)
  const searchListboxId = useId()
  const [spotlightAnchorId, setSpotlightAnchorId] = useState<string | undefined>(() => getInitialSpotlightId())
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() =>
    readStoredBoolean(SIDEBAR_STORAGE_KEY, false),
  )
  const plusActive = plan.plus
  const [theme, setTheme] = useState<ThemeChoice>(() =>
    readStoredThemeChoice(typeof window === 'undefined' ? undefined : window.localStorage),
  )
  const systemDark = useSystemDark()
  // System follows the OS live. Dusk is part of Plus; without it a device on Dusk shows Dark (the saved choice is kept).
  const shownTheme = resolveTheme(theme, systemDark, plan.plus)
  const [workspacePreferencesUpdatedAt, setWorkspacePreferencesUpdatedAt] = useState<string | undefined>(() =>
    readStoredTimestamp(WORKSPACE_PREFERENCES_UPDATED_AT_KEY),
  )
  const [readNotificationIds, setReadNotificationIds] = useState<string[]>(() =>
    readStoredIds(NOTIFICATIONS_STORAGE_KEY),
  )
  const [notificationSettings, setNotificationSettings] = useState<NotificationSettings>(() => readNotificationSettings())
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [searchPaletteOpen, setSearchPaletteOpen] = useState(false)
  const [isComposerOpen, setIsComposerOpen] = useState(false)
  const [editingAnchor, setEditingAnchor] = useState<Anchor | undefined>(undefined)
  const [isProjectComposerOpen, setIsProjectComposerOpen] = useState(false)
  const [editingProject, setEditingProject] = useState<Project | undefined>(undefined)
  const [aiReflectionAnchor, setAIReflectionAnchor] = useState<Anchor | undefined>(undefined)
  const [syncSettings, setSyncSettings] = useState<SyncSettings>(() => readSyncSettings())
  const [syncBusy, setSyncBusy] = useState(false)
  const [updateInfo, setUpdateInfo] = useState<AppUpdateInfo>()
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false)
  const [isCheckingUpdate, setIsCheckingUpdate] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [askConfirm, confirmDialog] = useConfirm()
  const sidebarRef = useRef<HTMLElement>(null)
  const mobileMenuButtonRef = useRef<HTMLButtonElement>(null)
  // On phones the open sidebar is a modal drawer: the page behind it is inert.
  useInertOutside(sidebarRef, mobileMenuOpen && typeof window !== 'undefined' && window.innerWidth <= 700)
  const [toast, setToast] = useState<string>()
  // A toast can carry Undo for deletes that are cheap to take back (notes, decision rooms).
  const [toastUndo, setToastUndo] = useState<{ run: () => void }>()
  const [relativeTimeNow, setRelativeTimeNow] = useState(() => Date.now())
  const topSearchRef = useRef<HTMLInputElement>(null)
  const searchWrapRef = useRef<HTMLDivElement>(null)
  const notificationWrapRef = useRef<HTMLDivElement>(null)
  const stateRef = useRef(state)
  const vibeRef = useRef(vibe)
  const appModeRef = useRef(appMode)
  const profileRef = useRef(profile)
  const aiSettingsRef = useRef(aiSettings)
  const themeRef = useRef(theme)
  const sidebarCollapsedRef = useRef(sidebarCollapsed)
  const notificationSettingsRef = useRef(notificationSettings)
  const workspacePreferencesUpdatedAtRef = useRef(workspacePreferencesUpdatedAt)
  const syncSettingsRef = useRef(syncSettings)
  const planRef = useRef(plan)
  useEffect(() => {
    planRef.current = plan
  })
  const syncInFlightRef = useRef(false)
  const dropboxCallbackHandledRef = useRef(false)

  useEffect(() => {
    stateRef.current = state
  }, [state])

  useEffect(() => {
    vibeRef.current = vibe
    writeVibeState(vibe)
  }, [vibe])

  useEffect(() => {
    appModeRef.current = appMode
    writeAppMode(appMode)
  }, [appMode])

  useEffect(() => {
    writeSnapshotState(snapshots)
  }, [snapshots])

  useEffect(() => {
    writeSnapshotSettings(snapshotSettings)
  }, [snapshotSettings])

  // A Journal draft about a Snapshot is offered once, on the Journal page it opened.
  useEffect(() => {
    if (activeView !== 'journal' || appMode !== 'full') setJournalDraft(undefined)
  }, [activeView, appMode])

  useEffect(() => {
    profileRef.current = profile
  }, [profile])

  useEffect(() => {
    aiSettingsRef.current = aiSettings
  }, [aiSettings])

  useEffect(() => {
    themeRef.current = theme
  }, [theme])

  useEffect(() => {
    sidebarCollapsedRef.current = sidebarCollapsed
  }, [sidebarCollapsed])

  useEffect(() => {
    notificationSettingsRef.current = notificationSettings
  }, [notificationSettings])

  useEffect(() => {
    workspacePreferencesUpdatedAtRef.current = workspacePreferencesUpdatedAt
  }, [workspacePreferencesUpdatedAt])

  useEffect(() => {
    syncSettingsRef.current = syncSettings
  }, [syncSettings])

  useEffect(() => {
    if (!syncSettings.dropboxAccessToken?.trim() && !syncSettings.dropboxRefreshToken?.trim()) {
      dropboxCallbackHandledRef.current = false
    }
  }, [syncSettings.dropboxAccessToken, syncSettings.dropboxRefreshToken])

  const showToast = (message: string, undo?: () => void) => {
    setToast(message)
    setToastUndo(undo ? { run: undo } : undefined)
  }

  useEffect(() => {
    writeSyncSettings(syncSettings)
  }, [syncSettings])

  useEffect(() => {
    if (!workspacePreferencesUpdatedAt) return

    try {
      window.localStorage.setItem(WORKSPACE_PREFERENCES_UPDATED_AT_KEY, workspacePreferencesUpdatedAt)
    } catch {
      // Persistence is optional when storage is unavailable.
    }
  }, [workspacePreferencesUpdatedAt])

  useEffect(() => {
    writeNotificationSettings(notificationSettings)
  }, [notificationSettings])

  useEffect(() => {
    const interval = window.setInterval(() => setRelativeTimeNow(Date.now()), 60_000)
    return () => window.clearInterval(interval)
  }, [])

  const touchWorkspacePreferences = () => {
    const timestamp = new Date().toISOString()
    workspacePreferencesUpdatedAtRef.current = timestamp
    setWorkspacePreferencesUpdatedAt(timestamp)
  }

  const applyWorkspacePreferences = (preferences: WorkspacePreferences) => {
    if (preferences.theme) {
      setTheme(preferences.theme)
    }
    if (typeof preferences.sidebarCollapsed === 'boolean') {
      setSidebarCollapsed(preferences.sidebarCollapsed)
    }
    if (preferences.ai) {
      const providerId = AI_PROVIDERS.some((provider) => provider.id === preferences.ai?.providerId)
        ? preferences.ai.providerId
        : aiSettingsRef.current.providerId

      setAISettings((currentSettings) => ({
        ...currentSettings,
        providerId,
        apiKey: preferences.ai?.apiKey ?? (providerId === currentSettings.providerId ? currentSettings.apiKey : ''),
        model: preferences.ai?.model ?? currentSettings.model,
        baseUrl: preferences.ai?.baseUrl ?? currentSettings.baseUrl,
        accountId: preferences.ai?.accountId ?? currentSettings.accountId,
      }))
      setAvailableModels([])
      setModelsError(undefined)
    }
    if (preferences.notifications) {
      setNotificationSettings(normalizeNotificationSettings(preferences.notifications))
    }
    if (preferences.updatedAt) {
      workspacePreferencesUpdatedAtRef.current = preferences.updatedAt
      setWorkspacePreferencesUpdatedAt(preferences.updatedAt)
    }
  }

  const changeTheme = (nextTheme: ThemeChoice) => {
    touchWorkspacePreferences()
    setTheme(nextTheme)
  }

  // Dusk needs Plus: a locked choice explains instead of switching.
  const chooseTheme = (nextChoice: ThemeChoice) => {
    if (nextChoice === 'dusk') plan.gate('dusk', () => changeTheme('dusk'))
    else changeTheme(nextChoice)
  }

  const changeSidebarCollapsed = (nextValue: boolean | ((currentValue: boolean) => boolean)) => {
    touchWorkspacePreferences()
    setSidebarCollapsed(nextValue)
  }

  const restoreFromDropbox = async () => {
    const currentSettings = syncSettingsRef.current
    const appKey = currentSettings.dropboxAppKey?.trim() || DEFAULT_DROPBOX_APP_KEY
    const setupSettings = normalizeSyncSettings({
      ...currentSettings,
      enabled: false,
      provider: 'dropbox',
      dropboxAppKey: appKey,
      lastSyncStatus: 'syncing',
      lastSyncMessage: 'Dropbox authorization started. Your saved workspace will load after sign-in…',
    })

    setSyncSettings(setupSettings)
    writeSyncSettings(setupSettings)
    dropboxCallbackHandledRef.current = false
    await startDropboxOAuth(appKey, false)
  }

  const syncVibeFile = async (
    currentSync: SyncSettings,
    tokenUpdates: Partial<SyncSettings> | undefined,
    mainFailed: boolean,
    isManual: boolean,
  ) => {
    let failure: string | undefined
    let updates: Partial<SyncSettings> | undefined

    try {
      const vibeResult = await executeVibeSync(vibeRef.current, { ...currentSync, ...tokenUpdates })
      updates = vibeResult.updatedSyncSettings
      if (vibeResult.success && vibeResult.mergedState) {
        const remoteMerged = vibeResult.mergedState
        setVibe((current) => mergeVibeState(current, remoteMerged))
      } else if (!vibeResult.success) {
        failure = vibeResult.message
      }
    } catch (err) {
      failure = err instanceof Error ? err.message : 'Sync failed.'
    }

    if (failure === undefined) return

    const message = `Vibe sync failed: ${failure}`
    setSyncSettings((prev) => ({
      ...prev,
      ...updates,
      lastSyncStatus: 'error',
      lastSyncMessage: mainFailed && prev.lastSyncMessage ? `${prev.lastSyncMessage} · ${message}` : message,
    }))
    if (isManual) {
      showToast(message)
    }
  }

  const triggerSync = useCallback(async (isManual = false) => {
    if (syncInFlightRef.current) {
      if (isManual) {
        showToast('A sync is already in progress. The latest changes will be pushed when it finishes.')
      }
      return
    }

    const currentSync = syncSettingsRef.current
    if (!currentSync.enabled || currentSync.provider === 'none') {
      if (isManual) {
        showToast('Enable cloud sync in Settings to sync your vault.')
      }
      return
    }

    // Cloud sync is part of Plus. Background syncs pause quietly; a tap explains.
    if (!planRef.current.isPlus()) {
      if (isManual) {
        planRef.current.showExplainer('sync')
      }
      return
    }

    syncInFlightRef.current = true
    setSyncBusy(true)
    setSyncSettings((prev) => ({
      ...prev,
      lastSyncStatus: 'syncing',
      lastSyncMessage: 'Pulling the latest vault changes…',
    }))

    let mainFailed = false
    let mainTokenUpdates: Partial<SyncSettings> | undefined

    try {
      const runSyncPipeline = (
        syncState: AnchorState,
        syncProfile: UserProfile,
        syncPreferences: WorkspacePreferences,
      ) => executeWorkspaceSync(
        syncState,
        syncProfile,
        currentSync,
        syncPreferences,
        {
          onPhase: (phase) => {
            setSyncSettings((prev) => ({
              ...prev,
              lastSyncStatus: 'syncing',
              lastSyncMessage: describeSyncPhase(phase),
            }))
          },
        },
      )

      let syncState = stateRef.current
      let syncProfile = profileRef.current
      let syncPreferences = buildWorkspacePreferences(
        aiSettingsRef.current,
        themeRef.current,
        sidebarCollapsedRef.current,
        notificationSettingsRef.current,
        workspacePreferencesUpdatedAtRef.current,
      )
      let result = await runSyncPipeline(syncState, syncProfile, syncPreferences)

      // If the person edits the workspace while the network is busy, pull once
      // more and include those edits instead of replacing them with the first
      // snapshot. Two passes also keep a fast local edit from being stranded.
      for (let pass = 0; pass < 2 && result.success; pass += 1) {
        const latestState = stateRef.current
        const latestProfile = profileRef.current
        const latestPreferencesUpdatedAt = workspacePreferencesUpdatedAtRef.current
        const localChangesArrived =
          latestState !== syncState ||
          latestProfile !== syncProfile ||
          latestPreferencesUpdatedAt !== syncPreferences.updatedAt

        if (!localChangesArrived) {
          break
        }

        syncState = latestState
        syncProfile = latestProfile
        syncPreferences = buildWorkspacePreferences(
          aiSettingsRef.current,
          themeRef.current,
          sidebarCollapsedRef.current,
          notificationSettingsRef.current,
          latestPreferencesUpdatedAt,
        )
        result = await runSyncPipeline(syncState, syncProfile, syncPreferences)
      }

      mainTokenUpdates = result.updatedSyncSettings

      // Keep a successfully pulled/merged snapshot locally even if the push
      // fails. The next sync can then retry the upload without losing context.
      if (result.mergedState) {
        setState(result.mergedState)
        if (result.mergedProfile && result.mergedProfile.name.trim()) {
          setProfile(result.mergedProfile)
        }
        if (result.mergedPreferences) {
          applyWorkspacePreferences(result.mergedPreferences)
        }
      }

      if (result.success && result.mergedState) {
        setSyncSettings((prev) => ({
          ...prev,
          ...result.updatedSyncSettings,
          lastSyncedAt: result.timestamp,
          lastSyncStatus: 'success',
          lastSyncMessage: result.message,
        }))
        showToast(result.message)
      } else {
        setSyncSettings((prev) => ({
          ...prev,
          ...result.updatedSyncSettings,
          lastSyncStatus: 'error',
          lastSyncMessage: result.message,
        }))
        mainFailed = true
        if (isManual) {
          showToast(`Sync failed: ${result.message}`)
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sync failed.'
      mainFailed = true
      setSyncSettings((prev) => ({
        ...prev,
        lastSyncStatus: 'error',
        lastSyncMessage: msg,
      }))
      if (isManual) {
        showToast(`Sync error: ${msg}`)
      }
    } finally {
      // The Vibe file always syncs after the main vault, in either mode. A
      // failure on either side never blocks the other or wipes local data.
      await syncVibeFile(currentSync, mainTokenUpdates, mainFailed, isManual)
      syncInFlightRef.current = false
      setSyncBusy(false)
    }
  }, [])

  // Auto-sync on startup
  useEffect(() => {
    if (profile.name.trim() && syncSettings.enabled && syncSettings.autoSyncOnStartup && syncSettings.provider !== 'none') {
      const timer = setTimeout(() => {
        void triggerSync(false)
      }, 1200)
      return () => clearTimeout(timer)
    }
  }, [profile.name, syncSettings.enabled, syncSettings.autoSyncOnStartup, syncSettings.provider, triggerSync])

  // Periodic background auto-sync
  useEffect(() => {
    if (
      !syncSettings.enabled ||
      syncSettings.provider === 'none' ||
      !syncSettings.autoSyncIntervalMinutes ||
      syncSettings.autoSyncIntervalMinutes <= 0
    ) {
      return
    }

    const intervalMs = syncSettings.autoSyncIntervalMinutes * 60 * 1000
    const interval = setInterval(() => {
      void triggerSync(false)
    }, intervalMs)

    return () => clearInterval(interval)
  }, [syncSettings.enabled, syncSettings.provider, syncSettings.autoSyncIntervalMinutes, triggerSync])

  useEffect(() => {
    let cancelled = false

    void checkAppUpdate().then((info) => {
      if (cancelled) return

      setUpdateInfo(info)
      if (info.isAvailable) {
        setIsUpdateModalOpen(true)
      }
    })

    return () => {
      cancelled = true
    }
  }, [])

  // Finish the browser PKCE flow after Dropbox returns to /dropbox/callback.
  // Tokens stay in this device's local storage; no Anchor server sees them.
  useEffect(() => {
    const cleanDropboxCallbackUrl = () => {
      if (
        window.history.replaceState &&
        window.location.pathname.replace(/\/$/, '') === '/dropbox/callback'
      ) {
        window.history.replaceState(null, document.title, '/')
      }
    }

    const applyDropboxToken = async (
      token: string,
      tokenDetails: { refreshToken?: string; expiresAt?: number; accountId?: string } = {},
    ) => {
      const vaultName = syncSettingsRef.current.vaultName || DEFAULT_VAULT_NAME
      const authorizedSettings = normalizeSyncSettings({
        ...syncSettingsRef.current,
        enabled: false,
        provider: 'dropbox',
        dropboxAppKey: syncSettingsRef.current.dropboxAppKey || DEFAULT_DROPBOX_APP_KEY,
        dropboxAccessToken: token,
        dropboxRefreshToken: tokenDetails.refreshToken || syncSettingsRef.current.dropboxRefreshToken,
        dropboxTokenExpiresAt: tokenDetails.expiresAt,
        dropboxAccountId: tokenDetails.accountId || syncSettingsRef.current.dropboxAccountId,
        lastSyncStatus: 'syncing',
        lastSyncMessage: 'Dropbox authorization received. Setting up your Anchor vault…',
      })

      // Persist the authorization before folder setup so a missing Dropbox
      // permission cannot strand the user without a revoke control.
      setSyncSettings(authorizedSettings)
      writeSyncSettings(authorizedSettings)
      const restoringBeforeSetup = !profileRef.current.name.trim()
      if (!restoringBeforeSetup) {
        window.history.replaceState(null, document.title, appRoutePath({ view: 'settings' }))
        setActiveAnchorId(undefined)
        setActiveView('settings')
        setActiveProjectId(undefined)
        setListFilter('all')
        setQuery('')
        setSearchPaletteOpen(false)
        setNotificationsOpen(false)
        setMobileMenuOpen(false)
      }

      syncInFlightRef.current = true
      setSyncBusy(true)

      try {
        const connectionMessage = await testDropboxConnection(token, vaultName)
        const connectedSettings = normalizeSyncSettings({
          ...authorizedSettings,
          enabled: true,
          lastSyncStatus: 'syncing',
          lastSyncMessage: `${connectionMessage} Loading your saved Anchor workspace…`,
        })
        const restoreState = restoringBeforeSetup
          ? { anchors: [], projects: [], decisions: [], notes: [], journals: [] }
          : stateRef.current
        const result = await executeWorkspaceSync(
          restoreState,
          profileRef.current,
          connectedSettings,
          buildWorkspacePreferences(
            aiSettingsRef.current,
            themeRef.current,
            sidebarCollapsedRef.current,
            notificationSettingsRef.current,
            workspacePreferencesUpdatedAtRef.current,
          ),
          {
            onPhase: (phase) => {
              setSyncSettings((previous) => ({
                ...previous,
                lastSyncStatus: 'syncing',
                lastSyncMessage: describeSyncPhase(phase),
              }))
            },
          },
        )

        // Apply the pull/merge locally before checking the push result. If the
        // network write fails, the restored workspace is still available and a
        // later sync can retry the upload.
        if (result.mergedState) {
          setState(result.mergedState)
          if (result.mergedProfile && result.mergedProfile.name.trim()) {
            setProfile(result.mergedProfile)
          }
          if (result.mergedPreferences) {
            applyWorkspacePreferences(result.mergedPreferences)
          }
        }

        if (!result.success || !result.mergedState) {
          throw new Error(result.message)
        }
        setSyncSettings((previous) => ({
          ...previous,
          ...result.updatedSyncSettings,
          enabled: true,
          lastSyncedAt: result.timestamp,
          lastSyncStatus: 'success',
          lastSyncMessage: result.message,
        }))
        if (restoringBeforeSetup && result.mergedProfile?.name.trim()) {
          setActiveView('home')
        }
        // Bring the Vibe Lists along too, so a restored device has both modes.
        await syncVibeFile(connectedSettings, result.updatedSyncSettings, false, false)
        showToast(result.message)
      } catch (setupError) {
        const setupMessage = setupError instanceof Error ? setupError.message : 'Dropbox vault setup failed.'
        const connectionMessage = `Dropbox authorized, but vault setup is incomplete: ${setupMessage}`
        setSyncSettings(normalizeSyncSettings({
          ...authorizedSettings,
          enabled: false,
          lastSyncStatus: 'error',
          lastSyncMessage: connectionMessage,
        }))
        showToast(connectionMessage)
      } finally {
        syncInFlightRef.current = false
        setSyncBusy(false)
      }

      if (window.opener) {
        try {
          window.opener.postMessage({
            type: 'ANCHOR_DROPBOX_AUTH',
            token,
            refreshToken: tokenDetails.refreshToken,
            expiresAt: tokenDetails.expiresAt,
            accountId: tokenDetails.accountId,
          }, window.location.origin)
        } catch {
          // ignore cross-window notification failures
        }
      }
      cleanDropboxCallbackUrl()
    }

    const handleDropboxCallbackUrl = (callbackUrl?: string) => {
      if (dropboxCallbackHandledRef.current) return
      dropboxCallbackHandledRef.current = true
      void completeDropboxOAuth(callbackUrl)
        .then((result) => {
          if (!result) return
          return applyDropboxToken(result.accessToken, result)
        })
        .catch((err) => {
          const message = err instanceof Error ? err.message : 'authorization failed.'
          dropboxCallbackHandledRef.current = false
          setSyncSettings((previous) => ({
            ...previous,
            lastSyncStatus: 'error',
            lastSyncMessage: `Dropbox authorization failed: ${message}`,
          }))
          showToast(`Dropbox connection error: ${message}`)
        })
        .finally(cleanDropboxCallbackUrl)
    }

    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return
      if (event.data?.type !== 'ANCHOR_DROPBOX_AUTH' || typeof event.data.token !== 'string') return
      void applyDropboxToken(event.data.token, {
        refreshToken: typeof event.data.refreshToken === 'string' ? event.data.refreshToken : undefined,
        expiresAt: typeof event.data.expiresAt === 'number' ? event.data.expiresAt : undefined,
        accountId: typeof event.data.accountId === 'string' ? event.data.accountId : undefined,
      }).catch((err) => showToast(`Dropbox connection error: ${err instanceof Error ? err.message : 'authorization failed.'}`))
    }

    window.addEventListener('message', handleMessage)

    let deepLinkUnlisten: (() => void) | undefined
    let deepLinkSetupCancelled = false
    const setupDropboxDeepLink = async () => {
      if (!isNativeApp()) return

      try {
        const { getCurrent, onOpenUrl } = await import('@tauri-apps/plugin-deep-link')
        const handleUrls = (urls: string[]) => {
          if (urls.some((url) => isSnapshotCaptureUrl(url))) setCaptureOnly(true)
          const callbackUrl = urls.find((url) => isDropboxNativeCallbackUrl(url))
          if (callbackUrl) handleDropboxCallbackUrl(callbackUrl)
        }

        deepLinkUnlisten = await onOpenUrl(handleUrls)
        if (deepLinkSetupCancelled) {
          deepLinkUnlisten()
          return
        }

        const currentUrls = await getCurrent()
        handleUrls(currentUrls ?? [])
      } catch {
        // Deep-link support is only needed by native OAuth. Web OAuth and the
        // normal callback URL continue to work if the optional bridge is absent.
      }
    }
    void setupDropboxDeepLink()

    const callbackPath = window.location.pathname.replace(/\/$/, '')
    const callbackState = new URLSearchParams(window.location.search).get('state')
    if (callbackPath === '/dropbox/callback' && isNativeDropboxOAuthState(callbackState)) {
      // The HTTPS callback is registered with Dropbox. Bounce native sessions
      // back to the installed app so its local PKCE verifier remains private.
      window.location.replace(getDropboxNativeCallbackUrl(window.location.href))
    } else if (callbackPath === '/dropbox/callback') {
      handleDropboxCallbackUrl()
    }
    // A bare access_token in the URL is never accepted: without the PKCE state
    // check, a crafted link could connect someone else's Dropbox and upload
    // this workspace to it.

    return () => {
      deepLinkSetupCancelled = true
      deepLinkUnlisten?.()
      window.removeEventListener('message', handleMessage)
    }
  }, [])

  const anchorPhilosophyThought = (thought: PhilosophyThought) => {
    const timestamp = new Date().toISOString()
    const newAnchor: Anchor = {
      id: createId('anchor'),
      serialNumber: nextSerialNumber(state.anchors),
      title: `${thought.author}: ${thought.quote.slice(0, 55)}${thought.quote.length > 55 ? '…' : ''}`,
      body: `"${thought.quote}"\n\nTakeaway: ${thought.takeaway || thought.school}`,
      scope: 'global',
      tag: thought.school.replace(/[^a-zA-Z0-9]/g, ''),
      color: 'plum',
      pinned: false,
      createdAt: timestamp,
      updatedAt: timestamp,
      evidence: thought.source
        ? { label: thought.source, url: `https://en.wikipedia.org/wiki/${encodeURIComponent(thought.author)}` }
        : undefined,
    }

    setState((currentState) => ({
      ...currentState,
      anchors: [newAnchor, ...currentState.anchors],
    }))
    showToast(`Anchored "${thought.author}" to your workspace.`)
  }

  const manualCheckUpdate = async () => {
    setIsCheckingUpdate(true)
    try {
      const info = await checkAppUpdate()
      setUpdateInfo(info)
      if (info.isAvailable) {
        setIsUpdateModalOpen(true)
      } else {
        showToast('You are using the latest version of Anchor.')
      }
    } finally {
      setIsCheckingUpdate(false)
    }
  }

  const lastStateWriteRef = useRef<'saved' | 'quota' | 'failed'>('saved')

  useEffect(() => {
    const result = writeAnchorState(state)
    // Tell the user once when saving starts failing, not on every keystroke after.
    if (result !== 'saved' && lastStateWriteRef.current === 'saved') {
      setToast(result === 'quota'
        ? 'Storage is full, so your latest changes are not saved. Download a backup in Settings → Data and remove large attachments.'
        : 'Anchor could not save your latest changes on this device. Download a backup in Settings → Data.')
    }
    lastStateWriteRef.current = result
  }, [state])

  // Another tab saved the workspace: fold its changes in instead of overwriting them at our next save.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.storageArea !== window.localStorage) return
      if (event.key === null || (event.key === ANCHOR_STATE_STORAGE_KEY && event.newValue === null)) {
        // The other tab erased the workspace (Settings → Data → reset): follow it rather than write ours back.
        window.location.reload()
        return
      }
      if (event.key !== ANCHOR_STATE_STORAGE_KEY) return
      setState((current) => mergeExternalAnchorState(current, event.newValue) ?? current)
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  useEffect(() => {
    writeUserProfile(profile)
  }, [profile])

  useEffect(() => {
    writeSecuritySettings(security)
  }, [security])

  useEffect(() => {
    writeAISettings(aiSettings)
  }, [aiSettings])

  useEffect(() => {
    try {
      window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(sidebarCollapsed))
    } catch {
      // Persistence is optional when storage is unavailable.
    }
  }, [sidebarCollapsed])

  useEffect(() => {
    try {
      window.localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(readNotificationIds))
    } catch {
      // Persistence is optional when storage is unavailable.
    }
  }, [readNotificationIds])

  // Layout effect: the theme class must be on before the first paint of the new colours.
  useLayoutEffect(() => {
    // Switch colours in one frame: no per-element colour transitions while the theme changes.
    const root = document.documentElement
    root.classList.add('theme-switching')
    let settle = window.requestAnimationFrame(() => {
      settle = window.requestAnimationFrame(() => root.classList.remove('theme-switching'))
    })
    document.documentElement.dataset.theme = shownTheme
    document.documentElement.style.colorScheme = shownTheme === 'light' ? 'light' : 'dark'
    document.body.dataset.theme = shownTheme
    // The browser and phone status bar take the page's own canvas token.
    const themeColor = getComputedStyle(document.documentElement).getPropertyValue('--canvas').trim()
    document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => meta.setAttribute('content', themeColor))

    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme)
    } catch {
      // Persistence is optional when storage is unavailable.
    }

    return () => {
      window.cancelAnimationFrame(settle)
      root.classList.remove('theme-switching')
    }
  }, [theme, shownTheme])

  useEffect(() => {
    if (!toast) {
      return
    }

    // Longer messages (a storage warning) stay long enough to read.
    const timeout = window.setTimeout(() => {
      setToast(undefined)
      setToastUndo(undefined)
    }, Math.max(toastUndo ? 6000 : 3200, toast.length * 60))

    return () => window.clearTimeout(timeout)
  }, [toast, toastUndo])

  useEffect(() => {
    type SwipeGesture = {
      startX: number
      startY: number
      committed: boolean
    }

    let gesture: SwipeGesture | undefined
    const isMobileLayout = () => window.matchMedia?.('(max-width: 700px)').matches ?? window.innerWidth <= 700
    const commitDistance = 24
    const triggerDistance = 56

    const handleTouchStart = (event: TouchEvent) => {
      if (!isMobileLayout() || event.touches.length !== 1) {
        gesture = undefined
        return
      }

      // A rightward flick anywhere opens the drawer on touch layouts. Vertical
      // movement is cancelled below so normal page scrolling remains intact.
      const touch = event.touches[0]
      gesture = {
        startX: touch.clientX,
        startY: touch.clientY,
        committed: false,
      }
    }

    const handleTouchMove = (event: TouchEvent) => {
      if (!gesture || event.touches.length !== 1) {
        return
      }

      const touch = event.touches[0]
      const deltaX = touch.clientX - gesture.startX
      const deltaY = touch.clientY - gesture.startY

      if (!gesture.committed) {
        if (Math.abs(deltaX) < 12 && Math.abs(deltaY) < 12) {
          return
        }

        if (Math.abs(deltaY) > Math.abs(deltaX) * 1.15) {
          gesture = undefined
          return
        }

        const opening = !mobileMenuOpen && deltaX > 0
        const closing = mobileMenuOpen && deltaX < 0
        if (!opening && !closing) {
          gesture = undefined
          return
        }

        if (Math.abs(deltaX) < commitDistance) {
          return
        }

        gesture.committed = true
      }

      event.preventDefault()
    }

    const finishGesture = (event: TouchEvent) => {
      if (!gesture) {
        return
      }

      const touch = event.changedTouches[0]
      const deltaX = touch ? touch.clientX - gesture.startX : 0
      if (gesture.committed && Math.abs(deltaX) >= triggerDistance) {
        if (!mobileMenuOpen && deltaX > 0) {
          setMobileMenuOpen(true)
        } else if (mobileMenuOpen && deltaX < 0) {
          setMobileMenuOpen(false)
        }
      }

      gesture = undefined
    }

    window.addEventListener('touchstart', handleTouchStart, { passive: true })
    window.addEventListener('touchmove', handleTouchMove, { passive: false })
    window.addEventListener('touchend', finishGesture, { passive: true })
    window.addEventListener('touchcancel', finishGesture, { passive: true })

    return () => {
      window.removeEventListener('touchstart', handleTouchStart)
      window.removeEventListener('touchmove', handleTouchMove)
      window.removeEventListener('touchend', finishGesture)
      window.removeEventListener('touchcancel', finishGesture)
    }
  }, [mobileMenuOpen])

  useEffect(() => {
    if (!mobileMenuOpen || window.innerWidth > 700) {
      return
    }

    const previousOverflow = document.body.style.overflow
    const handleResize = () => {
      if (window.innerWidth > 700) {
        setMobileMenuOpen(false)
      }
    }

    // The drawer takes focus, keeps Tab inside it, and gives focus back to the menu button.
    const drawer = sidebarRef.current
    const menuButton = mobileMenuButtonRef.current
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : menuButton
    window.requestAnimationFrame(() => drawer?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR)?.focus())
    const handleDrawerKey = (event: KeyboardEvent) => { trapTab(event, drawer) }

    document.body.style.overflow = 'hidden'
    window.addEventListener('resize', handleResize)
    window.addEventListener('keydown', handleDrawerKey)

    return () => {
      window.removeEventListener('resize', handleResize)
      window.removeEventListener('keydown', handleDrawerKey)
      document.body.style.overflow = previousOverflow
      const target = opener?.isConnected && !drawer?.contains(opener) ? opener : menuButton
      window.setTimeout(() => {
        // Only move focus back if it was inside the drawer (a nav click has moved on to the page).
        if (!document.activeElement || document.activeElement === document.body || drawer?.contains(document.activeElement)) target?.focus()
      }, 0)
    }
  }, [mobileMenuOpen])

  useEffect(() => {
    if (!searchPaletteOpen && !notificationsOpen) {
      return
    }

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node

      if (searchPaletteOpen && !searchWrapRef.current?.contains(target)) {
        setSearchPaletteOpen(false)
      }

      if (notificationsOpen && !notificationWrapRef.current?.contains(target)) {
        setNotificationsOpen(false)
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)

    return () => document.removeEventListener('pointerdown', handlePointerDown)
  }, [notificationsOpen, searchPaletteOpen])

  const pinnedAnchors = useMemo(
    () => state.anchors.filter((anchor) => anchor.pinned),
    [state.anchors],
  )
  const currentDayLabel = new Date(relativeTimeNow).toDateString()
  const pendingPinnedAnchors = useMemo(
    () => pinnedAnchors.filter((anchor) => !anchor.lastSeenAt || new Date(anchor.lastSeenAt).toDateString() !== currentDayLabel),
    [currentDayLabel, pinnedAnchors],
  )
  const spotlight = pendingPinnedAnchors.find((anchor) => anchor.id === spotlightAnchorId) ?? pendingPinnedAnchors[0]
  const spotlightPosition = Math.max(pendingPinnedAnchors.findIndex((anchor) => anchor.id === spotlight?.id), 0)
  const activeProject = getProject(state.projects, activeProjectId)
  const activeAnchor = state.anchors.find((anchor) => anchor.id === activeAnchorId)
  const notifications = useMemo(
    () => buildNotifications(state.anchors, state.projects, readNotificationIds),
    [readNotificationIds, state.anchors, state.projects],
  )
  const unreadNotifications = notifications.filter((notification) => !notification.isRead)

  useEffect(() => {
    const context = appMode === 'vibe'
      ? 'Lists'
      : appMode === 'snapshot'
        ? 'Snapshots'
        : activeAnchor
          ? `${anchorReference(activeAnchor, state.projects)} · ${activeAnchor.title}`
          : activeProject
            ? activeProject.name
            : viewLabel(activeView)
    document.title = `${context} — Anchor`
  }, [appMode, activeAnchor, activeProject, activeView, state.projects])

  useEffect(() => {
    const content = buildReminderNotificationContent(state.anchors, notificationSettings)
    const isAndroidNative = isNativeApp() && getAppPlatform() === 'android'

    // Scheduled reminders are part of Plus; without it nothing is scheduled (settings are kept).
    if (isAndroidNative) {
      void scheduleNativeReminderNotifications(plusActive ? notificationSettings : { ...notificationSettings, enabled: false }, content)
      return undefined
    }

    if (!plusActive || !content || !notificationsHaveReminder(notificationSettings)) {
      return undefined
    }

    let cancelled = false
    let timer: number | undefined
    const scheduleNextReminder = () => {
      if (cancelled) return

      const nextReminder = getNextReminderDate(notificationSettings)
      if (!nextReminder) return

      const delay = Math.max(nextReminder.getTime() - Date.now(), 1_000)
      timer = window.setTimeout(async () => {
        if (cancelled) return
        await sendAppNotification(content)
        scheduleNextReminder()
      }, delay)
    }

    scheduleNextReminder()
    return () => {
      cancelled = true
      if (timer !== undefined) window.clearTimeout(timer)
    }
  }, [notificationSettings, state.anchors, plusActive])

  useEffect(() => {
    if (pendingPinnedAnchors.length < 2) {
      return
    }

    const rotationTimer = window.setInterval(() => {
      setSpotlightAnchorId((currentId) => {
        const nextAnchorId = pickRandomAnchorId(pendingPinnedAnchors, currentId)

        if (nextAnchorId) {
          writeSpotlightId(nextAnchorId)
        }

        return nextAnchorId
      })
    }, 90_000)

    return () => window.clearInterval(rotationTimer)
  }, [pendingPinnedAnchors])

  const scrollToTop = () => {
    window.requestAnimationFrame(() => window.scrollTo({ top: 0, left: 0, behavior: 'auto' }))
  }

  // Onboarding is scrolled to reach its button; the new space starts at the top once it renders.
  const hasProfile = Boolean(profile.name.trim())
  const hadProfileRef = useRef(hasProfile)
  useLayoutEffect(() => {
    if (hasProfile && !hadProfileRef.current) window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
    hadProfileRef.current = hasProfile
  }, [hasProfile])

  const applyRoute = (route: AppRoute) => {
    scrollToTop()
    setActiveAnchorId(route.anchorId)
    setActiveView(route.view)
    setActiveProjectId(route.projectId)
    setListFilter(route.filter ?? (route.view === 'global' ? 'global' : 'all'))
    setQuery('')
    setSearchPaletteOpen(false)
    setNotificationsOpen(false)
    setMobileMenuOpen(false)
    setIsComposerOpen(false)
    setIsProjectComposerOpen(false)
    setEditingAnchor(undefined)
    setEditingProject(undefined)
    setAIReflectionAnchor(undefined)
  }

  useEffect(() => {
    const handlePopState = () => applyRoute(readAppRoute())
    window.addEventListener('popstate', handlePopState)

    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  useEffect(() => {
    if (profile.name.trim() && window.location.pathname === '/') {
      window.history.replaceState(null, document.title, appRoutePath({ view: 'home' }))
    }
  }, [profile.name])

  const commitRoute = (route: AppRoute, replace = false) => {
    const nextPath = appRoutePath(route)

    if (window.location.pathname !== nextPath) {
      if (replace) {
        window.history.replaceState(null, document.title, nextPath)
      } else {
        window.history.pushState(null, document.title, nextPath)
      }
    }

    applyRoute(route)
  }

  const navigate = (view: View, projectId?: string, replace = false, filter?: AnchorFilter) => {
    commitRoute({ view, projectId, filter }, replace)
  }

  const changeListFilter = (filter: AnchorFilter) => {
    if (filter === 'global') {
      navigate('global')
      return
    }

    navigate('all', undefined, false, filter === 'projects' ? 'projects' : undefined)
  }

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (appModeRef.current !== 'full') {
        return
      }

      // Ctrl/Cmd+B shows or hides the sidebar (the drawer on phones).
      if ((event.metaKey || event.ctrlKey) && !event.shiftKey && !event.altKey && event.key.toLowerCase() === 'b') {
        event.preventDefault()
        if (window.matchMedia?.('(max-width: 700px)').matches) setMobileMenuOpen((open) => !open)
        else changeSidebarCollapsed((collapsed) => !collapsed)
        return
      }

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        navigate('all')
        setNotificationsOpen(false)
        setSearchPaletteOpen(true)
        window.requestAnimationFrame(() => topSearchRef.current?.focus())
      }

      if (event.key === 'Escape') {
        setSearchPaletteOpen(false)
        setNotificationsOpen(false)
        setMobileMenuOpen(false)
        const currentRoute = readAppRoute()
        if (currentRoute.anchorId) {
          const parentRoute: AppRoute = { ...currentRoute, anchorId: undefined }
          window.history.replaceState(null, document.title, appRoutePath(parentRoute))
          applyRoute(parentRoute)
        }
        setIsComposerOpen(false)
        setIsProjectComposerOpen(false)
        setEditingAnchor(undefined)
        setEditingProject(undefined)
        setIsUpdateModalOpen(false)
      }
    }

    window.addEventListener('keydown', handleKeyDown)

    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  const openAnchorComposer = (projectId?: string) => {
    if (activeAnchorId) {
      closeAnchorDetail()
    }
    setActiveAnchorId(undefined)
    setActiveProjectId(projectId)
    setIsComposerOpen(true)
    setSearchPaletteOpen(false)
    setNotificationsOpen(false)
    setMobileMenuOpen(false)
  }

  const refreshModels = async (settingsToLoad: AISettings = aiSettings) => {
    setModelsLoading(true)
    setModelsError(undefined)

    try {
      const models = await discoverModels(settingsToLoad)
      setAvailableModels(models)

      if (models.length > 0 && !settingsToLoad.model) {
        touchWorkspacePreferences()
        setAISettings((currentSettings) =>
          currentSettings.providerId === settingsToLoad.providerId
            ? { ...currentSettings, model: models[0].id }
            : currentSettings,
        )
      }

      showToast(`${models.length} live model${models.length === 1 ? '' : 's'} found.`)
    } catch (error) {
      setAvailableModels([])
      setModelsError(error instanceof Error ? error.message : 'The provider could not be reached.')
    } finally {
      setModelsLoading(false)
    }
  }

  const updateAISettings = (changes: Partial<AISettings>) => {
    if (changes.providerId && changes.providerId !== aiSettings.providerId) {
      setAvailableModels([])
      setModelsError(undefined)
    }

    touchWorkspacePreferences()
    setAISettings((currentSettings) => ({ ...currentSettings, ...changes }))
  }

  const updateNotificationSettings = (changes: Partial<NotificationSettings>) => {
    touchWorkspacePreferences()
    setNotificationSettings((currentSettings) => normalizeNotificationSettings({ ...currentSettings, ...changes }))
  }

  const enableNotifications = async () => {
    if (!planRef.current.isPlus()) {
      planRef.current.showExplainer('reminders')
      return
    }
    const granted = await requestNotificationPermission()
    if (!granted) {
      showToast('Notifications are unavailable or blocked in this browser or device settings.')
      return
    }

    touchWorkspacePreferences()
    setNotificationSettings((currentSettings) => ({ ...currentSettings, enabled: true }))
    await sendAppNotification({
      title: 'Anchor notifications are on',
      body: 'You will hear from Anchor according to the choices you made in Settings.',
    })
    showToast('Anchor notifications are enabled.')
  }

  const saveAISettings = () => {
    writeAISettings(aiSettings)
    showToast('Your AI connection is saved. It syncs to your other devices when cloud sync is enabled.')
    void refreshModels(aiSettings)
  }

  const saveDecision = (decision: Decision) => {
    setState((currentState) => {
      const existingDecision = currentState.decisions.find((savedDecision) => savedDecision.id === decision.id)
      const savedDecision: Decision = {
        ...decision,
        serialNumber: decision.serialNumber ?? existingDecision?.serialNumber ?? nextSerialNumber(currentState.decisions),
      }

      return {
        ...currentState,
        decisions: [
          savedDecision,
          ...currentState.decisions.filter((item) => item.id !== decision.id),
        ],
      }
    })
  }

  const saveNote = (note: Note) => {
    setState((currentState) => {
      const existingNote = currentState.notes.find((savedNote) => savedNote.id === note.id)
      const savedNote: Note = {
        ...note,
        serialNumber: note.serialNumber ?? existingNote?.serialNumber ?? nextSerialNumber(currentState.notes),
      }

      return {
        ...currentState,
        notes: [savedNote, ...currentState.notes.filter((item) => item.id !== note.id)],
      }
    })
    showToast('Note saved.')
  }

  const deleteNote = (noteId: string) => {
    const removed = state.notes.find((note) => note.id === noteId)
    setState((currentState) => ({
      ...currentState,
      notes: currentState.notes.filter((note) => note.id !== noteId),
      deleted: recordDeletions(currentState.deleted, [noteId]),
    }))
    showToast('Note deleted.', removed ? () => {
      setState((currentState) => ({
        ...currentState,
        // A fresh updatedAt lets the restored note win over its deletion record in sync.
        notes: [{ ...removed, updatedAt: new Date().toISOString() }, ...currentState.notes.filter((note) => note.id !== noteId)],
        deleted: withoutDeletionRecord(currentState.deleted, noteId),
      }))
      showToast('Note restored.')
    } : undefined)
  }

  const saveJournalEntry = (entry: JournalEntry) => {
    setState((currentState) => {
      const existing = currentState.journals.find((item) => item.id === entry.id)
      return {
        ...currentState,
        journals: [
          { ...entry, serialNumber: entry.serialNumber ?? existing?.serialNumber ?? nextSerialNumber(currentState.journals) },
          ...currentState.journals.filter((item) => item.id !== entry.id),
        ],
      }
    })
    showToast('Journal entry saved.')
  }

  const deleteJournalEntry = (entryId: string) => {
    const entry = state.journals.find((item) => item.id === entryId)
    if (entry) removeLocalAnchorAttachments(entry.attachments)
    setState((currentState) => ({
      ...currentState,
      journals: currentState.journals.filter((item) => item.id !== entryId),
      deleted: recordDeletions(currentState.deleted, [entryId]),
    }))
    showToast('Journal entry removed.')
  }

  const togglePinned = (anchorId: string) => {
    const timestamp = new Date().toISOString()
    setState((currentState) => ({
      ...currentState,
      anchors: currentState.anchors.map((anchor) => {
        if (anchor.id !== anchorId) return anchor

        const pinned = !anchor.pinned
        return {
          ...anchor,
          pinned,
          updatedAt: timestamp,
          ...(pinned ? { lastSeenAt: undefined } : {}),
        }
      }),
    }))
  }

  const markAsRemembered = (anchorId: string) => {
    const nextAnchorId = pickRandomAnchorId(
      pendingPinnedAnchors.filter((anchor) => anchor.id !== anchorId),
    )

    setState((currentState) => ({
      ...currentState,
      anchors: currentState.anchors.map((anchor) =>
        anchor.id === anchorId ? { ...anchor, lastSeenAt: new Date().toISOString() } : anchor,
      ),
    }))
    setSpotlightAnchorId(nextAnchorId)
    if (nextAnchorId) {
      writeSpotlightId(nextAnchorId)
    }
    setReadNotificationIds((currentIds) => {
      const notificationId = `anchor-reminder:${anchorId}`

      return currentIds.includes(notificationId) ? currentIds : [...currentIds, notificationId]
    })
    showToast(nextAnchorId ? 'Remembered for today. Here is another anchor.' : 'You have reached the end of today’s anchors.')
  }

  const addAnchor = (formData: AnchorFormData) => {
    const timestamp = new Date().toISOString()
    const newAnchor: Anchor = {
      ...formData,
      id: createId('anchor'),
      serialNumber: nextSerialNumber(state.anchors),
      createdAt: timestamp,
      updatedAt: timestamp,
    }

    setState((currentState) => ({
      ...currentState,
      anchors: [newAnchor, ...currentState.anchors],
    }))
    setIsComposerOpen(false)
    setComposerInitialTitle(undefined)
    navigate(formData.scope === 'global' ? 'global' : 'projects', formData.projectId)
    showToast('Your new anchor is close now.')
  }

  const updateAnchor = (updated: Anchor) => {
    const existingAnchor = state.anchors.find((anchor) => anchor.id === updated.id)
    const nextAnchor = existingAnchor && !existingAnchor.pinned && updated.pinned
      ? { ...updated, lastSeenAt: undefined }
      : updated
    const updatedAttachmentIds = new Set(updated.attachments?.map((attachment) => attachment.id) ?? [])
    removeLocalAnchorAttachments(
      existingAnchor?.attachments?.filter((attachment) => !updatedAttachmentIds.has(attachment.id)) ?? [],
    )
    setState((currentState) => ({
      ...currentState,
      anchors: currentState.anchors.map((anchor) =>
        anchor.id === updated.id ? { ...nextAnchor, updatedAt: new Date().toISOString() } : anchor,
      ),
    }))
    setEditingAnchor(undefined)
    showToast('Anchor updated.')
  }

  const applyAnchorAgentChanges = (changes: AnchorAgentChange[]) => {
    if (!changes.length) return

    const timestamp = new Date().toISOString()
    const currentState = stateRef.current
    const nextAnchors = [...currentState.anchors]
    const deletedIds = new Set<string>()
    let appliedCount = 0

    changes.forEach((change) => {
      if (change.action === 'update') {
        const anchorIndex = nextAnchors.findIndex((anchor) => anchor.id === change.anchorId)
        if (anchorIndex < 0) return

        const existingAnchor = nextAnchors[anchorIndex]
        const nextAnchor: Anchor = {
          ...existingAnchor,
          ...change.changes,
          updatedAt: timestamp,
        }
        if (!existingAnchor.pinned && nextAnchor.pinned) {
          nextAnchor.lastSeenAt = undefined
        }
        nextAnchors[anchorIndex] = nextAnchor
        appliedCount += 1
        return
      }

      if (change.action === 'add') {
        nextAnchors.unshift({
          ...change.anchor,
          id: createId('anchor'),
          serialNumber: nextSerialNumber(nextAnchors),
          scope: 'global',
          title: change.anchor.title.trim(),
          body: change.anchor.body.trim(),
          tag: change.anchor.tag.trim() || 'Personal',
          createdAt: timestamp,
          updatedAt: timestamp,
        })
        appliedCount += 1
        return
      }

      const anchorIndex = nextAnchors.findIndex((anchor) => anchor.id === change.anchorId)
      if (anchorIndex < 0) return

      const [deletedAnchor] = nextAnchors.splice(anchorIndex, 1)
      if (deletedAnchor) {
        removeLocalAnchorAttachments(deletedAnchor.attachments ?? [])
        deletedIds.add(deletedAnchor.id)
        appliedCount += 1
      }
    })

    if (!appliedCount) {
      showToast('Those AI changes are no longer available. Refresh the anchor list and try again.')
      return
    }

    const nextState = { ...currentState, anchors: nextAnchors }
    stateRef.current = nextState
    setState(nextState)
    if (spotlightAnchorId && deletedIds.has(spotlightAnchorId)) {
      setSpotlightAnchorId(undefined)
    }
    showToast(`Applied ${appliedCount} AI change${appliedCount === 1 ? '' : 's'} to your anchors.`)
  }

  const deleteAnchor = (anchorId: string) => {
    const deletedAnchor = state.anchors.find((anchor) => anchor.id === anchorId)
    if (deletedAnchor?.attachments) {
      removeLocalAnchorAttachments(deletedAnchor.attachments)
    }
    setState((currentState) => ({
      ...currentState,
      anchors: currentState.anchors.filter((anchor) => anchor.id !== anchorId),
      deleted: recordDeletions(currentState.deleted, [anchorId]),
    }))
    setEditingAnchor(undefined)
    if (activeAnchorId === anchorId) {
      closeAnchorDetail()
    }
    setSpotlightAnchorId((currentId) =>
      currentId === anchorId
        ? pickRandomAnchorId(pendingPinnedAnchors.filter((anchor) => anchor.id !== anchorId))
        : currentId,
    )
    showToast('Anchor removed.')
  }

  const addProject = (formData: ProjectFormData) => {
    const timestamp = new Date().toISOString()
    const newProject: Project = {
      ...formData,
      id: createId('project'),
      serialNumber: nextSerialNumber(state.projects),
      icon: 'spark',
      createdAt: timestamp,
      updatedAt: timestamp,
    }

    setState((currentState) => ({
      ...currentState,
      projects: [...currentState.projects, newProject],
    }))
    setIsProjectComposerOpen(false)
    navigate('projects', newProject.id)
    showToast('Project created. Give it the context it needs.')
  }

  const updateProject = (updated: Project) => {
    const timestamp = new Date().toISOString()
    setState((currentState) => ({
      ...currentState,
      projects: currentState.projects.map((project) =>
        project.id === updated.id
          ? { ...updated, serialNumber: updated.serialNumber ?? project.serialNumber, updatedAt: timestamp }
          : project,
      ),
    }))
    setEditingProject(undefined)
    showToast('Project updated.')
  }

  const deleteProject = (projectId: string, deleteAnchors: boolean) => {
    if (deleteAnchors) {
      removeLocalAnchorAttachments(
        state.anchors.filter((anchor) => anchor.projectId === projectId).flatMap((anchor) => anchor.attachments ?? []),
      )
    }
    setState((currentState) => ({
      ...currentState,
      projects: currentState.projects.filter((project) => project.id !== projectId),
      anchors: deleteAnchors
        ? currentState.anchors.filter((anchor) => anchor.projectId !== projectId)
        : currentState.anchors.map((anchor) =>
          anchor.projectId === projectId
            ? { ...anchor, scope: 'global', projectId: undefined, updatedAt: new Date().toISOString() }
            : anchor,
        ),
      deleted: recordDeletions(currentState.deleted, [
        projectId,
        ...(deleteAnchors
          ? currentState.anchors.filter((anchor) => anchor.projectId === projectId).map((anchor) => anchor.id)
          : []),
      ]),
    }))
    setEditingProject(undefined)
    if (activeProjectId === projectId) {
      navigate('projects', undefined, true)
    }
    showToast(deleteAnchors
      ? 'Project and its anchors were removed.'
      : 'Project removed. Its anchors are now in Global context.')
  }

  const deleteDecision = (decisionId: string) => {
    const removed = state.decisions.find((decision) => decision.id === decisionId)
    setState((currentState) => ({
      ...currentState,
      decisions: currentState.decisions.filter((decision) => decision.id !== decisionId),
      deleted: recordDeletions(currentState.deleted, [decisionId]),
    }))
    showToast('Decision room removed.', removed ? () => {
      setState((currentState) => ({
        ...currentState,
        decisions: [{ ...removed, updatedAt: new Date().toISOString() }, ...currentState.decisions.filter((decision) => decision.id !== decisionId)],
        deleted: withoutDeletionRecord(currentState.deleted, decisionId),
      }))
      showToast('Decision room restored.')
    } : undefined)
  }

  const markNotificationRead = (notificationId: string) => {
    setReadNotificationIds((currentIds) =>
      currentIds.includes(notificationId) ? currentIds : [...currentIds, notificationId],
    )
  }

  const markAllNotificationsRead = () => {
    setReadNotificationIds(notifications.map((notification) => notification.id))
    setNotificationsOpen(false)
    showToast('Your reminders are clear for now.')
  }

  const openAnchorDetail = (anchor: Anchor, parentView?: View, parentProjectId?: string) => {
    const fallbackView: View = anchor.scope === 'project' && anchor.projectId ? 'projects' : 'all'
    const nextView = parentView === 'home' || parentView === 'all' || parentView === 'global' || parentView === 'projects'
      ? parentView
      : fallbackView
    const nextProjectId = nextView === 'projects' ? parentProjectId ?? anchor.projectId : undefined
    const nextFilter = nextView === 'all' && listFilter === 'projects' ? 'projects' : undefined

    commitRoute({ view: nextView, projectId: nextProjectId, anchorId: anchor.id, filter: nextFilter })
  }

  const closeAnchorDetail = () => {
    if (activeView === 'all') {
      navigate('all', undefined, true, listFilter === 'projects' ? 'projects' : undefined)
      return
    }

    navigate(activeView, activeView === 'projects' ? activeProjectId : undefined, true)
  }

  const openNotification = (notification: AppNotification) => {
    markNotificationRead(notification.id)
    setNotificationsOpen(false)
    const anchor = state.anchors.find((item) => item.id === notification.anchorId)

    if (!anchor) {
      return
    }

    openAnchorDetail(
      anchor,
      anchor.scope === 'project' && anchor.projectId ? 'projects' : 'global',
      anchor.projectId,
    )
  }

  // The top search is a combobox: arrow keys move through the options, Enter opens one.
  const searchOptions = searchPaletteOpen ? searchPaletteOptions(state.anchors, state.projects, query) : []
  const activeSearchOption = searchActiveIndex >= 0 ? searchOptions[searchActiveIndex] : undefined

  const handleSearchKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      setSearchPaletteOpen(true)
      if (searchOptions.length === 0) return
      const step = event.key === 'ArrowDown' ? 1 : -1
      setSearchActiveIndex((index) => (index < 0 ? (step > 0 ? 0 : searchOptions.length - 1) : (index + step + searchOptions.length) % searchOptions.length))
    } else if (event.key === 'Enter' && activeSearchOption) {
      event.preventDefault()
      setSearchPaletteOpen(false)
      openSearchResult(activeSearchOption)
    } else if (event.key === 'Escape' && query) {
      // First Escape clears the field; the next one closes the results.
      event.stopPropagation()
      setQuery('')
      setSearchActiveIndex(-1)
    }
  }

  const openSearchResult = (anchor: Anchor) => {
    openAnchorDetail(
      anchor,
      anchor.scope === 'project' && anchor.projectId ? 'projects' : 'global',
      anchor.projectId,
    )
  }

  const openSettings = () => {
    navigate('settings')
  }

  // "I have a key" in the Plus explainer: Full mode shows Settings (Vibe mode handles its own).
  const planKeyRequest = plan.keyRequest
  useEffect(() => {
    if (planKeyRequest > 0 && appMode === 'full') {
      navigate('settings')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [planKeyRequest])

  const openAISettings = () => {
    setIsComposerOpen(false)
    setEditingAnchor(undefined)
    setIsProjectComposerOpen(false)
    setEditingProject(undefined)
    setAIReflectionAnchor(undefined)
    navigate('settings')
  }

  const saveProfile = (nextProfile: UserProfile) => {
    const name = nextProfile.name.trim()

    if (!name) {
      return
    }

    setProfile({ name, updatedAt: new Date().toISOString() })
    showToast(`I’ll call you ${name} from here on.`)
  }

  const switchMode = (nextMode: AppMode) => {
    setSearchPaletteOpen(false)
    setNotificationsOpen(false)
    setMobileMenuOpen(false)
    setAppMode(nextMode)
  }

  const savePin = async (pin: string): Promise<void> => {
    const pinHash = await hashPin(pin)

    setSecurity({ pinHash })
    clearPinAttempts()
    setIsLocked(false)
    showToast('Your device PIN is on. Anchor will ask for it next time.')
  }

  const removePin = () => {
    setSecurity({})
    clearPinAttempts()
    setIsLocked(false)
    showToast('Your device PIN is off.')
  }

  const unlockWithPin = async (pin: string): Promise<boolean> => {
    if (!security.pinHash) {
      setIsLocked(false)
      return true
    }

    const matches = await verifyPin(pin, security.pinHash)

    if (matches) {
      setIsLocked(false)
    }

    return matches
  }

  const resetDevice = async () => {
    // Kept explicit: this cannot be undone.
    const confirmed = await askConfirm({
      eyebrow: 'Reset this device',
      title: 'Reset Anchor on this device?',
      children: <p>This removes your workspace, Lists, Snapshots and their recordings, profile, AI settings, and PIN from this device. It cannot be undone.</p>,
      confirmLabel: 'Reset this device',
      cancelLabel: 'Keep everything',
      tone: 'danger',
    })
    if (!confirmed) {
      return
    }

    Object.keys(window.localStorage)
      .filter((key) => key.startsWith('anchor-'))
      .forEach((key) => window.localStorage.removeItem(key))
    void Promise.allSettled([clearAnchorAttachmentFiles(), clearSnapshotMedia()]).finally(() => window.location.reload())
  }

  const exportWorkspace = () => {
    const file = new Blob([
      serializeWorkspaceExport(
        state,
        profile,
        buildWorkspacePreferences(
          aiSettingsRef.current,
          themeRef.current,
          sidebarCollapsedRef.current,
          notificationSettingsRef.current,
          workspacePreferencesUpdatedAtRef.current,
        ),
      ),
    ], { type: 'application/json' })
    const url = URL.createObjectURL(file)
    const link = document.createElement('a')
    const date = new Date().toISOString().slice(0, 10)

    link.href = url
    link.download = `anchor-workspace-${date}.json`
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 0)
    showToast('Your Anchor workspace is ready to keep safe.')
  }

  const importWorkspace = async (file: File, mode: 'replace' | 'merge'): Promise<string | undefined> => {
    const imported = parseWorkspaceExport(await file.text())
    if (mode === 'replace') {
      const count = (s: AnchorState) =>
        `${s.anchors.length} anchors, ${s.projects.length} projects, ${s.notes.length} notes and ${(s.journals ?? []).length} journal entries`
      const syncNote = syncSettingsRef.current.enabled ? ' With sync on, other devices will match it at their next sync.' : ''
      const confirmed = await askConfirm({
        eyebrow: 'Import backup',
        title: 'Replace this workspace with the backup?',
        children: (
          <>
            <p>This workspace has {count(state)}. The backup has {count(imported.state)}.</p>
            <p>Anchor will first download a copy of your current workspace.{syncNote}</p>
          </>
        ),
        confirmLabel: 'Replace workspace',
        tone: 'danger',
      })
      if (!confirmed) {
        return undefined
      }
      exportWorkspace()
    }
    const nextState = mode === 'merge' ? mergeWorkspaceState(state, imported.state) : replaceWorkspaceState(state, imported.state)
    const importedPreferences = mode === 'merge'
      ? mergeWorkspacePreferences(
        buildWorkspacePreferences(
          aiSettingsRef.current,
          themeRef.current,
          sidebarCollapsedRef.current,
          notificationSettingsRef.current,
          workspacePreferencesUpdatedAtRef.current,
        ),
        imported.preferences,
      )
      : imported.preferences

    const importedProfile = mode === 'merge'
      ? mergeWorkspaceProfile(profile, imported.profile)
      : imported.profile

    setState(nextState)
    applyWorkspacePreferences(importedPreferences)

    if (importedProfile.name) {
      setProfile(importedProfile)
    }

    const summary = `${nextState.anchors.length} anchors, ${nextState.projects.length} projects, ${nextState.decisions.length} decisions, and ${nextState.notes.length} notes`
    const message = mode === 'merge' ? `Merged ${summary} into this workspace.` : `Restored ${summary}.`

    showToast(message)
    return message
  }

  const rootClassName = `${themeClassNames(shownTheme)} ${isNativeApp() && getAppPlatform() === 'android' ? 'native-android' : ''}`

  // Leaving the capture-only screen goes through the PIN like any other way in.
  const leaveSnapshotCapture = () => {
    if (isSnapshotCaptureUrl(window.location.href)) window.history.replaceState(null, document.title, '/')
    setCaptureOnly(false)
    setAppMode('snapshot')
  }

  // Runs only when the person asks for it on one Snapshot, and only while
  // "Allow AI on Snapshots" is on. Only the text is sent, never the recording.
  const draftSnapshotReview = async (snapshot: Snapshot): Promise<SnapshotReviewDraft> => {
    if (!snapshotSettings.allowAI) throw new Error('AI is off for Snapshots. Turn it on in Snapshot settings.')
    if (!isAIReady(aiSettings)) throw new Error('Connect an AI provider in Settings first.')
    const response = await completeAIChat(aiSettings, [
      {
        role: 'system',
        content: 'You help a person look back at a private moment they captured while a feeling was strong. The feeling has faded now. '
          + 'Suggest a calm, kind Review. Reply with JSON only: {"insight": string, "pattern": string, "nextAction": string}. '
          + 'insight: what the moment was really about, in one or two sentences. pattern: what it may point to over time, in one or two sentences, without diagnosing. '
          + 'nextAction: one small concrete step. Speak to the person as "you". Use only what they wrote.',
      },
      { role: 'user', content: buildSnapshotAIPrompt(snapshot) },
    ])
    const object = parseAIObject(response)
    const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '')
    return { insight: text(object.insight), pattern: text(object.pattern), nextAction: text(object.nextAction) }
  }

  const makeAnchorFromSnapshot = (text: string) => {
    setComposerInitialTitle(text.trim())
    switchMode('full')
    setIsComposerOpen(true)
  }

  const writeJournalAboutSnapshot = (snapshot: Snapshot) => {
    setJournalFocusId(createId('journal-draft'))
    setJournalDraft({
      title: `About “${snapshotDisplayTitle(snapshot)}”`,
      content: `Snapshot from ${formatSnapshotMoment(snapshot.capturedAt)}\n\n`,
    })
    switchMode('full')
    navigate('journal')
  }

  if (captureOnly) {
    return (
      <Suspense fallback={<ModeLoading />}>
      <SnapshotCapture
        rootClassName={rootClassName}
        customEmotions={snapshots.customEmotions}
        onStateChange={setSnapshots}
        onOpenSnapshots={leaveSnapshotCapture}
      />
      </Suspense>
    )
  }

  if (isLocked && security.pinHash) {
    return (
      <>
        <PinLockView theme={shownTheme} name={profile.name} onUnlock={unlockWithPin} onReset={() => void resetDevice()} />
        {confirmDialog}
      </>
    )
  }

  if (!profile.name.trim()) {
    return (
      <OnboardingView
        theme={shownTheme}
        onRestoreFromDropbox={restoreFromDropbox}
        restoreStatus={syncSettings.lastSyncStatus}
        restoreMessage={syncSettings.lastSyncMessage}
        onComplete={async (name, keepExamples, mode, pin) => {
          if (pin) {
            await savePin(pin)
          } else {
            setSecurity({})
            setIsLocked(false)
          }

          setProfile({ name, updatedAt: new Date().toISOString() })
          if (!keepExamples) {
            setState({ anchors: [], projects: [], decisions: [], notes: [], journals: [] })
            setSpotlightAnchorId(undefined)
          }
          setAppMode(mode)
        }}
      />
    )
  }

  if (appMode === 'vibe') {
    const syncOn = syncSettings.enabled && syncSettings.provider !== 'none'

    return (
      <Suspense fallback={<ModeLoading />}>
      <VibeMode
        state={vibe}
        onStateChange={setVibe}
        profileName={profile.name}
        rootClassName={`${themeClassNames(shownTheme)} ${isNativeApp() && getAppPlatform() === 'android' ? 'native-android' : ''}`}
        themeChoice={theme}
        onThemeChoose={chooseTheme}
        plusLocked={!plan.plus}
        onSwitchMode={() => switchMode('full')}
        syncEnabled={syncOn}
        syncProvider={syncSettings.provider}
        syncBusy={syncBusy}
        syncStatus={syncSettings.lastSyncStatus}
        syncMessage={syncSettings.lastSyncMessage}
        syncedAtLabel={syncSettings.lastSyncedAt ? formatUpdatedAt(syncSettings.lastSyncedAt, relativeTimeNow) : undefined}
        onSync={() => void triggerSync(true)}
        syncConnected={
          syncSettings.provider === 'webdav'
            ? Boolean(syncSettings.webdavUrl?.trim())
            : Boolean(syncSettings.dropboxAccessToken?.trim() || syncSettings.dropboxRefreshToken?.trim())
        }
        onToggleSync={(enabled) => {
          if (enabled && !plan.plus) {
            plan.showExplainer('sync')
            return
          }
          const nextSettings = normalizeSyncSettings({ ...syncSettingsRef.current, enabled })
          // triggerSync reads the ref, so update it now rather than after render.
          syncSettingsRef.current = nextSettings
          setSyncSettings(nextSettings)
          if (enabled) void triggerSync(true)
        }}
        onConnectDropbox={async () => {
          if (!plan.plus) {
            plan.showExplainer('sync')
            return
          }
          await restoreFromDropbox()
        }}
        onOpenFullSettings={() => {
          switchMode('full')
          openSettings()
        }}
        hasPin={Boolean(security.pinHash)}
        onSaveProfileName={(name) => saveProfile({ name })}
        onSavePin={savePin}
        onRemovePin={removePin}
        onLockNow={() => setIsLocked(true)}
        notice={toast}
      />
      </Suspense>
    )
  }

  if (appMode === 'snapshot') {
    return (
      <Suspense fallback={<ModeLoading />}>
      <SnapshotMode
        state={snapshots}
        onStateChange={setSnapshots}
        settings={snapshotSettings}
        onSettingsChange={setSnapshotSettings}
        profileName={profile.name}
        rootClassName={rootClassName}
        themeChoice={theme}
        onThemeChoose={chooseTheme}
        plusLocked={!plan.plus}
        onSwitchMode={switchMode}
        hasPin={Boolean(security.pinHash)}
        onLockNow={() => setIsLocked(true)}
        onOpenFullSettings={() => {
          switchMode('full')
          openSettings()
        }}
        aiReady={isAIReady(aiSettings)}
        onDraftReview={draftSnapshotReview}
        onMakeAnchor={makeAnchorFromSnapshot}
        onWriteJournal={writeJournalAboutSnapshot}
        notice={toast}
      />
      </Suspense>
    )
  }

  let pageContent: React.ReactNode

  if (activeAnchorId && activeAnchor) {
    const anchorBackLabel = activeProject ? `Back to ${activeProject.name}` : activeView === 'home' ? 'Back to Today' : 'Back to anchors'

    pageContent = (
      <AnchorDetailView
        anchor={activeAnchor}
        projects={state.projects}
        backLabel={anchorBackLabel}
        onBack={closeAnchorDetail}
        onEdit={() => setEditingAnchor(activeAnchor)}
        onTogglePinned={togglePinned}
        onAskAI={setAIReflectionAnchor}
      />
    )
  } else if (activeProjectId && activeProject) {
    pageContent = (
      <ProjectView
        project={activeProject}
        anchors={state.anchors}
        decisions={state.decisions}
        notes={state.notes}
        settings={aiSettings}
        onOpenSettings={openAISettings}
        onBack={() => navigate('projects', undefined, true)}
        onAddAnchor={() => openAnchorComposer(activeProject.id)}
        onEditAnchor={setEditingAnchor}
        onOpenAnchor={openAnchorDetail}
        onEditProject={() => setEditingProject(activeProject)}
        onTogglePinned={togglePinned}
        onAskAnchor={setAIReflectionAnchor}
      />
    )
  } else if (activeView === 'home') {
    pageContent = (
      <HomeView
        name={profile.name}
        anchors={state.anchors}
        projects={state.projects}
        spotlight={spotlight}
        pinnedCount={pendingPinnedAnchors.length}
        totalPinnedCount={pinnedAnchors.length}
        spotlightIndex={spotlightPosition}
        onNextSpotlight={() => {
          setSpotlightAnchorId((currentId) => {
            const nextAnchorId = pickRandomAnchorId(pendingPinnedAnchors, currentId)

            if (nextAnchorId) {
              writeSpotlightId(nextAnchorId)
            }

            return nextAnchorId
          })
        }}
        onRemember={markAsRemembered}
        onTogglePinned={togglePinned}
        onEditAnchor={setEditingAnchor}
        onOpenAnchor={openAnchorDetail}
        onAddAnchor={() => openAnchorComposer()}
        onOpenAll={() => navigate('all')}
        onOpenProject={(projectId) => navigate('projects', projectId)}
        onOpenProjects={() => navigate('projects')}
        onOpenDecision={() => navigate('decide')}
        onAskAnchor={setAIReflectionAnchor}
      />
    )
  } else if (activeView === 'dashboard') {
    pageContent = (
      <DashboardView
        anchorsCount={state.anchors.length}
        projectsCount={state.projects.length}
        anchors={state.anchors}
        projects={state.projects}
        decisions={state.decisions}
        notes={state.notes}
        settings={aiSettings}
        onOpenSettings={openAISettings}
        onAnchorThought={anchorPhilosophyThought}
        onOpenDecision={() => navigate('decide')}
        onAddAnchor={() => openAnchorComposer()}
      />
    )
  } else if (activeView === 'notes') {
    pageContent = (
      <NotesView
        notes={state.notes}
        settings={aiSettings}
        onOpenSettings={openAISettings}
        onSaveNote={saveNote}
        onDeleteNote={deleteNote}
      />
    )
  } else if (activeView === 'journal') {
    pageContent = (
      <JournalView
        key={journalFocusId ?? 'journal'}
        initialDraft={journalDraft}
        entries={state.journals}
        onSaveEntry={saveJournalEntry}
        onDeleteEntry={deleteJournalEntry}
      />
    )
  } else if (activeView === 'decide') {
    pageContent = (
      <DecisionView
        projects={state.projects}
        anchors={state.anchors}
        notes={state.notes}
        notificationSettings={notificationSettings}
        settings={aiSettings}
        decisions={state.decisions}
        onOpenSettings={() => navigate('settings')}
        onSaveDecision={saveDecision}
        onDeleteDecision={deleteDecision}
      />
    )
  } else if (activeView === 'walkthrough') {
    pageContent = (
      <WalkthroughView
        anchors={state.anchors}
        projects={state.projects}
        notes={state.notes}
        decisions={state.decisions}
        notificationSettings={notificationSettings}
        settings={aiSettings}
        onOpenSettings={() => navigate('settings')}
        onOpenAnchors={() => navigate('all')}
        onOpenToday={() => navigate('home')}
        onOpenNotes={() => navigate('notes')}
        onOpenDecisions={() => navigate('decide')}
        onAddAnchor={() => openAnchorComposer()}
        onAddProject={() => setIsProjectComposerOpen(true)}
      />
    )
  } else if (activeView === 'settings') {
    pageContent = (
      <SettingsView
        key={`${profile.name}-${syncSettings.dropboxAccessToken ? 'dropbox-connected' : 'dropbox-disconnected'}`}
        profile={profile}
        security={security}
        settings={aiSettings}
        notificationSettings={notificationSettings}
        availableModels={availableModels}
        modelsLoading={modelsLoading}
        modelsError={modelsError}
        theme={theme}
        onThemeChange={chooseTheme}
        onSettingsChange={updateAISettings}
        onNotificationsChange={updateNotificationSettings}
        onEnableNotifications={enableNotifications}
        onSave={saveAISettings}
        onRefreshModels={() => void refreshModels(aiSettings)}
        onReset={() => {
          touchWorkspacePreferences()
          setAISettings({ ...DEFAULT_AI_SETTINGS })
          setAvailableModels([])
          setModelsError(undefined)
          showToast('AI connection settings reset.')
        }}
        onSaveProfile={saveProfile}
        onSavePin={savePin}
        onRemovePin={removePin}
        onLockNow={() => setIsLocked(true)}
        onExportWorkspace={exportWorkspace}
        onImportWorkspace={importWorkspace}
        updateInfo={updateInfo}
        checkingUpdates={isCheckingUpdate}
        onCheckUpdates={manualCheckUpdate}
        onOpenUpdateModal={() => setIsUpdateModalOpen(true)}
        syncSettings={syncSettings}
        syncBusy={syncBusy}
        onSaveSyncSettings={(newSettings) => {
          const normalizedSettings = normalizeSyncSettings(newSettings)
          setSyncSettings(normalizedSettings)
          showToast('Sync settings saved.')
        }}
        onTriggerSync={() => triggerSync(true)}
        onTestDropbox={testDropboxConnection}
        relativeTimeNow={relativeTimeNow}
      />
    )
  } else if (activeView === 'projects') {
    pageContent = (
      <ProjectsView
        projects={state.projects}
        anchors={state.anchors}
        decisions={state.decisions}
        notes={state.notes}
        settings={aiSettings}
        onOpenSettings={openAISettings}
        onOpenProject={(projectId) => navigate('projects', projectId)}
        onAddProject={() => setIsProjectComposerOpen(true)}
        onEditProject={setEditingProject}
      />
    )
  } else {
    pageContent = (
      <AnchorsView
        anchors={state.anchors}
        projects={state.projects}
        settings={aiSettings}
        onOpenSettings={openAISettings}
        filter={activeView === 'global' ? 'global' : listFilter}
        query={query}
        onQueryChange={setQuery}
        onFilterChange={changeListFilter}
        onAddAnchor={() => openAnchorComposer()}
        onEditAnchor={setEditingAnchor}
        onOpenAnchor={openAnchorDetail}
        onTogglePinned={togglePinned}
        onApplyAnchorChanges={applyAnchorAgentChanges}
        onAskAnchor={setAIReflectionAnchor}
      />
    )
  }

  const isDecisionRoute = activeView === 'decide' && !activeProjectId

  const isAndroidNative = isNativeApp() && getAppPlatform() === 'android'

  return (
    <div className={`anchor-app ${themeClassNames(shownTheme)} ${isAndroidNative ? 'native-android' : ''}`}>
      <a
        className="skip-link"
        href="#main-content"
        onClick={(event) => {
          // Focus the page without a hash change, which the router would read as navigation.
          event.preventDefault()
          document.getElementById('main-content')?.focus()
        }}
      >
        Skip to content
      </a>
      <aside ref={sidebarRef} id="app-sidebar" className={`sidebar ${sidebarCollapsed ? 'sidebar-collapsed' : ''} ${mobileMenuOpen ? 'sidebar-open' : ''}`}>
        <div className="brand-row">
          <button
            className="brand-mark-btn"
            type="button"
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Anchor home'}
            title={sidebarCollapsed ? 'Expand sidebar' : 'Anchor home'}
            onClick={() => {
              if (sidebarCollapsed) {
                changeSidebarCollapsed(false)
              } else {
                navigate('home')
              }
            }}
          >
            <div className="brand-mark" aria-hidden="true">
              <AnchorIcon size={18} strokeWidth={2.5} />
            </div>
          </button>
          <div className="brand-copy">
            <strong>anchor</strong>
            <span>your steady place</span>
          </div>
          <button
            className="sidebar-toggle"
            type="button"
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!sidebarCollapsed}
            title={sidebarCollapsed ? 'Expand sidebar (Ctrl+B)' : 'Collapse sidebar (Ctrl+B)'}
            onClick={() => changeSidebarCollapsed((collapsed) => !collapsed)}
          >
            {sidebarCollapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
          </button>
          <button
            className="icon-button sidebar-close"
            type="button"
            aria-label="Close menu"
            onClick={() => setMobileMenuOpen(false)}
          >
            <X size={18} />
          </button>
        </div>

        <div className="sidebar-label">Your space</div>
        <nav className="primary-nav" aria-label="Primary navigation">
          <NavItem
            icon={Sunrise}
            label="Today"
            active={activeView === 'home' && !activeProjectId}
            onClick={() => navigate('home')}
          />
          <NavItem
            icon={BookOpenText}
            label="Wisdom & Philosophy"
            active={activeView === 'dashboard' && !activeProjectId}
            onClick={() => navigate('dashboard')}
          />
          <NavItem
            icon={Waypoints}
            label="All anchors"
            active={activeView === 'all' && !activeProjectId}
            onClick={() => navigate('all')}
            count={state.anchors.length}
          />
          <NavItem
            icon={Globe}
            label="Global context"
            active={activeView === 'global' && !activeProjectId}
            onClick={() => navigate('global')}
            count={state.anchors.filter((anchor) => anchor.scope === 'global').length}
          />
          <NavItem
            icon={GitFork}
            label="Decision space"
            active={activeView === 'decide' && !activeProjectId}
            onClick={() => navigate('decide')}
          />
          <NavItem
            icon={NotebookPen}
            label="Notes"
            active={activeView === 'notes' && !activeProjectId}
            onClick={() => navigate('notes')}
            count={state.notes.length}
          />
          <NavItem
            icon={BookOpenText}
            label="Journal"
            active={activeView === 'journal' && !activeProjectId}
            onClick={() => navigate('journal')}
            count={state.journals.length}
          />
          <NavItem
            icon={FolderKanban}
            label="Projects"
            active={activeView === 'projects' && !activeProjectId}
            onClick={() => navigate('projects')}
            count={state.projects.length}
          />
        </nav>

        <div className="sidebar-rule" />
        <div className="sidebar-project-heading">
          <span>Projects</span>
          <button
            className="sidebar-add"
            type="button"
            aria-label="Create project"
            title="Create project"
            onClick={() => setIsProjectComposerOpen(true)}
          >
            <Plus size={15} />
          </button>
        </div>
        <div className="sidebar-projects">
          {state.projects.slice(0, 4).map((project) => (
            <button
              className={`sidebar-project ${activeProjectId === project.id ? 'active' : ''}`}
              key={project.id}
              type="button"
              title={`${formatEntitySerial('P', project.serialNumber)} · ${project.name} · ID ${project.id}`}
              aria-label={`${formatEntitySerial('P', project.serialNumber)} ${project.name}`}
              onClick={() => navigate('projects', project.id)}
            >
              <span className={`project-dot ${project.color}`}>
                <ProjectIcon icon={project.icon} size={13} />
              </span>
              <span>{project.name}</span>
              <span className="sidebar-project-count">
                {getProjectAnchorCount(state.anchors, project.id)}
              </span>
            </button>
          ))}
        </div>

        <div className="sidebar-bottom">
          <div className="sidebar-bottom-nav">
            <NavItem
              icon={Compass}
              label="Walkthrough"
              active={activeView === 'walkthrough' && !activeProjectId}
              onClick={() => navigate('walkthrough')}
            />
          </div>
          <div className="sidebar-prompt">
            <div className="prompt-icon">
              <Lightbulb size={15} />
            </div>
            <p>The point isn't to remember everything. Just what matters.</p>
          </div>
          <button
            className={`user-row ${activeView === 'settings' ? 'active' : ''}`}
            type="button"
            aria-label="Open account settings"
            onClick={openSettings}
          >
            <span className="avatar">{profileInitial(profile.name)}</span>
            <span className="user-copy">
              <strong>{profile.name}</strong>
              <span>Personal space</span>
            </span>
            <span className="user-more" aria-hidden="true">
              <MoreHorizontal size={17} />
            </span>
          </button>
        </div>
      </aside>

      <div className={`app-main ${isDecisionRoute ? 'decision-app-main' : ''}`}>
        <header className="topbar">
          <button
            className="icon-button mobile-menu-button"
            type="button"
            aria-label="Open menu"
            aria-expanded={mobileMenuOpen}
            aria-controls="app-sidebar"
            ref={mobileMenuButtonRef}
            onClick={() => setMobileMenuOpen(true)}
          >
            <Menu size={20} />
          </button>
          <button className="mobile-brand" type="button" aria-label="Anchor home" onClick={() => navigate('home')}>
            <span className="brand-mark" aria-hidden="true">
              <AnchorIcon size={16} strokeWidth={2.5} />
            </span>
            <strong>anchor</strong>
          </button>
          <nav className={`breadcrumb ${activeAnchor ? 'breadcrumb-detail' : ''}`} aria-label="Current location">
            <button className="breadcrumb-link" type="button" onClick={() => navigate('home')}>Workspace</button>
            <ChevronRight size={14} />
            {activeAnchor ? (
              <>
                <button className="breadcrumb-link breadcrumb-parent-link" type="button" onClick={closeAnchorDetail}>
                  {activeProject?.name ?? viewLabel(activeView)}
                </button>
                <ChevronRight size={14} />
                <strong className="breadcrumb-current" title={activeAnchor.title} aria-label={`Anchor: ${activeAnchor.title}`}>
                  <span className="breadcrumb-record">{anchorReference(activeAnchor, state.projects)}</span>
                  <span className="breadcrumb-current-title">Anchor detail</span>
                </strong>
              </>
            ) : activeProject ? (
              <>
                <button className="breadcrumb-link breadcrumb-parent-link" type="button" onClick={() => navigate('projects', undefined, true)}>
                  Projects
                </button>
                <ChevronRight size={14} />
                <strong>{activeProject.name}</strong>
              </>
            ) : (
              <strong>{viewLabel(activeView)}</strong>
            )}
          </nav>
          <div className="topbar-actions">
            <div className="top-search-wrap" ref={searchWrapRef}>
              <label
                className={`top-search ${searchPaletteOpen ? 'search-active' : ''}`}
                onClick={() => {
                  if (activeView === 'home') {
                    navigate('all')
                  }
                  setSearchPaletteOpen(true)
                  window.requestAnimationFrame(() => topSearchRef.current?.focus())
                }}
              >
                <Search size={16} />
                <input
                  ref={topSearchRef}
                  role="combobox"
                  aria-expanded={searchPaletteOpen}
                  aria-controls={searchListboxId}
                  aria-autocomplete="list"
                  aria-activedescendant={activeSearchOption ? `${searchListboxId}-${activeSearchOption.id}` : undefined}
                  onKeyDown={handleSearchKeyDown}
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value)
                    setSearchActiveIndex(-1)
                  }}
                  onFocus={() => {
                    setSearchPaletteOpen(true)
                    if (activeView === 'home') {
                      navigate('all')
                      setSearchPaletteOpen(true)
                    }
                  }}
                  placeholder="Search your anchors"
                  aria-label="Search your anchors"
                />
                <kbd>
                  <Command size={11} /> K
                </kbd>
              </label>
              {searchPaletteOpen && (
                <SearchPalette
                  listboxId={searchListboxId}
                  options={searchOptions}
                  activeId={activeSearchOption?.id}
                  projects={state.projects}
                  query={query}
                  onQueryChange={(next) => {
                    setQuery(next)
                    setSearchActiveIndex(-1)
                  }}
                  onSelect={openSearchResult}
                />
              )}
            </div>
            <div className="notification-wrap" ref={notificationWrapRef}>
              {updateInfo?.isAvailable && (
                <button
                  className="update-pill"
                  type="button"
                  onClick={() => setIsUpdateModalOpen(true)}
                  title={`Update to Anchor v${updateInfo.latestVersion}`}
                >
                  <Sparkles size={13} />
                  <span>v{updateInfo.latestVersion}</span>
                </button>
              )}
              <button
                className={`icon-button notification-button ${notificationsOpen ? 'active' : ''}`}
                type="button"
                aria-label={`Notifications${unreadNotifications.length > 0 ? `, ${unreadNotifications.length} unread` : ''}`}
                aria-expanded={notificationsOpen}
                onClick={() => {
                  setNotificationsOpen((open) => !open)
                  setSearchPaletteOpen(false)
                }}
              >
                <Bell size={18} />
                {unreadNotifications.length > 0 && (
                  <span className="notification-badge">
                    {unreadNotifications.length > 9 ? '9+' : unreadNotifications.length}
                  </span>
                )}
              </button>
              {notificationsOpen && (
                <NotificationPanel
                  notifications={notifications}
                  onSelect={openNotification}
                  onMarkAllRead={markAllNotificationsRead}
                />
              )}
            </div>
            {syncSettings.enabled && syncSettings.provider !== 'none' && (
              <button
                className={`icon-button sync-button ${syncSettings.lastSyncStatus || 'idle'} ${syncBusy ? 'syncing' : ''}`}
                type="button"
                onClick={() => void triggerSync(true)}
                disabled={syncBusy}
                title={
                  syncBusy
                    ? syncSettings.lastSyncMessage || `Syncing with ${syncSettings.provider}…`
                    : syncSettings.lastSyncedAt
                      ? `Synced with ${syncSettings.provider} (${formatUpdatedAt(syncSettings.lastSyncedAt, relativeTimeNow)}). Click to sync now.`
                      : `Click to sync with ${syncSettings.provider}`
                }
                aria-label="Cloud sync"
              >
                {syncBusy ? <RefreshCw className="spin" size={17} /> : <Cloud size={17} />}
                {syncSettings.lastSyncStatus === 'success' && <span className="sync-status-dot success" />}
                {syncSettings.lastSyncStatus === 'error' && <span className="sync-status-dot error" />}
              </button>
            )}
            <button
              className="icon-button mode-switch"
              type="button"
              aria-label="Switch to Vibe mode"
              title="Switch to Vibe mode"
              onClick={() => switchMode('vibe')}
            >
              <Zap size={18} />
            </button>
            <button
              className="icon-button mode-switch"
              type="button"
              aria-label="Switch to Snapshot mode"
              title="Switch to Snapshot mode"
              onClick={() => switchMode('snapshot')}
            >
              <AudioLines size={18} />
            </button>
            <ThemeToggle choice={theme} onChoose={chooseTheme} plusLocked={!plan.plus} />
            <button className="top-avatar" type="button" aria-label="Open account settings" onClick={openSettings}>
              {profileInitial(profile.name)}
            </button>
          </div>
        </header>

        <main id="main-content" tabIndex={-1} className={`page-content ${isDecisionRoute ? 'decision-page-content' : ''}`}>{pageContent}</main>

        <nav className="mobile-nav" aria-label="Mobile navigation">
          <MobileNavItem icon={Sunrise} label="Today" active={activeView === 'home' && !activeProjectId} onClick={() => navigate('home')} />
          <MobileNavItem icon={BookOpenText} label="Journal" active={activeView === 'journal'} onClick={() => navigate('journal')} />
          <MobileNavItem icon={Compass} label="Guide" active={activeView === 'walkthrough'} onClick={() => navigate('walkthrough')} />
          <button className="mobile-add" type="button" aria-label="Add anchor" onClick={() => openAnchorComposer()}>
            <Plus size={21} />
          </button>
          <MobileNavItem icon={Waypoints} label="Anchors" active={(activeView === 'all' || activeView === 'global') && !activeProjectId} onClick={() => navigate('all')} />
          <MobileNavItem icon={Settings2} label="More" active={activeView === 'settings'} onClick={openSettings} />
        </nav>
      </div>

      {isComposerOpen && (
        <AnchorComposer
          key={`new-anchor-${activeProjectId ?? 'global'}-${composerInitialTitle ?? ''}`}
          projects={state.projects}
          defaultProjectId={activeProjectId}
          initialTitle={composerInitialTitle}
          settings={aiSettings}
          onOpenSettings={openAISettings}
          onClose={() => {
            setIsComposerOpen(false)
            setComposerInitialTitle(undefined)
          }}
          onSubmit={addAnchor}
        />
      )}
      {editingAnchor && (
        <AnchorEditModal
          key={editingAnchor.id}
          anchor={editingAnchor}
          projects={state.projects}
          settings={aiSettings}
          onOpenSettings={openAISettings}
          onClose={() => setEditingAnchor(undefined)}
          onSave={updateAnchor}
          onDelete={deleteAnchor}
        />
      )}
      {isProjectComposerOpen && (
        <ProjectComposer
          key="new-project"
          settings={aiSettings}
          onOpenSettings={openAISettings}
          onClose={() => setIsProjectComposerOpen(false)}
          onSubmit={addProject}
        />
      )}
      {editingProject && (
        <ProjectEditModal
          key={editingProject.id}
          project={editingProject}
          settings={aiSettings}
          onOpenSettings={openAISettings}
          onClose={() => setEditingProject(undefined)}
          onSave={updateProject}
          onDelete={deleteProject}
        />
      )}
      {aiReflectionAnchor && (
        <AnchorReflectionModal
          anchor={aiReflectionAnchor}
          project={getProject(state.projects, aiReflectionAnchor.projectId)}
          relatedAnchors={state.anchors}
          settings={aiSettings}
          onOpenSettings={openAISettings}
          onClose={() => setAIReflectionAnchor(undefined)}
        />
      )}
      {isUpdateModalOpen && updateInfo && (
        <UpdateModal
          updateInfo={updateInfo}
          onClose={() => setIsUpdateModalOpen(false)}
        />
      )}
      {mobileMenuOpen && (
        <div
          className="sidebar-backdrop"
          data-inert-keep
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}
      {confirmDialog}
      {toast && (
        <div className={`toast ${toastUndo ? 'toast-with-undo' : ''}`.trim()} role="status" data-inert-keep>
          <span className="toast-check">
            <Check size={14} />
          </span>
          {toast}
          {toastUndo && (
            <button className="toast-undo" type="button" onClick={toastUndo.run}>Undo</button>
          )}
        </div>
      )}
    </div>
  )
}

interface NavItemProps {
  icon: LucideIcon
  label: string
  active: boolean
  onClick: () => void
  count?: number
}

function NavItem({ icon: Icon, label, active, onClick, count }: NavItemProps) {
  return (
    <button className={`nav-item ${active ? 'active' : ''}`} type="button" onClick={onClick} title={label} aria-label={label}>
      <Icon size={17} />
      <span>{label}</span>
      {count !== undefined && <small>{count}</small>}
    </button>
  )
}

interface MobileNavItemProps {
  icon: LucideIcon
  label: string
  active: boolean
  onClick: () => void
}

function MobileNavItem({ icon: Icon, label, active, onClick }: MobileNavItemProps) {
  return (
    <button className={`mobile-nav-item ${active ? 'active' : ''}`} type="button" onClick={onClick}>
      <Icon size={19} />
      <span>{label}</span>
    </button>
  )
}

interface ProjectIconProps {
  icon: Project['icon']
  size?: number
}

function ProjectIcon({ icon, size = 18 }: ProjectIconProps) {
  const Icon =
    icon === 'chart' ? ChartNoAxesCombined : icon === 'pen' ? SquarePen : icon === 'heart' ? HeartHandshake : Sparkle

  return <Icon size={size} />
}

interface EntityIdentityProps {
  prefix: EntitySerialPrefix
  serialNumber?: number
  id: string
  createdAt?: string
  updatedAt?: string
  compact?: boolean
  exact?: boolean
  displaySerial?: string
}

function EntityIdentity({ prefix, serialNumber, id, createdAt, updatedAt, compact = false, exact = false, displaySerial }: EntityIdentityProps) {
  const [copied, setCopied] = useState(false)
  const serialLabel = displaySerial ?? formatEntitySerial(prefix, serialNumber)

  const copyId = async () => {
    try {
      await copyTextToClipboard(id)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      // The full ID remains available through the element title when clipboard access is unavailable.
    }
  }

  const timestampTitle = [
    createdAt ? `Created ${formatTimestamp(createdAt)}` : '',
    updatedAt ? `Updated ${formatTimestamp(updatedAt)}` : '',
  ].filter(Boolean).join(' · ')

  return (
    <div className={`entity-identity ${compact ? 'compact' : ''}`}>
      <span className="entity-serial" title={`Reference ${serialLabel} · machine ID ${id}`}>
        {serialLabel}
      </span>
      <button
        className={`entity-id-copy ${copied ? 'copied' : ''}`}
        type="button"
        onClick={(event) => {
          event.stopPropagation()
          void copyId()
        }}
        aria-label={copied ? 'ID copied' : `Copy machine ID for ${serialLabel}`}
        title={copied ? 'ID copied' : `Copy machine ID: ${id}`}
      >
        {copied ? <Check size={11} /> : <Copy size={11} />}
      </button>
      {updatedAt && (
        <time className="entity-timestamp" dateTime={updatedAt} title={timestampTitle}>
          {exact ? formatTimestamp(updatedAt) : formatUpdatedAt(updatedAt)}
        </time>
      )}
    </div>
  )
}

interface HighlightedTextProps {
  value: string
  query?: string
}

function HighlightedText({ value, query }: HighlightedTextProps) {
  const match = query ? matchSearchText(value, query) : null

  if (!match || match.indices.length === 0) {
    return <>{value}</>
  }

  const matchedIndices = new Set(match.indices)

  return (
    <>
      {Array.from(value).map((character, index) =>
        matchedIndices.has(index) ? (
          <mark key={`${character}-${index}`}>{character}</mark>
        ) : (
          character
        ),
      )}
    </>
  )
}

interface SearchPaletteProps {
  listboxId: string
  options: Anchor[]
  activeId?: string
  projects: Project[]
  query: string
  onQueryChange: (query: string) => void
  onSelect: (anchor: Anchor) => void
}

/** What the top search lists: matches for a query, or the pinned anchors when it is empty. */
function searchPaletteOptions(anchors: Anchor[], projects: Project[], query: string) {
  return query.trim()
    ? filterAnchors(anchors, 'all', undefined, query, projects).slice(0, 6)
    : anchors.filter((anchor) => anchor.pinned).slice(0, 3)
}

function SearchPalette({ listboxId, options, activeId, projects, query, onQueryChange, onSelect }: SearchPaletteProps) {
  const hasQuery = query.trim().length > 0
  const results = hasQuery ? options : []
  const quickAnchors = hasQuery ? [] : options
  const suggestions = ['patience', 'strategy', 'energy']
  const optionProps = (anchor: Anchor) => ({
    id: `${listboxId}-${anchor.id}`,
    role: 'option',
    'aria-selected': activeId === anchor.id,
    tabIndex: -1,
  })

  return (
    <div className="search-palette">
      <div className="search-palette-header">
        <span>
          <Search size={14} />
          {hasQuery ? 'Matching anchors' : 'Quick find'}
        </span>
        <small>{hasQuery ? `${results.length} found` : '⌘ K anytime'}</small>
      </div>
      {hasQuery ? (
        results.length > 0 ? (
          <div className="search-results" role="listbox" id={listboxId} aria-label="Matching anchors">
            {results.map((anchor) => {
              const project = getProject(projects, anchor.projectId)

              return (
                <button className={`search-result ${activeId === anchor.id ? 'is-active' : ''}`} type="button" key={anchor.id} {...optionProps(anchor)} onClick={() => onSelect(anchor)}>
                  <span className={`search-result-mark ${anchor.color}`} />
                  <span className="search-result-copy">
                    <strong><HighlightedText value={anchor.title} query={query} /></strong>
                    <small>
                      <span className="search-result-id">{anchorReference(anchor, projects)}</span>
                      {project?.name ?? 'Global context'} <span>·</span>{' '}
                      <HighlightedText value={anchor.tag} query={query} />
                    </small>
                  </span>
                  <ArrowUpRight size={15} />
                </button>
              )
            })}
          </div>
        ) : (
          <div className="search-palette-empty">
            <div className="search-empty-graphic"><SearchX size={21} /></div>
            <strong>No anchor holds those letters yet.</strong>
            <span>Try a shorter sequence or capture the thought.</span>
          </div>
        )
      ) : (
        <>
          <div className="search-visual">
            <div className="search-visual-core"><Search size={19} /></div>
            <span className="search-visual-ring ring-a" />
            <span className="search-visual-ring ring-b" />
            <span className="search-visual-spark spark-a" />
            <span className="search-visual-spark spark-b" />
          </div>
          <div className="search-palette-message">
            <strong>Search by the letters you remember.</strong>
            <span>Title, context, and tags all count. Exact words aren&apos;t required.</span>
          </div>
          <div className="search-suggestions">
            {suggestions.map((suggestion) => (
              <button type="button" key={suggestion} onClick={() => onQueryChange(suggestion)}>
                {suggestion}
              </button>
            ))}
          </div>
          {quickAnchors.length > 0 && (
            <div className="search-quick-list" role="listbox" id={listboxId} aria-label="Keep close">
              <span className="search-quick-label" aria-hidden="true">Keep close</span>
              {quickAnchors.map((anchor) => (
                <button className={`search-quick-item ${activeId === anchor.id ? 'is-active' : ''}`} type="button" key={anchor.id} {...optionProps(anchor)} onClick={() => onSelect(anchor)}>
                  <span className={`search-result-mark ${anchor.color}`} />
                  <span className="search-quick-item-copy"><strong>{anchor.title}</strong><small>{anchorReference(anchor, projects)}</small></span>
                  <ChevronRight size={13} />
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}

interface NotificationPanelProps {
  notifications: AppNotification[]
  onSelect: (notification: AppNotification) => void
  onMarkAllRead: () => void
}

function NotificationPanel({ notifications, onSelect, onMarkAllRead }: NotificationPanelProps) {
  const unreadCount = notifications.filter((notification) => !notification.isRead).length

  return (
    <div className="notification-panel" role="dialog" aria-label="Notifications">
      <div className="notification-panel-header">
        <div>
          <p className="eyebrow">Your reminders</p>
          <h2>Notifications</h2>
        </div>
        <button
          className="mark-read-button"
          type="button"
          disabled={unreadCount === 0}
          onClick={onMarkAllRead}
        >
          <CheckCheck size={14} />
          Mark all read
        </button>
      </div>
      {notifications.length > 0 ? (
        <div className="notification-list">
          {notifications.slice(0, 8).map((notification) => (
            <button
              className={`notification-item ${notification.isRead ? '' : 'unread'}`}
              type="button"
              key={notification.id}
              onClick={() => onSelect(notification)}
            >
              <span className={`notification-item-icon ${notification.color}`}>
                <Bell size={14} />
              </span>
              <span className="notification-item-copy">
                <strong>{notification.title}</strong>
                <small>{notification.body} · {formatUpdatedAt(notification.updatedAt)}</small>
              </span>
              {!notification.isRead && <span className="notification-unread-dot" />}
            </button>
          ))}
        </div>
      ) : (
        <div className="notification-empty">
          <CheckCheck size={20} aria-hidden="true" />
          <strong>Nothing asking for you.</strong>
          <span>Your pinned anchors will appear here when they need a return.</span>
        </div>
      )}
      <div className="notification-panel-footer">
        <ShieldCheck size={13} />
        <span>Notifications are built from what you choose to keep close.</span>
      </div>
    </div>
  )
}

interface HomeViewProps {
  name: string
  anchors: Anchor[]
  projects: Project[]
  spotlight?: Anchor
  pinnedCount: number
  totalPinnedCount: number
  spotlightIndex: number
  onNextSpotlight: () => void
  onRemember: (anchorId: string) => void
  onTogglePinned: (anchorId: string) => void
  onEditAnchor: (anchor: Anchor) => void
  onOpenAnchor: (anchor: Anchor) => void
  onAddAnchor: () => void
  onOpenAll: () => void
  onOpenProject: (projectId: string) => void
  onOpenProjects: () => void
  onOpenDecision: () => void
  onAskAnchor: (anchor: Anchor) => void
}

function HomeView({
  name,
  anchors,
  projects,
  spotlight,
  pinnedCount,
  totalPinnedCount,
  spotlightIndex,
  onNextSpotlight,
  onRemember,
  onTogglePinned,
  onEditAnchor,
  onOpenAnchor,
  onAddAnchor,
  onOpenAll,
  onOpenProject,
  onOpenProjects,
  onOpenDecision,
  onAskAnchor,
}: HomeViewProps) {
  const [greeting, setGreeting] = useState(() => getDailyGreeting(name))

  const shuffleGreeting = () => {
    setGreeting(getDailyGreeting(name))
  }

  const recentAnchors = anchors.slice(0, 3)
  const dateLabel = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(new Date())
  const dotCount = Math.min(pinnedCount, 5)

  return (
    <div className="home-view page-enter">
      <div className="page-heading home-heading">
        <div className="home-heading-text">
          <p className="eyebrow">{dateLabel}</p>
          <div className="home-title-row">
            <h1>
              {greeting.title}<span className="accent-dot">.</span>
            </h1>
            <button
              className="greeting-shuffle-btn"
              type="button"
              onClick={shuffleGreeting}
              title="Another calm thought"
              aria-label="Another calm thought"
            >
              <RotateCcw size={14} />
            </button>
          </div>
          <p className="page-subtitle">{greeting.subtitle}</p>
        </div>
        <div className="heading-actions">
          <button className="secondary-button decision-shortcut" type="button" onClick={onOpenDecision}>
            <WandSparkles size={16} />
            Think something through
          </button>
          <button className="primary-button" type="button" onClick={onAddAnchor}>
            <Plus size={17} />
            New anchor
          </button>
        </div>
      </div>

      <div className="home-layout">
        <div className="home-primary">
          <section className="spotlight-card">
            <div className="spotlight-orbit orbit-one" />
            <div className="spotlight-orbit orbit-two" />
            <div className="spotlight-content">
              <div className="spotlight-header">
                <span className="eyebrow light-eyebrow">
                  <Sparkles size={13} /> Today&apos;s focus
                </span>
                {spotlight && (
                  <div className="spotlight-header-tools">
                    <span className="spotlight-remaining">{pinnedCount} left today</span>
                    <div className="spotlight-actions">
                      <button
                        className="remember-button"
                        type="button"
                        onClick={() => onRemember(spotlight.id)}
                        title="Mark this anchor as remembered for today and show the next one"
                      >
                        <Check size={15} />
                        Done for today
                      </button>
                      <button className="next-anchor spotlight-open-anchor" type="button" onClick={() => onOpenAnchor(spotlight)}>
                        <span>Open anchor</span>
                        <ChevronRight size={15} />
                      </button>
                      <button className="next-anchor" type="button" onClick={onNextSpotlight}>
                        <span>Another one</span>
                        <ArrowUpRight size={15} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
              {spotlight ? (
                <>
                  <blockquote>{spotlight.title}</blockquote>
                  <p className="spotlight-body">{spotlight.body}</p>
                  {spotlight.evidence && (
                    <a
                      className="spotlight-evidence"
                      href={spotlight.evidence.url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <ShieldCheck size={12} />
                      Evidence-informed · {spotlight.evidence.label}
                      <ArrowUpRight size={11} />
                    </a>
                  )}
                  <div className="spotlight-bottom">
                    <div className="spotlight-meta">
                      <span className="spotlight-record">{anchorReference(spotlight, projects)}</span>
                      <span className="meta-separator">/</span>
                      <span className="spotlight-scope">
                        {spotlight.scope === 'global' ? 'Global context' : 'Project context'}
                      </span>
                      <span className="meta-separator">/</span>
                      <span>{spotlight.tag}</span>
                    </div>
                  </div>
                </>
              ) : totalPinnedCount > 0 ? (
                <div className="spotlight-complete">
                  <span className="spotlight-complete-icon"><CheckCheck size={24} /></span>
                  <strong>You&apos;re clear for today.</strong>
                  <span>You&apos;ve remembered every pinned anchor. New reminders return tomorrow.</span>
                  <button className="next-anchor" type="button" onClick={onOpenAll}>
                    Browse all anchors <ArrowUpRight size={15} />
                  </button>
                </div>
              ) : anchors.length > 0 ? (
                <EmptyState title="Pin an anchor to give Today a focus." actionLabel="Browse anchors" onAction={onOpenAll} />
              ) : (
                <EmptyState title="Your first anchor is waiting." actionLabel="Add an anchor" onAction={onAddAnchor} />
              )}
            </div>
            {spotlight && pinnedCount > 0 && (
              <div className="spotlight-pagination" aria-label={`${spotlightIndex + 1} of ${pinnedCount} anchors left today`}>
                {Array.from({ length: dotCount }).map((_, index) => (
                  <span className={index === spotlightIndex % Math.max(dotCount, 1) ? 'active' : ''} key={index} />
                ))}
              </div>
            )}
          </section>

          <div className="section-heading">
            <div>
              <p className="eyebrow">Your memory, externalized</p>
              <h2>Recently added</h2>
            </div>
            <button className="text-button" type="button" onClick={onOpenAll}>
              See all <ArrowUpRight size={15} />
            </button>
          </div>
          <div className="anchor-list compact-list">
            {recentAnchors.map((anchor) => (
              <AnchorListItem
                anchor={anchor}
                projects={projects}
                key={anchor.id}
                onTogglePinned={onTogglePinned}
                onEdit={onEditAnchor}
                onOpen={onOpenAnchor}
                onAskAI={onAskAnchor}
              />
            ))}
          </div>
        </div>

        <aside className="home-secondary">
          <section className="quiet-card">
            <div className="quiet-card-top">
              <div className="quiet-icon">
                <Brain size={18} />
              </div>
              <span className="quiet-label">A softer system</span>
            </div>
            <p>You don&apos;t need a better memory. You need a kinder place to put things.</p>
            <div className="quiet-line" />
            <span className="quiet-footer">Your thoughts can wander. Your context stays.</span>
          </section>

          <section className="mini-projects-card">
            <div className="section-heading mini-heading">
              <div>
                <p className="eyebrow">Keep in context</p>
                <h2>Projects</h2>
              </div>
              <button className="round-link" type="button" onClick={onOpenProjects} aria-label="View all projects">
                <ArrowUpRight size={15} />
              </button>
            </div>
            <div className="mini-project-list">
              {projects.slice(0, 3).map((project) => (
                <button
                  className="mini-project"
                  key={project.id}
                  type="button"
                  onClick={() => onOpenProject(project.id)}
                >
                  <span className={`mini-project-icon ${project.color}`}>
                    <ProjectIcon icon={project.icon} size={16} />
                  </span>
                  <span className="mini-project-copy">
                    <strong>{project.name}</strong>
                    <small>{getProjectAnchorCount(anchors, project.id)} anchors</small>
                  </span>
                  <ChevronRight size={15} />
                </button>
              ))}
            </div>
          </section>

          <div className="home-footnote">
            <ShieldCheck size={15} />
            <span>Private by default. Your anchors stay yours.</span>
          </div>
        </aside>
      </div>
    </div>
  )
}

interface AnchorsViewProps {
  anchors: Anchor[]
  projects: Project[]
  filter: AnchorFilter
  query: string
  onQueryChange: (query: string) => void
  onFilterChange: (filter: AnchorFilter) => void
  onAddAnchor: () => void
  onEditAnchor: (anchor: Anchor) => void
  onOpenAnchor: (anchor: Anchor) => void
  onTogglePinned: (anchorId: string) => void
  onApplyAnchorChanges: (changes: AnchorAgentChange[]) => void
  settings: AISettings
  onOpenSettings: () => void
  onAskAnchor: (anchor: Anchor) => void
}

function AnchorsView({
  anchors,
  projects,
  filter,
  query,
  onQueryChange,
  onFilterChange,
  onAddAnchor,
  onEditAnchor,
  onOpenAnchor,
  onTogglePinned,
  onApplyAnchorChanges,
  settings,
  onOpenSettings,
  onAskAnchor,
}: AnchorsViewProps) {
  const [contentFilter, setContentFilter] = useState<AnchorContentFilter>('all')
  const [projectFilter, setProjectFilter] = useState('')
  const [sort, setSort] = useState<AnchorSort>('updatedDesc')
  const [filterNow] = useState(() => Date.now())
  const filteredAnchors = useMemo(() => {
    const recentCutoff = filterNow - 30 * 24 * 60 * 60 * 1000
    const filtered = filterAnchors(anchors, filter, projectFilter || undefined, query, projects).filter((anchor) => {
      if (contentFilter === 'pinned') return anchor.pinned
      if (contentFilter === 'unPinned') return !anchor.pinned
      if (contentFilter === 'withEvidence') return Boolean(anchor.evidence)
      if (contentFilter === 'withAttachment') return Boolean(anchor.attachments?.length)
      if (contentFilter === 'recent') return new Date(anchor.updatedAt).getTime() >= recentCutoff
      return true
    })

    return [...filtered].sort((first, second) => {
      if (sort === 'titleAsc' || sort === 'titleDesc') {
        const comparison = first.title.localeCompare(second.title, undefined, { sensitivity: 'base' })
        return sort === 'titleAsc' ? comparison : -comparison
      }

      const firstTime = new Date(sort === 'createdDesc' ? first.createdAt : first.updatedAt).getTime()
      const secondTime = new Date(sort === 'createdDesc' ? second.createdAt : second.updatedAt).getTime()
      const timeComparison = (Number.isNaN(firstTime) ? 0 : firstTime) - (Number.isNaN(secondTime) ? 0 : secondTime)
      return sort === 'updatedAsc' ? timeComparison : -timeComparison
    })
  }, [anchors, contentFilter, filter, filterNow, projectFilter, projects, query, sort])
  const anchorAIContext = useMemo(() => buildAnchorAIContext(anchors, projects), [anchors, projects])
  const workspaceTools = useMemo(
    () => createWorkspaceToolset({ anchors, projects, notes: [], decisions: [] }),
    [anchors, projects],
  )
  const hasAdvancedFilters = contentFilter !== 'all' || Boolean(projectFilter) || sort !== 'updatedDesc'
  const heading =
    filter === 'global' ? 'Global context' : filter === 'projects' ? 'Project anchors' : 'All anchors'
  const description =
    filter === 'global'
      ? 'The reminders that travel with you everywhere.'
      : filter === 'projects'
        ? 'Context that belongs to a particular part of your life.'
        : 'Everything you chose to keep within reach.'

  return (
    <div className="list-view page-enter">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Your memory, externalized</p>
          <h1>{heading}</h1>
          <p className="page-subtitle">{description}</p>
        </div>
        <button className="primary-button" type="button" onClick={onAddAnchor}>
          <Plus size={17} />
          New anchor
        </button>
      </div>

      <div className="list-toolbar">
        <div className="filter-tabs" role="tablist" aria-label="Filter anchors">
          <button
            className={`filter-tab ${filter === 'all' ? 'active' : ''}`}
            type="button"
            role="tab"
            aria-selected={filter === 'all'}
            onClick={() => onFilterChange('all')}
          >
            All · {anchors.length}
          </button>
          <button
            className={`filter-tab ${filter === 'global' ? 'active' : ''}`}
            type="button"
            role="tab"
            aria-selected={filter === 'global'}
            onClick={() => onFilterChange('global')}
          >
            Global · {anchors.filter((anchor) => anchor.scope === 'global').length}
          </button>
          <button
            className={`filter-tab ${filter === 'projects' ? 'active' : ''}`}
            type="button"
            role="tab"
            aria-selected={filter === 'projects'}
            onClick={() => onFilterChange('projects')}
          >
            Projects · {anchors.filter((anchor) => anchor.scope === 'project').length}
          </button>
        </div>
        <label className="inline-search">
          <Search size={16} />
          <input
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Filter anchors"
            aria-label="Filter anchors"
          />
        </label>
        <div className="anchor-filter-controls">
          <label className="anchor-filter-select">
            <span>Show</span>
            <div className="select-wrap">
              <select value={contentFilter} onChange={(event) => setContentFilter(event.target.value as AnchorContentFilter)} aria-label="Filter anchor content">
                <option value="all">Everything</option>
                <option value="pinned">Pinned only</option>
                <option value="unPinned">Not pinned</option>
                <option value="withEvidence">With evidence</option>
                <option value="withAttachment">With attachments</option>
                <option value="recent">Updated in 30 days</option>
              </select>
              <ChevronDown size={14} />
            </div>
          </label>
          <label className="anchor-filter-select">
            <span>Project</span>
            <div className="select-wrap">
              <select value={projectFilter} onChange={(event) => setProjectFilter(event.target.value)} aria-label="Filter by project">
                <option value="">Any project</option>
                {projects.map((project) => <option value={project.id} key={project.id}>{project.name}</option>)}
              </select>
              <ChevronDown size={14} />
            </div>
          </label>
          <label className="anchor-filter-select">
            <span>Sort</span>
            <div className="select-wrap">
              <select value={sort} onChange={(event) => setSort(event.target.value as AnchorSort)} aria-label="Sort anchors">
                <option value="updatedDesc">Recently updated</option>
                <option value="updatedAsc">Oldest updated</option>
                <option value="createdDesc">Recently added</option>
                <option value="titleAsc">Title A–Z</option>
                <option value="titleDesc">Title Z–A</option>
              </select>
              <ChevronDown size={14} />
            </div>
          </label>
          {hasAdvancedFilters && (
            <button
              className="clear-anchor-filters"
              type="button"
              onClick={() => {
                setContentFilter('all')
                setProjectFilter('')
                setSort('updatedDesc')
              }}
            >
              <X size={13} /> Reset
            </button>
          )}
        </div>
      </div>
      <p className="anchor-filter-summary">Showing {filteredAnchors.length} of {filterAnchors(anchors, filter, projectFilter || undefined, '', projects).length} anchors</p>

      <AnchorAgentCard
        context={anchorAIContext.text}
        contextAnchors={anchorAIContext.anchors}
        projects={projects}
        workspaceTools={workspaceTools}
        omittedContextCount={anchorAIContext.omittedCount}
        settings={settings}
        onOpenSettings={onOpenSettings}
        onApplyChanges={onApplyAnchorChanges}
      />

      {filteredAnchors.length > 0 ? (
        <div className="anchor-grid">
          {filteredAnchors.map((anchor) => (
            <AnchorListItem
              anchor={anchor}
              projects={projects}
              query={query}
              key={anchor.id}
              onTogglePinned={onTogglePinned}
              onEdit={onEditAnchor}
              onOpen={onOpenAnchor}
              onAskAI={onAskAnchor}
            />
          ))}
        </div>
      ) : (
        <div className="empty-panel">
          <div className="empty-panel-icon">
            <Search size={21} />
          </div>
          <h2>No anchors found</h2>
          <p>Try a different word, or write down what&apos;s on your mind.</p>
          <button className="secondary-button" type="button" onClick={onAddAnchor}>
            <Plus size={16} />
            Add an anchor
          </button>
        </div>
      )}
    </div>
  )
}

interface AnchorListItemProps {
  anchor: Anchor
  projects: Project[]
  query?: string
  onOpen: (anchor: Anchor) => void
  onTogglePinned: (anchorId: string) => void
  onEdit?: (anchor: Anchor) => void
  onAskAI?: (anchor: Anchor) => void
}

function AnchorListItem({ anchor, projects, query, onOpen, onTogglePinned, onEdit, onAskAI }: AnchorListItemProps) {
  const [titleExpanded, setTitleExpanded] = useState(false)
  const project = getProject(projects, anchor.projectId)
  const canExpandTitle = anchor.title.length > 72

  const handleCardKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.target !== event.currentTarget) {
      return
    }

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onOpen(anchor)
    }
  }

  return (
    <article
      className={`anchor-item accent-${anchor.color} ${titleExpanded ? 'title-expanded' : ''}`}
      role="link"
      tabIndex={0}
      aria-label={`Open anchor: ${anchor.title}`}
      onClick={() => onOpen(anchor)}
      onKeyDown={handleCardKeyDown}
    >
      <div className="anchor-item-header">
        <div className="anchor-context">
          <span className={`context-dot ${anchor.color}`} />
          <span>{project?.name ?? 'Global context'}</span>
        </div>
        <div className="anchor-item-actions">
          {onEdit && (
            <button
              className="item-action-button"
              type="button"
              aria-label="Edit anchor"
              title="Edit anchor"
              onClick={(event) => {
                event.stopPropagation()
                onEdit(anchor)
              }}
            >
              <PenLine size={14} />
            </button>
          )}
          {onAskAI && (
            <button
              className="item-action-button ai-item-action"
              type="button"
              aria-label="Reflect on anchor with AI"
              title="Reflect on anchor with AI"
              onClick={(event) => {
                event.stopPropagation()
                onAskAI(anchor)
              }}
            >
              <Sparkles size={14} />
            </button>
          )}
          <button
            className={`pin-button ${anchor.pinned ? 'pinned' : ''}`}
            type="button"
            aria-label={anchor.pinned ? 'Unpin anchor' : 'Pin anchor'}
            title={anchor.pinned ? 'Unpin anchor' : 'Pin anchor'}
            onClick={(event) => {
              event.stopPropagation()
              onTogglePinned(anchor.id)
            }}
          >
            <Pin size={15} fill={anchor.pinned ? 'currentColor' : 'none'} />
          </button>
        </div>
      </div>
      <div className={`anchor-title-block ${titleExpanded ? 'expanded' : ''}`}>
        <h3><HighlightedText value={anchor.title} query={query} /></h3>
        {canExpandTitle && (
          <button
            className="anchor-title-expand"
            type="button"
            aria-expanded={titleExpanded}
            onClick={(event) => {
              event.stopPropagation()
              setTitleExpanded((expanded) => !expanded)
            }}
          >
            {titleExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            {titleExpanded ? 'Show less' : 'Show full title'}
          </button>
        )}
      </div>
      <div className="anchor-item-footer">
        <span className="anchor-tag"><HighlightedText value={anchor.tag} query={query} /></span>
        {anchor.attachments && anchor.attachments.length > 0 && (
          <span className="anchor-attachment-count" title={`${anchor.attachments.length} attachment${anchor.attachments.length === 1 ? '' : 's'}`}>
            <Paperclip size={12} /> {anchor.attachments.length}
          </span>
        )}
        <EntityIdentity
          prefix="A"
          displaySerial={anchorReference(anchor, projects)}
          serialNumber={anchor.serialNumber}
          id={anchor.id}
          createdAt={anchor.createdAt}
          updatedAt={anchor.updatedAt}
        />
      </div>
    </article>
  )
}

interface AnchorDetailViewProps {
  anchor: Anchor
  projects: Project[]
  backLabel: string
  onBack: () => void
  onEdit: () => void
  onTogglePinned: (anchorId: string) => void
  onAskAI: (anchor: Anchor) => void
}

function AnchorDetailView({
  anchor,
  projects,
  backLabel,
  onBack,
  onEdit,
  onTogglePinned,
  onAskAI,
}: AnchorDetailViewProps) {
  const project = getProject(projects, anchor.projectId)
  const hasBody = anchor.body.trim().length > 0

  return (
    <div className="anchor-detail-view page-enter">
      <button className="back-button" type="button" onClick={onBack}>
        <ArrowLeft size={16} />
        {backLabel}
      </button>
      <article className={`anchor-detail-card accent-${anchor.color}`}>
        <div className="anchor-detail-top">
          <div className="anchor-context">
            <span className={`context-dot ${anchor.color}`} />
            <span>{project?.name ?? 'Global context'}</span>
          </div>
          <div className="anchor-detail-actions">
            <button
              className={`pin-button ${anchor.pinned ? 'pinned' : ''}`}
              type="button"
              aria-label={anchor.pinned ? 'Unpin anchor' : 'Pin anchor'}
              title={anchor.pinned ? 'Unpin anchor' : 'Pin anchor'}
              onClick={() => onTogglePinned(anchor.id)}
            >
              <Pin size={16} fill={anchor.pinned ? 'currentColor' : 'none'} />
            </button>
            <button className="secondary-button anchor-detail-edit" type="button" onClick={onEdit}>
              <PenLine size={15} />
              Edit anchor
            </button>
          </div>
        </div>

        <div className="anchor-detail-heading">
          <p className="eyebrow"><AnchorIcon size={13} /> {anchorReference(anchor, projects)}</p>
          <h1>{anchor.title}</h1>
        </div>

        <section className="anchor-detail-context">
          <p className="eyebrow">More context</p>
          {hasBody ? (
            <div className="anchor-detail-copy">
              <ChatRichText content={anchor.body} />
            </div>
          ) : (
            <div className="anchor-detail-no-context">
              <AnchorIcon size={17} />
              <span>This anchor stands on its own. No additional context was added.</span>
            </div>
          )}
        </section>

        {anchor.evidence && (
          <a
            className="evidence-link anchor-detail-evidence"
            href={anchor.evidence.url}
            target="_blank"
            rel="noreferrer"
          >
            <ShieldCheck size={12} />
            Evidence-informed · {anchor.evidence.label}
            <ArrowUpRight size={11} />
          </a>
        )}

        {anchor.attachments && anchor.attachments.length > 0 && (
          <section className="anchor-detail-attachments">
            <p className="eyebrow"><Paperclip size={13} /> Attachments</p>
            <AnchorAttachmentList attachments={anchor.attachments} />
          </section>
        )}

        <div className="anchor-detail-footer">
          <div className="anchor-detail-tags">
            <span className="anchor-tag">{anchor.tag}</span>
            <span className="anchor-detail-scope">
              {anchor.scope === 'global' ? 'Everywhere' : 'Project context'}
            </span>
          </div>
          <EntityIdentity
            prefix="A"
            displaySerial={anchorReference(anchor, projects)}
            serialNumber={anchor.serialNumber}
            id={anchor.id}
            createdAt={anchor.createdAt}
            updatedAt={anchor.updatedAt}
            exact
          />
        </div>
      </article>
      <div className="anchor-detail-toolbar">
        <button className="secondary-button" type="button" onClick={() => onAskAI(anchor)}>
          <Sparkles size={15} />
          Reflect on this anchor
        </button>
        <span>{formatUpdatedAt(anchor.updatedAt)}</span>
      </div>
    </div>
  )
}

function AttachmentTypeIcon({ kind, size }: { kind: AnchorAttachment['kind']; size: number }) {
  if (kind === 'image') return <ImageIcon size={size} />
  if (kind === 'video') return <VideoIcon size={size} />
  if (kind === 'audio') return <Music2 size={size} />
  if (kind === 'file') return <FileText size={size} />
  return <Link2 size={size} />
}

function attachmentKindLabel(kind: AnchorAttachment['kind']): string {
  if (kind === 'image') return 'Image'
  if (kind === 'video') return 'Video'
  if (kind === 'audio') return 'Audio'
  if (kind === 'file') return 'File'
  return 'Link'
}

type AnchorMediaKind = Exclude<AnchorAttachment['kind'], 'link' | 'file'>

function attachmentPreviewKind(attachment: AnchorAttachment): AnchorMediaKind | undefined {
  if (attachment.kind !== 'link') {
    return attachment.kind === 'file' ? undefined : attachment.kind
  }

  const mimeType = attachment.mimeType?.toLowerCase() ?? ''
  if (mimeType.startsWith('image/')) return 'image'
  if (mimeType.startsWith('video/')) return 'video'
  if (mimeType.startsWith('audio/')) return 'audio'

  if (attachment.source !== 'link') {
    return undefined
  }

  try {
    const pathname = new URL(attachment.url).pathname.toLowerCase()
    if (/\.(avif|gif|jpe?g|png|svg|webp)$/.test(pathname)) return 'image'
    if (/\.(m4v|mov|mp4|ogv|webm)$/.test(pathname)) return 'video'
    if (/\.(aac|flac|m4a|mp3|oga|wav)$/.test(pathname)) return 'audio'
  } catch {
    return undefined
  }

  return undefined
}

function anchorTitleForSave(title: string, attachments: AnchorAttachment[]): string {
  const trimmedTitle = title.trim()
  if (trimmedTitle) return trimmedTitle

  return attachments.find((attachment) => attachment.name.trim())?.name.trim() || 'Untitled attachment'
}

function formatAttachmentSize(size?: number): string {
  if (!size || !Number.isFinite(size) || size < 0) return ''
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
  if (size < 1024 * 1024 * 1024) return `${(size / (1024 * 1024)).toFixed(1)} MB`
  return `${(size / (1024 * 1024 * 1024)).toFixed(1)} GB`
}

function removeLocalAnchorAttachments(attachments: AnchorAttachment[]): void {
  attachments
    .filter((attachment) => attachment.source === 'file')
    .forEach((attachment) => {
      void removeAnchorAttachmentFile(attachment.id).catch(() => undefined)
    })
}

interface AnchorAttachmentListProps {
  attachments: AnchorAttachment[]
  compact?: boolean
  onRemove?: (attachment: AnchorAttachment) => void
}

function AnchorAttachmentList({ attachments, compact = false, onRemove }: AnchorAttachmentListProps) {
  return (
    <div className={`anchor-attachments ${compact ? 'compact' : ''}`}>
      {attachments.map((attachment) => (
        <AnchorAttachmentItem
          attachment={attachment}
          compact={compact}
          key={`${attachment.id}-${attachment.source}-${attachment.url}`}
          onRemove={onRemove}
        />
      ))}
    </div>
  )
}

interface AnchorAttachmentItemProps {
  attachment: AnchorAttachment
  compact?: boolean
  onRemove?: (attachment: AnchorAttachment) => void
}

function AnchorAttachmentItem({ attachment, compact = false, onRemove }: AnchorAttachmentItemProps) {
  const [resolvedUrl, setResolvedUrl] = useState(attachment.source === 'link' ? attachment.url : '')
  const [loadError, setLoadError] = useState(false)
  const previewKind = attachmentPreviewKind(attachment)
  const sizeLabel = formatAttachmentSize(attachment.size)

  useEffect(() => {
    if (compact || attachment.source === 'link') {
      return undefined
    }

    let cancelled = false
    let objectUrl: string | undefined

    void readAnchorAttachmentFile(attachment.id)
      .then((file) => {
        if (cancelled) return
        if (!file) {
          setLoadError(true)
          return
        }
        objectUrl = URL.createObjectURL(file)
        setResolvedUrl(objectUrl)
      })
      .catch(() => {
        if (!cancelled) setLoadError(true)
      })

    return () => {
      cancelled = true
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [attachment.id, attachment.source, attachment.url, compact])

  const metadata = [attachmentKindLabel(previewKind ?? attachment.kind), sizeLabel].filter(Boolean).join(' · ')

  return (
    <article className={`anchor-attachment ${compact ? 'compact' : ''}`}>
      <div className="anchor-attachment-heading">
        <span className={`anchor-attachment-icon ${previewKind ?? attachment.kind}`}><AttachmentTypeIcon kind={previewKind ?? attachment.kind} size={15} /></span>
        <div className="anchor-attachment-copy">
          {attachment.source === 'link' ? (
            <a href={attachment.url} target="_blank" rel="noreferrer" title={attachment.url}>{attachment.name}</a>
          ) : resolvedUrl && attachment.kind === 'file' ? (
            <a href={resolvedUrl} download={attachment.name} title={`Download ${attachment.name}`}>{attachment.name}</a>
          ) : (
            <strong title={attachment.name}>{attachment.name}</strong>
          )}
          <small>{metadata}</small>
        </div>
        {attachment.source === 'link' && <ExternalLink className="anchor-attachment-external" size={14} />}
        {onRemove && (
          <button
            className="anchor-attachment-remove"
            type="button"
            onClick={() => onRemove(attachment)}
            aria-label={`Remove ${attachment.name}`}
            title="Remove attachment"
          >
            <X size={14} />
          </button>
        )}
      </div>
      {!compact && !loadError && resolvedUrl && previewKind === 'image' && (
        <img className="anchor-attachment-image" src={resolvedUrl} alt={attachment.name} loading="lazy" onError={() => setLoadError(true)} />
      )}
      {!compact && !loadError && resolvedUrl && previewKind === 'video' && (
        <video
          className="anchor-attachment-video"
          controls
          playsInline
          preload="metadata"
          src={resolvedUrl}
          aria-label={attachment.name}
          onError={() => setLoadError(true)}
        />
      )}
      {!compact && !loadError && resolvedUrl && previewKind === 'audio' && (
        <audio className="anchor-attachment-audio" controls preload="metadata" src={resolvedUrl} onError={() => setLoadError(true)} />
      )}
      {!compact && attachment.source === 'file' && !resolvedUrl && (
        <span className="anchor-attachment-status">{loadError ? 'File unavailable on this device.' : 'Loading attachment…'}</span>
      )}
      {!compact && previewKind && resolvedUrl && loadError && (
        <span className="anchor-attachment-status">This media could not be previewed.</span>
      )}
    </article>
  )
}

interface AnchorAttachmentEditorProps {
  attachments: AnchorAttachment[]
  originalAttachmentIds?: string[]
  onChange: (attachments: AnchorAttachment[]) => void
}

function AnchorAttachmentEditor({ attachments, originalAttachmentIds = [], onChange }: AnchorAttachmentEditorProps) {
  const plan = usePlan()
  const originalAttachmentIdSet = useMemo(() => new Set(originalAttachmentIds), [originalAttachmentIds])
  const [linkName, setLinkName] = useState('')
  const [linkUrl, setLinkUrl] = useState('')
  const [isAddingFiles, setIsAddingFiles] = useState(false)
  const [error, setError] = useState<string>()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const removeAttachment = (attachment: AnchorAttachment) => {
    onChange(attachments.filter((item) => item.id !== attachment.id))
    if (attachment.source === 'file' && !originalAttachmentIdSet.has(attachment.id)) {
      void removeAnchorAttachmentFile(attachment.id)
    }
  }

  const addFiles = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? [])
    event.currentTarget.value = ''
    if (!files.length) return

    setIsAddingFiles(true)
    setError(undefined)
    const added: AnchorAttachment[] = []

    try {
      for (const file of files) {
        const kind = file.type.startsWith('image/')
          ? 'image'
          : file.type.startsWith('video/')
            ? 'video'
            : file.type.startsWith('audio/')
              ? 'audio'
              : 'file'

        const id = createId('attachment')
        await saveAnchorAttachmentFile(id, file)
        added.push({
          id,
          kind,
          source: 'file',
          name: file.name,
          url: `attachment:${id}`,
          mimeType: file.type || undefined,
          size: file.size,
        })
      }

      onChange([...attachments, ...added])
    } catch (attachmentError) {
      await Promise.all(added.map((attachment) => removeAnchorAttachmentFile(attachment.id).catch(() => undefined)))
      setError(attachmentError instanceof Error ? attachmentError.message : 'The attachment could not be saved on this device.')
    } finally {
      setIsAddingFiles(false)
    }
  }

  const addLink = () => {
    const trimmedUrl = linkUrl.trim()
    if (!trimmedUrl) return
    if (!plan.plus) {
      plan.showExplainer('attachments')
      return
    }

    try {
      const parsedUrl = new URL(trimmedUrl)
      if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
        throw new Error('Use an http or https link.')
      }

      onChange([
        ...attachments,
        {
          id: createId('attachment'),
          kind: 'link',
          source: 'link',
          name: linkName.trim() || parsedUrl.hostname,
          url: parsedUrl.toString(),
        },
      ])
      setLinkName('')
      setLinkUrl('')
      setError(undefined)
    } catch (linkError) {
      setError(linkError instanceof Error ? linkError.message : 'Enter a valid http or https link.')
    }
  }

  return (
    <div className="attachment-editor">
      <div className="attachment-editor-heading">
        <div>
          <span className="attachment-editor-label"><Paperclip size={14} /> Attachments <em>optional</em></span>
          <small>Keep a useful picture, video, audio clip, document, or link with this record.</small>
        </div>
        <label className={`attachment-file-button ${isAddingFiles ? 'busy' : ''}`}>
          <Upload size={14} /> {isAddingFiles ? 'Adding…' : 'Add file'} <PlusBadge show={!plan.plus} />
          <input
            ref={fileInputRef}
            type="file"
            multiple
            disabled={isAddingFiles}
            onClick={(event) => {
              if (!plan.plus) {
                event.preventDefault()
                plan.showExplainer('attachments')
              }
            }}
            onChange={(event) => void addFiles(event)}
          />
        </label>
      </div>
      <div className="attachment-link-row">
        <input value={linkName} onChange={(event) => setLinkName(event.target.value)} placeholder="Link name (optional)" aria-label="Attachment link name" />
        <input value={linkUrl} onChange={(event) => setLinkUrl(event.target.value)} placeholder="https://…" type="url" aria-label="Attachment URL" onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); addLink() } }} />
        <button className="secondary-button" type="button" onClick={addLink} disabled={!linkUrl.trim()}><Link2 size={14} /> Add link <PlusBadge show={!plan.plus} /></button>
      </div>
      {attachments.length > 0 && <AnchorAttachmentList attachments={attachments} compact onRemove={removeAttachment} />}
      {error && <div className="attachment-editor-error" role="alert"><CircleAlert size={13} /> <span>{error}</span></div>}
      <small className="attachment-editor-note">Files stay in this device&apos;s local storage. If you leave the title blank, the first attachment name becomes the anchor title.</small>
    </div>
  )
}

function aiDraftString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function parseAnchorDraft(response: string): { title: string; body: string; tag: string } {
  const draft = parseAIObject(response)
  const title = aiDraftString(draft.title)
  const body = aiDraftString(draft.body)
  const tag = aiDraftString(draft.tag)

  if (!title) {
    throw new Error('Anchor drafts need a clear title. Try again with a little more detail.')
  }

  return { title, body, tag }
}

function parseProjectDraft(response: string): { name: string; description: string } {
  const draft = parseAIObject(response)
  const name = aiDraftString(draft.name)
  const description = aiDraftString(draft.description)

  if (!name || !description) {
    throw new Error('Project drafts need a name and a short description. Try again with more detail.')
  }

  return { name, description }
}

function parseNoteDraft(response: string): { title: string; content: string } {
  const draft = parseAIObject(response)
  const title = aiDraftString(draft.title)
  const content = aiDraftString(draft.content)

  if (!content) {
    throw new Error('Note drafts need some content. Try again with a little more detail.')
  }

  return { title, content }
}

function limitAIContext(value: string, maxLength: number): string {
  return value.length > maxLength ? `${value.slice(0, maxLength)}\n…more context omitted for focus.` : value
}

function buildNotesAIContext(notes: Note[]): string {
  return limitAIContext(
    notes.map((note) => `- ${formatEntitySerial('N', note.serialNumber)} ${note.title}: ${note.content.replace(/\s+/g, ' ').trim()}`).join('\n') || '- No notes yet.',
    12000,
  )
}

function buildWorkspaceAIContext(
  anchors: Anchor[],
  projects: Project[],
  decisions: Decision[],
  notes: Note[],
): string {
  const projectLines = projects.map((project) => {
    const count = anchors.filter((anchor) => anchor.projectId === project.id).length
    return `- ${project.name}: ${project.description} (${count} anchor${count === 1 ? '' : 's'})`
  })
  const anchorLines = anchors.slice(0, 24).map((anchor) => anchorPromptLine(anchor, anchor.projectId ? getProject(projects, anchor.projectId)?.name ?? anchor.projectId : ''))
  const decisionLines = decisions.slice(0, 8).map((decision) =>
    `- ${decisionPreview(decision)}${decision.projectId ? ` [project: ${projects.find((project) => project.id === decision.projectId)?.name ?? 'unknown'}]` : ''}`,
  )
  const noteLines = notes.slice(0, 8).map((note) => `- ${note.title}: ${note.content.replace(/\s+/g, ' ').trim().slice(0, 280)}`)

  return limitAIContext([
    'PROJECTS',
    projectLines.join('\n') || '- No projects yet.',
    'ANCHORS',
    anchorLines.join('\n') || '- No anchors yet.',
    'RECENT DECISION ROOMS',
    decisionLines.join('\n') || '- No decision rooms yet.',
    'NOTES',
    noteLines.join('\n') || '- No saved notes yet.',
  ].join('\n\n'), 18000)
}

function buildProjectAIContext(
  project: Project,
  anchors: Anchor[],
  decisions: Decision[] = [],
  notes: Note[] = [],
): string {
  const projectAnchors = anchors.filter((anchor) => anchor.projectId === project.id)
  const globalAnchors = anchors.filter((anchor) => anchor.scope === 'global' && anchor.pinned).slice(0, 6)
  const projectDecisions = decisions.filter((decision) => decision.projectId === project.id).slice(0, 6)
  const recentNotes = notes.slice(0, 5)

  return limitAIContext([
    `PROJECT\n${project.name}\n${project.description}`,
    `PROJECT ANCHORS\n${projectAnchors.map((anchor) => anchorPromptLine(anchor, project.name)).join('\n') || '- No project anchors yet.'}`,
    `GLOBAL PRINCIPLES\n${globalAnchors.map((anchor) => anchorPromptLine(anchor)).join('\n') || '- No pinned global principles.'}`,
    `PROJECT DECISION ROOMS\n${projectDecisions.map((decision) => `- ${decisionPreview(decision)}`).join('\n') || '- No project decision rooms yet.'}`,
    `RECENT NOTES\n${recentNotes.map((note) => `- ${note.title}: ${note.content.replace(/\s+/g, ' ').trim().slice(0, 240)}`).join('\n') || '- No saved notes yet.'}`,
  ].join('\n\n'), 12000)
}

interface AIQuickPrompt {
  label: string
  prompt: string
}

interface AIInsightCardProps {
  eyebrow: string
  title: string
  description: string
  context: string
  prompts: AIQuickPrompt[]
  settings: AISettings
  onOpenSettings: () => void
  className?: string
}

/** An AI card folded to one line while no AI provider is connected. */
function AIConnectRow({ className, title, onConnect, onExpand }: { className: string; title: string; onConnect: () => void; onExpand: () => void }) {
  return (
    <section className={`ai-connect-row ${className}`.trim()} aria-label={title}>
      <span className="ai-insight-icon" aria-hidden="true"><Sparkles size={15} /></span>
      <p><strong>{title}</strong><span>Connect an AI provider to use this.</span></p>
      <button className="text-button ai-connect-link" type="button" onClick={onConnect}>
        Connect AI <ArrowUpRight size={13} />
      </button>
      <button className="icon-button ai-collapse-button" type="button" aria-label={`Show ${title}`} title="Show the full card" onClick={onExpand}>
        <ChevronDown size={15} />
      </button>
    </section>
  )
}

function AIInsightCard({
  eyebrow,
  title,
  description,
  context,
  prompts,
  settings,
  onOpenSettings,
  className = '',
}: AIInsightCardProps) {
  // With no AI connected the card is a one-line row until the person opens it (remembered per card).
  const [expandedWithoutAI, setExpandedWithoutAI] = useStoredBoolean(`anchor-ai-card-${className || 'insight'}-expanded-v1`, false)
  const [answer, setAnswer] = useState<string>()
  const [question, setQuestion] = useState('')
  const questionId = useId()
  const [isThinking, setIsThinking] = useState(false)
  const [error, setError] = useState<string>()
  const requestControllerRef = useRef<AbortController | undefined>(undefined)

  useEffect(() => () => requestControllerRef.current?.abort(), [])

  const askAnchor = async (requestedPrompt: string) => {
    const trimmedPrompt = requestedPrompt.trim()

    if (!trimmedPrompt) {
      return
    }

    if (!isAIReady(settings)) {
      setError('Connect an AI provider, API key, and model in Settings before asking Anchor for an insight.')
      return
    }

    requestControllerRef.current?.abort()
    const requestController = new AbortController()
    requestControllerRef.current = requestController
    setIsThinking(true)
    setError(undefined)
    setQuestion('')

    try {
      const response = await completeAIChat(settings, [
        {
          role: 'system',
          content: 'You are Anchor, a practical and compassionate workspace guide. Use only the supplied workspace context. Notice patterns without overclaiming, name uncertainty, and turn observations into small useful actions. Do not diagnose, invent facts, or make high-stakes decisions for the person. Format the answer with concise Markdown headings and bullets.',
        },
        {
          role: 'user',
          content: `WORKSPACE CONTEXT\n${context}\n\nREQUEST\n${trimmedPrompt}`,
        },
      ], requestController.signal)

      setAnswer(response)
      void notifyAIResponse('Anchor insight ready', response)
    } catch (requestError) {
      if (requestError instanceof DOMException && requestError.name === 'AbortError') {
        return
      }

      setError(requestError instanceof Error ? requestError.message : 'Anchor could not reach your AI provider.')
    } finally {
      if (requestControllerRef.current === requestController) {
        requestControllerRef.current = undefined
        setIsThinking(false)
      }
    }
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void askAnchor(question)
  }

  if (!isAIReady(settings) && !expandedWithoutAI) {
    return <AIConnectRow className={className} title={title} onConnect={onOpenSettings} onExpand={() => setExpandedWithoutAI(true)} />
  }

  return (
    <section className={`ai-insight-card ${className}`.trim()}>
      <div className="ai-insight-header">
        <div className="ai-insight-title-wrap">
          <span className="ai-insight-icon"><Sparkles size={17} /></span>
          <div>
            <p className="eyebrow">{eyebrow}</p>
            <h2>{title}</h2>
          </div>
        </div>
        {!isAIReady(settings) ? (
          <span className="ai-connect-actions">
            <button className="text-button ai-connect-link" type="button" onClick={onOpenSettings}>
              Connect AI <ArrowUpRight size={13} />
            </button>
            <button className="icon-button ai-collapse-button" type="button" aria-label="Collapse to one line" title="Collapse to one line" onClick={() => setExpandedWithoutAI(false)}>
              <ChevronUp size={15} />
            </button>
          </span>
        ) : (
          <span className="ai-ready-label"><span /> Ready when you are</span>
        )}
      </div>
      <p className="ai-insight-description">{description}</p>
      <div className="ai-quick-prompts">
        {prompts.map((item) => (
          <button
            className="ai-quick-prompt"
            type="button"
            key={item.label}
            disabled={isThinking}
            onClick={() => void askAnchor(item.prompt)}
          >
            <WandSparkles size={13} /> {item.label}
          </button>
        ))}
      </div>
      {answer ? (
        <div className="ai-insight-response">
          <div className="ai-response-heading">
            <span><Bot size={14} /> Anchor&apos;s read</span>
            <button className="text-button" type="button" onClick={() => setAnswer(undefined)}>Clear</button>
          </div>
          <ChatRichText content={answer} />
        </div>
      ) : (
        <div className="ai-insight-empty">
          <Bot size={16} />
          <span>Ask for a useful read on what you have already captured. Nothing runs until you choose an action.</span>
        </div>
      )}
      <form className="ai-question-form" onSubmit={handleSubmit}>
        <label className="visually-hidden" htmlFor={questionId}>Your question for Anchor</label>
        <input
          id={questionId}
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder="Ask anything about this context…"
          disabled={isThinking}
        />
        <button className="ai-send-button" type="submit" disabled={isThinking || !question.trim()} aria-label="Ask Anchor">
          {isThinking ? <RefreshCw className="spin" size={15} /> : <Send size={15} />}
        </button>
      </form>
      {error && (
        <div className="ai-inline-error" role="alert">
          <CircleAlert size={14} />
          <span>{error}</span>
          {!isAIReady(settings) && <button type="button" onClick={onOpenSettings}>Open Settings</button>}
        </div>
      )}
      <span className="ai-privacy-note"><ShieldCheck size={12} /> Sent to your chosen provider only when you ask.</span>
    </section>
  )
}

function isAgentRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function parseAnchorAgentPlan(response: string, anchors: Anchor[]): AnchorAgentPlan {
  const parsed = parseAIObject(response)
  const rawChanges = parsed.changes

  if (!Array.isArray(rawChanges)) {
    throw new Error('Anchor returned a plan without a readable changes list. Try again.')
  }
  if (rawChanges.length > 20) {
    throw new Error('Anchor suggested too many changes at once. Ask it to make a smaller pass.')
  }

  const knownAnchors = new Map(anchors.map((anchor) => [anchor.id, anchor]))
  const changes: AnchorAgentChange[] = []
  const reasonFor = (value: Record<string, unknown>) =>
    typeof value.reason === 'string' && value.reason.trim() ? value.reason.trim() : 'Suggested from the current anchor context.'

  rawChanges.forEach((rawChange) => {
    if (!isAgentRecord(rawChange) || typeof rawChange.action !== 'string') {
      throw new Error('Anchor returned an unreadable change. Try again.')
    }

    if (rawChange.action === 'update') {
      const anchorId = typeof rawChange.anchorId === 'string' ? rawChange.anchorId.trim() : ''
      const existingAnchor = knownAnchors.get(anchorId)
      if (!existingAnchor) {
        throw new Error('Anchor suggested a change for a record that is not in the current context.')
      }
      if (!isAgentRecord(rawChange.changes)) {
        throw new Error('Anchor returned an update without readable fields.')
      }

      const proposed: Partial<AnchorAgentEditableFields> = {}
      const incoming = rawChange.changes
      if ('title' in incoming) {
        if (typeof incoming.title !== 'string') throw new Error('Anchor returned an invalid title change.')
        proposed.title = incoming.title.trim()
      }
      if ('body' in incoming) {
        if (typeof incoming.body !== 'string') throw new Error('Anchor returned an invalid context change.')
        proposed.body = incoming.body.trim()
      }
      if ('tag' in incoming) {
        if (typeof incoming.tag !== 'string') throw new Error('Anchor returned an invalid tag change.')
        proposed.tag = incoming.tag.trim()
      }
      if ('color' in incoming) {
        if (typeof incoming.color !== 'string' || !colorOptions.includes(incoming.color as AccentColor)) {
          throw new Error('Anchor returned an invalid tone change.')
        }
        proposed.color = incoming.color as AccentColor
      }
      if ('pinned' in incoming) {
        if (typeof incoming.pinned !== 'boolean') throw new Error('Anchor returned an invalid pin change.')
        proposed.pinned = incoming.pinned
      }

      const meaningfulChanges: Partial<AnchorAgentEditableFields> = {}
      const fields: (keyof AnchorAgentEditableFields)[] = ['title', 'body', 'tag', 'color', 'pinned']
      fields.forEach((field) => {
        const nextValue = proposed[field]
        if (nextValue !== undefined && nextValue !== existingAnchor[field]) {
          Object.assign(meaningfulChanges, { [field]: nextValue })
        }
      })

      if (Object.keys(meaningfulChanges).length > 0) {
        changes.push({ action: 'update', anchorId, changes: meaningfulChanges, reason: reasonFor(rawChange) })
      }
      return
    }

    if (rawChange.action === 'add') {
      if (!isAgentRecord(rawChange.anchor)) {
        throw new Error('Anchor returned a new record without readable fields.')
      }

      const rawAnchor = rawChange.anchor
      const title = typeof rawAnchor.title === 'string' ? rawAnchor.title.trim() : ''
      if (!title) {
        throw new Error('Anchor returned a new record without a title.')
      }
      const color = rawAnchor.color === undefined ? 'coral' : rawAnchor.color
      if (typeof color !== 'string' || !colorOptions.includes(color as AccentColor)) {
        throw new Error('Anchor returned an invalid tone for a new record.')
      }
      if (rawAnchor.body !== undefined && typeof rawAnchor.body !== 'string') {
        throw new Error('Anchor returned invalid context for a new record.')
      }
      if (rawAnchor.tag !== undefined && typeof rawAnchor.tag !== 'string') {
        throw new Error('Anchor returned an invalid tag for a new record.')
      }
      if (rawAnchor.pinned !== undefined && typeof rawAnchor.pinned !== 'boolean') {
        throw new Error('Anchor returned an invalid pin value for a new record.')
      }

      changes.push({
        action: 'add',
        anchor: {
          title,
          body: typeof rawAnchor.body === 'string' ? rawAnchor.body.trim() : '',
          tag: typeof rawAnchor.tag === 'string' ? rawAnchor.tag.trim() || 'Personal' : 'Personal',
          color: color as AccentColor,
          pinned: rawAnchor.pinned === true,
        },
        reason: reasonFor(rawChange),
      })
      return
    }

    if (rawChange.action === 'delete') {
      const anchorId = typeof rawChange.anchorId === 'string' ? rawChange.anchorId.trim() : ''
      if (!knownAnchors.has(anchorId)) {
        throw new Error('Anchor suggested deleting a record that is not in the current context.')
      }
      changes.push({ action: 'delete', anchorId, reason: reasonFor(rawChange) })
      return
    }

    throw new Error('Anchor returned an unsupported change type. Try again.')
  })

  const summary = typeof parsed.summary === 'string' && parsed.summary.trim()
    ? parsed.summary.trim()
    : changes.length
      ? `Anchor prepared ${changes.length} workspace change${changes.length === 1 ? '' : 's'} for review.`
      : 'Anchor found no workspace changes to suggest.'

  return { summary, changes }
}

interface AnchorAgentCardProps {
  context: string
  contextAnchors: Anchor[]
  projects: Project[]
  workspaceTools: WorkspaceToolset
  omittedContextCount: number
  settings: AISettings
  onOpenSettings: () => void
  onApplyChanges: (changes: AnchorAgentChange[]) => void
}

function AnchorAgentCard({
  context,
  contextAnchors,
  projects,
  workspaceTools,
  omittedContextCount,
  settings,
  onOpenSettings,
  onApplyChanges,
}: AnchorAgentCardProps) {
  const [expandedWithoutAI, setExpandedWithoutAI] = useStoredBoolean('anchor-ai-card-anchors-expanded-v1', false)
  const [answer, setAnswer] = useState<string>()
  const [question, setQuestion] = useState('')
  const [plan, setPlan] = useState<AnchorAgentPlan>()
  const [selectedChangeIndexes, setSelectedChangeIndexes] = useState<number[]>([])
  const [isThinking, setIsThinking] = useState(false)
  const [error, setError] = useState<string>()
  const requestControllerRef = useRef<AbortController | undefined>(undefined)
  const ready = isAIReady(settings)

  useEffect(() => () => requestControllerRef.current?.abort(), [])

  const askAnchor = async (requestedPrompt: string) => {
    const trimmedPrompt = requestedPrompt.trim()
    if (!trimmedPrompt) return

    if (!ready) {
      setError('Connect an AI provider, API key, and model in Settings before asking Anchor to work on your anchors.')
      return
    }

    requestControllerRef.current?.abort()
    const requestController = new AbortController()
    requestControllerRef.current = requestController
    setIsThinking(true)
    setError(undefined)
    setAnswer(undefined)
    setPlan(undefined)
    setSelectedChangeIndexes([])
    setQuestion('')

    try {
      const agentResult = await runAIToolAgent(settings, {
        systemPrompt: `You are Anchor’s careful workspace agent. Use only the supplied anchor records and local workspace tools. Preserve the person’s meaning and suggest the smallest useful set of changes. You may update title, body, tag, tone, or pinned status; add a new global anchor; or delete an anchor only when the request clearly calls for it or it is a true duplicate. Never invent evidence or attachments, and never change project membership. Return the final answer as one valid JSON object with exactly these keys: summary (string) and changes (array). Each update is {"action":"update","anchorId":"existing id","reason":"short reason","changes":{"title":"...","body":"...","tag":"...","color":"coral|sage|sky|gold|plum","pinned":true|false}}. Each addition is {"action":"add","reason":"short reason","anchor":{"title":"...","body":"...","tag":"...","color":"coral|sage|sky|gold|plum","pinned":true|false}}. Each deletion is {"action":"delete","anchorId":"existing id","reason":"short reason"}. Return an empty changes array when a read-only answer is enough. Keep the plan to 20 changes or fewer. The person must review and approve every change; do not pretend anything has already been changed.\n\nVISIBLE ANCHOR CONTEXT\n${context}`,
        messages: [{ role: 'user', content: trimmedPrompt }],
        tools: workspaceTools.definitions,
        executeTool: workspaceTools.execute,
        signal: requestController.signal,
      })

      const nextPlan = parseAnchorAgentPlan(agentResult.answer, contextAnchors)
      if (nextPlan.changes.length > 0) {
        setPlan(nextPlan)
        setSelectedChangeIndexes(nextPlan.changes.map((_, index) => index))
      } else {
        setAnswer(nextPlan.summary)
      }
      void notifyAIResponse('Anchor agent plan ready', nextPlan.summary)
    } catch (requestError) {
      if (requestError instanceof DOMException && requestError.name === 'AbortError') return
      setError(requestError instanceof Error ? requestError.message : 'Anchor could not prepare that workspace plan.')
    } finally {
      if (requestControllerRef.current === requestController) {
        requestControllerRef.current = undefined
        setIsThinking(false)
      }
    }
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void askAnchor(question)
  }

  const clearResult = () => {
    setAnswer(undefined)
    setPlan(undefined)
    setSelectedChangeIndexes([])
    setError(undefined)
  }

  const dismissPlan = () => {
    if (!plan) return
    setAnswer(plan.summary)
    setPlan(undefined)
    setSelectedChangeIndexes([])
  }

  const applySelectedChanges = () => {
    if (!plan) return
    const selected = plan.changes.filter((_, index) => selectedChangeIndexes.includes(index))
    if (!selected.length) return

    onApplyChanges(selected)
    setAnswer(`${plan.summary}\n\nApplied ${selected.length} approved change${selected.length === 1 ? '' : 's'}.`)
    setPlan(undefined)
    setSelectedChangeIndexes([])
  }

  const toggleChange = (index: number) => {
    setSelectedChangeIndexes((currentIndexes) => currentIndexes.includes(index)
      ? currentIndexes.filter((currentIndex) => currentIndex !== index)
      : [...currentIndexes, index])
  }

  if (!ready && !expandedWithoutAI) {
    return <AIConnectRow className="anchors-ai-card" title="Let Anchor work on your workspace" onConnect={onOpenSettings} onExpand={() => setExpandedWithoutAI(true)} />
  }

  return (
    <section className="ai-insight-card anchors-ai-card">
      <div className="ai-insight-header">
        <div className="ai-insight-title-wrap">
          <span className="ai-insight-icon"><Sparkles size={17} /></span>
          <div>
            <p className="eyebrow">Your anchors, understood</p>
            <h2>Let Anchor work on your workspace</h2>
          </div>
        </div>
        {!ready ? (
          <span className="ai-connect-actions">
            <button className="text-button ai-connect-link" type="button" onClick={onOpenSettings}>
              Connect AI <ArrowUpRight size={13} />
            </button>
            <button className="icon-button ai-collapse-button" type="button" aria-label="Collapse to one line" title="Collapse to one line" onClick={() => setExpandedWithoutAI(false)}>
              <ChevronUp size={15} />
            </button>
          </span>
        ) : (
          <span className="ai-agent-badge"><WandSparkles size={12} /> Agent ready</span>
        )}
      </div>
      <p className="ai-insight-description">See exactly which anchors Anchor reads, then review a red-and-green change plan before anything is added, edited, or removed.</p>

      <details className="ai-context-disclosure" open>
        <summary>
          <span><Layers3 size={14} /> Context used</span>
          <small>{contextAnchors.length} anchor{contextAnchors.length === 1 ? '' : 's'}{omittedContextCount ? ` · ${omittedContextCount} omitted` : ''}</small>
        </summary>
        <div className="ai-context-list">
          {contextAnchors.length > 0 ? contextAnchors.map((anchor) => {
            const contextParts = [
              anchor.body.trim() ? 'title + context' : 'title only',
              anchor.evidence ? 'evidence reference' : '',
              anchor.attachments?.length ? `${anchor.attachments.length} attachment${anchor.attachments.length === 1 ? '' : 's'}` : '',
            ].filter(Boolean)
            return (
              <div className="ai-context-item" key={anchor.id}>
                <span className={`ai-context-dot ${anchor.color}`} />
                <div>
                  <strong><span>{anchorReference(anchor, projects)}</span>{anchor.title || 'Untitled anchor'}</strong>
                  <small>{contextParts.join(' · ')}</small>
                </div>
              </div>
            )
          }) : (
            <div className="ai-context-empty"><Layers3 size={15} /> No anchors are in the context yet.</div>
          )}
        </div>
        {omittedContextCount > 0 && <p className="ai-context-warning">The context was capped for this request. The omitted anchors are not available to the agent.</p>}
        <p className="ai-context-note"><ShieldCheck size={12} /> Titles, text, tags, evidence references, and attachment names are sent when you ask. Local file contents stay on this device.</p>
        <details className="ai-context-raw">
          <summary>View exact context text</summary>
          <pre>{context}</pre>
        </details>
      </details>

      <div className="ai-quick-prompts">
        <button className="ai-quick-prompt" type="button" disabled={isThinking} onClick={() => void askAnchor('Find true duplicate anchors. Propose the smallest safe merge: keep the clearest anchor, update it only if useful, and delete only confirmed duplicates.') }>
          <WandSparkles size={13} /> Review duplicates
        </button>
        <button className="ai-quick-prompt" type="button" disabled={isThinking} onClick={() => void askAnchor('Make the least actionable anchors clearer and more practical without changing their meaning. Propose only changes that are genuinely useful.') }>
          <WandSparkles size={13} /> Make actionable
        </button>
        <button className="ai-quick-prompt" type="button" disabled={isThinking} onClick={() => void askAnchor('Review this workspace and suggest only the most valuable organization or cleanup changes. Do not delete anything unless it is a true duplicate.') }>
          <WandSparkles size={13} /> Suggest cleanup
        </button>
      </div>

      {plan ? (
        <AnchorAgentPlanView
          plan={plan}
          anchors={contextAnchors}
          projects={projects}
          selectedChangeIndexes={selectedChangeIndexes}
          onToggleChange={toggleChange}
          onSelectAll={() => setSelectedChangeIndexes(plan.changes.map((_, index) => index))}
          onClearSelection={() => setSelectedChangeIndexes([])}
          onDismiss={dismissPlan}
          onApply={applySelectedChanges}
        />
      ) : answer ? (
        <div className="ai-insight-response">
          <div className="ai-response-heading">
            <span><Bot size={14} /> Anchor&apos;s plan</span>
            <button className="text-button" type="button" onClick={clearResult}>Clear</button>
          </div>
          <ChatRichText content={answer} />
        </div>
      ) : (
        <div className="ai-insight-empty">
          <Bot size={16} />
          <span>Ask Anchor to inspect, improve, add, or safely clean up your anchors. It will show the proposed diff before making any change.</span>
        </div>
      )}

      <form className="ai-question-form" onSubmit={handleSubmit}>
        <input
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder="Ask Anchor to review or change your anchors…"
          aria-label="Ask Anchor to work on your anchors"
          disabled={isThinking}
        />
        <button className="ai-send-button" type="submit" disabled={isThinking || !question.trim()} aria-label="Ask Anchor">
          {isThinking ? <RefreshCw className="spin" size={15} /> : <Send size={15} />}
        </button>
      </form>
      {error && (
        <div className="ai-inline-error" role="alert">
          <CircleAlert size={14} />
          <span>{error}</span>
          {!ready && <button type="button" onClick={onOpenSettings}>Open Settings</button>}
        </div>
      )}
      <span className="ai-privacy-note"><ShieldCheck size={12} /> Sent to your chosen provider only when you ask. Workspace changes always require your approval.</span>
    </section>
  )
}

function agentFieldLabel(field: keyof AnchorAgentEditableFields): string {
  if (field === 'title') return 'Title'
  if (field === 'body') return 'Context'
  if (field === 'tag') return 'Tag'
  if (field === 'color') return 'Tone'
  return 'Daily rotation'
}

function agentDiffValue(value: unknown): string {
  if (typeof value === 'boolean') return value ? 'Pinned' : 'Not pinned'
  if (typeof value === 'string') return value.trim() || '(empty)'
  return value === undefined || value === null ? '(not set)' : String(value)
}

interface AnchorAgentPlanViewProps {
  plan: AnchorAgentPlan
  anchors: Anchor[]
  projects: Project[]
  selectedChangeIndexes: number[]
  onToggleChange: (index: number) => void
  onSelectAll: () => void
  onClearSelection: () => void
  onDismiss: () => void
  onApply: () => void
}

function AnchorAgentPlanView({
  plan,
  anchors,
  projects,
  selectedChangeIndexes,
  onToggleChange,
  onSelectAll,
  onClearSelection,
  onDismiss,
  onApply,
}: AnchorAgentPlanViewProps) {
  return (
    <div className="ai-agent-plan">
      <div className="ai-agent-plan-header">
        <div>
          <span className="ai-agent-plan-label"><GitFork size={13} /> Proposed workspace diff</span>
          <strong>{plan.changes.length} change{plan.changes.length === 1 ? '' : 's'} ready to review</strong>
        </div>
        <span className="ai-agent-review-badge"><ShieldCheck size={12} /> Approval required</span>
      </div>
      <p className="ai-agent-plan-summary">{plan.summary}</p>
      <div className="ai-agent-plan-controls">
        <span>{selectedChangeIndexes.length} selected</span>
        <button className="text-button" type="button" onClick={onSelectAll}>Select all</button>
        <button className="text-button" type="button" onClick={onClearSelection}>Clear</button>
      </div>
      <div className="ai-agent-change-list">
        {plan.changes.map((change, index) => (
          <AnchorAgentDiff
            change={change}
            anchors={anchors}
            projects={projects}
            selected={selectedChangeIndexes.includes(index)}
            onToggle={() => onToggleChange(index)}
            key={`${change.action}-${change.action === 'add' ? `new-${index}` : change.anchorId}`}
          />
        ))}
      </div>
      <div className="ai-agent-plan-actions">
        <button className="text-button" type="button" onClick={onDismiss}>Discard plan</button>
        <button className="primary-button" type="button" onClick={onApply} disabled={!selectedChangeIndexes.length}>
          <Check size={15} /> Apply {selectedChangeIndexes.length} change{selectedChangeIndexes.length === 1 ? '' : 's'}
        </button>
      </div>
      <small className="ai-agent-legend"><span className="ai-legend-removed">−</span> red is removed/old <span className="ai-legend-added">+</span> green is added/new. Nothing changes until you apply it.</small>
    </div>
  )
}

interface AnchorAgentDiffProps {
  change: AnchorAgentChange
  anchors: Anchor[]
  projects: Project[]
  selected: boolean
  onToggle: () => void
}

function AnchorAgentDiff({ change, anchors, projects, selected, onToggle }: AnchorAgentDiffProps) {
  const originalAnchor = change.action === 'add' ? undefined : anchors.find((anchor) => anchor.id === change.anchorId)
  const isAvailable = change.action === 'add' || Boolean(originalAnchor)
  const title = change.action === 'add'
    ? 'New anchor'
    : `${originalAnchor ? anchorReference(originalAnchor, projects) : 'PROJECT-ANCHOR-0000'} · ${originalAnchor?.title || 'Anchor no longer available'}`
  const fieldNames: (keyof AnchorAgentEditableFields)[] = ['title', 'body', 'tag', 'color', 'pinned']

  return (
    <article className={`ai-agent-change ${change.action} ${selected ? 'selected' : ''} ${isAvailable ? '' : 'stale'}`.trim()}>
      <div className="ai-agent-change-header">
        <label className="ai-agent-change-select">
          <input type="checkbox" checked={selected} disabled={!isAvailable} onChange={onToggle} aria-label={`Approve ${change.action} for ${title}`} />
          <span className="ai-agent-checkbox"><Check size={11} /></span>
        </label>
        <span className={`ai-agent-action-badge ${change.action}`}>
          {change.action === 'add' ? <Plus size={12} /> : change.action === 'delete' ? <Trash2 size={12} /> : <PenLine size={12} />}
          {change.action === 'add' ? 'Add' : change.action === 'delete' ? 'Delete' : 'Update'}
        </span>
        <strong>{title}</strong>
      </div>

      {change.action === 'update' && originalAnchor && (
        <div className="ai-agent-diff-fields">
          {fieldNames.filter((field) => change.changes[field] !== undefined).map((field) => (
            <div className="ai-diff-field" key={field}>
              <span className="ai-diff-field-label">{agentFieldLabel(field)}</span>
              <div className="ai-diff-lines">
                <div className="ai-diff-line removed"><Minus size={13} /><span>{agentDiffValue(originalAnchor[field])}</span></div>
                <div className="ai-diff-line added"><Plus size={13} /><span>{agentDiffValue(change.changes[field])}</span></div>
              </div>
            </div>
          ))}
        </div>
      )}

      {change.action === 'add' && (
        <div className="ai-agent-diff-fields">
          {fieldNames.map((field) => (
            <div className="ai-diff-field" key={field}>
              <span className="ai-diff-field-label">{agentFieldLabel(field)}</span>
              <div className="ai-diff-lines">
                <div className="ai-diff-line added"><Plus size={13} /><span>{agentDiffValue(change.anchor[field])}</span></div>
              </div>
            </div>
          ))}
        </div>
      )}

      {change.action === 'delete' && originalAnchor && (
        <div className="ai-agent-diff-fields">
          <div className="ai-diff-lines">
            <div className="ai-diff-line removed"><Minus size={13} /><span><strong>{anchorReference(originalAnchor, projects)} · {originalAnchor.title}</strong>{originalAnchor.body.trim() ? ` — ${originalAnchor.body.trim()}` : ''}</span></div>
          </div>
        </div>
      )}

      {!isAvailable && <p className="ai-agent-stale-message">This anchor changed or disappeared after the plan was prepared.</p>}
      <small className="ai-agent-change-reason">Why: {change.reason}</small>
    </article>
  )
}

interface AIWriterButtonProps {
  settings: AISettings
  onOpenSettings: () => void
  prompt: string
  onResult: (response: string) => void
  label: string
  disabled?: boolean
}

function AIWriterButton({
  settings,
  onOpenSettings,
  prompt,
  onResult,
  label,
  disabled = false,
}: AIWriterButtonProps) {
  const [isWorking, setIsWorking] = useState(false)
  const [error, setError] = useState<string>()
  const requestControllerRef = useRef<AbortController | undefined>(undefined)
  const ready = isAIReady(settings)

  useEffect(() => () => requestControllerRef.current?.abort(), [])

  const run = async () => {
    if (!ready) {
      setError('Connect AI in Settings first, then Anchor can help shape this draft.')
      return
    }

    requestControllerRef.current?.abort()
    const requestController = new AbortController()
    requestControllerRef.current = requestController
    setIsWorking(true)
    setError(undefined)

    try {
      const response = await completeAIChat(settings, [
        {
          role: 'system',
          content: 'You are Anchor’s writing assistant. Return only one valid JSON object with the exact requested keys. Keep the person’s meaning, remove vagueness, and never invent evidence, credentials, events, or promises.',
        },
        { role: 'user', content: prompt },
      ], requestController.signal)
      onResult(response)
      void notifyAIResponse(`${label} ready`, 'Anchor finished preparing your AI-assisted draft.')
    } catch (requestError) {
      if (requestError instanceof DOMException && requestError.name === 'AbortError') {
        return
      }

      setError(requestError instanceof Error ? requestError.message : 'Anchor could not shape that draft.')
    } finally {
      if (requestControllerRef.current === requestController) {
        requestControllerRef.current = undefined
        setIsWorking(false)
      }
    }
  }

  return (
    <div className="ai-writer-control">
      <button className="ai-writer-button" type="button" onClick={() => void run()} disabled={disabled || isWorking}>
        {isWorking ? <RefreshCw className="spin" size={14} /> : <Sparkles size={14} />}
        {isWorking ? 'Shaping…' : label}
      </button>
      {!ready && <button className="ai-writer-settings" type="button" onClick={onOpenSettings}>Connect AI</button>}
      {error && <span className="ai-writer-error" role="alert">{error}</span>}
    </div>
  )
}

interface AnchorReflectionModalProps {
  anchor: Anchor
  project?: Project
  relatedAnchors: Anchor[]
  settings: AISettings
  onOpenSettings: () => void
  onClose: () => void
}

function AnchorReflectionModal({
  anchor,
  project,
  relatedAnchors,
  settings,
  onOpenSettings,
  onClose,
}: AnchorReflectionModalProps) {
  const [answer, setAnswer] = useState<string>()
  const [question, setQuestion] = useState('')
  const [isThinking, setIsThinking] = useState(false)
  const [error, setError] = useState<string>()
  const requestControllerRef = useRef<AbortController | undefined>(undefined)

  useEffect(() => () => requestControllerRef.current?.abort(), [])

  const ask = async (requestedPrompt: string) => {
    const trimmedPrompt = requestedPrompt.trim()
    if (!trimmedPrompt) return

    if (!isAIReady(settings)) {
      setError('Connect an AI provider, API key, and model in Settings before asking for a reflection.')
      return
    }

    requestControllerRef.current?.abort()
    const requestController = new AbortController()
    requestControllerRef.current = requestController
    setIsThinking(true)
    setError(undefined)
    setQuestion('')

    const related = relatedAnchors
      .filter((item) => item.id !== anchor.id && (item.projectId === anchor.projectId || item.scope === 'global'))
      .slice(0, 8)
      .map((item) => anchorPromptLine(item, item.projectId ? project?.name ?? item.projectId : ''))
      .join('\n')

    try {
      const response = await completeAIChat(settings, [
        {
          role: 'system',
          content: 'You are Anchor’s context coach. Reflect on the supplied anchor with warmth and practical clarity. Suggest ways to use it, test it, or make it actionable without changing the person’s beliefs for them. Do not invent facts or make high-stakes claims. Use concise Markdown.',
        },
        {
          role: 'user',
          content: `ANCHOR\n${anchorPromptLine(anchor, anchor.projectId ? project?.name ?? anchor.projectId : '')}\n\n${project ? `PROJECT\n${project.name}: ${project.description}` : 'SCOPE\nGlobal context'}\n\nRELATED ANCHORS\n${related || '- None yet.'}\n\nREQUEST\n${trimmedPrompt}`,
        },
      ], requestController.signal)
      setAnswer(response)
      void notifyAIResponse('Anchor reflection ready', response)
    } catch (requestError) {
      if (requestError instanceof DOMException && requestError.name === 'AbortError') return
      setError(requestError instanceof Error ? requestError.message : 'Anchor could not reach your AI provider.')
    } finally {
      if (requestControllerRef.current === requestController) {
        requestControllerRef.current = undefined
        setIsThinking(false)
      }
    }
  }

  return (
    <Modal eyebrow="A closer look" title="Reflect on this anchor" onClose={onClose}>
      <div className="anchor-reflection-content">
        <div className="anchor-reflection-source">
          <span className={`context-dot ${anchor.color}`} />
          <div><strong>{anchor.title}</strong><span>{project?.name ?? 'Global context'} · {anchor.tag}</span></div>
        </div>
        <div className="ai-quick-prompts reflection-prompts">
          <button className="ai-quick-prompt" type="button" disabled={isThinking} onClick={() => void ask('Make this anchor more actionable for an ordinary day.')}>Make it actionable</button>
          <button className="ai-quick-prompt" type="button" disabled={isThinking} onClick={() => void ask('What is a healthy way to test or revisit this anchor this week?')}>Test it this week</button>
          <button className="ai-quick-prompt" type="button" disabled={isThinking} onClick={() => void ask('What might I be overlooking when I rely on this anchor?')}>Find a blind spot</button>
        </div>
        {answer ? (
          <div className="ai-insight-response reflection-response">
            <div className="ai-response-heading"><span><Bot size={14} /> Anchor&apos;s reflection</span><button className="text-button" type="button" onClick={() => setAnswer(undefined)}>Clear</button></div>
            <ChatRichText content={answer} />
          </div>
        ) : (
          <div className="ai-insight-empty"><Bot size={16} /><span>Use AI to explore how this reminder can serve you, not to replace your judgment.</span></div>
        )}
        <form className="ai-question-form" onSubmit={(event) => { event.preventDefault(); void ask(question) }}>
          <input value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Ask a question about this anchor…" aria-label="Ask about this anchor" disabled={isThinking} />
          <button className="ai-send-button" type="submit" disabled={isThinking || !question.trim()} aria-label="Ask about this anchor">
            {isThinking ? <RefreshCw className="spin" size={15} /> : <Send size={15} />}
          </button>
        </form>
        {!isAIReady(settings) && (
          <div className="ai-inline-error"><CircleAlert size={14} /><span>AI is not connected yet.</span><button type="button" onClick={onOpenSettings}>Open Settings</button></div>
        )}
        {error && isAIReady(settings) && <div className="ai-inline-error" role="alert"><CircleAlert size={14} /><span>{error}</span></div>}
        <span className="ai-privacy-note"><ShieldCheck size={12} /> Your anchor is sent only to your chosen provider when you ask.</span>
      </div>
    </Modal>
  )
}

interface DecisionViewProps {
  projects: Project[]
  anchors: Anchor[]
  notes: Note[]
  notificationSettings: NotificationSettings
  settings: AISettings
  decisions: Decision[]
  onOpenSettings: () => void
  onSaveDecision: (decision: Decision) => void
  onDeleteDecision: (decisionId: string) => void
}

function anchorPromptLine(anchor: Anchor, projectName = ''): string {
  const evidence = anchor.evidence ? ` [Evidence reference: ${anchor.evidence.label} — ${anchor.evidence.url}]` : ''
  const attachments = anchor.attachments?.length
    ? ` [Attachments: ${anchor.attachments.map((attachment) => `${attachment.name}${attachment.source === 'link' ? ` — ${attachment.url}` : ''}`).join('; ')}]`
    : ''
  const serial = formatAnchorSerial(anchor, projectName || anchor.projectId || '')
  const body = anchor.body.trim()

  return `- ${serial} ${anchor.title}${body ? `: ${body}` : ''}${evidence}${attachments}`
}

function buildAnchorAIContext(anchors: Anchor[], projects: Project[] = []): AnchorAgentContext {
  const maxLength = 12000
  const includedAnchors: Anchor[] = []
  const lines: string[] = []
  let currentLength = 0
  let omittedContextCount = 0

  anchors.some((anchor, index) => {
    const line = anchorPromptLine(anchor, getProject(projects, anchor.projectId)?.name)
    const nextLength = currentLength + line.length + (lines.length ? 1 : 0)

    if (nextLength > maxLength) {
      omittedContextCount = anchors.length - index
      return true
    }

    lines.push(line)
    includedAnchors.push(anchor)
    currentLength = nextLength
    return false
  })

  return {
    text: lines.join('\n') || '- No anchors yet.',
    anchors: includedAnchors,
    omittedCount: omittedContextCount,
  }
}

function decisionSystemPrompt(
  project: Project | undefined,
  projectAnchors: Anchor[],
  globalAnchors: Anchor[],
): string {
  const projectContext = project
    ? `\nImported project: ${project.name}\nProject description: ${project.description}\nProject anchors:\n${projectAnchors.map((anchor) => anchorPromptLine(anchor, project.name)).join('\n') || '- No project anchors yet.'}`
    : '\nNo project was imported. Treat this as a personal, general decision.'
  const globalContext = globalAnchors.length
    ? `\nGlobal context the person chose to keep close:\n${globalAnchors.map((anchor) => anchorPromptLine(anchor)).join('\n')}`
    : ''

  return `You are Anchor, a warm and thoughtful decision companion. Help this person slow down without taking their agency away. Be kind, clear, honest, and thorough. Do not pretend certainty, diagnose them, or make a high-stakes decision on their behalf. Name assumptions and uncertainty plainly.\n\nFor the first response, cover:\n1. What you hear beneath the situation.\n2. The realistic options, including the option to wait or gather more information.\n3. Benefits, costs, risks, and likely short-term and longer-term outcomes for each option.\n4. What could change the recommendation.\n5. A gentle, concrete next step and one question worth sitting with.\n\nUse readable headings and bullets. Keep the tone human rather than clinical. For follow-up questions, answer directly while remembering the full context.${projectContext}${globalContext}`
}

function decisionPreview(decision: Decision): string {
  return decision.title?.replace(/\s+/g, ' ').trim() || decision.situation.replace(/\s+/g, ' ').trim() || 'Untitled decision'
}

function inlineMarkdown(value: string): React.ReactNode {
  const tokens = /(\[[^\]]+\]\(https?:\/\/[^)\s]+\)|\*\*[^*\n]+\*\*|__[^_\n]+__|~~[^~\n]+~~|`[^`\n]+`|\*[^*\n]+\*|_[^_\n]+_)/g

  return value.split(tokens).map((part, index) => {
    const link = part.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/)
    if (link) {
      return <a key={`${part}-${index}`} href={link[2]} target="_blank" rel="noreferrer">{link[1]}</a>
    }

    if ((part.startsWith('**') && part.endsWith('**')) || (part.startsWith('__') && part.endsWith('__'))) {
      return <strong key={`${part}-${index}`}>{part.slice(2, -2)}</strong>
    }

    if (part.startsWith('~~') && part.endsWith('~~')) {
      return <del key={`${part}-${index}`}>{part.slice(2, -2)}</del>
    }

    if (part.startsWith('`') && part.endsWith('`')) {
      return <code key={`${part}-${index}`}>{part.slice(1, -1)}</code>
    }

    if ((part.startsWith('*') && part.endsWith('*')) || (part.startsWith('_') && part.endsWith('_'))) {
      return <em key={`${part}-${index}`}>{part.slice(1, -1)}</em>
    }

    return part
  })
}

function tableCells(value: string): string[] {
  return value.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((cell) => cell.trim())
}

function isTableDivider(cells: string[]): boolean {
  return cells.length > 1 && cells.every((cell) => /^:?-{3,}:?$/.test(cell))
}

function renderInlineLines(lines: string[]): React.ReactNode[] {
  return lines.flatMap((line, index) => index === 0
    ? [inlineMarkdown(line)]
    : [<br key={`line-break-${index}`} />, inlineMarkdown(line)])
}

function ChatRichText({ content }: { content: string }) {
  const blocks: React.ReactNode[] = []
  const paragraphLines: string[] = []
  const listItems: string[] = []
  const quoteLines: string[] = []
  const codeLines: string[] = []
  const tableRows: string[][] = []
  let listType: 'ul' | 'ol' | undefined
  let inCodeBlock = false
  let inTable = false
  let blockIndex = 0

  const flushParagraph = () => {
    if (paragraphLines.length === 0) {
      return
    }

    blocks.push(<p key={`paragraph-${blockIndex++}`}>{renderInlineLines(paragraphLines)}</p>)
    paragraphLines.length = 0
  }

  const flushList = () => {
    if (!listType || listItems.length === 0) {
      return
    }

    const List = listType
    blocks.push(
      <List key={`list-${blockIndex++}`}>
        {listItems.map((item, index) => {
          const task = item.match(/^\[([ xX])\]\s+(.+)$/)
          return task ? (
            <li className={`chat-task-item ${task[1].toLowerCase() === 'x' ? 'checked' : ''}`} key={`${item}-${index}`}>
              <span className="chat-task-marker" aria-hidden="true">{task[1].toLowerCase() === 'x' ? '✓' : ''}</span>
              {inlineMarkdown(task[2])}
            </li>
          ) : <li key={`${item}-${index}`}>{inlineMarkdown(item)}</li>
        })}
      </List>,
    )
    listType = undefined
    listItems.length = 0
  }

  const flushQuote = () => {
    if (quoteLines.length === 0) {
      return
    }

    blocks.push(<blockquote key={`quote-${blockIndex++}`}>{renderInlineLines(quoteLines)}</blockquote>)
    quoteLines.length = 0
  }

  const flushCode = () => {
    if (codeLines.length === 0) {
      return
    }

    blocks.push(<pre key={`code-${blockIndex++}`}><code>{codeLines.join('\n')}</code></pre>)
    codeLines.length = 0
  }

  const flushTable = () => {
    if (tableRows.length === 0) {
      return
    }

    const [header, ...body] = tableRows
    blocks.push(
      <div className="chat-table-wrap" key={`table-${blockIndex++}`}>
        <table>
          <thead>
            <tr>{header.map((cell, index) => <th key={`${cell}-${index}`}>{inlineMarkdown(cell)}</th>)}</tr>
          </thead>
          {body.length > 0 && (
            <tbody>
              {body.map((row, rowIndex) => (
                <tr key={`row-${rowIndex}`}>
                  {row.map((cell, cellIndex) => <td key={`${cell}-${cellIndex}`}>{inlineMarkdown(cell)}</td>)}
                </tr>
              ))}
            </tbody>
          )}
        </table>
      </div>,
    )
    tableRows.length = 0
    inTable = false
  }

  content.split(/\r?\n/).forEach((line, lineIndex, lines) => {
    const trimmedLine = line.trim()

    if (trimmedLine.startsWith('```')) {
      flushParagraph()
      flushList()
      flushQuote()
      flushTable()
      if (inCodeBlock) {
        flushCode()
      }
      inCodeBlock = !inCodeBlock
      return
    }

    if (inCodeBlock) {
      codeLines.push(line)
      return
    }

    const cells = trimmedLine.includes('|') ? tableCells(trimmedLine) : []
    const nextLine = lines[lineIndex + 1]?.trim() ?? ''
    const nextCells = nextLine.includes('|') ? tableCells(nextLine) : []

    if (!inTable && cells.length > 1 && isTableDivider(nextCells)) {
      flushParagraph()
      flushList()
      flushQuote()
      tableRows.push(cells)
      inTable = true
      return
    }

    if (inTable) {
      if (isTableDivider(cells)) {
        return
      }
      if (cells.length > 1) {
        tableRows.push(cells)
        return
      }
      flushTable()
    }

    if (!trimmedLine) {
      flushParagraph()
      flushList()
      flushQuote()
      return
    }

    const heading = trimmedLine.match(/^#{1,3}\s+(.+)$/)
    const quote = trimmedLine.match(/^>\s?(.*)$/)
    const unorderedItem = trimmedLine.match(/^[-*•]\s+(.+)$/)
    const orderedItem = trimmedLine.match(/^\d+[.)]\s+(.+)$/)

    if (/^(?:---+|\*\*\*+|___+)$/.test(trimmedLine)) {
      flushParagraph()
      flushList()
      flushQuote()
      blocks.push(<hr key={`rule-${blockIndex++}`} />)
      return
    }

    if (quote) {
      flushParagraph()
      flushList()
      quoteLines.push(quote[1])
      return
    }

    flushQuote()

    if (heading) {
      flushParagraph()
      flushList()
      blocks.push(<h3 key={`heading-${blockIndex++}`}>{inlineMarkdown(heading[1])}</h3>)
      return
    }

    if (unorderedItem || orderedItem) {
      const nextListType = unorderedItem ? 'ul' : 'ol'

      flushParagraph()
      if (listType && listType !== nextListType) {
        flushList()
      }
      listType = nextListType
      listItems.push((unorderedItem ?? orderedItem)?.[1] ?? '')
      return
    }

    flushList()
    paragraphLines.push(trimmedLine)
  })

  flushParagraph()
  flushList()
  flushQuote()
  flushTable()
  if (inCodeBlock) {
    flushCode()
  }

  return <div className="chat-rich-text">{blocks}</div>
}

interface WalkthroughViewProps {
  anchors: Anchor[]
  projects: Project[]
  notes: Note[]
  decisions: Decision[]
  notificationSettings: NotificationSettings
  settings: AISettings
  onOpenSettings: () => void
  onOpenAnchors: () => void
  onOpenToday: () => void
  onOpenNotes: () => void
  onOpenDecisions: () => void
  onAddAnchor: () => void
  onAddProject: () => void
}

interface WalkthroughContextRecord {
  kind: 'Anchor' | 'Project' | 'Note' | 'Decision'
  text: string
  updatedAt: string
}

interface WalkthroughAIContext {
  text: string
  matchedCount: number
}

const WALKTHROUGH_REFERENCE = `
Anchor actions:
- Add an anchor with the New anchor button (or the + button on mobile). Enter a title and context, choose Global context or a project, then save it.
- Find anchors with the search field or Cmd/Ctrl+K. Search matches titles, context, tags, and IDs.
- Pin an anchor to keep it on Today and receive reminders if notifications are enabled.
- Edit or delete an anchor from its detail view.
- Create a project from Projects or the + button beside Projects. Open a project to add project anchors.
- Write a note from Notes, then save it. Notes can be imported into a decision.
- Use Decision space to enter a situation, optionally import a project, anchors, or note, then select Think this through. Follow-up questions stay in the room.
- In Settings → Notifications choose AI responses, saved anchors, or thoughts, then use a fixed time, selected weekdays, or a repeating interval; Android can deliver scheduled reminders while Anchor is closed.
- Change AI, theme, security, sync, and export/import options in Settings.
`

function truncateForWalkthrough(value: string, maxLength: number): string {
  const normalized = value.replace(/\s+/g, ' ').trim()
  return normalized.length > maxLength ? `${normalized.slice(0, maxLength - 1)}…` : normalized
}

function walkthroughSearchTerms(value: string): string[] {
  return Array.from(new Set(value.toLowerCase().match(/[a-z0-9]{3,}/g) ?? []))
}

function buildWalkthroughAIContext(
  question: string,
  anchors: Anchor[],
  projects: Project[],
  notes: Note[],
  decisions: Decision[],
): WalkthroughAIContext {
  const projectNames = new Map(projects.map((project) => [project.id, project.name]))
  const records: WalkthroughContextRecord[] = [
    ...anchors.map((anchor) => ({
      kind: 'Anchor' as const,
      text: `${anchorPromptLine(anchor, anchor.projectId ? projectNames.get(anchor.projectId) ?? anchor.projectId : '')} [${anchor.projectId ? `Project: ${projectNames.get(anchor.projectId) ?? 'Unknown project'}` : 'Global context'}]`,
      updatedAt: anchor.updatedAt,
    })),
    ...projects.map((project) => ({
      kind: 'Project' as const,
      text: `- ${formatEntitySerial('P', project.serialNumber)} ${project.name}: ${truncateForWalkthrough(project.description, 600) || 'No description.'}`,
      updatedAt: project.updatedAt ?? project.createdAt,
    })),
    ...notes.map((note) => ({
      kind: 'Note' as const,
      text: `- ${formatEntitySerial('N', note.serialNumber)} ${note.title}: ${truncateForWalkthrough(note.content, 1_800)}`,
      updatedAt: note.updatedAt,
    })),
    ...decisions.map((decision) => ({
      kind: 'Decision' as const,
      text: `- ${formatEntitySerial('D', decision.serialNumber)} ${decisionPreview(decision)}: ${truncateForWalkthrough(`${decision.situation} ${decision.additionalContext} ${decision.messages.slice(-6).map((message) => `${message.role}: ${message.content}`).join(' ')}`, 2_400)}`,
      updatedAt: decision.updatedAt,
    })),
  ]
  const terms = walkthroughSearchTerms(question)
  const rankedRecords = records
    .map((record, index) => {
      const haystack = `${record.kind} ${record.text}`.toLowerCase()
      const score = terms.reduce((total, term) => total + (haystack.includes(term) ? 1 : 0), 0)
      return { record, score, index }
    })
    .filter(({ score }) => terms.length === 0 || score > 0)
    .sort((first, second) => second.score - first.score || Date.parse(second.record.updatedAt) - Date.parse(first.record.updatedAt) || first.index - second.index)
  const scoredRecords = rankedRecords.length > 0
    ? rankedRecords
    : records
      .map((record, index) => ({ record, score: 0, index }))
      .sort((first, second) => Date.parse(second.record.updatedAt) - Date.parse(first.record.updatedAt) || first.index - second.index)

  const selected: WalkthroughContextRecord[] = []
  let length = 0
  for (const { record } of scoredRecords) {
    const nextLength = length + record.text.length + 12
    if (nextLength > 14_000) continue
    selected.push(record)
    length = nextLength
    if (selected.length >= 18) break
  }

  const grouped = selected.reduce<Record<WalkthroughContextRecord['kind'], string[]>>((groups, record) => {
    groups[record.kind].push(record.text)
    return groups
  }, { Anchor: [], Project: [], Note: [], Decision: [] })
  const sections = (Object.keys(grouped) as WalkthroughContextRecord['kind'][])
    .filter((kind) => grouped[kind].length > 0)
    .map((kind) => `${kind.toUpperCase()}S\n${grouped[kind].join('\n')}`)

  const hasDirectMatches = terms.length > 0 && rankedRecords.length > 0
  const contextLabel = terms.length > 0 && !hasDirectMatches ? 'RECENT WORKSPACE RECORDS (NO DIRECT MATCH)' : 'WORKSPACE RECORDS'

  return {
    text: `${contextLabel}\nWORKSPACE TOTALS\n- Anchors: ${anchors.length}\n- Projects: ${projects.length}\n- Notes: ${notes.length}\n- Decisions: ${decisions.length}\n\n${sections.join('\n\n') || '- No workspace records yet.'}`,
    matchedCount: terms.length ? rankedRecords.length : selected.length,
  }
}

function WalkthroughView({
  anchors,
  projects,
  notes,
  decisions,
  notificationSettings,
  settings,
  onOpenSettings,
  onOpenAnchors,
  onOpenToday,
  onOpenNotes,
  onOpenDecisions,
  onAddAnchor,
  onAddProject,
}: WalkthroughViewProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [question, setQuestion] = useState('')
  const [isThinking, setIsThinking] = useState(false)
  const [error, setError] = useState<string>()
  const [matchedCount, setMatchedCount] = useState<number>()
  const [toolCalls, setToolCalls] = useState<string[]>([])
  const [aiCollapsed, setAICollapsed] = useStoredBoolean('anchor-walkthrough-ai-collapsed-v1', false)
  const requestControllerRef = useRef<AbortController | undefined>(undefined)
  const connectionReady = isAIReady(settings)
  const workspaceTools = useMemo(
    () => createWorkspaceToolset({ anchors, projects, notes, decisions, notifications: notificationSettings }),
    [anchors, decisions, notes, notificationSettings, projects],
  )

  useEffect(() => () => requestControllerRef.current?.abort(), [])

  const ask = async (value: string) => {
    const trimmedQuestion = value.trim()
    if (!trimmedQuestion) return

    if (!connectionReady) {
      setError('Connect AI in Settings.')
      return
    }

    const context = buildWalkthroughAIContext(trimmedQuestion, anchors, projects, notes, decisions)
    const userMessage: ChatMessage = {
      id: createId('message'),
      serialNumber: nextSerialNumber(messages),
      role: 'user',
      content: trimmedQuestion,
      createdAt: new Date().toISOString(),
    }
    const nextMessages = [...messages, userMessage]
    const aiMessages: AIMessage[] = [
      ...messages.map((message) => ({ role: message.role, content: message.content })),
      {
        role: 'user',
        content: `QUESTION\n${trimmedQuestion}\n\nSTARTING WORKSPACE SNAPSHOT\n${context.text}`,
      },
    ]

    requestControllerRef.current?.abort()
    const requestController = new AbortController()
    requestControllerRef.current = requestController
    setMessages(nextMessages)
    setQuestion('')
    setMatchedCount(context.matchedCount)
    setToolCalls([])
    setError(undefined)
    setIsThinking(true)

    try {
      const agentResult = await runAIToolAgent(settings, {
        systemPrompt: `You are Anchor's concise in-app guide and workspace librarian. Answer the question directly. For how-to questions, give exact clicks or keyboard actions in order. For workspace questions, use only the supplied records and local tool results. Say when the information is not present. Never invent records, features, or facts. Keep answers short and use Markdown when it improves scanning.\n\nAPP REFERENCE${WALKTHROUGH_REFERENCE}`,
        messages: aiMessages,
        tools: workspaceTools.definitions,
        executeTool: workspaceTools.execute,
        signal: requestController.signal,
      })
      setToolCalls(agentResult.toolCalls)
      const response = agentResult.answer
      setMessages([...nextMessages, {
        id: createId('message'),
        serialNumber: nextSerialNumber(nextMessages),
        role: 'assistant',
        content: response,
        createdAt: new Date().toISOString(),
      }])
      void notifyAIResponse('Walkthrough answer ready', response)
    } catch (requestError) {
      if (requestError instanceof DOMException && requestError.name === 'AbortError') return
      setError(requestError instanceof Error ? requestError.message : 'AI could not answer.')
    } finally {
      if (requestControllerRef.current === requestController) {
        requestControllerRef.current = undefined
        setIsThinking(false)
      }
    }
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void ask(question)
  }

  const clearChat = () => {
    requestControllerRef.current?.abort()
    requestControllerRef.current = undefined
    setMessages([])
    setQuestion('')
    setMatchedCount(undefined)
    setToolCalls([])
    setError(undefined)
    setIsThinking(false)
  }

  return (
    <div className="walkthrough-view page-enter">
      <div className="page-heading walkthrough-heading">
        <h1>Walkthrough<span className="accent-dot">.</span></h1>
      </div>

      <div className="walkthrough-layout">
        <section className="walkthrough-guide" aria-labelledby="walkthrough-guide-title">
          <div className="walkthrough-section-heading">
            <h2 id="walkthrough-guide-title">Do it</h2>
            <span>Exact actions</span>
          </div>
          <div className="walkthrough-card-grid">
            <WalkthroughAction
              number="01"
              icon={CirclePlus}
              title="Capture an anchor"
              steps={['Click New anchor (or + on mobile).', 'Enter a title and context.', 'Choose Global or a project.', 'Save anchor.']}
              action="Add anchor"
              onAction={onAddAnchor}
            />
            <WalkthroughAction
              number="02"
              icon={FolderKanban}
              title="Organize a project"
              steps={['Open Projects.', 'Create a project.', 'Open it.', 'Add project anchors.']}
              action="New project"
              onAction={onAddProject}
            />
            <WalkthroughAction
              number="03"
              icon={GitFork}
              title="Work through a decision"
              steps={['Open Decision space.', 'Enter the situation.', 'Import context if useful.', 'Click Think this through.']}
              action="Open decisions"
              onAction={onOpenDecisions}
            />
            <WalkthroughAction
              number="04"
              icon={NotebookPen}
              title="Write a note"
              steps={['Open Notes.', 'Choose New note.', 'Write the thought.', 'Save note.']}
              action="Open notes"
              onAction={onOpenNotes}
            />
            <WalkthroughAction
              number="05"
              icon={Search}
              title="Find and keep something close"
              steps={['Press Cmd/Ctrl+K.', 'Search title, context, tag, or ID.', 'Open the result.', 'Pin it for Today.']}
              action="Find anchors"
              onAction={onOpenAnchors}
            />
            <WalkthroughAction
              number="06"
              icon={Pin}
              title="Return to what matters"
              steps={['Pin an anchor.', 'Open Today.', 'Read the pinned anchor.', 'Mark it remembered when done.']}
              action="Open Today"
              onAction={onOpenToday}
            />
            <WalkthroughAction
              number="07"
              icon={Settings2}
              title="Back up or connect"
              steps={['Open Settings.', 'Use AI to connect a provider.', 'Use Data to export or import.', 'Use Sync for another device.']}
              action="Open settings"
              onAction={onOpenSettings}
            />
          </div>
        </section>

        <section className={`walkthrough-ai-card ${aiCollapsed ? 'collapsed' : ''}`} aria-labelledby="walkthrough-ai-title">
          <div className="walkthrough-ai-header">
            <div className="walkthrough-ai-title">
              <span className="walkthrough-ai-icon"><Bot size={18} /></span>
              <h2 id="walkthrough-ai-title">Ask Anchor</h2>
            </div>
            <div className="walkthrough-ai-actions">
              {!aiCollapsed && matchedCount !== undefined && <span className="walkthrough-context-count">{matchedCount} matching record{matchedCount === 1 ? '' : 's'}</span>}
              {!aiCollapsed && toolCalls.length > 0 && <span className="walkthrough-context-count">{toolCalls.length} local lookup{toolCalls.length === 1 ? '' : 's'}</span>}
              {!aiCollapsed && <button className="text-button" type="button" onClick={clearChat} disabled={!messages.length && !isThinking}>Clear</button>}
              <button
                className="walkthrough-ai-collapse"
                type="button"
                aria-expanded={!aiCollapsed}
                aria-controls="walkthrough-ai-panel"
                aria-label={aiCollapsed ? 'Expand Ask Anchor' : 'Collapse Ask Anchor'}
                title={aiCollapsed ? 'Expand Ask Anchor' : 'Collapse Ask Anchor'}
                onClick={() => setAICollapsed((collapsed) => !collapsed)}
              >
                {aiCollapsed ? <PanelRightOpen size={15} /> : <PanelRightClose size={15} />}
              </button>
            </div>
          </div>
          {!aiCollapsed && <div id="walkthrough-ai-panel" className="walkthrough-ai-panel">
          <div className="walkthrough-ai-messages" aria-live="polite">
            {messages.length === 0 ? (
              <div className="walkthrough-ai-empty">
                <Bot size={22} />
                <strong>Ask anything.</strong>
              </div>
            ) : messages.map((message) => (
              <div className={`walkthrough-message ${message.role}`} key={message.id}>
                <span className="walkthrough-message-label">{message.role === 'assistant' ? 'Anchor' : 'You'}</span>
                {message.role === 'assistant' ? <ChatRichText content={message.content} /> : <p>{message.content}</p>}
              </div>
            ))}
            {isThinking && (
              <div className="walkthrough-message assistant" aria-label="Anchor is thinking">
                <span className="walkthrough-message-label">Anchor</span>
                <span className="typing-dots"><i /><i /><i /></span>
              </div>
            )}
          </div>
          <form className="walkthrough-ai-composer" onSubmit={handleSubmit}>
            <textarea
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder="Ask about Anchor or your workspace…"
              aria-label="Ask Anchor anything"
              rows={3}
              disabled={isThinking}
            />
            <button className="send-button" type="submit" disabled={isThinking || !question.trim()} aria-label="Ask Anchor">
              {isThinking ? <RefreshCw className="spin" size={16} /> : <Send size={16} />}
            </button>
          </form>
          <div className="walkthrough-quick-questions">
            {['How do I add an anchor?', 'What is in my workspace?', 'How do I use decisions?'].map((prompt) => (
              <button className="walkthrough-quick-question" type="button" key={prompt} onClick={() => void ask(prompt)} disabled={isThinking}>
                {prompt}
              </button>
            ))}
          </div>
          {!connectionReady && (
            <div className="walkthrough-ai-connection" role="status">
              <span>AI not connected</span>
              <button type="button" onClick={onOpenSettings}>Connect AI <ArrowUpRight size={13} /></button>
            </div>
          )}
          {error && <div className="walkthrough-ai-error" role="alert"><CircleAlert size={14} /><span>{error}</span></div>}
          </div>}
        </section>
      </div>
    </div>
  )
}

interface WalkthroughActionProps {
  number: string
  icon: LucideIcon
  title: string
  steps: string[]
  action: string
  onAction: () => void
}

function WalkthroughAction({ number, icon: Icon, title, steps, action, onAction }: WalkthroughActionProps) {
  return (
    <article className="walkthrough-action-card">
      <div className="walkthrough-action-heading">
        <span className="walkthrough-action-number">{number}</span>
        <Icon size={17} />
        <h3>{title}</h3>
      </div>
      <ol>
        {steps.map((step) => <li key={step}>{step}</li>)}
      </ol>
      <button className="walkthrough-action-button" type="button" onClick={onAction}>
        {action} <ArrowUpRight size={14} />
      </button>
    </article>
  )
}

interface NoteImportSelectProps {
  notes: Note[]
  target: 'situation' | 'context'
  onImport: (note: Note, target: 'situation' | 'context') => void
}

function NoteImportSelect({ notes, target, onImport }: NoteImportSelectProps) {
  const targetLabel = target === 'situation' ? 'the situation' : 'more context'

  return (
    <div className="decision-note-picker">
      <NotebookPen size={12} aria-hidden="true" />
      <select
        value=""
        disabled={!notes.length}
        onChange={(event) => {
          const note = notes.find((item) => item.id === event.target.value)
          if (note) onImport(note, target)
        }}
        aria-label={`Import a note into ${targetLabel}`}
        title={`Import a note into ${targetLabel}`}
      >
        <option value="">{notes.length ? 'Import note' : 'No saved notes'}</option>
        {notes.map((note) => <option value={note.id} key={note.id}>{formatEntitySerial('N', note.serialNumber)} · {note.title}</option>)}
      </select>
    </div>
  )
}

interface AnchorImportPickerProps {
  anchors: Anchor[]
  projects: Project[]
  selectedIds: string[]
  onChange: (ids: string[]) => void
}

function AnchorImportPicker({ anchors, projects, selectedIds, onChange }: AnchorImportPickerProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const pickerRef = useRef<HTMLDivElement>(null)
  const visibleAnchors = useMemo(
    () => filterAnchors(anchors, 'all', undefined, searchTerm, projects).slice(0, 40),
    [anchors, projects, searchTerm],
  )
  const selectedAnchors = useMemo(
    () => selectedIds.map((id) => anchors.find((anchor) => anchor.id === id)).filter((anchor): anchor is Anchor => Boolean(anchor)),
    [anchors, selectedIds],
  )

  useEffect(() => {
    if (!isOpen) return undefined

    const handlePointerDown = (event: PointerEvent) => {
      if (!pickerRef.current?.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    return () => document.removeEventListener('pointerdown', handlePointerDown)
  }, [isOpen])

  const toggleAnchor = (anchorId: string) => {
    onChange(selectedIds.includes(anchorId)
      ? selectedIds.filter((id) => id !== anchorId)
      : [...selectedIds, anchorId])
  }

  const selectVisible = () => {
    const nextIds = Array.from(new Set([...selectedIds, ...visibleAnchors.map((anchor) => anchor.id)]))
    onChange(nextIds)
  }

  const clearSelection = () => onChange([])

  return (
    <div className="anchor-import-picker" ref={pickerRef}>
      <button
        className={`anchor-import-trigger ${selectedAnchors.length ? 'selected' : ''}`}
        type="button"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        onClick={() => setIsOpen((open) => !open)}
      >
        <Layers3 size={14} />
        <span>{selectedAnchors.length ? `${selectedAnchors.length} anchor${selectedAnchors.length === 1 ? '' : 's'} imported` : 'Import anchors'}</span>
        <ChevronDown size={14} />
      </button>
      {isOpen && (
        <div className="anchor-import-menu" role="dialog" aria-label="Import anchors into this decision">
          <div className="anchor-import-search">
            <Search size={14} />
            <input
              autoFocus
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              onKeyDown={(event) => { if (event.key === 'Escape') setIsOpen(false) }}
              placeholder="Search title, context, tag, or ID"
              aria-label="Search anchors to import"
            />
          </div>
          <div className="anchor-import-menu-actions">
            <span>{selectedAnchors.length} selected · {visibleAnchors.length} shown</span>
            <button type="button" onClick={selectVisible} disabled={!visibleAnchors.length}>Select shown</button>
            <button type="button" onClick={clearSelection} disabled={!selectedIds.length}>Clear</button>
          </div>
          <div className="anchor-import-options" role="listbox" aria-multiselectable="true">
            {visibleAnchors.length > 0 ? visibleAnchors.map((anchor) => {
              const selected = selectedIds.includes(anchor.id)
              return (
                <button
                  className={`anchor-import-option ${selected ? 'selected' : ''}`}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  key={anchor.id}
                  onClick={() => toggleAnchor(anchor.id)}
                >
                  <span className="anchor-import-check">{selected && <Check size={12} />}</span>
                  <span className={`context-dot ${anchor.color}`} />
                  <span className="anchor-import-option-copy">
                    <strong><span className="record-number">{anchorReference(anchor, projects)}</span>{anchor.title}</strong>
                    <small>{anchor.scope === 'global' ? 'Global context' : 'Project context'} · {anchor.tag}</small>
                  </span>
                </button>
              )
            }) : (
              <div className="anchor-import-empty"><SearchX size={16} /><span>No matching anchors.</span></div>
            )}
          </div>
          <div className="anchor-import-footer">
            <span>{selectedAnchors.length ? 'These anchors will guide the conversation.' : 'Choose one or several anchors to bring into the room.'}</span>
            <button type="button" onClick={() => setIsOpen(false)}>Done</button>
          </div>
        </div>
      )}
    </div>
  )
}

function decisionDraftFromDecision(decision?: Decision): DecisionDraft {
  return {
    activeDecisionId: decision?.id,
    activeDecisionSerialNumber: decision?.serialNumber,
    projectId: decision?.projectId ?? '',
    projectImported: Boolean(decision?.projectId),
    importedNoteIds: decision?.noteIds ?? [],
    importedAnchorIds: decision?.anchorIds ?? [],
    title: decision?.title ?? '',
    situation: decision?.situation ?? '',
    additionalContext: decision?.additionalContext ?? '',
    messages: decision?.messages ?? [],
    chatInput: '',
  }
}

function decisionDraftHasContent(value: DecisionDraft): boolean {
  return Boolean(
    value.title.trim() ||
    value.situation.trim() ||
    value.additionalContext.trim() ||
    value.chatInput.trim() ||
    value.projectId ||
    value.projectImported ||
    value.importedNoteIds.length ||
    value.importedAnchorIds.length ||
    value.messages.length,
  )
}

function decisionDraftsMatch(first: DecisionDraft, second: DecisionDraft): boolean {
  return serializeDraftValue(first) === serializeDraftValue(second)
}

function DecisionView({
  projects,
  anchors,
  notes,
  notificationSettings,
  settings,
  decisions,
  onOpenSettings,
  onSaveDecision,
  onDeleteDecision,
}: DecisionViewProps) {
  const firstDecision = decisions[0]
  const initialDecisionDraft = decisionDraftFromDecision(firstDecision)
  const decisionBaselineRef = useRef(initialDecisionDraft)
  const [decisionDraft, setDecisionDraft, hasDraft, clearDraft] = useAutosavedDraft(
    'decision:current',
    'decision',
    initialDecisionDraft,
    (value) => !decisionDraftsMatch(value, decisionBaselineRef.current) && decisionDraftHasContent(value),
  )
  const decisionDraftRef = useRef(decisionDraft)
  useEffect(() => {
    decisionDraftRef.current = decisionDraft
  }, [decisionDraft])
  const activeDecisionId = decisionDraft.activeDecisionId
  const projectId = decisionDraft.projectId
  const projectImported = decisionDraft.projectImported
  const decisionTitle = decisionDraft.title
  const situation = decisionDraft.situation
  const additionalContext = decisionDraft.additionalContext
  const messages = decisionDraft.messages
  const chatInput = decisionDraft.chatInput
  const updateDecisionDraft = (changes: Partial<DecisionDraft>) => {
    setDecisionDraft((current) => ({ ...current, ...changes }))
  }
  const [briefCollapsed, setBriefCollapsed] = useStoredBoolean('anchor-decision-brief-collapsed-v1', false)
  const [historyCollapsed, setHistoryCollapsed] = useStoredBoolean('anchor-decision-history-collapsed-v1', true)
  const [copiedMessageId, setCopiedMessageId] = useState<string>()
  const [isThinking, setIsThinking] = useState(false)
  const [toolCalls, setToolCalls] = useState<string[]>([])
  const [error, setError] = useState<string>()
  const requestControllerRef = useRef<AbortController | undefined>(undefined)
  const chatMessagesRef = useRef<HTMLDivElement>(null)
  const selectedProject = getProject(projects, projectId)
  const projectAnchors = projectImported && selectedProject
    ? anchors.filter((anchor) => anchor.projectId === selectedProject.id)
    : []
  const importedAnchors = decisionDraft.importedAnchorIds
    .map((anchorId) => anchors.find((anchor) => anchor.id === anchorId))
    .filter((anchor): anchor is Anchor => Boolean(anchor))
  const globalAnchors = anchors.filter((anchor) => anchor.scope === 'global' && anchor.pinned).slice(0, 6)
  const provider = AI_PROVIDERS.find((item) => item.id === settings.providerId)
  const connectionReady = Boolean(settings.apiKey.trim() && settings.model.trim() && (!provider?.requiresAccountId || settings.accountId.trim()))
  const workspaceTools = useMemo(
    () => createWorkspaceToolset({ anchors, projects, notes, decisions, notifications: notificationSettings }),
    [anchors, decisions, notes, notificationSettings, projects],
  )

  useEffect(() => {
    const chatMessages = chatMessagesRef.current
    if (chatMessages) {
      chatMessages.scrollTop = chatMessages.scrollHeight
    }
  }, [messages, isThinking])

  const saveCurrentDecision = (nextMessages: ChatMessage[], changes: Partial<DecisionDraft> = {}) => {
    const now = new Date().toISOString()
    const currentDraft = decisionDraftRef.current
    const existingDecision = decisions.find((decision) => decision.id === currentDraft.activeDecisionId)
    const id = currentDraft.activeDecisionId ?? createId('decision')
    const serialNumber = existingDecision?.serialNumber ?? currentDraft.activeDecisionSerialNumber ?? nextSerialNumber(decisions)
    const nextDraft: DecisionDraft = {
      ...currentDraft,
      ...changes,
      activeDecisionId: id,
      activeDecisionSerialNumber: serialNumber,
      messages: nextMessages,
    }

    decisionBaselineRef.current = nextDraft
    decisionDraftRef.current = nextDraft
    setDecisionDraft(nextDraft)
    clearDraft(nextDraft)
    onSaveDecision({
      id,
      serialNumber,
      title: nextDraft.title.trim() || undefined,
      projectId: nextDraft.projectImported && nextDraft.projectId ? nextDraft.projectId : undefined,
      noteIds: nextDraft.importedNoteIds,
      anchorIds: nextDraft.importedAnchorIds,
      situation: nextDraft.situation.trim(),
      additionalContext: nextDraft.additionalContext.trim(),
      messages: nextMessages,
      createdAt: existingDecision?.createdAt ?? now,
      updatedAt: now,
    })
  }

  const buildUserPrompt = () => {
    const importedContext = selectedProject && projectImported
      ? `\n\nIMPORTED PROJECT CONTEXT\nProject: ${selectedProject.name}\nDescription: ${selectedProject.description}\nAnchors:\n${projectAnchors.map((anchor) => anchorPromptLine(anchor, selectedProject.name)).join('\n') || '- None yet.'}`
      : ''
    const globalContextText = globalAnchors.length
      ? `\n\nGLOBAL ANCHORS\n${globalAnchors.map((anchor) => anchorPromptLine(anchor)).join('\n')}`
      : ''
    const importedAnchorsText = importedAnchors.length
      ? `\n\nIMPORTED ANCHORS\n${importedAnchors.map((anchor) => anchorPromptLine(anchor, getProject(projects, anchor.projectId)?.name)).join('\n')}`
      : ''

    return `I want to think this through carefully.\n\nSITUATION\n${situation.trim()}\n\nMORE CONTEXT\n${additionalContext.trim() || 'No additional context yet.'}${importedContext}${globalContextText}${importedAnchorsText}`
  }

  const sendToAI = async (content: string) => {
    const trimmedContent = content.trim()

    if (!trimmedContent) {
      return
    }

    if (!connectionReady) {
      setError('Anchor needs a provider, API key, and model before it can think with you. You can connect one in Settings.')
      return
    }

    const userMessage: ChatMessage = {
      id: createId('message'),
      serialNumber: nextSerialNumber(messages),
      role: 'user',
      content: trimmedContent,
      createdAt: new Date().toISOString(),
    }
    const nextMessages = [...messages, userMessage]
    const aiMessages: AIMessage[] = nextMessages.map((message) => ({ role: message.role, content: message.content }))

    requestControllerRef.current?.abort()
    const requestController = new AbortController()

    requestControllerRef.current = requestController
    setError(undefined)
    setToolCalls([])
    saveCurrentDecision(nextMessages, { chatInput: '' })
    setIsThinking(true)

    try {
      const agentResult = await runAIToolAgent(settings, {
        systemPrompt: `${decisionSystemPrompt(selectedProject && projectImported ? selectedProject : undefined, projectAnchors, globalAnchors)}\n\nCURRENT DECISION CONTEXT\n${buildUserPrompt()}`,
        messages: aiMessages,
        tools: workspaceTools.definitions,
        executeTool: workspaceTools.execute,
        signal: requestController.signal,
      })
      setToolCalls(agentResult.toolCalls)
      const response = agentResult.answer
      const assistantMessage: ChatMessage = {
        id: createId('message'),
        serialNumber: nextSerialNumber(nextMessages),
        role: 'assistant',
        content: response,
        createdAt: new Date().toISOString(),
      }
      const completedMessages = [...nextMessages, assistantMessage]

      saveCurrentDecision(completedMessages, { chatInput: '' })
      void notifyAIResponse('Anchor replied', response)
    } catch (requestError) {
      if (requestError instanceof DOMException && requestError.name === 'AbortError') {
        return
      }

      setError(requestError instanceof Error ? requestError.message : 'Anchor could not reach that provider. Please check Settings and try again.')
    } finally {
      if (requestControllerRef.current === requestController) {
        requestControllerRef.current = undefined
        setIsThinking(false)
      }
    }
  }

  const handleAnalyze = (initialMessage = chatInput) => {
    if (!situation.trim()) {
      setError('Start with the situation that is asking for your attention.')
      return
    }

    void sendToAI(initialMessage.trim() || 'Help me think this through.')
  }

  const handleChatSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!messages.length) {
      handleAnalyze(chatInput)
      return
    }

    void sendToAI(chatInput)
  }

  const clearChat = () => {
    requestControllerRef.current?.abort()
    requestControllerRef.current = undefined
    setIsThinking(false)
    if (activeDecisionId) {
      saveCurrentDecision([], { chatInput: '' })
    } else {
      updateDecisionDraft({ messages: [], chatInput: '' })
    }
    setCopiedMessageId(undefined)
    setToolCalls([])
    setError(undefined)
  }

  const copyMessage = async (message: ChatMessage) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(message.content)
      } else {
        const textArea = document.createElement('textarea')
        textArea.value = message.content
        textArea.setAttribute('readonly', '')
        textArea.style.position = 'fixed'
        textArea.style.opacity = '0'
        document.body.appendChild(textArea)
        try {
          textArea.select()
          if (!document.execCommand('copy')) {
            throw new Error('Clipboard access was not available.')
          }
        } finally {
          textArea.remove()
        }
      }
      setCopiedMessageId(message.id)
      window.setTimeout(() => {
        setCopiedMessageId((currentId) => currentId === message.id ? undefined : currentId)
      }, 1800)
    } catch {
      setError('Could not copy that message. Please select and copy it manually.')
    }
  }

  const importNoteInto = (note: Note, target: 'situation' | 'context') => {
    const noteBlock = `From note — ${note.title}\n${note.content.trim()}`
    setDecisionDraft((current) => {
      const currentText = target === 'situation' ? current.situation : current.additionalContext
      const nextText = currentText.includes(noteBlock)
        ? currentText
        : `${currentText.trim() ? `${currentText.trim()}\n\n` : ''}${noteBlock}`.slice(0, target === 'situation' ? 1200 : 1800)

      return {
        ...current,
        ...(target === 'situation' ? { situation: nextText } : { additionalContext: nextText }),
        importedNoteIds: current.importedNoteIds.includes(note.id)
          ? current.importedNoteIds
          : [...current.importedNoteIds, note.id],
      }
    })
    setError(undefined)
  }

  const startNewDecision = () => {
    requestControllerRef.current?.abort()
    requestControllerRef.current = undefined
    setIsThinking(false)
    setToolCalls([])
    setBriefCollapsed(false)
    const emptyDraft = decisionDraftFromDecision()
    decisionBaselineRef.current = emptyDraft
    decisionDraftRef.current = emptyDraft
    clearDraft(emptyDraft)
    setDecisionDraft(emptyDraft)
    setError(undefined)
  }

  const loadDecision = (decision: Decision) => {
    requestControllerRef.current?.abort()
    requestControllerRef.current = undefined
    setIsThinking(false)
    setToolCalls([])
    setBriefCollapsed(false)
    const loadedDraft = decisionDraftFromDecision(decision)
    decisionBaselineRef.current = loadedDraft
    decisionDraftRef.current = loadedDraft
    clearDraft(loadedDraft)
    setDecisionDraft(loadedDraft)
    setError(undefined)
  }

  const discardDecisionDraft = () => {
    const savedDecision = activeDecisionId
      ? decisions.find((decision) => decision.id === activeDecisionId)
      : undefined
    const resetDraft = decisionDraftFromDecision(savedDecision)
    decisionBaselineRef.current = resetDraft
    decisionDraftRef.current = resetDraft
    clearDraft(resetDraft)
    setDecisionDraft(resetDraft)
    setError(undefined)
  }

  return (
    <div className="decision-view page-enter">
      <div className="page-heading decision-heading">
        <h1>Decision space<span className="accent-dot">.</span></h1>
        <button className="secondary-button" type="button" onClick={startNewDecision}>
          <RotateCcw size={16} />
          New decision
        </button>
      </div>

      <div className={`decision-layout ${briefCollapsed ? 'brief-collapsed' : ''} ${historyCollapsed ? 'history-collapsed' : ''}`}>
        <aside className="decision-history-sidebar" aria-label="Decision room history">
          <div className="decision-history-sidebar-header">
            <div>
              <p className="eyebrow">Saved thinking</p>
              <h2>Chat history</h2>
            </div>
            <span className="decision-history-count">{decisions.length}</span>
            <button
              className="history-collapse-toggle"
              type="button"
              aria-label={historyCollapsed ? 'Expand saved thinking sidebar' : 'Collapse saved thinking sidebar'}
              title={historyCollapsed ? 'Expand saved thinking sidebar' : 'Collapse saved thinking sidebar'}
              aria-expanded={!historyCollapsed}
              onClick={() => setHistoryCollapsed((collapsed) => !collapsed)}
            >
              {historyCollapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
            </button>
          </div>
          <button className="decision-new-room" type="button" onClick={startNewDecision}>
            <Plus size={15} />
            New decision room
          </button>
          {decisions.length > 0 ? (
            <div className="decision-history-sidebar-list">
              {decisions.map((decision) => (
                <div
                  className={`decision-history-item-wrap ${activeDecisionId === decision.id ? 'active' : ''}`}
                  key={decision.id}
                >
                  <button
                    className="decision-history-item"
                    type="button"
                    onClick={() => loadDecision(decision)}
                  >
                    <span className="history-orb"><MessageCircle size={13} /></span>
                    <span className="decision-history-copy">
                      <strong><span className="record-number">{formatEntitySerial('D', decision.serialNumber)}</span>{decisionPreview(decision)}</strong>
                      <small title={`Created ${formatTimestamp(decision.createdAt)} · Updated ${formatTimestamp(decision.updatedAt)}`}>
                        {formatUpdatedAt(decision.updatedAt)}
                      </small>
                    </span>
                  </button>
                  <button
                    className="decision-delete-btn"
                    type="button"
                    aria-label="Remove decision room"
                    title="Remove decision room"
                    onClick={(event) => {
                      event.stopPropagation()
                      if (activeDecisionId === decision.id) {
                        startNewDecision()
                      }
                      onDeleteDecision(decision.id)
                    }}
                  >
                    <X size={13} />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="decision-history-empty">
              <MessageCircle size={20} aria-hidden="true" />
              <strong>No rooms yet</strong>
              <span>Each thing you think through gets its own room here.</span>
            </div>
          )}
        </aside>
        <section className="decision-brief">
          <div className="decision-panel-heading">
            <span className="step-badge" aria-hidden="true"><WandSparkles size={17} /></span>
            <div>
              <h2>Context</h2>
            </div>
            <button
              className="brief-collapse-toggle"
              type="button"
              aria-label={briefCollapsed ? 'Expand decision setup' : 'Collapse decision setup'}
              title={briefCollapsed ? 'Expand decision setup' : 'Collapse decision setup'}
              onClick={() => setBriefCollapsed((collapsed) => !collapsed)}
            >
              {briefCollapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
            </button>
          </div>
          {hasDraft && <DraftNotice onDiscard={discardDecisionDraft} />}

          <label className="form-field decision-field">
            <span>Room name <em>optional · editable later</em></span>
            <input
              value={decisionTitle}
              onChange={(event) => updateDecisionDraft({ title: event.target.value })}
              placeholder="e.g. Should I take the new role?"
              maxLength={100}
            />
          </label>

          <label className="form-field decision-field">
            <span>Bring in a project <em>optional</em></span>
            <div className="decision-project-picker">
              <div className="select-wrap">
                <select
                  value={projectId}
                  onChange={(event) => {
                    updateDecisionDraft({ projectId: event.target.value, projectImported: false })
                  }}
                >
                  <option value="">No project — just me</option>
                  {projects.map((project) => (
                    <option value={project.id} key={project.id}>{formatEntitySerial('P', project.serialNumber)} · {project.name}</option>
                  ))}
                </select>
                <ChevronDown size={15} />
              </div>
              <button
                className={`import-project-button ${projectImported ? 'imported' : ''}`}
                type="button"
                disabled={!selectedProject}
                onClick={() => updateDecisionDraft({ projectImported: true })}
              >
                {projectImported ? <Check size={14} /> : <Plus size={14} />}
                {projectImported ? 'Imported' : 'Import'}
              </button>
            </div>
          </label>

          <div className="form-field decision-field">
            <div className="form-field-label-row">
              <span>Bring in anchors <em>optional · choose one or more</em></span>
            </div>
            <AnchorImportPicker
              anchors={anchors}
              projects={projects}
              selectedIds={decisionDraft.importedAnchorIds}
              onChange={(anchorIds) => updateDecisionDraft({ importedAnchorIds: anchorIds })}
            />
            {importedAnchors.length > 0 && (
              <div className="decision-imported-anchors">
                {importedAnchors.map((anchor) => (
                  <span key={anchor.id}>
                    <span className={`context-dot ${anchor.color}`} />
                    <strong>{anchorReference(anchor, projects)}</strong> {anchor.title}
                  </span>
                ))}
              </div>
            )}
          </div>

          {projectImported && selectedProject && (
            <div className="imported-context">
              <div className="imported-context-header">
                <span className={`mini-project-icon ${selectedProject.color}`}>
                  <ProjectIcon icon={selectedProject.icon} size={15} />
                </span>
                <div>
                  <strong>{selectedProject.name} is in the room.</strong>
                  <span>{projectAnchors.length} project anchor{projectAnchors.length === 1 ? '' : 's'} will guide the conversation.</span>
                </div>
              </div>
              {projectAnchors.length > 0 && (
                <div className="imported-anchor-list">
                  {projectAnchors.slice(0, 3).map((anchor) => (
                    <span key={anchor.id}><span className={`context-dot ${anchor.color}`} />{anchor.title}</span>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="form-field decision-field">
            <div className="form-field-label-row">
              <label htmlFor="decision-situation">The situation</label>
              <div className="decision-field-actions">
                <NoteImportSelect notes={notes} target="situation" onImport={importNoteInto} />
                <button
                  className="field-clear-button"
                  type="button"
                  disabled={!situation.trim()}
                  onClick={() => {
                    updateDecisionDraft({ situation: '' })
                    setError(undefined)
                  }}
                  aria-label="Clear situation"
                  title="Clear situation"
                >
                  <X size={12} /> Clear
                </button>
              </div>
            </div>
            <textarea
              id="decision-situation"
              className="decision-situation-input"
              value={situation}
              onChange={(event) => updateDecisionDraft({ situation: event.target.value })}
              placeholder="What happened? What choice is in front of you?"
              rows={5}
              maxLength={1200}
            />
            <small>{situation.length}/1200</small>
          </div>
          <div className="form-field decision-field">
            <div className="form-field-label-row">
              <label htmlFor="decision-context">More context <em>optional</em></label>
              <div className="decision-field-actions">
                <NoteImportSelect notes={notes} target="context" onImport={importNoteInto} />
                <button
                  className="field-clear-button"
                  type="button"
                  disabled={!additionalContext.trim()}
                  onClick={() => {
                    updateDecisionDraft({ additionalContext: '' })
                    setError(undefined)
                  }}
                  aria-label="Clear more context"
                  title="Clear more context"
                >
                  <X size={12} /> Clear
                </button>
              </div>
            </div>
            <textarea
              id="decision-context"
              className="decision-context-input"
              value={additionalContext}
              onChange={(event) => updateDecisionDraft({ additionalContext: event.target.value })}
              placeholder="What have you tried? What are you worried might happen?"
              rows={4}
              maxLength={1800}
            />
            <small>{additionalContext.length}/1800</small>
          </div>

          <div className={`decision-connection-note ${connectionReady ? 'ready' : ''}`}>
            <span className="connection-dot" />
            <div>
              <strong>{connectionReady ? `Ready · ${provider?.name ?? 'AI'}` : 'AI not connected'}</strong>
              {connectionReady && <span>{settings.model}</span>}
            </div>
            {!connectionReady && (
              <button type="button" onClick={onOpenSettings}>Connect AI <ArrowUpRight size={13} /></button>
            )}
          </div>

          {error && (
            <div className="decision-error" role="alert">
              <CircleAlert size={15} />
              <span>{error}</span>
            </div>
          )}

          <button className="primary-button decision-submit" type="button" onClick={() => handleAnalyze()} disabled={!situation.trim() || isThinking}>
            {isThinking ? <RefreshCw className="spin" size={16} /> : <WandSparkles size={16} />}
            {isThinking ? 'Thinking with you…' : 'Think this through'}
          </button>
        </section>

        <section className="decision-chat">
          <div className="chat-header">
            <div className="chat-title">
              <span className="chat-bot-mark"><Bot size={18} /></span>
              <div>
                <strong>Anchor companion</strong>
                {toolCalls.length > 0 && <small className="decision-tool-status">{toolCalls.length} local workspace lookup{toolCalls.length === 1 ? '' : 's'}</small>}
              </div>
            </div>
            <div className="chat-header-actions">
              <button
                className="text-button chat-clear-button"
                type="button"
                onClick={clearChat}
                disabled={!messages.length && !isThinking}
              >
                <Trash2 size={14} /> Clear chat
              </button>
              <button className={`connection-pill ${connectionReady ? 'connected' : ''}`} type="button" onClick={onOpenSettings}>
                <span className="connection-pill-dot" />
                <span>{connectionReady ? `${provider?.name ?? 'AI'} · ${settings.model}` : 'Connect AI'}</span>
                <ChevronRight size={13} />
              </button>
            </div>
          </div>

          <div ref={chatMessagesRef} className="chat-messages" aria-live="polite">
            {messages.length === 0 ? (
              <div className="chat-welcome">
                <div className="chat-welcome-icon"><Bot size={22} /></div>
                <h2>Ask Anchor</h2>
              </div>
            ) : (
              messages.map((message) => (
                <div className={`chat-message-row ${message.role}`} key={message.id}>
                  <span className="chat-message-avatar">
                    {message.role === 'assistant' ? <Bot size={15} /> : <UserRound size={15} />}
                  </span>
                  <div className="chat-message-bubble">
                    <button
                      className={`chat-copy-button ${copiedMessageId === message.id ? 'copied' : ''}`}
                      type="button"
                      onClick={() => void copyMessage(message)}
                      aria-label={copiedMessageId === message.id ? 'Message copied' : 'Copy message'}
                      title={copiedMessageId === message.id ? 'Copied' : 'Copy message'}
                    >
                      {copiedMessageId === message.id ? <Check size={13} /> : <Copy size={13} />}
                    </button>
                    <span className="chat-message-label">{message.role === 'assistant' ? 'Anchor' : 'You'}</span>
                    <span className="chat-message-meta">
                      <span>{formatEntitySerial('M', message.serialNumber)}</span>
                      <time dateTime={message.createdAt} title={formatTimestamp(message.createdAt)}>{formatTimestamp(message.createdAt)}</time>
                    </span>
                    {message.role === 'assistant' ? <ChatRichText content={message.content} /> : <p>{message.content}</p>}
                  </div>
                </div>
              ))
            )}
            {isThinking && (
              <div className="chat-message-row assistant">
                <span className="chat-message-avatar"><Bot size={15} /></span>
                <div className="chat-message-bubble typing-bubble" aria-label="Anchor is thinking">
                  <span className="chat-message-label">Anchor is thinking</span>
                  <span className="typing-dots"><i /><i /><i /></span>
                </div>
              </div>
            )}
          </div>

          <form className="chat-composer" onSubmit={handleChatSubmit}>
            <textarea
              value={chatInput}
              onChange={(event) => updateDecisionDraft({ chatInput: event.target.value })}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
                  event.preventDefault()
                  event.currentTarget.form?.requestSubmit()
                }
              }}
              placeholder={messages.length ? 'Ask a follow-up or add what just came to mind…' : 'Your first message will be the situation above…'}
              rows={2}
              disabled={isThinking}
              aria-label="Message Anchor"
            />
            <div className="chat-composer-footer">
              <span className="chat-shortcut">⌘ / Ctrl + Enter to send</span>
              <button className="send-button" type="submit" disabled={isThinking || (!chatInput.trim() && messages.length > 0)} aria-label="Send message">
                {isThinking ? <RefreshCw className="spin" size={16} /> : <Send size={16} />}
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  )
}

interface NoteEditorProps {
  note?: Note
  settings: AISettings
  onOpenSettings: () => void
  onSave: (note: Note) => void
  onDelete: (noteId: string) => void
}

function NoteEditor({ note, settings, onOpenSettings, onSave, onDelete }: NoteEditorProps) {
  const initialDraft: NoteDraft = {
    title: note?.title ?? '',
    content: note?.content ?? '',
  }
  const [draft, setDraft, hasDraft, clearDraft] = useAutosavedDraft(
    note ? `note:edit:${note.id}` : 'note:new',
    'note',
    initialDraft,
    (value) => note
      ? value.title !== note.title || value.content !== note.content
      : Boolean(value.title.trim() || value.content.trim()),
  )
  const updateDraft = (changes: Partial<NoteDraft>) => {
    setDraft((current) => ({ ...current, ...changes }))
  }
  const discardDraft = () => {
    clearDraft(initialDraft)
    setDraft(initialDraft)
  }
  const [error, setError] = useState<string>()

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmedContent = draft.content.trim()

    if (!trimmedContent) {
      setError('Write something before saving this note.')
      return
    }

    const now = new Date().toISOString()
    const fallbackTitle = trimmedContent.split(/\r?\n/)[0]?.slice(0, 80) || 'Untitled note'

    clearDraft()
    onSave({
      id: note?.id ?? createId('note'),
      title: draft.title.trim() || fallbackTitle,
      content: trimmedContent,
      createdAt: note?.createdAt ?? now,
      updatedAt: now,
    })
    setError(undefined)
  }

  return (
    <form className="note-editor-form" onSubmit={handleSubmit}>
      <div className="note-editor-heading">
        <div>
          <p className="eyebrow">{note ? 'Edit note' : 'New note'}</p>
          <h2>{draft.title.trim() || 'A place to put it down'}</h2>
        </div>
        {note && (
          <EntityIdentity
            prefix="N"
            serialNumber={note.serialNumber}
            id={note.id}
            createdAt={note.createdAt}
            updatedAt={note.updatedAt}
            exact
          />
        )}
      </div>
      {hasDraft && <DraftNotice onDiscard={discardDraft} />}
      <label className="form-field" htmlFor="note-title">
        <span>Title <em>optional</em></span>
        <input
          id="note-title"
          value={draft.title}
          onChange={(event) => {
            updateDraft({ title: event.target.value })
            setError(undefined)
          }}
          placeholder="Give this note a name"
          maxLength={120}
        />
      </label>
      <label className="form-field" htmlFor="note-content">
        <span>Note</span>
        <textarea
          id="note-content"
          value={draft.content}
          onChange={(event) => {
            updateDraft({ content: event.target.value })
            setError(undefined)
          }}
          placeholder="Write anything you want to remember…"
          rows={15}
          maxLength={12000}
          autoFocus={!note}
        />
        <small className="note-character-count">{draft.content.length}/12000</small>
      </label>
      <AIWriterButton
        settings={settings}
        onOpenSettings={onOpenSettings}
        label="Shape with AI"
        disabled={!draft.title.trim() && !draft.content.trim()}
        prompt={`Shape this note into clear, useful writing while preserving everything meaningful. Return only JSON with exactly these keys: title and content. Do not invent facts or remove important details.\n\nTITLE\n${draft.title || '(empty)'}\n\nNOTE\n${draft.content}`}
        onResult={(response) => {
          const aiDraft = parseNoteDraft(response)
          updateDraft({ title: aiDraft.title, content: aiDraft.content })
        }}
      />
      {error && <div className="settings-error" role="alert"><CircleAlert size={14} /> <span>{error}</span></div>}
      <div className="note-editor-footer">
        {note ? (
          <button
            className="text-button note-delete-button"
            type="button"
            onClick={() => {
              // No confirm: the toast offers Undo.
              clearDraft()
              onDelete(note.id)
            }}
          >
            <Trash2 size={14} /> Delete note
          </button>
        ) : <span />}
        <button className="primary-button" type="submit">
          <Check size={15} /> Save note
        </button>
      </div>
    </form>
  )
}

interface NotesViewProps {
  notes: Note[]
  settings: AISettings
  onOpenSettings: () => void
  onSaveNote: (note: Note) => void
  onDeleteNote: (noteId: string) => void
}

function NotesView({ notes, settings, onOpenSettings, onSaveNote, onDeleteNote }: NotesViewProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useStoredBoolean('anchor-notes-sidebar-collapsed-v1', false)
  const [activeNoteId, setActiveNoteId] = useState<string | undefined>(() => {
    const latestDraft = listDrafts<NoteDraft>('note')[0]

    if (latestDraft?.key === 'note:new') {
      return undefined
    }

    const draftNoteId = latestDraft?.key.startsWith('note:edit:')
      ? latestDraft.key.slice('note:edit:'.length)
      : undefined

    return draftNoteId && notes.some((note) => note.id === draftNoteId)
      ? draftNoteId
      : notes[0]?.id
  })
  const [query, setQuery] = useState('')
  const sortedNotes = useMemo(
    () => [...notes].sort((first, second) => second.updatedAt.localeCompare(first.updatedAt)),
    [notes],
  )
  const filteredNotes = sortedNotes.filter((note) => {
    const normalizedQuery = query.trim().toLocaleLowerCase()
    return !normalizedQuery || `${note.title} ${note.content}`.toLocaleLowerCase().includes(normalizedQuery)
  })
  const activeNote = notes.find((note) => note.id === activeNoteId)

  return (
    <div className="notes-view page-enter">
      <div className="page-heading notes-heading">
        <div>
          <p className="eyebrow">A place for whatever is on your mind</p>
          <h1>Notes<span className="accent-dot">.</span></h1>
          <p className="page-subtitle">Keep quick thoughts, working material, lists, and anything you may want to bring into a decision later.</p>
        </div>
        <button className="primary-button" type="button" onClick={() => setActiveNoteId(undefined)}>
          <Plus size={16} /> New note
        </button>
      </div>

      <AIInsightCard
        className="notes-ai-card"
        eyebrow="Your notes, understood"
        title="Find the thread in what you wrote"
        description="Ask Anchor to summarize your notes, spot themes, or turn loose material into a practical next step."
        context={buildNotesAIContext(notes)}
        prompts={[
          { label: 'Summarize my notes', prompt: 'Summarize the most important points in these notes without losing useful nuance.' },
          { label: 'Find a pattern', prompt: 'What themes, questions, or tensions repeat across these notes?' },
          { label: 'Make them actionable', prompt: 'Turn these notes into three small, practical next steps.' },
        ]}
        settings={settings}
        onOpenSettings={onOpenSettings}
      />

      <div className={`notes-layout ${sidebarCollapsed ? 'notes-sidebar-collapsed' : ''}`}>
        <aside className="notes-list-card">
          <div className="notes-list-heading">
            <div>
              <strong>Your notes</strong>
              <span>{notes.length} {notes.length === 1 ? 'note' : 'notes'}</span>
            </div>
            <button
              className="notes-sidebar-toggle"
              type="button"
              aria-label={sidebarCollapsed ? 'Expand notes sidebar' : 'Collapse notes sidebar'}
              title={sidebarCollapsed ? 'Expand notes sidebar' : 'Collapse notes sidebar'}
              aria-expanded={!sidebarCollapsed}
              onClick={() => setSidebarCollapsed((collapsed) => !collapsed)}
            >
              {sidebarCollapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
            </button>
          </div>
          <label className="notes-search">
            <Search size={15} />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search notes"
              aria-label="Search notes"
            />
          </label>
          <div className="notes-list">
            {filteredNotes.length > 0 ? filteredNotes.map((note) => (
              <button
                className={`note-list-item ${activeNoteId === note.id ? 'active' : ''}`}
                type="button"
                key={note.id}
                title={`ID: ${note.id}`}
                onClick={() => setActiveNoteId(note.id)}
              >
                <span className="note-list-item-topline">
                  <strong><span className="record-number">{formatEntitySerial('N', note.serialNumber)}</span>{note.title}</strong>
                  <small title={`Updated ${formatTimestamp(note.updatedAt)}`}>{formatUpdatedAt(note.updatedAt)}</small>
                </span>
                <span>{note.content.replace(/\s+/g, ' ').trim()}</span>
              </button>
            )) : (
              <div className="notes-list-empty">
                <NotebookPen size={18} aria-hidden="true" />
                <strong>{notes.length ? 'No matches' : 'No notes yet'}</strong>
                <span>{notes.length ? 'Try other words, or clear the search.' : 'Write one in the editor and it will be kept here.'}</span>
              </div>
            )}
          </div>
        </aside>

        <section className="notes-editor-card">
          <NoteEditor
            key={activeNoteId ?? 'new-note'}
            note={activeNote}
            settings={settings}
            onOpenSettings={onOpenSettings}
            onSave={(note) => {
              onSaveNote(note)
              setActiveNoteId(note.id)
            }}
            onDelete={(noteId) => {
              onDeleteNote(noteId)
              setActiveNoteId(sortedNotes.find((note) => note.id !== noteId)?.id)
            }}
          />
        </section>
      </div>
    </div>
  )
}

interface JournalViewProps {
  initialDraft?: { title: string; content: string }
  entries: JournalEntry[]
  onSaveEntry: (entry: JournalEntry) => void
  onDeleteEntry: (entryId: string) => void
}

function JournalView({ initialDraft, entries, onSaveEntry, onDeleteEntry }: JournalViewProps) {
  const [askConfirm, confirmDialog] = useConfirm()
  const dateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
  const today = dateKey(new Date())
  const [selectedDate, setSelectedDate] = useState(today)
  const [visibleMonth, setVisibleMonth] = useState(() => new Date(`${today}T12:00:00`))
  const [activeId, setActiveId] = useState<string>()
  const [query, setQuery] = useState('')
  const activeEntry = entries.find((entry) => entry.id === activeId)
  const [title, setTitle] = useState(initialDraft?.title ?? '')
  const [content, setContent] = useState(initialDraft?.content ?? '')
  const [entryDate, setEntryDate] = useState(today)
  const [attachments, setAttachments] = useState<AnchorAttachment[]>([])
  const selectedDateLabel = new Date(`${selectedDate}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })
  const entryCounts = useMemo(() => entries.reduce<Record<string, number>>((counts, entry) => {
    counts[entry.entryDate] = (counts[entry.entryDate] ?? 0) + 1
    return counts
  }, {}), [entries])
  const monthDays = useMemo(() => {
    const first = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), 1)
    const start = new Date(first)
    start.setDate(1 - first.getDay())
    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(start)
      date.setDate(start.getDate() + index)
      return { key: dateKey(date), day: date.getDate(), inMonth: date.getMonth() === first.getMonth() }
    })
  }, [visibleMonth])
  const selectedEntries = entries
    .filter((entry) => entry.entryDate === selectedDate)
    .filter((entry) => !query.trim() || `${entry.title} ${entry.content}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))

  const selectEntry = (entry?: JournalEntry, date = selectedDate) => {
    setActiveId(entry?.id)
    setTitle(entry?.title ?? '')
    setContent(entry?.content ?? '')
    setEntryDate(entry?.entryDate ?? date)
    setAttachments(entry?.attachments ?? [])
  }
  const selectDate = (date: string) => {
    setSelectedDate(date)
    selectEntry(undefined, date)
  }
  const addEntryForSelectedDate = () => selectEntry(undefined, selectedDate)

  const saveEntry = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!content.trim() && !title.trim() && !attachments.length) return
    const now = new Date().toISOString()
    const id = activeEntry?.id ?? createId('journal')
    const nextEntry: JournalEntry = {
      id,
      serialNumber: activeEntry?.serialNumber,
      title: title.trim() || `Journal — ${entryDate}`,
      content: content.trim(),
      entryDate,
      attachments,
      createdAt: activeEntry?.createdAt ?? now,
      updatedAt: now,
    }
    if (activeEntry) {
      const retainedIds = new Set(attachments.map((attachment) => attachment.id))
      removeLocalAnchorAttachments(activeEntry.attachments.filter((attachment) => !retainedIds.has(attachment.id)))
    }
    onSaveEntry(nextEntry)
    setSelectedDate(entryDate)
    setActiveId(id)
    setTitle(nextEntry.title)
  }

  return (
    <div className="notes-view journal-view page-enter">
      <div className="page-heading notes-heading">
        <div><p className="eyebrow">A private record of your days</p><h1>Journal<span className="accent-dot">.</span></h1><p className="page-subtitle">Choose a day, then make as many entries as it needs. Keep the moments with their photos, videos, audio, and files.</p></div>
        <button className="primary-button" type="button" onClick={addEntryForSelectedDate}><Plus size={16} /> New entry</button>
      </div>
      <div className="notes-layout journal-layout">
        <aside className="notes-list-card journal-calendar-card">
          <div className="journal-calendar-heading"><button className="icon-button" type="button" aria-label="Previous month" onClick={() => setVisibleMonth((month) => new Date(month.getFullYear(), month.getMonth() - 1, 1))}><ChevronLeft size={17} /></button><strong>{visibleMonth.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</strong><button className="icon-button" type="button" aria-label="Next month" onClick={() => setVisibleMonth((month) => new Date(month.getFullYear(), month.getMonth() + 1, 1))}><ChevronRight size={17} /></button></div>
          <div className="journal-weekdays">{['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, index) => <span key={`${day}-${index}`}>{day}</span>)}</div>
          <div className="journal-calendar-grid">{monthDays.map(({ key, day, inMonth }) => <button className={`journal-day ${inMonth ? '' : 'outside'} ${key === selectedDate ? 'selected' : ''} ${key === today ? 'today' : ''}`} type="button" key={key} onClick={() => selectDate(key)} aria-label={`${key}${entryCounts[key] ? `, ${entryCounts[key]} entries` : ''}`}><span>{day}</span>{entryCounts[key] ? <small>{entryCounts[key] > 9 ? '9+' : entryCounts[key]}</small> : null}</button>)}</div>
          <div className="journal-day-list-heading"><div><strong>{selectedDateLabel}</strong><span>{entryCounts[selectedDate] ?? 0} {(entryCounts[selectedDate] ?? 0) === 1 ? 'entry' : 'entries'}</span></div><button className="journal-add-day" type="button" onClick={addEntryForSelectedDate} aria-label={`Add entry for ${selectedDateLabel}`}><Plus size={16} /></button></div>
          <label className="notes-search journal-search"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search this day" aria-label="Search selected day" /></label>
          <div className="notes-list journal-day-list">{selectedEntries.length ? selectedEntries.map((entry) => <button className={`note-list-item ${activeId === entry.id ? 'active' : ''}`} type="button" key={entry.id} onClick={() => selectEntry(entry)}><span className="note-list-item-topline"><strong><span className="record-number">{formatEntitySerial('J', entry.serialNumber)}</span>{entry.title}</strong><small>{formatUpdatedAt(entry.updatedAt)}</small></span><span>{entry.content.replace(/\s+/g, ' ').trim() || `${entry.attachments.length} attachment${entry.attachments.length === 1 ? '' : 's'}`}</span></button>) : <div className="notes-list-empty"><BookOpenText size={18} aria-hidden="true" /><strong>{query ? 'No matches' : 'Nothing written yet'}</strong><span>{query ? 'Try other words, or clear the search.' : 'Begin this day in the editor.'}</span></div>}</div>
        </aside>
        <section className="notes-editor-card">
          <form className="note-editor-form journal-editor-form" onSubmit={saveEntry}>
            <div className="note-editor-heading"><h2>{activeEntry ? 'Edit journal entry' : `New entry · ${selectedDateLabel}`}</h2><span className="note-editor-date">{activeEntry ? formatUpdatedAt(activeEntry.updatedAt) : 'Ready when you are'}</span></div>
            <div className="journal-title-row"><label className="form-field"><span>Date</span><input type="date" value={entryDate} onChange={(event) => setEntryDate(event.target.value)} required /></label><label className="form-field"><span>Title <em>optional</em></span><input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="What marked this moment?" maxLength={160} /></label></div>
            <label className="form-field journal-content-field"><span>Write freely</span><textarea value={content} onChange={(event) => setContent(event.target.value)} placeholder="What happened? What did you notice, feel, or want to remember?" maxLength={30000} /></label>
            <AnchorAttachmentEditor attachments={attachments} originalAttachmentIds={activeEntry?.attachments.map((attachment) => attachment.id)} onChange={setAttachments} />
            <div className="note-editor-footer">{activeEntry ? <button className="text-button note-delete-button" type="button" onClick={async () => {
              // A confirm, not Undo: deleting an entry also removes its attachment files.
              const entryId = activeEntry.id
              const confirmed = await askConfirm({ eyebrow: 'Journal', title: 'Delete this journal entry?', children: <p>Its text and attachments are removed. This cannot be undone.</p>, confirmLabel: 'Delete entry', tone: 'danger' })
              if (confirmed) { onDeleteEntry(entryId); selectEntry(undefined, selectedDate) }
            }}><Trash2 size={14} /> Delete entry</button> : <span />}<button className="primary-button" type="submit"><Check size={15} /> Save entry</button></div>
          </form>
        </section>
      </div>
      {confirmDialog}
    </div>
  )
}

interface SettingsViewProps {
  profile: UserProfile
  security: SecuritySettings
  settings: AISettings
  notificationSettings: NotificationSettings
  availableModels: AIModel[]
  modelsLoading: boolean
  modelsError?: string
  theme: ThemeChoice
  onThemeChange: (theme: ThemeChoice) => void
  onSettingsChange: (changes: Partial<AISettings>) => void
  onNotificationsChange: (changes: Partial<NotificationSettings>) => void
  onEnableNotifications: () => Promise<void>
  onSave: () => void
  onRefreshModels: () => void
  onReset: () => void
  onSaveProfile: (profile: UserProfile) => void
  onSavePin: (pin: string) => Promise<void>
  onRemovePin: () => void
  onLockNow: () => void
  onExportWorkspace: () => void
  onImportWorkspace: (file: File, mode: ImportMode) => Promise<string | undefined>
  updateInfo?: AppUpdateInfo
  checkingUpdates: boolean
  onCheckUpdates: () => void
  onOpenUpdateModal: () => void
  syncSettings: SyncSettings
  syncBusy: boolean
  onSaveSyncSettings: (settings: SyncSettings) => void
  onTriggerSync: () => Promise<void>
  onTestDropbox: (token: string, vaultName?: string) => Promise<string>
  relativeTimeNow: number
}

const SETTINGS_SECTIONS = [
  { id: 'profile', number: '01', label: 'Personal space' },
  { id: 'plan', number: '02', label: 'Plan' },
  { id: 'appearance', number: '03', label: 'Appearance' },
  { id: 'security', number: '04', label: 'Device PIN' },
  { id: 'ai', number: '05', label: 'AI connection' },
  { id: 'notifications', number: '06', label: 'Notifications' },
  { id: 'updates', number: '07', label: 'Updates & about' },
  { id: 'sync', number: '08', label: 'Cloud sync' },
  { id: 'data', number: '09', label: 'Workspace data' },
] as const

/** Jump links for the long Settings column: a sticky list on wide screens, a compact menu on phones. */
function SettingsIndex() {
  const jumpTo = (id: string) => {
    const section = document.getElementById(`settings-${id}`)
    if (!section) return
    const smooth = !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    section.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' })
    section.focus({ preventScroll: true })
  }
  return (
    <nav className="settings-index" aria-label="Settings sections">
      <ol className="settings-index-list">
        {SETTINGS_SECTIONS.map((section) => (
          <li key={section.id}>
            <a
              href={`#settings-${section.id}`}
              onClick={(event) => {
                event.preventDefault()
                jumpTo(section.id)
              }}
            >
              <span className="settings-index-number">{section.number}</span>
              {section.label}
            </a>
          </li>
        ))}
      </ol>
      <label className="form-field settings-index-jump">
        <span>Jump to</span>
        <span className="select-wrap">
          <select
            value=""
            onChange={(event) => {
              if (event.target.value) jumpTo(event.target.value)
            }}
          >
            <option value="">Choose a section</option>
            {SETTINGS_SECTIONS.map((section) => (
              <option value={section.id} key={section.id}>{section.number} {section.label}</option>
            ))}
          </select>
          <ChevronDown size={15} aria-hidden="true" />
        </span>
      </label>
    </nav>
  )
}

function SettingsView({
  profile,
  security,
  settings,
  notificationSettings,
  availableModels,
  modelsLoading,
  modelsError,
  theme,
  onThemeChange,
  onSettingsChange,
  onNotificationsChange,
  onEnableNotifications,
  onSave,
  onRefreshModels,
  onReset,
  onSaveProfile,
  onSavePin,
  onRemovePin,
  onLockNow,
  onExportWorkspace,
  onImportWorkspace,
  updateInfo,
  checkingUpdates,
  onCheckUpdates,
  onOpenUpdateModal,
  syncSettings,
  syncBusy,
  onSaveSyncSettings,
  onTriggerSync,
  onTestDropbox,
  relativeTimeNow,
}: SettingsViewProps) {
  const [showKey, setShowKey] = useState(false)
  const [profileName, setProfileName, hasProfileDraft, clearProfileDraft] = useAutosavedDraft(
    'profile:name',
    'profile',
    profile.name,
    (value) => value.trim() !== profile.name.trim(),
  )
  const [profileError, setProfileError] = useState<string>()
  const [profileSaved, setProfileSaved] = useState(false)
  const [pin, setPin] = useState('')
  const [pinConfirmation, setPinConfirmation] = useState('')
  const [pinError, setPinError] = useState<string>()
  const [pinSaved, setPinSaved] = useState(false)
  const [pinBusy, setPinBusy] = useState(false)
  const [pendingImport, setPendingImport] = useState<File>()
  const [dataBusy, setDataBusy] = useState(false)
  const [dataError, setDataError] = useState<string>()
  const [dataMessage, setDataMessage] = useState<string>()
  const [syncDraft, setSyncDraft] = useState<SyncSettings>(syncSettings)
  const [showSyncToken, setShowSyncToken] = useState(false)
  const [testResult, setTestResult] = useState<{ success: boolean; message: string }>()
  const [testingDropbox, setTestingDropbox] = useState(false)
  const [revokingDropbox, setRevokingDropbox] = useState(false)
  const importInputRef = useRef<HTMLInputElement>(null)
  const provider = AI_PROVIDERS.find((item) => item.id === settings.providerId) ?? AI_PROVIDERS[0]
  const hasManagedDropboxApp = syncDraft.dropboxAppKey === DEFAULT_DROPBOX_APP_KEY
  const dropboxConnected = Boolean(
    syncDraft.dropboxAccessToken?.trim() ||
    syncDraft.dropboxRefreshToken?.trim() ||
    syncSettings.dropboxAccessToken?.trim() ||
    syncSettings.dropboxRefreshToken?.trim(),
  )
  const dropboxOAuthInProgress = testingDropbox && syncSettings.lastSyncStatus === 'syncing'

  const saveProfile = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const name = profileName.trim()

    if (!name) {
      setProfileError('Tell me what to call you before saving.')
      setProfileSaved(false)
      return
    }

    clearProfileDraft(name)
    onSaveProfile({ name })
    setProfileName(name)
    setProfileError(undefined)
    setProfileSaved(true)
  }

  const chooseImportFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]

    if (!file) {
      return
    }

    setPendingImport(file)
    setDataError(undefined)
    setDataMessage(undefined)
  }

  const saveDevicePin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!isValidPin(pin)) {
      setPinError('A device PIN must be 4 to 6 digits.')
      setPinSaved(false)
      return
    }

    if (pin !== pinConfirmation) {
      setPinError('Those PINs do not match yet.')
      setPinSaved(false)
      return
    }

    setPinBusy(true)
    setPinError(undefined)

    try {
      await onSavePin(pin)
      setPin('')
      setPinConfirmation('')
      setPinSaved(true)
    } catch (pinSaveError) {
      setPinError(pinSaveError instanceof Error ? pinSaveError.message : 'The device PIN could not be saved.')
      setPinSaved(false)
    } finally {
      setPinBusy(false)
    }
  }

  const removeDevicePin = () => {
    onRemovePin()
    setPinSaved(false)
    setPinError(undefined)
  }

  const importFile = async (mode: ImportMode) => {
    if (!pendingImport) {
      return
    }

    setDataBusy(true)
    setDataError(undefined)
    setDataMessage(undefined)

    try {
      const message = await onImportWorkspace(pendingImport, mode)
      if (message === undefined) return
      setDataMessage(message)
      setPendingImport(undefined)
      if (importInputRef.current) {
        importInputRef.current.value = ''
      }
    } catch (importError) {
      setDataError(importError instanceof Error ? importError.message : 'That backup could not be imported.')
    } finally {
      setDataBusy(false)
    }
  }
  const revokeDropbox = async () => {
    if (!dropboxConnected) {
      return
    }

    setRevokingDropbox(true)
    setTestResult(undefined)

    const revokeSettings: SyncSettings = {
      ...syncDraft,
      dropboxAccessToken: syncDraft.dropboxAccessToken || syncSettings.dropboxAccessToken,
      dropboxRefreshToken: syncDraft.dropboxRefreshToken || syncSettings.dropboxRefreshToken,
      dropboxTokenExpiresAt: syncDraft.dropboxTokenExpiresAt || syncSettings.dropboxTokenExpiresAt,
      dropboxAccountId: syncDraft.dropboxAccountId || syncSettings.dropboxAccountId,
    }

    try {
      await revokeDropboxAccess(revokeSettings)
      setTestResult({ success: true, message: 'Dropbox access revoked.' })
    } catch (revokeError) {
      setTestResult({
        success: false,
        message: `Local Dropbox credentials were cleared, but remote revocation could not be confirmed: ${revokeError instanceof Error ? revokeError.message : 'request failed.'}`,
      })
    } finally {
      const disconnected = normalizeSyncSettings({
        ...syncDraft,
        enabled: false,
        provider: 'dropbox',
        dropboxAccessToken: undefined,
        dropboxRefreshToken: undefined,
        dropboxTokenExpiresAt: undefined,
        dropboxAccountId: undefined,
        lastSyncedAt: undefined,
        lastSyncStatus: 'idle',
        lastSyncMessage: 'Dropbox access revoked.',
      })
      setSyncDraft(disconnected)
      onSaveSyncSettings(disconnected)
      setRevokingDropbox(false)
    }
  }

  const plan = usePlan()
  const currentModelIsLoaded = availableModels.some((model) => model.id === settings.model)

  return (
    <div className="settings-view page-enter">
      <div className="page-heading settings-heading">
        <div>
          <p className="eyebrow">A space that works your way</p>
          <h1>Settings, dear {displayName(profile.name)}<span className="accent-dot">.</span></h1>
          <p className="page-subtitle">Choose how Anchor thinks with you, and make the room feel like yours.</p>
        </div>
      </div>

      <SettingsIndex />
      <div className="settings-layout">
        <section className="settings-card profile-card" id="settings-profile" tabIndex={-1}>
          <div className="settings-card-heading compact">
            <span className="settings-card-icon profile"><UserRound size={18} /></span>
            <div>
              <p className="eyebrow">01 — This is your room</p>
              <h2>Personal space</h2>
            </div>
          </div>
          <form className="profile-form" onSubmit={saveProfile}>
            {hasProfileDraft && <DraftNotice onDiscard={() => { clearProfileDraft(profile.name); setProfileName(profile.name) }} />}
            <div className="profile-preview">
              <span className="avatar">{profileInitial(profileName)}</span>
              <div><strong>{profileName.trim() || 'Your name'}</strong><span>Happy to have you here.</span></div>
            </div>
            <label className="form-field">
              <span>What should Anchor call you?</span>
              <input
                value={profileName}
                onChange={(event) => {
                  setProfileName(event.target.value)
                  setProfileError(undefined)
                  setProfileSaved(false)
                }}
                placeholder="Your name"
                autoComplete="name"
              />
            </label>
            {profileError && <div className="settings-error" role="alert"><CircleAlert size={14} /> <span>{profileError}</span></div>}
            <div className="profile-form-footer">
              {profileSaved && <span className="model-success"><Check size={13} /> Saved</span>}
              <button className="secondary-button" type="submit"><Check size={15} /> Save name</button>
            </div>
          </form>
        </section>

        <section className="settings-card plan-section" id="settings-plan" tabIndex={-1}>
          <div className="settings-card-heading compact">
            <span className="settings-card-icon profile"><Sparkles size={18} /></span>
            <div>
              <p className="eyebrow">02 — Free or Plus</p>
              <h2>Plan</h2>
            </div>
          </div>
          <PlanCard />
        </section>

        <section className="settings-card appearance-card" id="settings-appearance" tabIndex={-1}>
          <div className="settings-card-heading compact">
            <span className="settings-card-icon appearance"><Palette size={18} /></span>
            <div>
              <p className="eyebrow">03 — The atmosphere</p>
              <h2>Appearance</h2>
            </div>
          </div>
          <p className="settings-card-copy">Follow your system, or choose a clear day, a proper harbour night, or a violet dusk.</p>
          <ThemeChoiceGroup choice={theme} onChoose={onThemeChange} plusLocked={!plan.plus} />
        </section>

        <section className="settings-card security-card" id="settings-security" tabIndex={-1}>
          <div className="settings-card-heading compact">
            <span className="settings-card-icon security"><KeyRound size={18} /></span>
            <div>
              <p className="eyebrow">04 — Optional device lock</p>
              <h2>{security.pinHash ? 'Change device PIN' : 'Set a device PIN'}</h2>
            </div>
          </div>
          <p className="settings-card-copy">A PIN is a screen lock: it keeps this Anchor space out of view when you open it again, and pauses after five wrong tries. It does not encrypt your data on this device. It is stored as a one-way digest and never sent anywhere.</p>
          <form className="pin-settings-form" onSubmit={saveDevicePin}>
            <label className="form-field">
              <span>{security.pinHash ? 'New PIN' : 'Device PIN'} <em>4–6 digits</em></span>
              <input
                type="password"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={6}
                value={pin}
                onChange={(event) => {
                  setPin(event.target.value.replace(/\D/g, '').slice(0, 6))
                  setPinError(undefined)
                  setPinSaved(false)
                }}
                placeholder="Enter a PIN"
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
                onChange={(event) => {
                  setPinConfirmation(event.target.value.replace(/\D/g, '').slice(0, 6))
                  setPinError(undefined)
                  setPinSaved(false)
                }}
                placeholder="Enter it again"
                autoComplete="new-password"
              />
            </label>
            {pinError && <div className="settings-error" role="alert"><CircleAlert size={14} /> <span>{pinError}</span></div>}
            <div className="pin-settings-footer">
              {pinSaved && <span className="model-success"><Check size={13} /> PIN saved</span>}
              <button className="primary-button" type="submit" disabled={pinBusy}>
                {pinBusy ? 'Saving…' : security.pinHash ? 'Change PIN' : 'Set PIN'}
              </button>
              {security.pinHash && (
                <>
                  <button className="secondary-button" type="button" onClick={onLockNow}>
                    <KeyRound size={14} /> Lock space now
                  </button>
                  <button className="text-button pin-remove" type="button" onClick={removeDevicePin}>
                    Remove PIN
                  </button>
                </>
              )}
            </div>
          </form>
        </section>

        <section className="settings-card ai-settings-card" id="settings-ai" tabIndex={-1}>
          <div className="settings-card-heading">
            <span className="settings-card-icon ai"><SlidersHorizontal size={18} /></span>
            <div>
              <p className="eyebrow">05 — Decision companion</p>
              <h2>AI connection</h2>
              <span>Provider, model, endpoint, account, and API key sync when cloud sync is enabled. Only enable this with a sync vault you trust.</span>
            </div>
          </div>

          <div className="settings-form-grid">
            <label className="form-field">
              <span>Provider</span>
              <div className="select-wrap">
                <select
                  value={settings.providerId}
                  onChange={(event) => onSettingsChange({ providerId: event.target.value, model: '', baseUrl: '' })}
                >
                  {AI_PROVIDERS.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}
                </select>
                <ChevronDown size={15} />
              </div>
              <small className="field-help">{provider?.description}</small>
            </label>
            <label className="form-field">
              <span>{provider?.keyLabel ?? 'API key'}</span>
              <div className="secret-input-wrap">
                <KeyRound size={14} />
                <input
                  type={showKey ? 'text' : 'password'}
                  value={settings.apiKey}
                  onChange={(event) => onSettingsChange({ apiKey: event.target.value })}
                  placeholder="Paste your key here"
                  autoComplete="off"
                />
                <button type="button" onClick={() => setShowKey((visible) => !visible)}>{showKey ? 'Hide' : 'Show'}</button>
              </div>
            </label>
          </div>

          {provider?.requiresAccountId && (
            <label className="form-field">
              <span>Cloudflare account ID</span>
              <input
                value={settings.accountId}
                onChange={(event) => onSettingsChange({ accountId: event.target.value })}
                placeholder="The account that owns your Workers AI models"
              />
            </label>
          )}

          <label className="form-field">
            <span>Base URL <em>optional override</em></span>
            <input
              value={settings.baseUrl}
              onChange={(event) => onSettingsChange({ baseUrl: event.target.value })}
              placeholder={provider?.baseUrl || 'https://your-provider.example/v1'}
            />
            <small className="field-help">Default: {provider?.baseUrl || 'Add a custom OpenAI-compatible endpoint.'}</small>
          </label>

          <div className="model-field-heading">
            <div>
              <span>Model</span>
              <small>Fetched from {provider?.name ?? 'your provider'}</small>
            </div>
            <button className="refresh-models-button" type="button" onClick={onRefreshModels} disabled={modelsLoading}>
              <RefreshCw className={modelsLoading ? 'spin' : ''} size={14} />
              {modelsLoading ? 'Finding models…' : 'Refresh models'}
            </button>
          </div>
          <div className="model-picker-row">
            <div className="select-wrap model-select-wrap">
              <select
                value={currentModelIsLoaded ? settings.model : ''}
                onChange={(event) => onSettingsChange({ model: event.target.value })}
                disabled={availableModels.length === 0}
              >
                <option value="">{availableModels.length ? 'Choose a discovered model' : 'Refresh to discover models'}</option>
                {availableModels.map((model) => <option value={model.id} key={model.id}>{model.name}</option>)}
              </select>
              <ChevronDown size={15} />
            </div>
            <input
              className="manual-model-input"
              value={settings.model}
              onChange={(event) => onSettingsChange({ model: event.target.value })}
              placeholder="Or type a model ID"
              aria-label="Model ID"
            />
          </div>
          {modelsError && (
            <div className="settings-error" role="alert"><CircleAlert size={14} /> <span>{modelsError}</span></div>
          )}
          {availableModels.length > 0 && !modelsError && (
            <div className="model-success"><Check size={14} /> {availableModels.length} live model{availableModels.length === 1 ? '' : 's'} available. No model catalog is bundled into Anchor.</div>
          )}

          <div className="settings-actions">
            <button className="text-button reset-button" type="button" onClick={onReset}><RotateCcw size={14} /> Reset connection</button>
            <button className="primary-button" type="button" onClick={onSave}><Check size={16} /> Save and test connection</button>
          </div>
        </section>

        <section className="settings-card notifications-card" id="settings-notifications" tabIndex={-1}>
          <div className="settings-card-heading compact">
            <span className="settings-card-icon notifications"><Bell size={18} /></span>
            <div>
              <p className="eyebrow">06 — Advanced nudges</p>
              <h2>Notifications <PlusBadge show={!plan.plus} /></h2>
            </div>
          </div>
          <p className="settings-card-copy">Choose what Anchor sends and when: a fixed time, selected days, or a repeating interval. Notifications are opt-in and Android keeps scheduled reminders with the OS.</p>

          <label className="notification-toggle-row">
            <input
              type="checkbox"
              checked={notificationSettings.enabled}
              onChange={(event) => {
                if (event.target.checked) {
                  void onEnableNotifications()
                } else {
                  onNotificationsChange({ enabled: false })
                }
              }}
            />
            <span className="sync-toggle-track" aria-hidden="true" />
            <span>
              <strong>{notificationSettings.enabled ? 'Notifications are on' : 'Notifications are off'}</strong>
              <small>{notificationSettings.enabled ? 'Anchor can notify you on this device.' : 'Turn them on when you want a gentle reminder.'}</small>
            </span>
          </label>

          <div className="notification-options-grid">
            <label className="notification-check-row">
              <input
                type="checkbox"
                checked={notificationSettings.aiResponses}
                disabled={!notificationSettings.enabled}
                onChange={(event) => onNotificationsChange({ aiResponses: event.target.checked })}
              />
              <span><strong>AI responses</strong><small>Notify me when Anchor finishes thinking.</small></span>
            </label>
            <label className="notification-check-row">
              <input
                type="checkbox"
                checked={notificationSettings.anchorReminders}
                disabled={!notificationSettings.enabled}
                onChange={(event) => onNotificationsChange({ anchorReminders: event.target.checked })}
              />
              <span><strong>Saved anchors</strong><small>Bring back a pinned reminder.</small></span>
            </label>
            <label className="notification-check-row">
              <input
                type="checkbox"
                checked={notificationSettings.thoughtReminders}
                disabled={!notificationSettings.enabled}
                onChange={(event) => onNotificationsChange({ thoughtReminders: event.target.checked })}
              />
              <span><strong>Daily thoughts</strong><small>Include a philosophical thought.</small></span>
            </label>
          </div>

          <div className="notification-schedule-grid">
            <label className="form-field">
              <span>Reminder schedule</span>
              <div className="select-wrap">
                <select
                  value={notificationSettings.frequency}
                  disabled={!notificationSettings.enabled}
                  onChange={(event) => onNotificationsChange({ frequency: event.target.value as NotificationSettings['frequency'] })}
                >
                  <option value="off">No scheduled reminders</option>
                  <option value="hourly">Every hour</option>
                  <option value="daily">Every day</option>
                  <option value="weekdays">Weekdays</option>
                  <option value="weekly">Every week</option>
                  <option value="selected-days">Selected days</option>
                  <option value="interval">Repeating interval</option>
                </select>
                <ChevronDown size={15} />
              </div>
            </label>
            {notificationSettings.frequency === 'interval' ? (
              <label className="form-field">
                <span>Repeat every</span>
                <div className="select-wrap">
                  <select
                    value={notificationSettings.intervalMinutes}
                    disabled={!notificationSettings.enabled}
                    onChange={(event) => onNotificationsChange({ intervalMinutes: Number(event.target.value) })}
                  >
                    <option value={15}>15 minutes</option>
                    <option value={30}>30 minutes</option>
                    <option value={60}>1 hour</option>
                    <option value={120}>2 hours</option>
                    <option value={240}>4 hours</option>
                    <option value={360}>6 hours</option>
                    <option value={720}>12 hours</option>
                    <option value={1440}>24 hours</option>
                  </select>
                  <ChevronDown size={15} />
                </div>
              </label>
            ) : notificationSettings.frequency !== 'off' && (
              <label className="form-field">
                <span>{notificationSettings.frequency === 'hourly' ? 'Minute of each hour' : 'Time'}</span>
                <input
                  type="time"
                  value={notificationSettings.time}
                  disabled={!notificationSettings.enabled}
                  onChange={(event) => onNotificationsChange({ time: event.target.value })}
                />
              </label>
            )}
            {notificationSettings.frequency === 'weekly' && (
              <label className="form-field">
                <span>Day</span>
                <div className="select-wrap">
                  <select
                    value={notificationSettings.weekday}
                    disabled={!notificationSettings.enabled}
                    onChange={(event) => onNotificationsChange({ weekday: Number(event.target.value) })}
                  >
                    {notificationWeekdays.map((day) => <option value={day.value} key={day.value}>{day.label}</option>)}
                  </select>
                  <ChevronDown size={15} />
                </div>
              </label>
            )}
          </div>
          {notificationSettings.frequency === 'selected-days' && (
            <div className="notification-day-picker">
              <span>Days to remind me</span>
              <div className="notification-day-options" role="group" aria-label="Select reminder days">
                {notificationWeekdays.map((day) => {
                  const selected = notificationSettings.weekdays.includes(day.value)
                  return (
                    <label className={selected ? 'selected' : ''} key={day.value}>
                      <input
                        type="checkbox"
                        checked={selected}
                        disabled={!notificationSettings.enabled}
                        onChange={(event) => {
                          const nextDays = event.target.checked
                            ? [...notificationSettings.weekdays, day.value]
                            : notificationSettings.weekdays.filter((value) => value !== day.value)
                          if (nextDays.length > 0) onNotificationsChange({ weekdays: nextDays })
                        }}
                      />
                      {day.label.slice(0, 3)}
                    </label>
                  )
                })}
              </div>
              <small>Select at least one day. Anchor keeps the schedule on Android even when the app is closed.</small>
            </div>
          )}

          <div className="notification-settings-footer">
            <button className="secondary-button" type="button" onClick={() => void onEnableNotifications()}>
              <Bell size={15} /> {notificationSettings.enabled ? 'Send test notification' : 'Enable notifications'}
            </button>
            <span>{isNativeApp() && getAppPlatform() === 'android' ? 'Android can deliver scheduled reminders while Anchor is closed.' : 'Web and desktop reminders run while Anchor is open.'}</span>
          </div>
        </section>


        <section className="settings-card updates-card" id="settings-updates" tabIndex={-1}>
          <div className="settings-card-heading compact">
            <span className="settings-card-icon updates"><Sparkles size={18} /></span>
            <div>
              <p className="eyebrow">07 — Always getting steadier</p>
              <h2>App updates &amp; about</h2>
            </div>
          </div>
          <p className="settings-card-copy">
            Anchor is built local-first. Updates deliver quiet polish, performance, and companion resilience.
          </p>
          <div className="update-status-row">
            <div className="update-platform-badge">
              <strong>v{CURRENT_APP_VERSION}</strong>
              <span>
                {isNativeApp() ? (getAppPlatform() === 'android' ? 'Android shell' : 'Desktop shell') : 'Web frontend'}
              </span>
            </div>
            <div className="update-actions">
              <button
                className="secondary-button"
                type="button"
                onClick={onCheckUpdates}
                disabled={checkingUpdates}
              >
                <RefreshCw className={checkingUpdates ? 'spin' : ''} size={14} />
                {checkingUpdates ? 'Checking…' : 'Check for updates'}
              </button>
              {updateInfo?.isAvailable && (
                <button
                  className="primary-button"
                  type="button"
                  onClick={onOpenUpdateModal}
                >
                  <Download size={15} />
                  Update to v{updateInfo.latestVersion}
                </button>
              )}
            </div>
          </div>
          {updateInfo?.isAvailable ? (
            <div className="model-success">
              <Sparkles size={14} /> New version <strong>v{updateInfo.latestVersion}</strong> is ready for your {updateInfo.platform}.
            </div>
          ) : (
            <div className="update-uptodate-note">
              <Check size={14} /> You are on the latest version (v{CURRENT_APP_VERSION}).
            </div>
          )}
        </section>

        <section className="settings-card sync-card" id="settings-sync" tabIndex={-1}>
          <div className="settings-card-heading compact">
            <span className="settings-card-icon sync"><Cloud size={18} /></span>
            <div>
              <p className="eyebrow">08 — Shared across all your devices</p>
              <h2>Cloud sync <PlusBadge show={!plan.plus} /></h2>
            </div>
          </div>
          <p className="settings-card-copy">
            Keep your computers, phones and tablets in step through Dropbox or your own WebDAV server.
          </p>
          {!plan.plus && (
            <p className="plan-note">
              Cloud sync is part of Anchor Plus. <button className="text-button" type="button" onClick={() => plan.showExplainer('sync')}>See what Plus includes</button>
            </p>
          )}

          <form
            className="settings-form-grid"
            onSubmit={(e) => {
              e.preventDefault()
              if (syncDraft.provider !== 'none' && !plan.plus) {
                plan.showExplainer('sync')
                return
              }
              onSaveSyncSettings(syncDraft)
            }}
          >
            <div className="form-field">
              <label htmlFor="sync-provider-select">Storage provider</label>
              <select
                id="sync-provider-select"
                value={syncDraft.provider}
                disabled={dropboxConnected}
                onChange={(e) => {
                  const provider = e.target.value as SyncProviderType
                  setSyncDraft((prev) => ({
                    ...prev,
                    provider,
                    enabled: provider !== 'none',
                  }))
                }}
              >
                <option value="none">Disabled (Local only)</option>
                <option value="dropbox">Dropbox (Recommended)</option>
                <option value="webdav">WebDAV (Nextcloud / ownCloud / Fastmail / Synology)</option>
              </select>
              <small className="field-help">
                {dropboxConnected
                  ? 'Locked while Dropbox is connected. Revoke Dropbox access before changing the storage provider.'
                  : 'Anchor pulls the latest vault first, merges changes locally, then pushes the merged workspace. This includes the AI connection and API key so Decision space works on every device.'}
              </small>
            </div>

            {syncDraft.provider !== 'none' && (
              <>
                <div className="form-field">
                  <label htmlFor="sync-vault-name">Vault name</label>
                  <input
                    id="sync-vault-name"
                    type="text"
                    value={syncDraft.vaultName}
                    onChange={(e) => setSyncDraft((prev) => ({ ...prev, vaultName: e.target.value }))}
                    placeholder="anchor-vault"
                    disabled={dropboxConnected}
                    required
                  />
                  <small className="field-help">
                    {dropboxConnected
                      ? 'Locked while Dropbox is connected to prevent writing to a different vault. Revoke access before changing it.'
                      : 'Use the exact same vault name on your PCs, laptops, phones, and tablets so they share the same data.'}
                  </small>
                </div>

                {syncDraft.provider === 'dropbox' && (
                  <>
                    <div className={`dropbox-oauth-card ${dropboxConnected ? 'connected' : ''}`} role="status" aria-live="polite">
                      <div className="dropbox-oauth-copy">
                        <strong>{dropboxConnected ? 'Dropbox connected' : 'Connect with Dropbox'}</strong>
                        <span>
                          {dropboxConnected
                            ? <>This device is authorized for the <strong>/{syncDraft.vaultName || DEFAULT_VAULT_NAME}</strong> vault. You can revoke Dropbox access at any time.</>
                            : <>One secure authorization connects this device. Anchor will create <strong>/{syncDraft.vaultName || DEFAULT_VAULT_NAME}</strong> inside the Dropbox app folder automatically.</>}
                        </span>
                        {dropboxConnected && syncSettings.lastSyncStatus === 'error' && syncSettings.lastSyncMessage && (
                          <small className="dropbox-connection-warning">{syncSettings.lastSyncMessage}</small>
                        )}
                      </div>
                      {dropboxConnected ? (
                        <button
                          className="secondary-button dropbox-revoke-btn"
                          type="button"
                          disabled={revokingDropbox || testingDropbox}
                          onClick={() => void revokeDropbox()}
                        >
                          <ShieldCheck size={15} />
                          {revokingDropbox ? 'Revoking access…' : 'Revoke Dropbox access'}
                        </button>
                      ) : (
                        <button
                          className="primary-button dropbox-authorize-btn"
                          type="button"
                          disabled={dropboxOAuthInProgress || revokingDropbox}
                          onClick={() => {
                            if (!plan.plus) {
                              plan.showExplainer('sync')
                              return
                            }
                            const appKey = syncDraft.dropboxAppKey?.trim() || DEFAULT_DROPBOX_APP_KEY
                            onSaveSyncSettings(normalizeSyncSettings({
                              ...syncDraft,
                              enabled: false,
                              provider: 'dropbox',
                              dropboxAppKey: appKey,
                              lastSyncStatus: 'syncing',
                              lastSyncMessage: 'Dropbox authorization started. Finish sign-in in the Dropbox window…',
                            }))
                            setTestingDropbox(true)
                            setTestResult(undefined)
                            void startDropboxOAuth(appKey, false)
                              .catch((err) => {
                                setTestResult({
                                  success: false,
                                  message: err instanceof Error ? err.message : 'Could not open Dropbox authorization.',
                                })
                                setTestingDropbox(false)
                              })
                          }}
                        >
                          <Cloud size={16} />
                          {dropboxOAuthInProgress ? 'Opening Dropbox…' : 'Connect Dropbox'}
                        </button>
                      )}
                    </div>

                    {hasManagedDropboxApp ? (
                      <div className="sync-note-muted">
                        Dropbox is already configured for Anchor. You do not need to enter an App Key, Access Token, or extra sync password; Dropbox creates the authorization during sign-in and Anchor keeps the credentials on this device.
                      </div>
                    ) : (
                      <div className="form-field">
                        <label htmlFor="dropbox-app-key">Dropbox App Key (Client ID)</label>
                        <input
                          id="dropbox-app-key"
                          type="text"
                          value={syncDraft.dropboxAppKey ?? ''}
                          onChange={(e) => setSyncDraft((prev) => ({ ...prev, dropboxAppKey: e.target.value }))}
                          placeholder="Paste your Dropbox App Key"
                          spellCheck={false}
                        />
                        <small className="field-help">
                          This self-hosted build needs the public App Key from{' '}
                          <a href="https://www.dropbox.com/developers/apps" target="_blank" rel="noopener noreferrer">
                            dropbox.com/developers/apps <ArrowUpRight size={12} style={{ display: 'inline', verticalAlign: 'middle' }} />
                          </a>.
                        </small>
                      </div>
                    )}

                    {!hasManagedDropboxApp && (
                      <details className="advanced-sync-details">
                        <summary>Manual access token (legacy / self-hosted)</summary>
                        <div className="advanced-sync-content">
                          <div className="form-field">
                            <div className="field-label-row">
                              <label htmlFor="dropbox-token">Dropbox Access Token</label>
                              <button
                                className="field-action-button"
                                type="button"
                                onClick={() => setShowSyncToken((prev) => !prev)}
                              >
                                {showSyncToken ? 'Hide token' : 'Show token'}
                              </button>
                            </div>
                            <input
                              id="dropbox-token"
                              type={showSyncToken ? 'text' : 'password'}
                              value={syncDraft.dropboxAccessToken ?? ''}
                              onChange={(e) => setSyncDraft((prev) => ({ ...prev, dropboxAccessToken: e.target.value }))}
                              placeholder="sl.u.AF..."
                              autoComplete="off"
                              spellCheck={false}
                            />
                            <small className="field-help">Prefer Connect Dropbox above. Manually generated tokens are only a fallback and may expire.</small>
                          </div>
                          <div className="dropbox-test-row">
                            <button
                              className="secondary-button"
                              type="button"
                              disabled={testingDropbox || !syncDraft.dropboxAccessToken?.trim()}
                              onClick={async () => {
                                if (!syncDraft.dropboxAccessToken?.trim()) return
                                setTestingDropbox(true)
                                setTestResult(undefined)
                                try {
                                  const msg = await onTestDropbox(syncDraft.dropboxAccessToken, syncDraft.vaultName)
                                  setTestResult({ success: true, message: msg })
                                } catch (err) {
                                  const msg = err instanceof Error ? err.message : 'Connection failed.'
                                  setTestResult({ success: false, message: msg })
                                } finally {
                                  setTestingDropbox(false)
                                }
                              }}
                            >
                              <RefreshCw className={testingDropbox ? 'spin' : ''} size={14} />
                              {testingDropbox ? 'Testing…' : 'Test Dropbox connection'}
                            </button>
                          </div>
                        </div>
                      </details>
                    )}

                    {testResult && (
                      <div className={testResult.success ? 'model-success' : 'settings-error'}>
                        {testResult.success ? <Check size={14} /> : <CircleAlert size={14} />}
                        <span>{testResult.message}</span>
                      </div>
                    )}
                  </>
                )}

                {syncDraft.provider === 'webdav' && (
                  <>
                    <div className="form-field">
                      <label htmlFor="webdav-url">WebDAV server URL</label>
                      <input
                        id="webdav-url"
                        type="url"
                        value={syncDraft.webdavUrl ?? ''}
                        onChange={(e) => setSyncDraft((prev) => ({ ...prev, webdavUrl: e.target.value }))}
                        placeholder="https://your-nextcloud.com/remote.php/webdav/"
                      />
                    </div>
                    <div className="form-row">
                      <div className="form-field">
                        <label htmlFor="webdav-username">Username</label>
                        <input
                          id="webdav-username"
                          type="text"
                          value={syncDraft.webdavUsername ?? ''}
                          onChange={(e) => setSyncDraft((prev) => ({ ...prev, webdavUsername: e.target.value }))}
                        />
                      </div>
                      <div className="form-field">
                        <label htmlFor="webdav-password">Password / App password</label>
                        <input
                          id="webdav-password"
                          type="password"
                          value={syncDraft.webdavPassword ?? ''}
                          onChange={(e) => setSyncDraft((prev) => ({ ...prev, webdavPassword: e.target.value }))}
                        />
                      </div>
                    </div>
                  </>
                )}

                <div className="form-row">
                  <div className="form-field">
                    <label htmlFor="sync-interval-select">Auto-sync interval</label>
                    <select
                      id="sync-interval-select"
                      value={syncDraft.autoSyncIntervalMinutes}
                      onChange={(e) => setSyncDraft((prev) => ({ ...prev, autoSyncIntervalMinutes: Number(e.target.value) }))}
                    >
                      <option value="0">Manual sync only</option>
                      <option value="5">Every 5 minutes</option>
                      <option value="15">Every 15 minutes</option>
                      <option value="30">Every 30 minutes</option>
                      <option value="60">Every 1 hour</option>
                    </select>
                  </div>
                  <div className="form-field sync-auto-field">
                    <span>Startup behavior</span>
                    <label className="sync-toggle">
                      <input
                        type="checkbox"
                        checked={syncDraft.autoSyncOnStartup}
                        onChange={(e) => setSyncDraft((prev) => ({ ...prev, autoSyncOnStartup: e.target.checked }))}
                        aria-label="Auto-sync when Anchor opens"
                      />
                      <span className="sync-toggle-track" aria-hidden="true" />
                      <span className="sync-toggle-copy">
                        <strong>Auto-sync when Anchor opens</strong>
                        <small>{syncDraft.autoSyncOnStartup ? 'Enabled' : 'Off'}</small>
                      </span>
                    </label>
                  </div>
                </div>

                <div className="sync-status-footer">
                  <div className="sync-status-info">
                    <strong>
                      {syncSettings.lastSyncStatus === 'success' && '✓ Synced'}
                      {syncSettings.lastSyncStatus === 'error' && '⚠ Sync error'}
                      {syncSettings.lastSyncStatus === 'syncing' && 'Syncing…'}
                      {(!syncSettings.lastSyncStatus || syncSettings.lastSyncStatus === 'idle') && 'Ready to sync'}
                    </strong>
                    <span>
                      {syncSettings.lastSyncedAt
                        ? `Last synced: ${formatUpdatedAt(syncSettings.lastSyncedAt, relativeTimeNow)}`
                        : 'Never synced'}
                      {syncSettings.lastSyncMessage ? ` · ${syncSettings.lastSyncMessage}` : ''}
                    </span>
                  </div>
                  <div className="sync-footer-actions">
                    <button
                      className="primary-button"
                      type="button"
                      onClick={onTriggerSync}
                      disabled={syncBusy || (syncDraft.provider === 'dropbox' && !dropboxConnected)}
                    >
                      <RefreshCw className={syncBusy ? 'spin' : ''} size={15} />
                      {syncBusy ? 'Syncing…' : dropboxConnected || syncDraft.provider !== 'dropbox' ? 'Sync now' : 'Connect Dropbox first'}
                    </button>
                    <button className="secondary-button" type="submit">
                      Save sync settings
                    </button>
                  </div>
                </div>
              </>
            )}

            {syncDraft.provider === 'none' && (
              <div className="form-actions">
                <button className="secondary-button" type="submit">
                  Save settings
                </button>
              </div>
            )}
          </form>
        </section>
        <section className="settings-card data-card" id="settings-data" tabIndex={-1}>
          <div className="settings-card-heading compact">
            <span className="settings-card-icon data"><Download size={18} /></span>
            <div>
              <p className="eyebrow">09 — Keep your context close</p>
              <h2>Workspace data</h2>
            </div>
          </div>
          <p className="settings-card-copy">Export your workspace and safe preferences as a portable JSON backup. API keys, cloud credentials, and your device PIN are never included.</p>
          <input
            ref={importInputRef}
            className="visually-hidden"
            type="file"
            tabIndex={-1}
            aria-label="Choose a workspace backup file to import"
            accept="application/json,.json"
            onChange={chooseImportFile}
          />
          <div className="data-actions">
            <button className="secondary-button" type="button" onClick={onExportWorkspace}>
              <Download size={15} /> Export workspace
            </button>
            <button className="text-button" type="button" onClick={() => importInputRef.current?.click()} disabled={dataBusy}>
              <Upload size={15} /> Import backup
            </button>
          </div>
          {pendingImport && (
            <div className="import-staging">
              <strong>{pendingImport.name}</strong>
              <span>Choose whether to add it or replace this workspace.</span>
              <div className="import-staging-actions">
                <button className="text-button" type="button" onClick={() => void importFile('merge')} disabled={dataBusy}>
                  Merge into current
                </button>
                <button className="primary-button" type="button" onClick={() => void importFile('replace')} disabled={dataBusy}>
                  Replace workspace
                </button>
              </div>
            </div>
          )}
          {dataError && <div className="settings-error" role="alert"><CircleAlert size={14} /> <span>{dataError}</span></div>}
          {dataMessage && <div className="model-success"><Check size={14} /> {dataMessage}</div>}
        </section>
      </div>
    </div>
  )
}

interface ProjectsViewProps {
  projects: Project[]
  anchors: Anchor[]
  decisions: Decision[]
  notes: Note[]
  settings: AISettings
  onOpenSettings: () => void
  onOpenProject: (projectId: string) => void
  onAddProject: () => void
  onEditProject: (project: Project) => void
}

function ProjectsView({
  projects,
  anchors,
  decisions,
  notes,
  settings,
  onOpenSettings,
  onOpenProject,
  onAddProject,
  onEditProject,
}: ProjectsViewProps) {
  return (
    <div className="projects-view page-enter">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Context with a home</p>
          <h1>Your projects</h1>
          <p className="page-subtitle">Give each part of your life the reminders it needs.</p>
        </div>
        <button className="primary-button" type="button" onClick={onAddProject}>
          <Plus size={17} />
          New project
        </button>
      </div>

      <div className="project-intro-card">
        <div className="intro-symbol">
          <FolderOpen size={21} />
        </div>
        <div>
          <strong>Projects hold the context that changes.</strong>
          <p>Keep your universal principles global, and give each project its own little compass.</p>
        </div>
        <div className="intro-count">
          <strong>{projects.length}</strong>
          <span>spaces</span>
        </div>
      </div>

      <AIInsightCard
        className="projects-ai-card"
        eyebrow="A clear view of your projects"
        title="Let Anchor help you choose what matters"
        description="Ask for patterns across your spaces, a sensible priority, or a plan that respects your actual capacity."
        context={buildWorkspaceAIContext(anchors, projects, decisions, notes)}
        prompts={[
          { label: 'What deserves attention?', prompt: 'Looking across my projects, what deserves attention first and why?' },
          { label: 'Find the common thread', prompt: 'What common themes or conflicts connect my projects and anchors?' },
          { label: 'Plan a gentle week', prompt: 'Suggest a simple weekly focus across these projects without overloading me.' },
        ]}
        settings={settings}
        onOpenSettings={onOpenSettings}
      />

      <div className="projects-grid">
        {projects.map((project) => (
          <ProjectCard
            project={project}
            anchorCount={getProjectAnchorCount(anchors, project.id)}
            key={project.id}
            onClick={() => onOpenProject(project.id)}
            onEdit={() => onEditProject(project)}
          />
        ))}
        <button className="new-project-card" type="button" onClick={onAddProject}>
          <span className="new-project-plus">
            <Plus size={21} />
          </span>
          <strong>Start a new project</strong>
          <span>Give a new focus somewhere to land.</span>
        </button>
      </div>
    </div>
  )
}

interface ProjectCardProps {
  project: Project
  anchorCount: number
  onClick: () => void
  onEdit?: () => void
}

function ProjectCard({ project, anchorCount, onClick, onEdit }: ProjectCardProps) {
  return (
    <article className={`project-card card-${project.color}`}>
      <div className="project-card-top">
        <span className={`large-project-icon ${project.color}`}>
          <ProjectIcon icon={project.icon} size={21} />
        </span>
        <div className="project-card-actions">
          <span className="project-card-arrow" aria-hidden="true">
            <ArrowUpRight size={17} />
          </span>
          {onEdit && (
            <button className="project-card-edit" type="button" onClick={onEdit} aria-label={`Edit ${project.name}`} title="Edit project">
              <PenLine size={14} />
            </button>
          )}
        </div>
      </div>
      <button className="project-card-open" type="button" onClick={onClick} aria-label={`Open ${formatEntitySerial('P', project.serialNumber)} ${project.name}`}>
        <div className="project-card-copy">
          <h2>{project.name}</h2>
          <p>{project.description}</p>
        </div>
        <div className="project-card-footer">
          <span>{anchorCount} {anchorCount === 1 ? 'anchor' : 'anchors'}</span>
          <span>Open space</span>
        </div>
      </button>
      <div className="project-card-identity">
        <EntityIdentity
          prefix="P"
          serialNumber={project.serialNumber}
          id={project.id}
          createdAt={project.createdAt}
          updatedAt={project.updatedAt || project.createdAt}
          compact
        />
      </div>
    </article>
  )
}

interface ProjectViewProps {
  project: Project
  anchors: Anchor[]
  decisions: Decision[]
  notes: Note[]
  settings: AISettings
  onOpenSettings: () => void
  onBack: () => void
  onAddAnchor: () => void
  onEditAnchor: (anchor: Anchor) => void
  onOpenAnchor: (anchor: Anchor) => void
  onEditProject: () => void
  onTogglePinned: (anchorId: string) => void
  onAskAnchor: (anchor: Anchor) => void
}

function ProjectView({
  project,
  anchors,
  decisions,
  notes,
  settings,
  onOpenSettings,
  onBack,
  onAddAnchor,
  onEditAnchor,
  onOpenAnchor,
  onEditProject,
  onTogglePinned,
  onAskAnchor,
}: ProjectViewProps) {
  const projectAnchors = anchors.filter((anchor) => anchor.projectId === project.id)
  const pinnedCount = projectAnchors.filter((anchor) => anchor.pinned).length

  return (
    <div className="project-view page-enter">
      <button className="back-button" type="button" onClick={onBack}>
        <ArrowLeft size={16} />
        All projects
      </button>
      <div className={`project-hero project-hero-${project.color}`}>
        <div className="project-hero-pattern" />
        <div className="project-hero-content">
          <div className="project-hero-icon">
            <ProjectIcon icon={project.icon} size={24} />
          </div>
          <div>
            <p className="eyebrow light-eyebrow">Project context</p>
            <h1>{project.name}</h1>
            <p>{project.description}</p>
          </div>
        </div>
      </div>

      <div className="project-summary-row">
        <div>
          <span className="summary-number">{projectAnchors.length}</span>
          <span className="summary-label">anchors in this space</span>
        </div>
        <div>
          <span className="summary-number">{pinnedCount}</span>
          <span className="summary-label">kept close</span>
        </div>
        <div className="project-identity-summary">
          <EntityIdentity
            prefix="P"
            serialNumber={project.serialNumber}
            id={project.id}
            createdAt={project.createdAt}
            updatedAt={project.updatedAt || project.createdAt}
            exact
          />
        </div>
        <div className="project-actions-group">
          <button className="secondary-button" type="button" onClick={onEditProject}>
            <PenLine size={15} />
            Edit space
          </button>
          <button className="primary-button" type="button" onClick={onAddAnchor}>
            <Plus size={16} />
            Add context
          </button>
        </div>
      </div>

      <AIInsightCard
        className="project-ai-card"
        eyebrow="A smarter project space"
        title="Let Anchor help you move this forward"
        description="Use the context already in this project to find the next useful step, expose a gap, or make a calmer plan."
        context={buildProjectAIContext(project, anchors, decisions, notes)}
        prompts={[
          { label: 'Find the next step', prompt: 'What is the smallest meaningful next step for this project?' },
          { label: 'Find a gap', prompt: 'What important context or question is missing from this project?' },
          { label: 'Make a simple plan', prompt: 'Turn these anchors into a realistic plan for the next seven days.' },
        ]}
        settings={settings}
        onOpenSettings={onOpenSettings}
      />

      <div className="section-heading project-section-heading">
        <div>
          <p className="eyebrow">The things worth returning to</p>
          <h2>Project anchors</h2>
        </div>
      </div>
      {projectAnchors.length > 0 ? (
        <div className="anchor-grid">
          {projectAnchors.map((anchor) => (
            <AnchorListItem
              anchor={anchor}
              projects={[project]}
              key={anchor.id}
              onTogglePinned={onTogglePinned}
              onEdit={onEditAnchor}
              onOpen={onOpenAnchor}
              onAskAI={onAskAnchor}
            />
          ))}
        </div>
      ) : (
        <div className="empty-panel project-empty">
          <div className="empty-panel-icon">
            <CirclePlus size={21} />
          </div>
          <h2>Give this project a north star</h2>
          <p>Add the reminder you want to be able to return to when things get noisy.</p>
          <button className="secondary-button" type="button" onClick={onAddAnchor}>
            <Plus size={16} />
            Add project context
          </button>
        </div>
      )}
    </div>
  )
}

interface EmptyStateProps {
  title: string
  actionLabel: string
  onAction: () => void
}

function EmptyState({ title, actionLabel, onAction }: EmptyStateProps) {
  return (
    <div className="inline-empty">
      <p>{title}</p>
      <button className="remember-button" type="button" onClick={onAction}>
        <Plus size={15} />
        {actionLabel}
      </button>
    </div>
  )
}

interface ModalProps {
  title: string
  eyebrow: string
  children: React.ReactNode
  onClose: () => void
  className?: string
}

function Modal({ title, eyebrow, children, onClose, className = '' }: ModalProps) {
  const titleId = useId()
  const cardRef = useRef<HTMLDivElement>(null)
  const pressStartedOnBackdrop = useRef(false)
  // Read at first render, before a field inside the modal auto-focuses itself.
  const [opener] = useState(() => (document.activeElement instanceof HTMLElement ? document.activeElement : null))
  const backdropRef = useRef<HTMLDivElement>(null)
  useInertOutside(backdropRef)

  // Focus the first field (or the close button) on open, and give focus back on close.
  useEffect(() => {
    const previous = opener
    const card = cardRef.current
    const firstField = card?.querySelector<HTMLElement>('input:not([disabled]), textarea:not([disabled]), select:not([disabled])')
    if (!card?.contains(document.activeElement)) {
      ;(firstField ?? card?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR) ?? card)?.focus()
    }
    // Give focus back after the close has re-rendered the page behind.
    return () => { window.setTimeout(() => { if (previous?.isConnected) previous.focus() }, 0) }
  }, [opener])

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      // Close only this dialog, not the view behind it.
      event.stopPropagation()
      onClose()
      return
    }
    trapTab(event, cardRef.current)
  }

  return (
    <div
      ref={backdropRef}
      className="modal-backdrop"
      // Close only on a full click on the backdrop: a text selection that starts in the form and
      // ends outside it must not throw the form away.
      onMouseDown={(event) => { pressStartedOnBackdrop.current = event.target === event.currentTarget }}
      onClick={(event) => {
        if (pressStartedOnBackdrop.current && event.target === event.currentTarget) onClose()
        pressStartedOnBackdrop.current = false
      }}
    >
      <div
        ref={cardRef}
        className={`modal-card ${className}`.trim()}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={handleKeyDown}
      >
        <div className="modal-header">
          <div>
            <p className="eyebrow">{eyebrow}</p>
            <h2 id={titleId}>{title}</h2>
          </div>
          <button className="icon-button modal-close" type="button" aria-label="Close" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

interface AnchorComposerProps {
  projects: Project[]
  defaultProjectId?: string
  // Prefills the title, e.g. from a Snapshot Review's next action.
  initialTitle?: string
  settings: AISettings
  onOpenSettings: () => void
  onClose: () => void
  onSubmit: (formData: AnchorFormData) => void
}

const COMPOSER_MORE_KEY = 'anchor-composer-more-v1'

/** The anchor form's optional blocks (attachments, evidence, AI draft): folded away unless they hold something or the person left them open. */
function ComposerMoreOptions({ hasContent, forceOpen, children }: { hasContent: boolean; forceOpen: boolean; children: React.ReactNode }) {
  const bodyId = useId()
  const [open, setOpen] = useState(() => {
    if (hasContent) return true
    try {
      return localStorage.getItem(COMPOSER_MORE_KEY) === 'open'
    } catch {
      return false
    }
  })
  // An error inside (a bad evidence link) keeps the fold open so the message is seen.
  const shown = open || forceOpen
  const toggle = () => {
    const next = !shown
    setOpen(next)
    try {
      localStorage.setItem(COMPOSER_MORE_KEY, next ? 'open' : 'closed')
    } catch {
      // Storage can be unavailable (private mode); the fold still works for this visit.
    }
  }
  return (
    <div className={`composer-more ${shown ? 'open' : ''}`}>
      <button className="composer-more-toggle" type="button" aria-expanded={shown} aria-controls={bodyId} onClick={toggle}>
        <ChevronRight size={16} aria-hidden="true" />
        <span>More options</span>
        <em>Attachments, evidence, AI draft</em>
      </button>
      <div className="composer-more-body" id={bodyId} hidden={!shown}>
        {children}
      </div>
    </div>
  )
}

function AnchorComposer({
  projects,
  defaultProjectId,
  initialTitle,
  settings,
  onOpenSettings,
  onClose,
  onSubmit,
}: AnchorComposerProps) {
  const initialDraft: AnchorComposerDraft = {
    title: '',
    body: '',
    tag: '',
    scope: defaultProjectId ? 'project' : 'global',
    projectId: defaultProjectId ?? projects[0]?.id ?? '',
    color: 'coral',
    pinned: false,
    evidenceLabel: '',
    evidenceUrl: '',
    attachments: [],
  }
  const [evidenceError, setEvidenceError] = useState<string>()
  const [draft, setDraft, hasDraft, clearDraft] = useAutosavedDraft(
    `anchor:new:${defaultProjectId ?? 'global'}`,
    'anchor',
    initialDraft,
    (value) => Boolean(value.title.trim() || value.body.trim() || value.tag.trim() || value.evidenceLabel.trim() || value.evidenceUrl.trim() || value.attachments.length),
  )
  useEffect(() => {
    if (initialTitle) setDraft((current) => ({ ...current, title: initialTitle }))
    // Only when the composer opens with a title to prefill.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTitle])
  const updateDraft = (changes: Partial<AnchorComposerDraft>) => {
    setDraft((current) => ({ ...current, ...changes }))
  }
  const discardDraft = () => {
    removeLocalAnchorAttachments(draft.attachments)
    clearDraft(initialDraft)
    setDraft(initialDraft)
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if ((!draft.title.trim() && draft.attachments.length === 0) || (draft.scope === 'project' && !draft.projectId)) {
      return
    }

    const evidenceUrl = safeEvidenceUrl(draft.evidenceUrl)
    if (draft.evidenceUrl.trim() && !evidenceUrl) {
      setEvidenceError('Use a web link that starts with http:// or https://.')
      return
    }
    const evidence =
      draft.evidenceLabel.trim() && evidenceUrl
        ? { label: draft.evidenceLabel.trim(), url: evidenceUrl }
        : undefined

    clearDraft()
    onSubmit({
      title: anchorTitleForSave(draft.title, draft.attachments),
      body: draft.body.trim(),
      tag: draft.tag.trim() || (draft.scope === 'global' ? 'Personal' : 'Project note'),
      scope: draft.scope,
      projectId: draft.scope === 'project' ? draft.projectId : undefined,
      color: draft.color,
      pinned: draft.pinned,
      evidence,
      attachments: draft.attachments,
    })
  }

  return (
    <Modal eyebrow="Make it stay" title="New anchor" onClose={onClose}>
      <form className="composer-form" onSubmit={handleSubmit}>
        {hasDraft && <DraftNotice onDiscard={discardDraft} />}
        <label className="form-field">
          <span>What do you want to remember? <em>optional with an attachment</em></span>
          <input
            autoFocus
            value={draft.title}
            onChange={(event) => updateDraft({ title: event.target.value })}
            placeholder="e.g. Patience is part of the strategy."
          />
        </label>
        <label className="form-field">
          <span>More context <em>optional</em></span>
          <textarea
            value={draft.body}
            onChange={(event) => updateDraft({ body: event.target.value })}
            placeholder="Add context if it helps you return to this later."
            rows={4}
          />
        </label>
        <div className="form-row">
          <fieldset className="form-field scope-field">
            <legend>Keep this in</legend>
            <div className="scope-toggle">
              <button
                className={draft.scope === 'global' ? 'selected' : ''}
                type="button"
                onClick={() => updateDraft({ scope: 'global' })}
              >
                <Compass size={14} /> Everywhere
              </button>
              <button
                className={draft.scope === 'project' ? 'selected' : ''}
                type="button"
                onClick={() => updateDraft({ scope: 'project' })}
              >
                <FolderOpen size={14} /> A project
              </button>
            </div>
          </fieldset>
          <label className="form-field">
            <span>Project</span>
            <div className="select-wrap">
              <select
                value={draft.projectId}
                disabled={draft.scope === 'global' || projects.length === 0}
                onChange={(event) => updateDraft({ projectId: event.target.value })}
              >
                {projects.length === 0 && <option value="">Create a project first</option>}
                {projects.map((project) => (
                  <option value={project.id} key={project.id}>
                    {formatEntitySerial('P', project.serialNumber)} · {project.name}
                  </option>
                ))}
              </select>
              <ChevronDown size={15} />
            </div>
          </label>
        </div>
        <div className="form-row form-row-bottom">
          <label className="form-field">
            <span>Tag <em>optional</em></span>
            <input value={draft.tag} onChange={(event) => updateDraft({ tag: event.target.value })} placeholder="e.g. Patience" maxLength={32} />
          </label>
          <fieldset className="form-field color-field">
            <legend>Tone</legend>
            <div className="color-options">
              {colorOptions.map((option) => (
                <button
                  className={`color-option ${option} ${draft.color === option ? 'selected' : ''}`}
                  key={option}
                  type="button"
                  aria-label={colorLabels[option]}
                  aria-pressed={draft.color === option}
                  onClick={() => updateDraft({ color: option })}
                >
                  {draft.color === option && <Check size={12} />}
                </button>
              ))}
            </div>
          </fieldset>
        </div>
        <ComposerMoreOptions hasContent={draft.attachments.length > 0 || Boolean(draft.evidenceLabel.trim() || draft.evidenceUrl.trim())} forceOpen={Boolean(evidenceError)}>
          <AnchorAttachmentEditor
            attachments={draft.attachments}
            onChange={(attachments) => updateDraft({ attachments })}
          />
          <AIWriterButton
            settings={settings}
            onOpenSettings={onOpenSettings}
            label="Draft with AI"
            disabled={!draft.title.trim() && !draft.body.trim()}
            prompt={`Turn this rough thought into a useful Anchor reminder. Preserve the person’s meaning, make the title memorable, and add context only when it is useful without inventing facts. Return only JSON with exactly these keys: title, body, tag. Context is optional; do not shorten or omit meaningful details.\n\nROUGH TITLE\n${draft.title || '(empty)'}\n\nROUGH CONTEXT\n${draft.body || '(none — context is optional)'}\n\nCURRENT TAG\n${draft.tag || '(empty)'}`}
            onResult={(response) => {
              const aiDraft = parseAnchorDraft(response)
              updateDraft({ title: aiDraft.title, body: aiDraft.body, ...(aiDraft.tag ? { tag: aiDraft.tag } : {}) })
            }}
          />
          <div className="form-row">
            <label className="form-field">
              <span>Evidence source <em>optional</em></span>
              <input
                value={draft.evidenceLabel}
                onChange={(event) => updateDraft({ evidenceLabel: event.target.value })}
                placeholder="e.g. WHO guidance"
                maxLength={40}
              />
            </label>
            <label className="form-field">
              <span>Evidence URL <em>optional</em></span>
              <input
                value={draft.evidenceUrl}
                inputMode="url"
                aria-invalid={evidenceError ? true : undefined}
                onChange={(event) => {
                  setEvidenceError(undefined)
                  updateDraft({ evidenceUrl: event.target.value })
                }}
                placeholder="https://..."
              />
              {evidenceError && <span className="form-field-error" role="alert"><CircleAlert size={13} /> {evidenceError}</span>}
            </label>
          </div>
        </ComposerMoreOptions>
        <label className="pin-toggle">
          <input type="checkbox" checked={draft.pinned} onChange={(event) => updateDraft({ pinned: event.target.checked })} />
          <span className="fake-checkbox"><Check size={12} /></span>
          <span>Keep it in my daily rotation</span>
        </label>
        <div className="modal-actions">
          <button className="secondary-button" type="button" onClick={onClose}>Cancel</button>
          <button className="primary-button" type="submit" disabled={!draft.title.trim() && draft.attachments.length === 0}>
            <AnchorIcon size={16} />
            Save anchor
          </button>
        </div>
      </form>
    </Modal>
  )
}

interface AnchorEditModalProps {
  anchor: Anchor
  projects: Project[]
  settings: AISettings
  onOpenSettings: () => void
  onClose: () => void
  onSave: (anchor: Anchor) => void
  onDelete: (anchorId: string) => void
}

function AnchorEditModal({
  anchor,
  projects,
  settings,
  onOpenSettings,
  onClose,
  onSave,
  onDelete,
}: AnchorEditModalProps) {
  const initialDraft: AnchorComposerDraft = {
    title: anchor.title,
    body: anchor.body,
    tag: anchor.tag,
    scope: anchor.scope,
    projectId: anchor.projectId ?? projects[0]?.id ?? '',
    color: anchor.color,
    pinned: anchor.pinned,
    evidenceLabel: anchor.evidence?.label ?? '',
    evidenceUrl: anchor.evidence?.url ?? '',
    attachments: anchor.attachments ?? [],
  }
  const [evidenceError, setEvidenceError] = useState<string>()
  const [draft, setDraft, hasDraft, clearDraft] = useAutosavedDraft(
    `anchor:edit:${anchor.id}`,
    'anchor',
    initialDraft,
    (value) => value.title !== anchor.title ||
      value.body !== anchor.body ||
      value.tag !== anchor.tag ||
      value.scope !== anchor.scope ||
      (value.scope === 'project' ? value.projectId : undefined) !== anchor.projectId ||
      value.color !== anchor.color ||
      value.pinned !== anchor.pinned ||
      value.evidenceLabel !== (anchor.evidence?.label ?? '') ||
      value.evidenceUrl !== (anchor.evidence?.url ?? '') ||
      serializeDraftValue(value.attachments) !== serializeDraftValue(anchor.attachments ?? []),
  )
  const updateDraft = (changes: Partial<AnchorComposerDraft>) => {
    setDraft((current) => ({ ...current, ...changes }))
  }
  const discardDraft = () => {
    const originalAttachmentIds = new Set(anchor.attachments?.map((attachment) => attachment.id) ?? [])
    removeLocalAnchorAttachments(draft.attachments.filter((attachment) => !originalAttachmentIds.has(attachment.id)))
    clearDraft(initialDraft)
    setDraft(initialDraft)
  }
  const [confirmDelete, setConfirmDelete] = useState(false)

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if ((!draft.title.trim() && draft.attachments.length === 0) || (draft.scope === 'project' && !draft.projectId)) {
      return
    }

    const evidenceUrl = safeEvidenceUrl(draft.evidenceUrl)
    if (draft.evidenceUrl.trim() && !evidenceUrl) {
      setEvidenceError('Use a web link that starts with http:// or https://.')
      return
    }
    const evidence =
      draft.evidenceLabel.trim() && evidenceUrl
        ? { label: draft.evidenceLabel.trim(), url: evidenceUrl }
        : undefined

    clearDraft()
    onSave({
      ...anchor,
      title: anchorTitleForSave(draft.title, draft.attachments),
      body: draft.body.trim(),
      tag: draft.tag.trim() || (draft.scope === 'global' ? 'Personal' : 'Project note'),
      scope: draft.scope,
      projectId: draft.scope === 'project' ? draft.projectId : undefined,
      color: draft.color,
      pinned: draft.pinned,
      evidence,
      attachments: draft.attachments,
      updatedAt: new Date().toISOString(),
    })
  }

  const handleDelete = () => {
    if (!confirmDelete) {
      setConfirmDelete(true)
      return
    }
    const originalAttachmentIds = new Set(anchor.attachments?.map((attachment) => attachment.id) ?? [])
    removeLocalAnchorAttachments(draft.attachments.filter((attachment) => !originalAttachmentIds.has(attachment.id)))
    clearDraft()
    onDelete(anchor.id)
  }

  return (
    <Modal eyebrow="Refine your context" title="Edit anchor" onClose={onClose}>
      <form className="composer-form" onSubmit={handleSubmit}>
        <EntityIdentity
          prefix="A"
          displaySerial={anchorReference(anchor, projects)}
          serialNumber={anchor.serialNumber}
          id={anchor.id}
          createdAt={anchor.createdAt}
          updatedAt={anchor.updatedAt}
          exact
        />
        {hasDraft && <DraftNotice onDiscard={discardDraft} />}
        <label className="form-field">
          <span>What do you want to remember? <em>optional with an attachment</em></span>
          <input
            autoFocus
            value={draft.title}
            onChange={(event) => updateDraft({ title: event.target.value })}
            placeholder="e.g. Patience is part of the strategy."
          />
        </label>
        <label className="form-field">
          <span>More context <em>optional</em></span>
          <textarea
            value={draft.body}
            onChange={(event) => updateDraft({ body: event.target.value })}
            placeholder="Add context if it helps you return to this later."
            rows={4}
          />
        </label>
        <div className="form-row">
          <fieldset className="form-field scope-field">
            <legend>Keep this in</legend>
            <div className="scope-toggle">
              <button
                className={draft.scope === 'global' ? 'selected' : ''}
                type="button"
                onClick={() => updateDraft({ scope: 'global' })}
              >
                <Compass size={14} /> Everywhere
              </button>
              <button
                className={draft.scope === 'project' ? 'selected' : ''}
                type="button"
                onClick={() => updateDraft({ scope: 'project' })}
              >
                <FolderOpen size={14} /> A project
              </button>
            </div>
          </fieldset>
          <label className="form-field">
            <span>Project</span>
            <div className="select-wrap">
              <select
                value={draft.projectId}
                disabled={draft.scope === 'global' || projects.length === 0}
                onChange={(event) => updateDraft({ projectId: event.target.value })}
              >
                {projects.length === 0 && <option value="">Create a project first</option>}
                {projects.map((project) => (
                  <option value={project.id} key={project.id}>
                    {formatEntitySerial('P', project.serialNumber)} · {project.name}
                  </option>
                ))}
              </select>
              <ChevronDown size={15} />
            </div>
          </label>
        </div>
        <div className="form-row form-row-bottom">
          <label className="form-field">
            <span>Tag <em>optional</em></span>
            <input value={draft.tag} onChange={(event) => updateDraft({ tag: event.target.value })} placeholder="e.g. Patience" maxLength={32} />
          </label>
          <fieldset className="form-field color-field">
            <legend>Tone</legend>
            <div className="color-options">
              {colorOptions.map((option) => (
                <button
                  className={`color-option ${option} ${draft.color === option ? 'selected' : ''}`}
                  key={option}
                  type="button"
                  aria-label={colorLabels[option]}
                  aria-pressed={draft.color === option}
                  onClick={() => updateDraft({ color: option })}
                >
                  {draft.color === option && <Check size={12} />}
                </button>
              ))}
            </div>
          </fieldset>
        </div>
        <ComposerMoreOptions hasContent={draft.attachments.length > 0 || Boolean(draft.evidenceLabel.trim() || draft.evidenceUrl.trim())} forceOpen={Boolean(evidenceError)}>
          <AnchorAttachmentEditor
            attachments={draft.attachments}
            originalAttachmentIds={anchor.attachments?.map((attachment) => attachment.id)}
            onChange={(attachments) => updateDraft({ attachments })}
          />
          <AIWriterButton
            settings={settings}
            onOpenSettings={onOpenSettings}
            label="Polish with AI"
            prompt={`Polish this existing Anchor without changing its underlying meaning. Make it clear, memorable, and practical. Return only JSON with exactly these keys: title, body, tag. Preserve all meaningful details without shortening the content. Context is optional; do not invent evidence or claims.\n\nTITLE\n${draft.title}\n\nCONTEXT\n${draft.body || '(none — context is optional)'}\n\nTAG\n${draft.tag}`}
            onResult={(response) => {
              const aiDraft = parseAnchorDraft(response)
              updateDraft({ title: aiDraft.title, body: aiDraft.body, ...(aiDraft.tag ? { tag: aiDraft.tag } : {}) })
            }}
          />
          <div className="form-row">
            <label className="form-field">
              <span>Evidence source <em>optional</em></span>
              <input
                value={draft.evidenceLabel}
                onChange={(event) => updateDraft({ evidenceLabel: event.target.value })}
                placeholder="e.g. WHO guidance"
                maxLength={40}
              />
            </label>
            <label className="form-field">
              <span>Evidence URL <em>optional</em></span>
              <input
                value={draft.evidenceUrl}
                inputMode="url"
                aria-invalid={evidenceError ? true : undefined}
                onChange={(event) => {
                  setEvidenceError(undefined)
                  updateDraft({ evidenceUrl: event.target.value })
                }}
                placeholder="https://..."
              />
              {evidenceError && <span className="form-field-error" role="alert"><CircleAlert size={13} /> {evidenceError}</span>}
            </label>
          </div>
        </ComposerMoreOptions>
        <label className="pin-toggle">
          <input type="checkbox" checked={draft.pinned} onChange={(event) => updateDraft({ pinned: event.target.checked })} />
          <span className="fake-checkbox"><Check size={12} /></span>
          <span>Keep it in my daily rotation</span>
        </label>
        <div className="modal-actions modal-actions-split">
          <button
            className={`text-button delete-button ${confirmDelete ? 'delete-confirm' : ''}`}
            type="button"
            onClick={handleDelete}
          >
            <Trash2 size={15} />
            {confirmDelete ? 'Confirm delete' : 'Delete anchor'}
          </button>
          <div className="modal-actions-right">
            <button className="secondary-button" type="button" onClick={onClose}>Cancel</button>
            <button className="primary-button" type="submit" disabled={!draft.title.trim() && draft.attachments.length === 0}>
              <Check size={16} />
              Save changes
            </button>
          </div>
        </div>
      </form>
    </Modal>
  )
}

interface ProjectComposerProps {
  settings: AISettings
  onOpenSettings: () => void
  onClose: () => void
  onSubmit: (formData: ProjectFormData) => void
}

function ProjectComposer({ settings, onOpenSettings, onClose, onSubmit }: ProjectComposerProps) {
  const initialDraft: ProjectComposerDraft = {
    name: '',
    description: '',
    color: 'sky',
  }
  const [draft, setDraft, hasDraft, clearDraft] = useAutosavedDraft(
    'project:new',
    'project',
    initialDraft,
    (value) => Boolean(value.name.trim() || value.description.trim()),
  )
  const updateDraft = (changes: Partial<ProjectComposerDraft>) => {
    setDraft((current) => ({ ...current, ...changes }))
  }
  const discardDraft = () => {
    clearDraft(initialDraft)
    setDraft(initialDraft)
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!draft.name.trim()) {
      return
    }

    clearDraft()
    onSubmit({
      name: draft.name.trim(),
      description: draft.description.trim() || 'A place for the context that matters here.',
      color: draft.color,
    })
  }

  return (
    <Modal eyebrow="Create some room" title="New project" onClose={onClose}>
      <form className="composer-form" onSubmit={handleSubmit}>
        {hasDraft && <DraftNotice onDiscard={discardDraft} />}
        <label className="form-field">
          <span>Project name</span>
          <input autoFocus value={draft.name} onChange={(event) => updateDraft({ name: event.target.value })} placeholder="e.g. Learn the piano" />
        </label>
        <label className="form-field">
          <span>What is this space for? <em>optional</em></span>
          <textarea value={draft.description} onChange={(event) => updateDraft({ description: event.target.value })} placeholder="A short phrase to bring you back to the point." rows={3} />
        </label>
        <AIWriterButton
          settings={settings}
          onOpenSettings={onOpenSettings}
          label="Shape with AI"
          disabled={!draft.name.trim() && !draft.description.trim()}
          prompt={`Turn this rough project idea into a clear project space. Keep it grounded in what the person wrote and avoid inventing goals. Return only JSON with exactly these keys: name and description. Do not shorten meaningful details.\n\nROUGH NAME\n${draft.name || '(empty)'}\n\nROUGH DESCRIPTION\n${draft.description || '(empty)'}`}
          onResult={(response) => {
            const aiDraft = parseProjectDraft(response)
            updateDraft({ name: aiDraft.name, description: aiDraft.description })
          }}
        />
        <fieldset className="form-field color-field project-color-field">
          <legend>Choose a tone</legend>
          <div className="color-options large-color-options">
            {colorOptions.map((option) => (
              <button
                className={`color-option ${option} ${draft.color === option ? 'selected' : ''}`}
                key={option}
                type="button"
                aria-label={colorLabels[option]}
                aria-pressed={draft.color === option}
                onClick={() => updateDraft({ color: option })}
              >
                {draft.color === option && <Check size={13} />}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="modal-actions">
          <button className="secondary-button" type="button" onClick={onClose}>Cancel</button>
          <button className="primary-button" type="submit" disabled={!draft.name.trim()}>
            <FolderOpen size={16} />
            Create project
          </button>
        </div>
      </form>
    </Modal>
  )
}

interface ProjectEditModalProps {
  project: Project
  settings: AISettings
  onOpenSettings: () => void
  onClose: () => void
  onSave: (project: Project) => void
  onDelete: (projectId: string, deleteAnchors: boolean) => void
}

function ProjectEditModal({
  project,
  settings,
  onOpenSettings,
  onClose,
  onSave,
  onDelete,
}: ProjectEditModalProps) {
  const initialDraft: ProjectComposerDraft = {
    name: project.name,
    description: project.description,
    color: project.color,
  }
  const [draft, setDraft, hasDraft, clearDraft] = useAutosavedDraft(
    `project:edit:${project.id}`,
    'project',
    initialDraft,
    (value) => value.name !== project.name || value.description !== project.description || value.color !== project.color,
  )
  const updateDraft = (changes: Partial<ProjectComposerDraft>) => {
    setDraft((current) => ({ ...current, ...changes }))
  }
  const discardDraft = () => {
    clearDraft(initialDraft)
    setDraft(initialDraft)
  }
  const [showDeleteChoices, setShowDeleteChoices] = useState(false)

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!draft.name.trim()) {
      return
    }

    clearDraft()
    onSave({
      ...project,
      name: draft.name.trim(),
      description: draft.description.trim() || 'A place for the context that matters here.',
      color: draft.color,
    })
  }

  const handleDelete = (deleteAnchors: boolean) => {
    clearDraft()
    onDelete(project.id, deleteAnchors)
  }

  return (
    <Modal eyebrow="Refine this space" title="Edit project" onClose={onClose}>
      <form className="composer-form" onSubmit={handleSubmit}>
        <EntityIdentity
          prefix="P"
          serialNumber={project.serialNumber}
          id={project.id}
          createdAt={project.createdAt}
          updatedAt={project.updatedAt || project.createdAt}
          exact
        />
        {hasDraft && <DraftNotice onDiscard={discardDraft} />}
        <label className="form-field">
          <span>Project name</span>
          <input autoFocus value={draft.name} onChange={(event) => updateDraft({ name: event.target.value })} placeholder="e.g. Learn the piano" />
        </label>
        <label className="form-field">
          <span>What is this space for? <em>optional</em></span>
          <textarea value={draft.description} onChange={(event) => updateDraft({ description: event.target.value })} placeholder="A short phrase to bring you back to the point." rows={3} />
        </label>
        <AIWriterButton
          settings={settings}
          onOpenSettings={onOpenSettings}
          label="Polish with AI"
          prompt={`Polish this project description while preserving its purpose. Return only JSON with exactly these keys: name and description. Do not shorten meaningful details or invent goals or commitments.\n\nPROJECT NAME\n${draft.name}\n\nDESCRIPTION\n${draft.description}`}
          onResult={(response) => {
            const aiDraft = parseProjectDraft(response)
            updateDraft({ name: aiDraft.name, description: aiDraft.description })
          }}
        />
        <fieldset className="form-field color-field project-color-field">
          <legend>Choose a tone</legend>
          <div className="color-options large-color-options">
            {colorOptions.map((option) => (
              <button
                className={`color-option ${option} ${draft.color === option ? 'selected' : ''}`}
                key={option}
                type="button"
                aria-label={colorLabels[option]}
                aria-pressed={draft.color === option}
                onClick={() => updateDraft({ color: option })}
              >
                {draft.color === option && <Check size={13} />}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="modal-actions modal-actions-split">
          {showDeleteChoices ? (
            <div className="project-delete-choice">
              <strong>What should happen to its anchors?</strong>
              <div className="project-delete-choice-actions">
                <button className="secondary-button" type="button" onClick={() => handleDelete(false)}>
                  Keep them global
                </button>
                <button className="text-button delete-button delete-confirm" type="button" onClick={() => handleDelete(true)}>
                  <Trash2 size={14} /> Delete them too
                </button>
                <button className="text-button project-delete-cancel" type="button" onClick={() => setShowDeleteChoices(false)}>
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <button className="text-button delete-button" type="button" onClick={() => setShowDeleteChoices(true)}>
              <Trash2 size={15} /> Delete space
            </button>
          )}
          <div className="modal-actions-right">
            <button className="secondary-button" type="button" onClick={onClose}>Cancel</button>
            <button className="primary-button" type="submit" disabled={!draft.name.trim()}>
              <Check size={16} />
              Save changes
            </button>
          </div>
        </div>
      </form>
    </Modal>
  )
}

interface UpdateModalProps {
  updateInfo: AppUpdateInfo
  onClose: () => void
}

function formatUpdateBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '—'
  if (bytes < 1024) return `${Math.round(bytes)} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`
}

function formatReleaseDate(value?: string): string {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''

  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    year: 'numeric',
  }).format(date)
}

function UpdateChangelog({ updateInfo }: { updateInfo: AppUpdateInfo }) {
  const normalizedLatestVersion = updateInfo.latestVersion.replace(/^v/i, '')
  const entries = updateInfo.changelog.length > 0
    ? updateInfo.changelog
    : [{
      version: normalizedLatestVersion,
      title: updateInfo.releaseName.replace(/^anchor\s+/i, ''),
      summary: updateInfo.releaseNotes || 'Refinements, stability improvements, and a little more room to think.',
      highlights: [],
      releasedAt: updateInfo.publishedAt,
    }]
  const orderedEntries = [...entries].sort((first, second) => second.version.localeCompare(first.version, undefined, { numeric: true }))
  const latestEntry = entries.find((entry) => entry.version === normalizedLatestVersion) ?? entries[entries.length - 1]
  const firstVersion = entries[0]?.version ?? normalizedLatestVersion

  return (
    <>
      <div className="update-welcome-hero">
        <div className="update-welcome-orbit" aria-hidden="true">
          <span className="update-welcome-orbit-ring ring-one" />
          <span className="update-welcome-orbit-ring ring-two" />
          <span className="update-welcome-orbit-core"><Sparkles size={22} /></span>
        </div>
        <div className="update-welcome-copy">
          <span className="update-welcome-kicker">A new chapter is ready</span>
          <h3>Your Anchor just got steadier.</h3>
          <p>Here&apos;s the whole journey so far — from the first release to the update waiting for you now.</p>
        </div>
      </div>

      <div className="update-version-row">
        <div className="version-pill current">Current: v{updateInfo.currentVersion}</div>
        <span className="version-arrow">→</span>
        <div className="version-pill target">Latest: v{updateInfo.latestVersion}</div>
      </div>

      {latestEntry && (
        <div className="update-release-highlight">
          <div className="update-release-highlight-icon"><Sparkles size={16} /></div>
          <div>
            <span className="update-release-highlight-label">What&apos;s new in v{latestEntry.version}</span>
            <h3>{latestEntry.title}</h3>
            <p>{latestEntry.summary}</p>
            {latestEntry.highlights.length > 0 && (
              <ul>
                {latestEntry.highlights.map((highlight) => <li key={highlight}>{highlight}</li>)}
              </ul>
            )}
          </div>
        </div>
      )}

      <div className="update-journey-heading">
        <div>
          <span className="update-journey-label"><BookOpenText size={13} /> The journey so far</span>
          <h3>Every chapter, kept close</h3>
        </div>
        <span className="update-journey-range">v{firstVersion} <span>→</span> v{normalizedLatestVersion}</span>
      </div>

      <div className="update-changelog-list" aria-label="Anchor release history">
        {orderedEntries.map((entry) => {
          const isLatest = entry.version === normalizedLatestVersion
          const releaseDate = formatReleaseDate(entry.releasedAt)

          return (
            <article className={`update-changelog-entry ${isLatest ? 'latest' : ''}`.trim()} key={entry.version}>
              <div className="update-changelog-node" aria-hidden="true"><span /></div>
              <div className="update-changelog-entry-copy">
                <div className="update-changelog-entry-meta">
                  <span className="update-changelog-version">v{entry.version}</span>
                  {isLatest && <span className="update-changelog-latest-badge"><Sparkles size={10} /> You&apos;re here</span>}
                  {releaseDate && <time dateTime={entry.releasedAt}>{releaseDate}</time>}
                </div>
                <h4>{entry.title}</h4>
                <p>{entry.summary}</p>
                {entry.highlights.length > 0 && (
                  <ul>
                    {entry.highlights.map((highlight) => <li key={highlight}>{highlight}</li>)}
                  </ul>
                )}
              </div>
            </article>
          )
        })}
      </div>
    </>
  )
}

function UpdateModal({ updateInfo, onClose }: UpdateModalProps) {
  const [isInstalling, setIsInstalling] = useState(false)
  const [installError, setInstallError] = useState<string>()
  const [downloadProgress, setDownloadProgress] = useState<AppUpdateProgress>()

  const handleDownload = async () => {
    if (updateInfo.installUpdate) {
      setIsInstalling(true)
      setInstallError(undefined)
      setDownloadProgress(undefined)
      try {
        await updateInfo.installUpdate((progress) => setDownloadProgress(progress))
      } catch (error) {
        setInstallError(error instanceof Error ? error.message : 'The update could not be installed. Please try again from the release page.')
      } finally {
        setIsInstalling(false)
      }
      return
    }

    if (updateInfo.platform === 'web') {
      window.location.reload()
      return
    }

    if (updateInfo.downloadUrl) {
      window.open(updateInfo.downloadUrl, '_blank', 'noopener,noreferrer')
    }
  }

  const actionLabel = isInstalling
    ? updateInfo.platform === 'android' ? 'Downloading & opening installer…' : 'Installing…'
    : updateInfo.installUpdate
      ? updateInfo.platform === 'android' ? 'Download & install' : 'Install and relaunch'
      : updateInfo.platform === 'android'
        ? 'Download APK'
        : updateInfo.platform === 'web'
          ? 'Refresh Anchor'
          : 'Download installer'

  return (
    <Modal className="update-changelog-modal" eyebrow="A fresh release is ready" title={`Anchor v${updateInfo.latestVersion}`} onClose={onClose}>
      <div className="update-modal-content">
        <UpdateChangelog updateInfo={updateInfo} />
        {updateInfo.assetName && (
          <p className="update-asset-note">
            Target installer for your {updateInfo.platform}: <code>{updateInfo.assetName}</code>
          </p>
        )}
        {updateInfo.platform === 'android' && updateInfo.installUpdate && (
          <p className="update-asset-note">Anchor will download the APK and open Android&apos;s installer. Android may ask you to allow installs from Anchor once.</p>
        )}
        {isInstalling && updateInfo.platform === 'android' && (
          <div className="update-progress" role="status" aria-live="polite">
            <div className="update-progress-heading">
              <span>{downloadProgress?.percent === 100 ? 'Download complete — opening installer…' : 'Downloading update…'}</span>
              <strong>{downloadProgress?.percent !== undefined ? `${downloadProgress.percent}%` : 'Starting'}</strong>
            </div>
            <div
              className={`update-progress-track ${downloadProgress?.percent === undefined ? 'indeterminate' : ''}`}
              role="progressbar"
              aria-label="Android update download progress"
              aria-valuemin={0}
              aria-valuemax={100}
              {...(downloadProgress?.percent !== undefined ? { 'aria-valuenow': downloadProgress.percent } : {})}
            >
              {downloadProgress?.percent !== undefined && (
                <span className="update-progress-fill" style={{ width: `${downloadProgress.percent}%` }} />
              )}
              {downloadProgress?.percent === undefined && <span className="update-progress-fill indeterminate" />}
            </div>
            <p className="update-progress-detail">
              {downloadProgress
                ? `${formatUpdateBytes(downloadProgress.downloadedBytes)}${downloadProgress.totalBytes ? ` of ${formatUpdateBytes(downloadProgress.totalBytes)}` : ' downloaded'}`
                : 'Preparing a secure download…'}
            </p>
          </div>
        )}
        {installError && <div className="update-install-error" role="alert"><CircleAlert size={14} /> <span>{installError}</span></div>}
        <div className="modal-actions modal-actions-split">
          <a
            className="text-button"
            href={updateInfo.htmlUrl}
            target="_blank"
            rel="noreferrer"
          >
            View on GitHub
          </a>
          <div className="modal-actions-right">
            <button className="secondary-button" type="button" onClick={onClose}>Later</button>
            <button className="primary-button" type="button" onClick={() => void handleDownload()} disabled={isInstalling}>
              {isInstalling ? <RefreshCw className="spin" size={15} /> : <Download size={15} />}
              {actionLabel}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  )
}

interface DashboardViewProps {
  anchorsCount: number
  projectsCount: number
  anchors: Anchor[]
  projects: Project[]
  decisions: Decision[]
  notes: Note[]
  settings: AISettings
  onOpenSettings: () => void
  onAnchorThought: (thought: PhilosophyThought) => void
  onOpenDecision: () => void
  onAddAnchor: () => void
}

function DashboardView({
  anchorsCount,
  projectsCount,
  anchors,
  projects,
  decisions,
  notes,
  settings,
  onOpenSettings,
  onAnchorThought,
  onOpenDecision,
  onAddAnchor,
}: DashboardViewProps) {
  const [thoughts, setThoughts] = useState<PhilosophyThought[]>(() => getCachedPhilosophyVault())
  const [activeCategory, setActiveCategory] = useState<PhilosophyCategory>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [spotlightThought, setSpotlightThought] = useState<PhilosophyThought>(() => getDailyPhilosophy())
  const [downloading, setDownloading] = useState(false)
  const [downloadMessage, setDownloadMessage] = useState<string>()

  const filteredThoughts = useMemo(() => {
    return thoughts.filter((t) => {
      const matchesCat = activeCategory === 'all' || t.category === activeCategory
      const query = searchQuery.trim().toLowerCase()
      if (!query) return matchesCat
      const matchesSearch =
        t.quote.toLowerCase().includes(query) ||
        t.author.toLowerCase().includes(query) ||
        t.school.toLowerCase().includes(query) ||
        (t.takeaway && t.takeaway.toLowerCase().includes(query))
      return matchesCat && matchesSearch
    })
  }, [thoughts, activeCategory, searchQuery])

  const shuffleSpotlight = () => {
    setSpotlightThought(getRandomPhilosophy(activeCategory, spotlightThought.id))
  }

  const handleExpandVault = async () => {
    setDownloading(true)
    try {
      const res = await downloadAndExpandPhilosophyVault(2500)
      setThoughts(getCachedPhilosophyVault())
      setDownloadMessage(`Library expanded. ${res.total} thoughts are ready offline.`)
    } finally {
      setDownloading(false)
    }
  }

  return (
    <div className="dashboard-view page-enter">
      <div className="page-heading dashboard-heading">
        <div>
          <p className="eyebrow">The Harbor of Mind</p>
          <h1>
            Wisdom &amp; Philosophy<span className="accent-dot">.</span>
          </h1>
          <p className="page-subtitle">
            Ground your thinking with timeless perspectives from Stoicism, Eastern thought, and modern humanism.
          </p>
        </div>
        <div className="heading-actions">
          <button
            className="secondary-button"
            type="button"
            onClick={handleExpandVault}
            disabled={downloading}
            title="Download about 2,500 more thoughts and keep them on this device for offline reading"
          >
            <RefreshCw className={downloading ? 'spin' : ''} size={15} />
            {downloading ? 'Downloading thoughts…' : 'Download more thoughts'}
          </button>
          <button className="secondary-button" type="button" onClick={onOpenDecision}>
            <WandSparkles size={16} />
            Think through
          </button>
          <button className="primary-button" type="button" onClick={onAddAnchor}>
            <Plus size={17} />
            New anchor
          </button>
        </div>
      </div>

      {downloadMessage && (
        <div className="model-success dashboard-banner">
          <Sparkles size={16} />
          <span>{downloadMessage}</span>
        </div>
      )}

      <AIInsightCard
        className="dashboard-ai-card"
        eyebrow="Your workspace intelligence"
        title="A little help seeing the whole picture"
        description="Anchor can connect the dots between your projects, reminders, notes, and decision rooms — only when you invite it."
        context={buildWorkspaceAIContext(anchors, projects, decisions, notes)}
        prompts={[
          { label: 'What needs attention?', prompt: 'What seems most worth my attention today, based on my saved context?' },
          { label: 'Find a pattern', prompt: 'What pattern, tension, or repeated theme do you notice across my workspace?' },
          { label: 'Choose one next step', prompt: 'Give me one small next step that would create useful momentum.' },
        ]}
        settings={settings}
        onOpenSettings={onOpenSettings}
      />

      <div className="dashboard-layout">
        <section className="philosophy-spotlight-card">
          <div className="spotlight-orbit orbit-one" />
          <div className="spotlight-orbit orbit-two" />
          <div className="philosophy-spotlight-inner">
            <div className="spotlight-header">
              <span className="eyebrow light-eyebrow">
                <Sparkles size={13} /> Daily Grounding Philosophy
              </span>
              <button
                className="philosophy-shuffle-btn"
                type="button"
                onClick={shuffleSpotlight}
                title="Shuffle thought"
                aria-label="Shuffle thought"
              >
                <RotateCcw size={14} />
              </button>
            </div>

            <blockquote className="philosophy-quote">
              &ldquo;{spotlightThought.quote}&rdquo;
            </blockquote>

            <div className="philosophy-author-row">
              <div className="philosophy-author-info">
                <strong>{spotlightThought.author}</strong>
                <span>{spotlightThought.school}{spotlightThought.source ? ` · ${spotlightThought.source}` : ''}</span>
                <small className="philosophy-thought-id">{formatEntitySerial('W', thoughts.findIndex((thought) => thought.id === spotlightThought.id) + 1)}</small>
              </div>
              <button
                className="primary-button anchor-thought-btn"
                type="button"
                onClick={() => onAnchorThought(spotlightThought)}
                title="Save as an Anchor in your workspace"
              >
                <AnchorIcon size={14} />
                Anchor this thought
              </button>
            </div>

            {spotlightThought.takeaway && (
              <p className="philosophy-takeaway">
                <strong>Core Takeaway:</strong> {spotlightThought.takeaway}
              </p>
            )}
          </div>
        </section>

        {/* Mindful Stats Bar */}
        <div className="mindful-stats-row">
          <div className="stat-card">
            <span className="stat-number">{anchorsCount}</span>
            <span className="stat-label">Anchors Grounded</span>
          </div>
          <div className="stat-card">
            <span className="stat-number">{projectsCount}</span>
            <span className="stat-label">Active Projects</span>
          </div>
          <div className="stat-card">
            <span className="stat-number">{thoughts.length}</span>
            <span className="stat-label">Thoughts in Vault</span>
          </div>
          <div className="stat-card">
            <span className="stat-number">100%</span>
            <span className="stat-label">Local &amp; Offline Ready</span>
          </div>
        </div>

        {/* Category Filters and Search */}
        <div className="philosophy-filters-bar">
          <div className="category-pills" role="tablist">
            {(Object.keys(CATEGORY_LABELS) as PhilosophyCategory[]).map((cat) => (
              <button
                key={cat}
                type="button"
                className={`category-pill ${activeCategory === cat ? 'active' : ''}`}
                onClick={() => setActiveCategory(cat)}
              >
                {CATEGORY_LABELS[cat]}
              </button>
            ))}
          </div>
          <div className="inline-search">
            <Search size={15} />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search philosophers, quotes, or keywords…"
            />
          </div>
        </div>

        {/* Philosophy Thought Grid */}
        <div className="philosophy-grid">
          {filteredThoughts.slice(0, 36).map((item) => (
            <div className="philosophy-card" key={item.id}>
              <div className="philosophy-card-header">
                <div className="philosophy-card-tags">
                  <span className="philosophy-school-tag">{item.school}</span>
                  <span className="philosophy-thought-id">{formatEntitySerial('W', thoughts.findIndex((thought) => thought.id === item.id) + 1)}</span>
                </div>
                <button
                  className="anchor-mini-btn"
                  type="button"
                  onClick={() => onAnchorThought(item)}
                  title="Anchor this thought"
                  aria-label="Anchor this thought"
                >
                  <AnchorIcon size={13} />
                  <span>Anchor</span>
                </button>
              </div>
              <p className="philosophy-card-quote">&ldquo;{item.quote}&rdquo;</p>
              <div className="philosophy-card-footer">
                <strong className="philosophy-card-author">{item.author}</strong>
                {item.takeaway && <small className="philosophy-card-takeaway">{item.takeaway}</small>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default App
