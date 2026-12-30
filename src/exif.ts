/**
 * A deliberately small TIFF reader for the first image's EXIF tags.
 * Every offset is relative to the TIFF byte order marker inside one APP1.
 * Out-of-range fields never cause reads into other JPEG segments.
 */
export interface Coordinates {
  latitude: number
  longitude: number
  northSouth: 'N' | 'S'
  eastWest: 'E' | 'W'
}
export interface Tags {
  artist?: string
  copyright?: string
  make?: string
  model?: string
  software?: string
  lens?: string
  orientation?: number
  captured?: string
  utcOffset?: string
  modified?: string
  gps?: Coordinates
  gpsDirectory?: boolean
}
interface Entry {
  type: number
  count: number
  address: number
}
type Table = Map<number, Entry>

function ensure(condition: unknown): asserts condition {
  if (!condition) throw new RangeError('Unreadable EXIF field')
}

export function readExif(tiff: Uint8Array): {tags: Tags, partial: boolean} {
  const view = new DataView(tiff.buffer, tiff.byteOffset, tiff.byteLength)
  const little = view.getUint16(0) === 0x4949
  const u16 = (p: number) => view.getUint16(p, little)
  const u32 = (p: number) => view.getUint32(p, little)
  ensure((little || u16(0) === 0x4d4d) && u16(2) === 42)
  let partial = false
  const tags: Tags = {}
  const visited = new Set<number>()

  // Only IFD0, ExifIFD and GPSIFD are followed. No thumbnails or maker notes.
  function directory(p: number): Table {
    ensure(p >= 8 && !visited.has(p))
    visited.add(p)
    const n = u16(p)
    ensure(n <= 512 && p + 2 + n * 12 + 4 <= view.byteLength)
    const entries: Table = new Map()
    for (let i = 0; i < n; i++) {
      const row = p + 2 + 12 * i
      const tag = u16(row)
      ensure(!entries.has(tag))
      entries.set(tag, { type: u16(row + 2), count: u32(row + 4), address: row + 8 })
    }
    return entries
  }

  function pointer(e: Entry) {
    ensure(e.type === 4 && e.count === 1)
    return directory(u32(e.address))
  }

  function storage(e: Entry, bytes: number) {
    const start = bytes <= 4 ? e.address : u32(e.address)
    ensure(start >= 8 && start + bytes <= view.byteLength)
    return start
  }

  // Decode short strings only. Rendered as text, never as links or HTML.
  function chars(e: Entry): string {
    ensure((e.type === 2 || e.type === 129) && e.count > 0 && e.count <= 1024)
    const start = storage(e, e.count)
    const raw = tiff.subarray(start, start + e.count)
    const tail = raw.indexOf(0)
    const text = new TextDecoder('utf-8', { fatal: true }).decode(tail < 0 ? raw : raw.subarray(0,tail))
    const clean = text.replace(/[\u0000-\u001f\u007f-\u009f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '�').trim()
    ensure(clean)
    return clean
  }

  function date(e: Entry): string {
    const raw = chars(e)
    ensure(/^\d{4}:\d{2}:\d{2} \d{2}:\d{2}:\d{2}$/.test(raw))
    // Preserve wall time even when the file has no time zone.
    const normalized = raw.slice(0,10).replaceAll(':','-') + raw.slice(10)
    const iso = normalized.replace(' ','T') + '.000Z'
    ensure(new Date(iso).toISOString() === iso)
    return normalized
  }

  function angle(e: Entry | undefined, max: number) {
    ensure(e && e.type === 5 && e.count === 3)
    const start = storage(e, 24)
    const [degrees, minutes, seconds] = [0, 8, 16].map(k => {
      const divisor = u32(start + k + 4)
      ensure(divisor !== 0)
      return u32(start + k) / divisor
    })
    const total = degrees + minutes / 60 + seconds / 3600
    ensure(total <= max && minutes < 60 && seconds < 60)
    return total
  }

  // A single unreadable field need not hide valid, independent findings.
  function read(table: Table, id: number, run: (e: Entry) => void) {
    const entry = table.get(id)
    if (!entry) return
    try { run(entry) } catch { partial = true }
  }
  const main = directory(u32(4))
  read(main, 0x010f, e => { tags.make = chars(e) })
  read(main, 0x0110, e => { tags.model = chars(e) })
  read(main, 0x0112, e => {
    const value = u16(e.address)
    ensure(e.type === 3 && e.count === 1 && value >= 1 && value <= 8)
    tags.orientation = value
  })
  read(main, 0x0131, e => { tags.software = chars(e) })
  read(main, 0x0132, e => { tags.modified = date(e) })
  read(main, 0x013b, e => { tags.artist = chars(e) })
  read(main, 0x8298, e => { tags.copyright = chars(e) })
  read(main, 0x8769, e => {
    const ext = pointer(e)
    read(ext, 0x9003, f => { tags.captured = date(f) })
    read(ext, 0x9011, f => {
      const off = chars(f)
      ensure(/^[+-](?:0\d|1\d|2[0-3]):[0-5]\d$/.test(off))
      tags.utcOffset = off
    })
    read(ext, 0xa434, f => { tags.lens = chars(f) })
  })
  read(main, 0x8825, e => {
    tags.gpsDirectory = true
    const gps = pointer(e)
    const ns = gps.get(1), ew = gps.get(3)
    ensure(ns && ew)
    const northSouth = chars(ns), eastWest = chars(ew)
    ensure((northSouth === 'N' || northSouth === 'S') && (eastWest === 'E' || eastWest === 'W'))
    tags.gps = {
      latitude: angle(gps.get(2), 90), longitude: angle(gps.get(4), 180),
      northSouth, eastWest
    }
  })
  return { tags, partial }
}
