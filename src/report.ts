import type {Photo} from './source'
import type {Reading} from './jpeg'
import {icon, type SymbolName} from './illustration'

export type Tr = (it: string, en: string) => string
export type Slot = {photo?: Photo, pending?: boolean, reveal?: boolean, stop?: () => void}

export function text(raw: string) {
  return raw.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
}

export function status(p:Photo,t:Tr) {
  const values:Record<Reading,string> = {
    read:t('EXIF presente','EXIF present'),
    none:t('EXIF non rilevato','EXIF not detected'),
    unsupported:t('Formato non supportato','Unsupported format'),
    empty:t('File vuoto','Empty file'),
    partial:t('EXIF incompleto','Incomplete EXIF'),
    truncated:t('JPEG incompleto','Incomplete JPEG'),
    multiple:t('Più blocchi EXIF','Multiple EXIF blocks'),
    limit:t('Limite di lettura','Read limit reached'),
    error:t('Lettura non riuscita','Read failed')
  }
  return values[p.reading]
}

export function issue(p: Photo,t:Tr) {
  switch (p.reading) {
    case 'empty': return t('Il file è vuoto. Scegli un JPEG.','This file is empty. Choose a JPEG.')
    case 'unsupported': return t('Manca la firma JPEG. Scegli un file JPEG originale.','No JPEG signature. Choose an original JPEG file.')
    case 'truncated': return t('Intestazione JPEG incompleta o non supportata. Non posso stabilire quali dati contiene.','Incomplete or unsupported JPEG header. Its metadata could not be determined.')
    case 'partial': return t('Alcuni campi EXIF sono illeggibili. I valori mancanti restano incerti.','Some EXIF fields could not be read. Missing values are inconclusive.')
    case 'multiple': return t('Ho trovato più blocchi EXIF. Non posso stabilire quali valori usare.','Multiple EXIF blocks found. It is unclear which values to use.')
    case 'limit': return t('L’intestazione supera 4 MiB o 1.024 segmenti. Lettura interrotta.','The header exceeds 4 MiB or 1,024 segments. Reading stopped.')
    case 'error': return t('Non riesco ad accedere al file. Prova a selezionarlo di nuovo.','Could not access this file. Try selecting it again.')
    default: return ''
  }
}

function orientation(n:number,t:Tr) {
  return n+' · '+[
    '',t('Normale','Normal'),t('Specchio orizzontale','Mirror horizontally'),'180°',
    t('Specchio verticale','Mirror vertically'),t('Trasposizione','Transpose'),
    t('90° a destra','90° clockwise'),t('Trasposizione inversa','Transverse'),t('90° a sinistra','90° counterclockwise')
  ][n]
}

type Row = {id:string,key:SymbolName,label:string,hint:string,read:(p:Photo)=>string|undefined}

function fields(t:Tr): Row[] {
  return [
    {id:'gps', key:'pin',label:t('Posizione GPS','GPS location'),hint:t('Coordinate, nascoste all’apertura','Coordinates, hidden at first'),read:p=>p.tags.gps?'gps':p.tags.gpsDirectory?'incomplete':undefined},
    {id:'captured', key:'date',label:t('Data dello scatto','Date taken'),hint:t('Giorno e ora di acquisizione','When the picture was taken'),read:p=>p.tags.captured && p.tags.captured+' '+(p.tags.utcOffset ? 'UTC'+p.tags.utcOffset:t('· fuso ignoto','· time zone unknown'))},
    {id:'artist', key:'author',label:t('Autore','Author'),hint:t('Nome associato alla foto','Name associated with the picture'),read:p=>p.tags.artist},
    {id:'camera', key:'lens',label:t('Fotocamera','Camera'),hint:t('Marca e modello del dispositivo','Device make and model'),read:p=>[p.tags.make,p.tags.model].filter(Boolean).join(' ') || undefined},
    {id:'orientation', key:'orient',label:t('Orientamento','Orientation'),hint:t('Rotazione o riflessione','Rotation or reflection'),read:p=>p.tags.orientation?orientation(p.tags.orientation,t):undefined},
    {id:'lens', key:'lens',label:t('Obiettivo','Lens'),hint:'',read:p=>p.tags.lens},
    {id:'software', key:'settings',label:'Software',hint:'',read:p=>p.tags.software},
    {id:'modified', key:'date',label:t('Modifica EXIF','EXIF modification'),hint:'',read:p=>p.tags.modified},
    {id:'copyright', key:'author',label:'Copyright',hint:'',read:p=>p.tags.copyright}
  ]
}

function value(slot:Slot,i:number,row:Row,t:Tr) {
  const p = slot.photo
  if (!p) return `<span class="muted">${slot.pending ? t('Lettura…','Reading…'):'—'}</span>`
  const val = row.read(p)
  if (val === undefined) {
    return `<span class="muted">${['none','read'].includes(p.reading) ? t('Non rilevato','Not detected') : t('Non letto','Not read')}</span>`
  }
  if (row.id === 'gps') {
    const coords = p.tags.gps
    if (!coords) return t('Sezione GPS presente, dati incompleti','GPS section present, incomplete data')
    const visible = slot.reveal
    const label = visible ? t('Nascondi','Hide') : t('Mostra','Reveal')
    const display = visible ?
      `<span class="coordinates">${coords.latitude.toFixed(6)}° ${coords.northSouth} · ${coords.longitude.toFixed(6)}° ${coords.eastWest}</span>` :
      `<span class="gps-found">${icon('lock',15)}${t('Presenti','Present')}</span>`
    return `<div class="gps">${display}<button id="gps-${i}" aria-label="${label} GPS ${i?'B':'A'}" aria-pressed="${!!visible}">${label}</button></div>`
  }
  return `<bdi>${text(val)}</bdi>`
}

function compare(row:Row,slots:Slot[]) {
  const [a,b] = slots
  if (!a.photo || !b?.photo) return ''
  const av = row.read(a.photo), bv = row.read(b.photo)
  // Never infer coordinate equality from a hidden value.
  if (row.id === 'gps' && ((av && bv) || av === 'incomplete' || bv === 'incomplete')) return 'uncompared'
  if (av === undefined && !['none','read'].includes(a.photo.reading)) return 'uncompared'
  if (bv === undefined && !['none','read'].includes(b.photo.reading)) return 'uncompared'
  return av !== bv ? 'different' : 'same'
}

export function report(slots:Slot[], t:Tr, filtered:boolean) {
  const pair = slots.length === 2
  const empty = !slots.some(s=>s.photo)
  const both = pair && slots.every(s=>s.photo)
  const rows = fields(t)
  const count = both ? rows.filter(r=>compare(r,slots)==='different').length : 0
  const heading = `<div class="report-head"><h2 id="report-title">${icon('list',20)}${t('Metadati EXIF','EXIF metadata')}</h2>${
    both ? `<button id="filter" aria-pressed="${filtered}">${filtered?t('Mostra tutti','Show all'):t('Differenze','Differences')} <b>${count}</b></button>` : ''
  }</div>`
  const intro = `<div class="intro">${rows.slice(0,5).map(r=>`<div><span class="symbol">${icon(r.key,19)}</span><div><strong>${r.label}</strong><p>${r.hint}</p></div></div>`).join('')}</div>`
  const body = rows.map(r=>{
    const comparison = compare(r,slots)
    if (filtered && both && comparison !== 'different') return ''
    const label = comparison === 'different' ? `<small>${t('Diverso','Different')}</small>` :
      comparison === 'uncompared' ? `<small class="uncertain">${t('Non confrontato','Not compared')}</small>` : ''
    return `<tr class="${comparison}" data-field="${r.id}"><th scope="row"><span>${icon(r.key,16)}${r.label}</span>${label}</th>${slots.map((s,i)=>`<td>${value(s,i,r,t)}</td>`).join('')}</tr>`
  }).join('')
  const head = pair ? `<thead><tr><th scope="col">${t('Campo','Field')}</th><th scope="col">A</th><th scope="col">B</th></tr></thead>`:''
  const table = `<table aria-labelledby="report-title">${head}<tbody>${body}</tbody></table>`
  const noDiff = `<p class="empty-diff">${t('Nessuna differenza accertata. I campi non confrontabili restano esclusi.','No confirmed differences. Fields that cannot be compared are excluded.')}</p>`
  const note = empty ? t('Apri una foto per leggere i campi disponibili.','Open a photo to inspect the available fields.') :
    t('Solo alcuni campi EXIF. I metadati possono essere inesatti. Altri dati potrebbero restare nel file.','Selected EXIF fields only. Values can be inaccurate. Other metadata may remain in the file.')
  const scope = both ? t('Per il GPS si confronta solo la presenza. Sono esclusi i valori incerti.','Only GPS presence is compared. Uncertain values are excluded.') : ''
  return `<section class="report panel" aria-labelledby="report-title">${heading}${empty?intro:body?table:noDiff}<p class="note">${icon('info',17)}<span>${note} ${scope}</span></p></section>`
}
