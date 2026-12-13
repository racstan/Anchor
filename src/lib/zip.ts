// A small dependency-free ZIP writer and reader. Writing always "stores" (no
// compression): audio is already compressed and the text files are tiny. The
// reader also opens deflated entries where the platform has DecompressionStream,
// so a ZIP the person re-packed elsewhere still imports.

export interface ZipEntry {
  name: string
  data: Uint8Array
  modified?: Date
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256)
  for (let n = 0; n < 256; n += 1) {
    let c = n
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    table[n] = c >>> 0
  }
  return table
})()

export function crc32(data: Uint8Array): number {
  let crc = 0xffffffff
  for (let i = 0; i < data.length; i += 1) crc = CRC_TABLE[(crc ^ data[i]) & 0xff] ^ (crc >>> 8)
  return (crc ^ 0xffffffff) >>> 0
}

function dosTime(date: Date): { time: number; date: number } {
  const year = Math.min(Math.max(date.getFullYear(), 1980), 2107)
  return {
    time: (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2),
    date: ((year - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate(),
  }
}

export function createZip(entries: ZipEntry[]): Uint8Array {
  const encoder = new TextEncoder()
  const locals: Uint8Array[] = []
  const centrals: Uint8Array[] = []
  let offset = 0

  for (const entry of entries) {
    const name = encoder.encode(entry.name)
    const crc = crc32(entry.data)
    const stamp = dosTime(entry.modified ?? new Date())
    const size = entry.data.length

    const local = new Uint8Array(30 + name.length)
    const lv = new DataView(local.buffer)
    lv.setUint32(0, 0x04034b50, true)
    lv.setUint16(4, 20, true)
    lv.setUint16(6, 0x0800, true) // UTF-8 names
    lv.setUint16(8, 0, true) // stored
    lv.setUint16(10, stamp.time, true)
    lv.setUint16(12, stamp.date, true)
    lv.setUint32(14, crc, true)
    lv.setUint32(18, size, true)
    lv.setUint32(22, size, true)
    lv.setUint16(26, name.length, true)
    local.set(name, 30)

    const central = new Uint8Array(46 + name.length)
    const cv = new DataView(central.buffer)
    cv.setUint32(0, 0x02014b50, true)
    cv.setUint16(4, 20, true)
    cv.setUint16(6, 20, true)
    cv.setUint16(8, 0x0800, true)
    cv.setUint16(10, 0, true)
    cv.setUint16(12, stamp.time, true)
    cv.setUint16(14, stamp.date, true)
    cv.setUint32(16, crc, true)
    cv.setUint32(20, size, true)
    cv.setUint32(24, size, true)
    cv.setUint16(28, name.length, true)
    cv.setUint32(42, offset, true)
    central.set(name, 46)

    locals.push(local, entry.data)
    centrals.push(central)
    offset += local.length + size
  }

  const centralSize = centrals.reduce((sum, part) => sum + part.length, 0)
  const end = new Uint8Array(22)
  const ev = new DataView(end.buffer)
  ev.setUint32(0, 0x06054b50, true)
  ev.setUint16(8, entries.length, true)
  ev.setUint16(10, entries.length, true)
  ev.setUint32(12, centralSize, true)
  ev.setUint32(16, offset, true)

  const parts = [...locals, ...centrals, end]
  const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0))
  let position = 0
  for (const part of parts) {
    out.set(part, position)
    position += part.length
  }
  return out
}

/** Largest total size a ZIP may unpack to. Stops a tiny "ZIP bomb" from filling memory. */
export const MAX_ZIP_UNPACKED_BYTES = 1024 * 1024 * 1024

const TOO_LARGE = 'This ZIP unpacks to more than Anchor can import at once.'

async function inflateRaw(data: Uint8Array, budget: number): Promise<Uint8Array> {
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('This ZIP is compressed in a way this device cannot open.')
  }
  const stream = new Blob([data as BlobPart]).stream().pipeThrough(new DecompressionStream('deflate-raw'))
  const reader = stream.getReader()
  const chunks: Uint8Array[] = []
  let total = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    total += value.byteLength
    if (total > budget) {
      await reader.cancel()
      throw new Error(TOO_LARGE)
    }
    chunks.push(value)
  }
  const out = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) {
    out.set(chunk, offset)
    offset += chunk.byteLength
  }
  return out
}

export async function readZip(data: Uint8Array, maxUnpackedBytes: number = MAX_ZIP_UNPACKED_BYTES): Promise<ZipEntry[]> {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength)
  let endOffset = -1
  for (let i = data.length - 22; i >= Math.max(0, data.length - 22 - 0xffff); i -= 1) {
    if (view.getUint32(i, true) === 0x06054b50) {
      endOffset = i
      break
    }
  }
  if (endOffset < 0) throw new Error('This file is not a ZIP archive.')

  const count = view.getUint16(endOffset + 10, true)
  let position = view.getUint32(endOffset + 16, true)
  const decoder = new TextDecoder()
  const entries: ZipEntry[] = []
  let unpacked = 0

  for (let n = 0; n < count; n += 1) {
    if (view.getUint32(position, true) !== 0x02014b50) throw new Error('This ZIP archive is damaged.')
    const method = view.getUint16(position + 10, true)
    const compressedSize = view.getUint32(position + 20, true)
    const nameLength = view.getUint16(position + 28, true)
    const extraLength = view.getUint16(position + 30, true)
    const commentLength = view.getUint16(position + 32, true)
    const localOffset = view.getUint32(position + 42, true)
    const name = decoder.decode(data.subarray(position + 46, position + 46 + nameLength))
    position += 46 + nameLength + extraLength + commentLength

    if (name.endsWith('/')) continue
    if (view.getUint32(localOffset, true) !== 0x04034b50) throw new Error('This ZIP archive is damaged.')
    const start = localOffset + 30 + view.getUint16(localOffset + 26, true) + view.getUint16(localOffset + 28, true)
    const raw = data.subarray(start, start + compressedSize)
    const budget = maxUnpackedBytes - unpacked
    let entryData: Uint8Array
    if (method === 0) entryData = raw
    else if (method === 8) entryData = await inflateRaw(raw, budget)
    else throw new Error('This ZIP archive uses a compression method Anchor cannot open.')
    if (entryData.byteLength > budget) throw new Error(TOO_LARGE)
    unpacked += entryData.byteLength
    entries.push({ name, data: entryData })
  }
  return entries
}
