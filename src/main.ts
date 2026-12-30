import './style.css'
import {main,modal} from './views'
import {type Slot,type Tr,status} from './report'
import {demoFiles,startRead} from './source'

const app = document.querySelector<HTMLElement>('#app')!
const notice = document.querySelector<HTMLElement>('#notice')!
const dialog = document.querySelector('dialog')!
let italian = navigator.language.toLowerCase().startsWith('it')
const t:Tr = (it,en) => italian ? it : en
const slots:Slot[] = [{},{}]
let pair = false
let filtered = false
let dialogOrigin = ''

function paint(focus?: string) {
  const prior = focus ?? document.activeElement?.id
  document.documentElement.lang = t('it','en')
  app.innerHTML = main(pair ? slots : [slots[0]],t,filtered)
  slots.forEach((s,i) => {
    const canvas = s.photo?.thumbnail
    if (canvas) {
      canvas.setAttribute('role','img')
      canvas.setAttribute('aria-label', t('Anteprima','Preview')+' '+(i?'B':'A'))
      document.getElementById('image-'+i)?.append(canvas)
    }
  })
  if (prior && !dialog.open) document.getElementById(prior)?.focus({preventScroll:true})
}
function openDialog(kind:string,origin:string) {
  dialogOrigin = origin
  dialog.innerHTML = modal(kind,t)
  dialog.showModal()
  dialog.scrollTop = 0
}
dialog.onclick = ev => {
  if ((ev.target as Element).closest('#close')) dialog.close()
}
dialog.onclose = () => document.getElementById(dialogOrigin)?.focus({preventScroll:true})

function hideCoordinates() {
  slots.forEach(slot=>{slot.reveal=false})
}
function discard(i:number) {
  slots[i].stop?.()
  slots[i] = {}
  filtered = false
}
function reset(focus?: string) {
  discard(0)
  discard(1)
  pair = false
  notice.textContent = ''
  paint(focus)
}
function choose(files: File[], at:number, samples=false) {
  if (!files.length) return
  if (files.length > 2) {
    openDialog('quantity','pick-'+at)
    return
  }
  hideCoordinates()
  if (files.length === 2) pair = true
  files.forEach((file,k)=>{
    const i = files.length===2 ? k : at
    discard(i)
    const slot = slots[i]
    slot.pending = true
    slot.stop = startRead(file, samples, photo=>{
      if (slots[i] !== slot) return
      const first = slot.pending
      slot.photo = photo
      slot.pending = false
      if (first) notice.textContent = (i?'B':'A')+' · '+status(photo,t)
      paint()
    })
  })
  paint('pick-'+(files.length===2?0:at))
}

app.addEventListener('click',ev=>{
  const id = (ev.target as Element).closest('button')?.id
  if (!id) return
  if (id === 'privacy' || id === 'guide' || id === 'suite') {
    openDialog(id,id)
    return
  }
  const i = id.endsWith('-1')?1:0
  if (id.startsWith('pick-')) {
    document.getElementById('file-'+i)?.click()
    return
  }
  if (id.startsWith('remove-')) {
    hideCoordinates()
    discard(i)
    paint('pick-'+i)
    notice.textContent = t('Foto rimossa','Photo removed')
    return
  }
  if (id === 'clear') {
    reset('pick-0')
    notice.textContent = t('Foto e risultati rimossi','Photos and results cleared')
    return
  }
  if (id === 'example') {
    choose(demoFiles(),0,true)
    return
  }
  if (id.startsWith('gps-')) slots[i].reveal = !slots[i].reveal
  else if (id === 'filter') filtered = !filtered
  else {
    hideCoordinates()
    filtered = false
    if (id === 'compare') pair = true
    if (id === 'inspect') {
      pair = false
      discard(1)
    }
    if (id === 'language') italian = !italian
  }
  paint(id)
})

app.addEventListener('change',ev=>{
  const target = ev.target as HTMLInputElement
  if (!target.files) return
  const files = Array.from(target.files)
  target.value = ''
  choose(files,target.id==='file-1'?1:0)
})

function target(ev: DragEvent) {
  return ev.target instanceof Element ? ev.target.closest<HTMLElement>('[data-slot]') : null
}
document.addEventListener('dragover',ev=>{
  ev.preventDefault()
  const box = target(ev)
  if (ev.dataTransfer) ev.dataTransfer.dropEffect = box ? 'copy':'none'
  box?.classList.add('over')
})
document.addEventListener('dragleave',ev=>{
  const box = target(ev)
  if (box && (!(ev.relatedTarget instanceof Node) || !box.contains(ev.relatedTarget))) box.classList.remove('over')
})
document.addEventListener('drop',ev=>{
  ev.preventDefault()
  const box = target(ev)
  if (!box || dialog.open) return
  box.classList.remove('over')
  choose(Array.from(ev.dataTransfer?.files??[]),Number(box.dataset.slot))
})

document.addEventListener('visibilitychange',()=>{
  if (!document.hidden || !slots.some(s=>s.reveal)) return
  hideCoordinates()
  paint()
})
window.addEventListener('pagehide',()=>{
  if (dialog.open) dialog.close()
  reset()
})
paint()
