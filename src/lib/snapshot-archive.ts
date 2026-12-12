import {
  audioExtension,
  normalizeSnapshotState,
  parseSnapshotExport,
  SNAPSHOT_DATA_FILE,
  snapshotFileBase,
  snapshotToText,
  sortSnapshots,
} from './snapshot'
import type { SnapshotExport, SnapshotState } from './snapshot'
import { createZip, readZip } from './zip'
import type { ZipEntry } from './zip'

// The export ZIP: snapshots/<moment-title>.txt with its audio beside it, plus
// snapshots.json, which imports back. `media` maps each audio id to its path.
interface SnapshotArchiveData extends SnapshotExport {
  media: Record<string, string>
}

export async function buildSnapshotArchive(
  state: SnapshotState,
  readMedia: (id: string) => Promise<Blob | undefined>,
  exportedAt = new Date(),
): Promise<{ zip: Uint8Array; missingAudio: number }> {
  const clean = normalizeSnapshotState(state)
  const encoder = new TextEncoder()
  const entries: ZipEntry[] = []
  const media: Record<string, string> = {}
  const taken = new Set<string>()
  let missingAudio = 0

  for (const snapshot of sortSnapshots(clean.snapshots).reverse()) {
    const base = `snapshots/${snapshotFileBase(snapshot, taken)}`
    let audioName: string | undefined
    if (snapshot.audio) {
      const blob = await readMedia(snapshot.audio.id).catch(() => undefined)
      if (blob) {
        audioName = `${base}.${audioExtension(snapshot.audio.mimeType)}`
        media[snapshot.audio.id] = audioName
        entries.push({ name: audioName, data: new Uint8Array(await blob.arrayBuffer()), modified: new Date(snapshot.capturedAt) })
      } else {
        missingAudio += 1
      }
    }
    entries.push({
      name: `${base}.txt`,
      data: encoder.encode(snapshotToText(snapshot, audioName?.split('/').pop())),
      modified: new Date(snapshot.updatedAt),
    })
  }

  const data: SnapshotArchiveData = {
    format: 'anchor-snapshots',
    version: 1,
    exportedAt: exportedAt.toISOString(),
    state: clean,
    media,
  }
  entries.unshift({ name: SNAPSHOT_DATA_FILE, data: encoder.encode(JSON.stringify(data, null, 2)), modified: exportedAt })
  return { zip: createZip(entries), missingAudio }
}

function isZip(bytes: Uint8Array): boolean {
  return bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04
}

// Accepts the export ZIP or its snapshots.json on its own (then without audio).
export async function readSnapshotArchive(bytes: Uint8Array): Promise<{ state: SnapshotState; media: Map<string, Uint8Array> }> {
  const decoder = new TextDecoder()
  if (!isZip(bytes)) {
    return { state: parseSnapshotExport(decoder.decode(bytes)).state, media: new Map() }
  }
  const entries = await readZip(bytes)
  const dataEntry = entries.find((entry) => entry.name === SNAPSHOT_DATA_FILE || entry.name.endsWith(`/${SNAPSHOT_DATA_FILE}`))
  if (!dataEntry) throw new Error('This ZIP has no snapshots.json, so it is not an Anchor Snapshots export.')
  const text = decoder.decode(dataEntry.data)
  const parsed = parseSnapshotExport(text)
  const raw = JSON.parse(text) as { media?: unknown }
  const prefix = dataEntry.name.slice(0, dataEntry.name.length - SNAPSHOT_DATA_FILE.length)
  const byName = new Map(entries.map((entry) => [entry.name, entry.data]))
  const media = new Map<string, Uint8Array>()
  if (raw.media && typeof raw.media === 'object') {
    for (const [id, path] of Object.entries(raw.media as Record<string, unknown>)) {
      if (typeof path !== 'string') continue
      const file = byName.get(prefix + path)
      if (file) media.set(id, file)
    }
  }
  // A Snapshot whose audio is not in the archive keeps its other fields.
  const state: SnapshotState = {
    ...parsed.state,
    snapshots: parsed.state.snapshots.map((snapshot) =>
      snapshot.audio && !media.has(snapshot.audio.id) ? { ...snapshot, audio: undefined } : snapshot,
    ),
  }
  return { state, media }
}
