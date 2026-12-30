import mark from './mark.svg?raw'
import {icon, landscape, type SymbolName} from './illustration'
import {issue, report, status, text, type Slot, type Tr} from './report'

function source(slot:Slot,i:number,pair:boolean,t:Tr) {
  const name = i?'B':'A'
  const p = slot.photo
  const label = t('Foto','Photo')+' '+name
  const actions = p || slot.pending
  const badge = `<span class="badge">${name}</span>`
  const head = `<div class="source-head">${badge}<h2 id="label-${i}">${p ? `<bdi>${text(p.name)}</bdi>` : label}</h2>
      ${actions ? `<button id="pick-${i}" class="replace" aria-label="${t('Cambia','Replace')} ${name}">${icon('folder',17)}${t('Cambia','Replace')}</button><button id="remove-${i}" aria-label="${t('Rimuovi','Remove')} ${name}">${icon('close')}</button>` : `<span class="file-kind">JPEG</span>`}
    </div>`
  const button = `<button class="primary" id="pick-${i}" aria-label="${t('Scegli JPEG','Choose JPEG')} ${name}">${icon('folder',19)}${t('Scegli JPEG','Choose JPEG')}</button>`
  let body = `<div class="drop">
    ${landscape(i)}
    <strong>${t('Trascina qui una foto','Drop a photo here')}</strong>
    <p>${t('Oppure seleziona un file dal dispositivo.','Or select a file from this device.')}</p>
    ${button}
  </div>`
  if (slot.pending) body = `<div class="message">${t('Lettura locale in corso…','Reading on this device…')}</div>`
  if (p) {
    const [w,h] = p.dimensions ?? []
    const size = new Intl.NumberFormat(t('it-IT','en-US')).format(p.size)
    const details = `<span>${w && h ? `${w} × ${h} px · ` : ''}${size} byte${t('','s')}</span>`
    const warn = issue(p,t)
    const preview = p.thumbnail ? '' : p.previewPending ? t('Preparazione anteprima…','Preparing preview…') : t('Anteprima non disponibile','Preview unavailable')
    body = `<div class="image" id="image-${i}">${preview ? icon('photo',38) + preview : ''}</div>
      <div class="details"><strong class="status ${p.reading}">${status(p,t)}</strong>${details}</div>
      ${warn ? `<p class="warn">${warn}</p>` : ''}
      ${p.extra.length ? `<p class="warn">${t('Altri segmenti non analizzati','Additional segments not inspected')} · ${p.extra.join(', ')}</p>` : ''}`
  }
  return `<section aria-labelledby="label-${i}" class="source panel" data-slot="${i}">
      ${head}<input hidden type="file" id="file-${i}" aria-label="JPEG ${name}" accept="image/jpeg,.jpg,.jpeg" ${pair?'':'multiple'}>
      ${body}
    </section>`
}

function tools(pair:boolean,t:Tr) {
  return `<header><div class="wrap bar">
    <button id="suite" aria-haspopup="dialog">${mark}<span>Photo<b>UV</b><small>UV Suite ${icon('down',12)}</small></span></button>
    <nav aria-label="${t('Strumenti','Tools')}">
      <button id="inspect" aria-pressed="${!pair}">${icon('inspect',18)}${t('Analizza','Inspect')}</button>
      <button id="compare" aria-pressed="${pair}">${icon('split',18)}${t('Confronta','Compare')}</button>
    </nav>
    <div class="tools">
      <button id="privacy" aria-label="${t('Solo in locale','Local only')} · Privacy" aria-haspopup="dialog">${icon('shield',18)}<span>${t('Solo in locale','Local only')}</span></button>
      <span class="separator"></span>
      <button id="language" aria-label="${t('IT · Cambia lingua in inglese','EN · Switch language to Italian')}">${icon('globe',17)}${t('IT','EN')}</button>
    </div>
  </div></header>`
}

export function main(slots:Slot[], t:Tr, filtered:boolean) {
  const pair = slots.length === 2
  const count = slots.filter(s=>s.photo||s.pending).length
  const demo = pair && slots.every(s=>s.photo?.sample)
  const title = pair?t('Confronta due foto','Compare two photos'):t('Cosa rivela la tua foto?','What does your photo reveal?')
  const intro = pair?t('Esamina i dati che accompagnano ciascun JPEG.','Review the information that travels with each JPEG.') :
    t('Controlla i metadati di un JPEG prima di condividerlo.','Inspect a JPEG’s metadata before sharing it.')
  return `${tools(pair,t)}<main class="wrap">
    <div class="titlebar">
      <div><h1>${title}</h1><p>${intro}</p></div>
      <div class="controls">
        <button id="example" class="outline">${icon('sample')}${t('Prova due foto','Try two samples')}</button>
        <button id="clear" ${count?'':'disabled'}>${icon('reset')}${t('Azzera','Reset')}</button>
      </div>
    </div>
    ${demo ? `<p class="banner">${icon('info')}${t('Esempio · Stessi pixel, dati diversi. La foto A contiene campi EXIF inventati. La B è una copia senza il blocco EXIF.','Example · Same pixels, different data. A contains fictional EXIF fields. B is a copy without the EXIF block.')}</p>` : ''}
    <div class="workspace ${pair?'pair':'single'}">
      ${slots.map((s,i)=>source(s,i,pair,t)).join('')}
      ${report(slots,t,filtered)}
    </div>
    <footer><span>PhotoUV · JPEG / EXIF</span><button id="guide" aria-haspopup="dialog">${icon('info',16)}${t('Guida rapida','Quick guide')}</button></footer>
  </main>`
}

function suiteLink(name: string) {
  if (name === 'PhotoUV') return name
  const slug = name === 'TextUV' ? 'textuv-inspector' : name.toLowerCase()
  return `<a href="https://0x0dc.github.io/${slug}/" target="_blank" rel="noopener noreferrer">${name} <span aria-hidden="true">↗</span></a>`
}

function suiteDirectory(t:Tr) {
  const apps:[string,SymbolName,string][] = [
    ['PhotoUV','photo',t('Mostra i metadati delle fotografie.','View photo metadata.')],
    ['TextUV','text',t('Rivela ciò che si nasconde nel testo.','Reveal what’s hidden in text.')],
    ['TabUV','eye',t('Scopri con Iride cosa può vedere una pagina web.','Explore what a web page can see with Iride.')],
    ['LinkUV','link',t('Analizza gli indirizzi web.','Analyze web addresses.')],
    ['FileUV','file',t('Mostra le informazioni nascoste nei file.','Reveal hidden information in files.')]
  ]
  return `<p>${t('Strumenti indipendenti, gratuiti e open source. Le foto che apri qui restano in PhotoUV. Gli altri strumenti si aprono online in una nuova scheda.','Free, independent, open-source tools. Photos you open here stay in PhotoUV. Other tools open online in a new tab.')}</p>
    <ul class="suite">${apps.map(([app,key,desc],i)=>`<li class="${app}"><span class="symbol">${icon(key,22)}</span>
      <div><strong>${suiteLink(app)}${i?'':`<small>${t('In uso','In use')}</small>`}</strong>${desc}</div></li>`).join('')}</ul>`
}

export function modal(type:string,t:Tr) {
  let title = '', body = ''
  if (type === 'suite') {
    title = 'UV Suite by Orbita DC'
    body = suiteDirectory(t)
  } else if (type === 'privacy') {
    title = t('Le foto restano sul dispositivo','Your photos stay on this device')
    body = `<p>${t('PhotoUV legge soltanto i file che scegli. L’analisi funziona nel browser, senza account, telemetria, mappe esterne o invio dei dati.','PhotoUV reads only the files you select. Analysis runs in the browser without accounts, telemetry, external maps or data uploads.')}</p>
      <h3>${t('Cosa appare sullo schermo','What appears on screen')}</h3>
      <p>${t('L’anteprima, il nome del file e i campi leggibili possono rivelare dati personali. Le coordinate richiedono un clic su «Mostra» e tornano nascoste quando la pagina perde visibilità.','The preview, file name and readable tags may reveal personal data. Coordinates require selecting “Reveal” and are hidden again when the page is no longer visible.')}</p>
      <h3>${t('Cosa resta','What remains')}</h3>
      <p>${t('Azzera rimuove foto, risultati e anteprime dalla pagina. PhotoUV non salva cronologie. Il browser può conservare i file statici dell’app e il gestore del sito può registrare la visita. Per evitare il collegamento al sito, apri la versione autonoma PhotoUV.html.','Reset removes photos, results and previews from this page. PhotoUV saves no history. The browser may cache static app files and the host may log the visit. Open the standalone PhotoUV.html to avoid contacting a host.')}</p>`
  } else if (type === 'guide') {
    title = t('Guida rapida','Quick guide')
    body = `<h3>${t('Scegli un JPEG','Choose a JPEG')}</h3>
      <p>${t('Trascina o seleziona una foto. Puoi anche trascinarne due insieme per confrontarle. L’originale resta intatto. «Analizza» conserva la foto A e rimuove la B. «Prova due foto» sostituisce la selezione con esempi inventati.','Drop or select a photo. Drop two together to compare them. The original stays untouched. “Inspect” keeps photo A and removes B. “Try two samples” replaces the selection with fictional examples.')}</p>
      <h3>${t('Come leggere i risultati','Reading the results')}</h3>
      <p>${t('«Non rilevato» indica un campo non trovato nei dati esaminati. «Non letto» indica una verifica inconcludente. La data dello scatto resta quella scritta nella foto. GPS a zero è un valore valido. Le dimensioni si riferiscono ai pixel registrati prima della rotazione.','“Not detected” means a field was not found in the data checked. “Not read” means the check is inconclusive. The capture time is the one recorded in the photo. Zero is a valid GPS value. Dimensions describe the stored pixels before rotation.')}</p>
      <h3>${t('Limiti','Limits')}</h3>
      <p>${t('Lettura dei campi EXIF principali fino alla prima scansione JPEG, entro 4 MiB e 1.024 segmenti. XMP, IPTC e miniature restano esclusi. L’anteprima dipende dal browser e richiede al massimo 16 MiB, 16 megapixel e 8.192 pixel per lato. PhotoUV non elimina metadati né certifica l’assenza di informazioni.','Selected EXIF fields up to the first JPEG scan, within 4 MiB and 1,024 segments. XMP, IPTC and thumbnails are excluded. Preview depends on browser support and is limited to 16 MiB, 16 megapixels and 8,192 pixels per side. PhotoUV neither removes metadata nor certifies the absence of information.')}</p>`
  } else {
    title = t('Scegli una o due foto','Choose one or two photos')
    body = `<p>${t('Sono accettati uno o due file JPEG alla volta. La selezione precedente è rimasta invariata.','Select one or two JPEG files at a time. Your previous selection was kept.')}</p>`
  }
  return `<div class="modal-head"><h2 id="modal-title">${title}</h2><button id="close" aria-label="${t('Chiudi','Close')}" autofocus>${icon('close',22)}</button></div>${body}`
}
