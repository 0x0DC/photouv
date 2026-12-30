import {readExif, type Tags} from './exif'

export const HEADER_LIMIT = 4 * 1024 * 1024
export const PREVIEW_BYTES = 16 * 1024 * 1024
export const PREVIEW_PIXELS = 16_000_000

export type Reading = 'empty' | 'unsupported' | 'truncated' | 'limit' | 'multiple' | 'none' | 'partial' | 'read' | 'error'
export type Extra = 'XMP' | 'APP13' | 'COM' | 'APP1'
export interface Report {
  reading: Reading
  dimensions?: [number, number]
  tags: Tags
  extra: Extra[]
  exifFound: boolean
}

export function blank(reading: Reading): Report {
  return { reading, tags:{}, extra:[], exifFound:false }
}

/** Read marker segments to the first scan, without decoding JPEG pixels. */
export function inspect(input: Uint8Array, size = input.length): Report {
  const bytes = input.subarray(0, HEADER_LIMIT)
  if (size === 0) return blank('empty')
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return blank('unsupported')
  const result = blank('truncated')
  const exhausted = () => {
    result.reading = size > bytes.length ? 'limit' : 'truncated'
    return result
  }
  const word = (i: number) => (bytes[i] << 8) | bytes[i+1]
  function note(tag: Extra) {
    if (!result.extra.includes(tag)) result.extra.push(tag)
  }
  let pos = 2
  let exif: Uint8Array | undefined
  for (let marker = 0; marker < 1024; marker++) {
    if (pos >= bytes.length) return exhausted()
    if (bytes[pos] !== 0xff) return result
    while (bytes[pos] === 0xff) pos++
    if (pos >= bytes.length) return exhausted()
    const code = bytes[pos++]
    if (code === 0x01) continue
    if (code < 0xc0 || (code >= 0xd0 && code <= 0xd9)) return result
    if (pos + 2 > bytes.length) return exhausted()
    const length = word(pos)
    if (length < 2) return result
    if (pos + length > bytes.length) return exhausted()
    const data = bytes.subarray(pos + 2, pos + length)
    if (code === 0xe1) {
      const head = String.fromCharCode(...data.subarray(0, 36))
      if (head.startsWith('Exif\0\0')) {
        result.exifFound = true
        if (exif) {
          result.reading = 'multiple'
          return result
        }
        exif = data.subarray(6)
      } else if (head.startsWith('Exif')) {
        result.exifFound = true
        result.reading = 'partial'
        return result
      } else if (head.startsWith('http://ns.adobe.com/xap/') || head.startsWith('http://ns.adobe.com/xmp/')) note('XMP')
      else note('APP1')
    } else if (code === 0xed) note('APP13')
    else if (code === 0xfe) note('COM')
    else if (code >= 0xc0 && code <= 0xcf && ![0xc4,0xc8,0xcc].includes(code)) {
      if (result.dimensions || length < 11 || !data[5] || length !== 8 + data[5]*3) return result
      const width = word(pos+5), height = word(pos+3)
      if (!width || !height) return result
      result.dimensions = [width, height]
    } else if (code === 0xda) {
      if (!result.dimensions || length < 8 || !data[0] || length !== 6 + data[0]*2 || pos + length >= size) return result
      if (!exif) {
        result.reading = 'none'
        return result
      }
      try {
        const {tags, partial} = readExif(exif)
        result.reading = partial ? 'partial' : 'read'
        result.tags = tags
      } catch {
        result.reading = 'partial'
      }
      return result
    }
    pos += length
  }
  result.reading = 'limit'
  return result
}

export function canPreview(report: Report, bytes: number) {
  if (!report.dimensions || !['none','partial','read'].includes(report.reading)) return false
  const [width,height] = report.dimensions
  return bytes <= PREVIEW_BYTES && width * height <= PREVIEW_PIXELS && Math.max(width,height) <= 8192
}
