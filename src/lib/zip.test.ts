import { describe, expect, it } from 'vitest'
import { crc32, createZip, readZip } from './zip'

const text = (value: string) => new TextEncoder().encode(value)

describe('zip', () => {
  it('computes the standard CRC-32', () => {
    expect(crc32(text('123456789'))).toBe(0xcbf43926)
  })

  it('round-trips stored entries with UTF-8 names', async () => {
    const audio = new Uint8Array([0, 1, 2, 255, 254])
    const zip = createZip([
      { name: 'snapshots.json', data: text('{"a":1}') },
      { name: 'snapshots/2026-12-12-café.txt', data: text('Hello') },
      { name: 'snapshots/2026-12-12-café.webm', data: audio },
    ])
    const entries = await readZip(zip)
    expect(entries.map((entry) => entry.name)).toEqual([
      'snapshots.json',
      'snapshots/2026-12-12-café.txt',
      'snapshots/2026-12-12-café.webm',
    ])
    expect(new TextDecoder().decode(entries[0].data)).toBe('{"a":1}')
    expect([...entries[2].data]).toEqual([...audio])
  })

  it('opens deflated entries', async () => {
    const zip = createZip([{ name: 'a.txt', data: text('placeholder!') }])
    const payload = text('hello hello hello hello')
    const deflated = new Uint8Array(await new Response(new Blob([payload]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer())
    // Rebuild the single entry as deflated, adjusting sizes and offsets.
    const head = zip.slice(0, 30 + 5)
    const hv = new DataView(head.buffer)
    hv.setUint16(8, 8, true)
    hv.setUint32(14, crc32(payload), true)
    hv.setUint32(18, deflated.length, true)
    hv.setUint32(22, payload.length, true)
    const centralStart = 30 + 5 + 'placeholder!'.length
    const central = zip.slice(centralStart, centralStart + 46 + 5)
    const cv = new DataView(central.buffer)
    cv.setUint16(10, 8, true)
    cv.setUint32(16, crc32(payload), true)
    cv.setUint32(20, deflated.length, true)
    cv.setUint32(24, payload.length, true)
    const end = zip.slice(centralStart + 46 + 5)
    const ev = new DataView(end.buffer)
    ev.setUint32(16, head.length + deflated.length, true)
    const rebuilt = new Uint8Array([...head, ...deflated, ...central, ...end])
    const entries = await readZip(rebuilt)
    expect(new TextDecoder().decode(entries[0].data)).toBe('hello hello hello hello')
    // A budget smaller than what the entry inflates to is refused before it is all in memory.
    await expect(readZip(rebuilt, 10)).rejects.toThrow(/more than Anchor can import/)
  })

  it('refuses stored entries past the unpacked-size budget', async () => {
    const zip = createZip([{ name: 'a.bin', data: new Uint8Array(8) }, { name: 'b.bin', data: new Uint8Array(8) }])
    await expect(readZip(zip, 12)).rejects.toThrow(/more than Anchor can import/)
    await expect(readZip(zip, 16)).resolves.toHaveLength(2)
  })

  it('rejects files that are not ZIPs', async () => {
    await expect(readZip(text('not a zip at all, sorry about that'))).rejects.toThrow(/not a ZIP/)
  })
})
