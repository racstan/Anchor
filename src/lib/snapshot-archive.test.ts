import { describe, expect, it } from 'vitest'
import { addSnapshot, createSnapshot, initialSnapshotState, serializeSnapshotExport, updateSnapshot } from './snapshot'
import { buildSnapshotArchive, readSnapshotArchive } from './snapshot-archive'
import { readZip } from './zip'

const t = (n: number) => new Date(Date.UTC(2026, 0, 1, 0, 0, n)).toISOString()

function seed() {
  let state = initialSnapshotState
  state = addSnapshot(state, createSnapshot(t(1), { id: 'a1', mimeType: 'audio/webm;codecs=opus', durationMs: 1000, size: 3 }, 's1'))
  state = addSnapshot(state, createSnapshot(t(2), { id: 'gone', mimeType: 'audio/mp4', durationMs: 1000, size: 3 }, 's2'))
  state = addSnapshot(state, createSnapshot(t(3), undefined, 's3'))
  return updateSnapshot(state, 's1', { title: 'Morning' }, t(4))
}

describe('snapshot archive', () => {
  it('writes one text file per Snapshot with its audio beside it, and imports back', async () => {
    const audio = new Uint8Array([9, 8, 7])
    const { zip, missingAudio } = await buildSnapshotArchive(seed(), async (id) => (id === 'a1' ? new Blob([audio]) : undefined))
    expect(missingAudio).toBe(1)
    const names = (await readZip(zip)).map((entry) => entry.name)
    expect(names[0]).toBe('snapshots.json')
    expect(names.filter((name) => name.endsWith('.txt'))).toHaveLength(3)
    const audioName = names.find((name) => name.endsWith('.webm'))!
    expect(audioName.replace('.webm', '.txt')).toMatch(/morning\.txt$/)
    expect(names).toContain(audioName.replace('.webm', '.txt'))

    const back = await readSnapshotArchive(zip)
    expect(back.state.snapshots).toHaveLength(3)
    expect([...back.media.get('a1')!]).toEqual([9, 8, 7])
    expect(back.state.snapshots.find((s) => s.id === 's2')!.audio).toBeUndefined()
    expect(back.state.snapshots.find((s) => s.id === 's1')!.title).toBe('Morning')
  })

  it('imports the data file on its own', async () => {
    const back = await readSnapshotArchive(new TextEncoder().encode(serializeSnapshotExport(seed())))
    expect(back.state.snapshots).toHaveLength(3)
    expect(back.media.size).toBe(0)
  })
})
