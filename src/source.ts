import sampleA from './samples/paesaggio-con-exif.jpg?inline'
import sampleB from './samples/paesaggio-senza-exif.jpg?inline'
import {HEADER_LIMIT, blank, canPreview, inspect, type Report} from './jpeg'

export interface Photo extends Report {
  name: string
  size: number
  sample: boolean
  thumbnail?: HTMLCanvasElement
  previewPending?: boolean
}

export function demoFiles() {
  // Both JPEGs are bundled in the application, never loaded on demand.
  return [sampleA, sampleB].map((src,i) => {
    const raw = atob(src.slice(src.indexOf(',')+1))
    const bytes = Uint8Array.from(raw, c => c.charCodeAt(0))
    return new File([bytes], i ? 'paesaggio-senza-exif.jpg' : 'paesaggio-con-exif.jpg', {type:'image/jpeg'})
  })
}

export function startRead(file: File, sample: boolean, update: (photo: Photo) => void) {
  const reader = new FileReader()
  let cancelled = false
  let thumbnail: HTMLCanvasElement | undefined
  const base = {name:file.name, size:file.size, sample}

  function fail() {
    if (!cancelled) update({...base, ...blank('error')})
  }
  reader.onerror = fail
  reader.onload = () => {
    if (cancelled || !(reader.result instanceof ArrayBuffer)) return
    const bytes = new Uint8Array(reader.result)
    const photo: Photo = {...base, ...inspect(bytes, file.size)}
    bytes.fill(0)
    photo.previewPending = canPreview(photo, file.size) && typeof createImageBitmap === 'function'
    update(photo)
    if (photo.previewPending) void preview(photo, file)
  }

  async function preview(photo: Photo, selected: File) {
    let bitmap: ImageBitmap | undefined
    try {
      // No user data in URLs. A JPEG decoder gets just the chosen local blob.
      bitmap = await createImageBitmap(selected.slice(0,selected.size,'image/jpeg'), {imageOrientation:'from-image'})
      if (cancelled) return
      const scale = Math.min(1, 960 / Math.max(bitmap.width, bitmap.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(bitmap.width * scale))
      canvas.height = Math.max(1, Math.round(bitmap.height * scale))
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
      thumbnail = canvas
      photo.thumbnail = canvas
    } catch {
      // A preview failing to decode must not erase the header findings.
    } finally {
      bitmap?.close()
      if (!cancelled) {
        photo.previewPending = false
        update(photo)
      }
    }
  }

  try {
    reader.readAsArrayBuffer(file.slice(0, HEADER_LIMIT))
  } catch {
    fail()
  }

  return () => {
    cancelled = true
    if (reader.readyState === FileReader.LOADING) reader.abort()
    if (thumbnail) thumbnail.width = thumbnail.height = 0
    reader.onload = reader.onerror = null
  }
}
