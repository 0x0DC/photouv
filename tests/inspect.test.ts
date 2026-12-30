import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {HEADER_LIMIT, PREVIEW_BYTES, canPreview, inspect} from '../src/jpeg'
import {readExif} from '../src/exif'

const a = readFileSync(new URL('../src/samples/paesaggio-con-exif.jpg', import.meta.url))
const b = readFileSync(new URL('../src/samples/paesaggio-senza-exif.jpg', import.meta.url))
const tiff = a.indexOf('II*')
function prepend(...segments: Uint8Array[]) {
  return Buffer.concat([b.subarray(0,2), ...segments, b.subarray(2)])
}
function extra(marker: number, body: string) {
  const size = body.length+2
  return Buffer.concat([Buffer.from([255,marker,size>>8,size & 255]),Buffer.from(body,'ascii')])
}

describe('Bundled landscapes',()=>{
  it('finds the original timestamp, artist, orientation and zero-valued GPS',()=>{
    expect(inspect(a)).toMatchObject({
      reading:'read',exifFound:true,dimensions:[640,400],extra:[],
      tags:{ captured:'2020-01-02 03:04:05',modified:'2020-01-02 03:04:05',artist:'Autore fittizio UV',orientation:1,
        gps:{latitude:0,longitude:0,northSouth:'N',eastWest:'E'} }
    })
    expect(inspect(a).tags.utcOffset).toBeUndefined()
  })
  it('distinguishes an absent block from a failed read',()=>{
    expect(inspect(b)).toEqual({reading:'none',exifFound:false,dimensions:[640,400],tags:{},extra:[]})
  })
  it('has byte-identical image data after removing the synthetic EXIF segment',()=>{
    const end = 4+a.readUInt16BE(4)
    expect(Buffer.concat([a.subarray(0,2),a.subarray(end)]).equals(b)).toBe(true)
  })
  it('does not mutate the source bytes',()=>{
    const bytes=Buffer.from(a)
    inspect(bytes)
    expect(bytes.equals(a)).toBe(true)
  })
})
describe('JPEG marker handling',()=>{
  it('does not classify empty or non-JPEG data as metadata-free',()=>{
    expect(inspect(new Uint8Array()).reading).toBe('empty')
    expect(inspect(Buffer.from('Not an image')).reading).toBe('unsupported')
  })
  it('does not claim absence on truncated marker data',()=>{
    for (const end of [2,3,7,128,255,320]) expect(inspect(a.subarray(0,end)).reading).toBe('truncated')
  })
  it('rejects invalid segment lengths',()=>{
    expect(inspect(prepend(Buffer.from([255,225,0,1]))).reading).toBe('truncated')
  })
  it('does not merge multiple EXIF blocks or expose their values',()=>{
    const segment = a.subarray(2, 4+a.readUInt16BE(4))
    expect(inspect(prepend(segment,segment))).toMatchObject({reading:'multiple', tags:{}})
  })
  it('notices additional containers without interpreting their text as EXIF',()=>{
    expect(inspect(prepend(extra(225,'http://ns.adobe.com/xap/1.0/\0'),extra(237,'Photoshop'),extra(254,'Exif'))))
      .toMatchObject({reading:'none',extra:['XMP','APP13','COM']})
  })
  it('recognises malformed EXIF signatures as inconclusive',()=>{
    expect(inspect(prepend(extra(225,'Exif\0bad'))).reading).toBe('partial')
    expect(inspect(prepend(extra(225,'Exif\0\0II'))).reading).toBe('partial')
  })
  it('stops at bounded byte and marker limits',()=>{
    const many = Array.from({length:1025},()=>extra(224,''))
    expect(inspect(prepend(...many)).reading).toBe('limit')
    const padding = Buffer.alloc(HEADER_LIMIT,255)
    expect(inspect(prepend(padding)).reading).toBe('limit')
  })
  it('requires a valid frame before the first image scan',()=>{
    expect(inspect(prepend(extra(218,'\x01abcde'))).reading).toBe('truncated')
  })
  it('bounds local decoding independently of the reader',()=>{
    const p = inspect(a)
    expect(canPreview(p, a.length)).toBe(true)
    expect(canPreview(p, PREVIEW_BYTES+1)).toBe(false)
    expect(canPreview({...p, dimensions:[4800,4800]},1000)).toBe(false)
    expect(canPreview({...p, dimensions:[8300,200]},1000)).toBe(false)
    expect(canPreview(inspect(a.subarray(0,100)),100)).toBe(false)
  })
})
describe('TIFF fields',()=>{
  it('reads big endian inline orientation and camera maker',()=>{
    const bytes = Buffer.from('4d4d002a000000080002011200030000000100060000010f00020000000455564d0000000000','hex')
    expect(readExif(bytes)).toEqual({tags:{orientation:6, make:'UVM'},partial:false})
  })
  it('keeps independent tags on an unreadable artist',()=>{
    const copy = Buffer.from(a)
    copy.writeUInt32LE(99999, tiff+10+24+8)
    expect(inspect(copy)).toMatchObject({reading:'partial', tags:{orientation:1}})
    expect(inspect(copy).tags.artist).toBeUndefined()
  })
  it('does not follow a repeated directory pointer',()=>{
    const copy = Buffer.from(a)
    copy.writeUInt32LE(8,tiff+10+48+8)
    expect(inspect(copy)).toMatchObject({reading:'partial',tags:{gpsDirectory:true}})
    expect(inspect(copy).tags.gps).toBeUndefined()
  })
  it('recognises cardinal direction and fractional minutes',()=>{
    const copy = Buffer.from(a)
    copy[tiff+92+2+12+8] = 83
    copy[tiff+92+2+36+8] = 87
    copy.writeUInt32LE(42,tiff+218)
    copy.writeUInt32LE(30,tiff+226)
    expect(inspect(copy).tags.gps).toMatchObject({latitude:42.5,northSouth:'S',eastWest:'W'})
  })
  it('rejects a zero denominator and out-of-range angles',()=>{
    for (const [at,n] of [[222,0],[218,91],[242,181],[226,60]]) {
      const copy=Buffer.from(a)
      copy.writeUInt32LE(n,tiff+at)
      expect(inspect(copy).reading).toBe('partial')
      expect(inspect(copy).tags.gps).toBeUndefined()
    }
  })
  it('does not silently normalise impossible dates',()=>{
    const copy=Buffer.from(a)
    copy.write('2021:02:29 12:00:00',tiff+198,'ascii')
    expect(inspect(copy).reading).toBe('partial')
    expect(inspect(copy).tags.captured).toBeUndefined()
  })
})
