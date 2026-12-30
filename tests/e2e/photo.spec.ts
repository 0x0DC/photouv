import {test, expect, type Page} from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'

const a = resolve('src/samples/paesaggio-con-exif.jpg')
const b = resolve('src/samples/paesaggio-senza-exif.jpg')
async function loadDemo(page: Page) {
  await page.locator('#example').click()
  await expect(page.locator('canvas')).toHaveCount(2)
}
async function axe(page: Page) {
  const report = await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze()
  expect(report.violations.map(v=>[v.id,v.nodes.map(n=>n.target)])).toEqual([])
}
test('example is offline, masks GPS and compares only confirmed values', async ({page,context})=>{
  const calls:string[] = []
  const errors:string[] = []
  page.on('pageerror',err=>errors.push(err.message))
  await page.goto('/')
  const url = page.url()
  page.on('request',req=>calls.push(req.url()))
  await context.setOffline(true)
  await loadDemo(page)
  const gps = page.locator('[data-field=gps]')
  await expect(gps).toContainText('Presenti')
  await expect(page.locator('body')).not.toContainText('0.000000')
  await expect(page.locator('[data-field=artist]')).toContainText('Autore fittizio UV')
  await expect(page.locator('[data-field=captured]')).toContainText('2020-01-02 03:04:05 · fuso ignoto')
  await expect(page.locator('[data-field=orientation]')).toContainText('1 · Normale')
  await expect(page.locator('.different')).toHaveCount(5)
  await page.locator('#filter').click()
  await expect(page.locator('tbody tr')).toHaveCount(5)
  await page.locator('#gps-0').click()
  await expect(gps).toContainText('0.000000° N · 0.000000° E')
  await page.locator('#gps-0').click()
  await expect(gps).not.toContainText('0.000000')
  await page.locator('#clear').click()
  await expect(page.locator('canvas,table')).toHaveCount(0)
  await expect(page.locator('#pick-0')).toBeFocused()
  expect(page.url()).toBe(url)
  expect(await page.evaluate(async()=>[
    localStorage.length,sessionStorage.length,document.cookie,(await caches.keys()).length,
    (await navigator.serviceWorker.getRegistrations()).length
  ])).toEqual([0,0,'',0,0])
  expect(calls).toEqual([])
  expect(errors).toEqual([])
})

test('explicit import handles two originals and forgets values on reset',async({page})=>{
  const before = readFileSync(a)
  await page.goto('/')
  await page.locator('#file-0').setInputFiles([a,b])
  await expect(page.locator('canvas')).toHaveCount(2)
  await expect(page.locator('.banner')).toHaveCount(0)
  await page.locator('#gps-0').click()
  await page.locator('#remove-1').click()
  await expect(page.locator('.coordinates')).toHaveCount(0)
  await page.locator('#file-1').setInputFiles(a)
  await expect(page.locator('#filter')).toContainText('0')
  await expect(page.locator('[data-field=gps]')).toContainText('Non confrontato')
  await page.locator('#filter').click()
  await expect(page.locator('.empty-diff')).toBeVisible()
  await page.locator('#clear').click()
  expect(await page.locator('#file-0').inputValue()).toEqual('')
  await expect(page.locator('body')).not.toContainText('Autore fittizio')
  expect(readFileSync(a).equals(before)).toBe(true)
})

test('invalid input, incomplete JPEG and empty file are inconclusive',async({page})=>{
  await page.goto('/')
  for (const [buffer,msg] of [[Buffer.from('abc'),'Formato non supportato'],[Buffer.of(255,216,255,225),'JPEG incompleto'],[Buffer.alloc(0),'File vuoto']] as const) {
    await page.locator('#file-0').setInputFiles({name:'demo.jpg',mimeType:'image/jpeg',buffer})
    await expect(page.locator('.status')).toHaveText(msg)
    await expect(page.locator('[data-field=gps]')).toContainText('Non letto')
    await expect(page.locator('canvas')).toHaveCount(0)
  }
  await page.locator('#file-0').setInputFiles(b)
  await expect(page.locator('.status')).toHaveText('EXIF non rilevato')
  await expect(page.locator('[data-field=gps]')).toContainText('Non rilevato')
})

test('text fields remain inert and are never interpreted as URLs',async({page})=>{
  const bytes = readFileSync(a)
  bytes.write('<img src=x onload>\0',bytes.indexOf('Autore fittizio UV'),'ascii')
  await page.goto('/')
  const logs:string[] = []
  page.on('console',msg=>logs.push(msg.text()))
  await page.locator('#file-0').setInputFiles({name:'private-name.jpg',mimeType:'image/jpeg',buffer:bytes})
  await expect(page.locator('[data-field=artist]')).toContainText('<img src=x onload>')
  await expect(page.locator('main img,main a')).toHaveCount(0)
  expect(logs.join('')).not.toContain('private-name')
  expect(page.url()).not.toContain('private-name')
})

test('a late preview cannot restore a cleared photograph',async({page})=>{
  await page.addInitScript(()=>{
    const original = window.createImageBitmap.bind(window)
    const delayed: typeof createImageBitmap = (async (...args:Parameters<typeof createImageBitmap>)=>{
      await new Promise(resolve=>setTimeout(resolve,300))
      return original(...args)
    }) as typeof createImageBitmap
    window.createImageBitmap = delayed
  })
  await page.goto('/')
  await page.locator('#file-0').setInputFiles(a)
  await expect(page.locator('.status')).toHaveText('EXIF presente')
  await page.locator('#clear').click()
  await page.waitForTimeout(500)
  await expect(page.locator('canvas,table')).toHaveCount(0)
  await expect(page.locator('body')).not.toContainText('Autore fittizio')
})

test('dialogs, language and keyboard focus', async ({page})=>{
  await page.goto('/')
  for (const id of ['suite','privacy','guide']) {
    await page.locator('#'+id).focus()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('dialog')).toBeVisible()
    if (id==='suite') {
      await expect(page.locator('.suite li')).toHaveCount(5)
      const links = page.locator('dialog a')
      await expect(links).toHaveCount(4)
      for (const slug of ['textuv-inspector', 'tabuv', 'linkuv', 'fileuv']) {
        const link = page.locator(`dialog a[href="https://0x0dc.github.io/${slug}/"]`)
        await expect(link).toHaveAttribute('target', '_blank')
        await expect(link).toHaveAttribute('rel', 'noopener noreferrer')
      }
    }
    await page.keyboard.press('Escape')
    await expect(page.locator('#'+id)).toBeFocused()
  }
  await page.locator('#language').click()
  await expect(page.locator('html')).toHaveAttribute('lang','en')
  await loadDemo(page)
  await expect(page.locator('h1')).toHaveText('Compare two photos')
  await expect(page.locator('[data-field=artist]')).toContainText('Author')
  await page.locator('#gps-0').focus()
  await page.keyboard.press('Space')
  await expect(page.locator('#gps-0')).toBeFocused()
  await page.locator('#language').click()
  await expect(page.locator('.coordinates')).toHaveCount(0)
})

test('the portable file works without a server or further requests',async({page,context})=>{
  const requests:string[] = []
  const errors:string[] = []
  page.on('request',request=>requests.push(request.url()))
  page.on('pageerror',err=>errors.push(err.message))
  await context.setOffline(true)
  const url = pathToFileURL(resolve('dist/PhotoUV.html')).href
  await page.goto(url)
  await loadDemo(page)
  await expect(page.locator('.status.read')).toBeVisible()
  await page.locator('#clear').click()
  await page.locator('#file-0').setInputFiles(a)
  await expect(page.locator('.status.read')).toBeVisible()
  expect(requests.filter(req=>req !== url)).toEqual([])
  expect(errors).toEqual([])
})

test('automated accessibility and reflow at desktop and 320 px',async({page})=>{
  await page.goto('/')
  await axe(page)
  await loadDemo(page)
  await axe(page)
  await page.locator('#language').click()
  await page.locator('#gps-0').click()
  for (const width of [1366,990,821,768,681,680,440,390,320]) {
    await page.setViewportSize({width,height:800})
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  }
  await axe(page)
  await page.locator('#suite').click()
  await axe(page)
})

test('drop imports only the provided file and hides location on visibility loss', async ({page})=>{
  await page.goto('/')
  const data = await page.evaluateHandle(({jpg})=>{
    const dt = new DataTransfer()
    dt.items.add(new File([Uint8Array.from(atob(jpg), c=>c.charCodeAt(0))], 'landscape.jpg', {type:'image/jpeg'}))
    return dt
  },{jpg:readFileSync(a).toString('base64')})
  const box = page.locator('[data-slot="0"]')
  await box.dispatchEvent('dragover',{dataTransfer:data})
  await box.dispatchEvent('drop',{dataTransfer:data})
  await data.dispose()
  await expect(page.locator('.status.read')).toBeVisible()
  await page.locator('#gps-0').click()
  await expect(page.locator('.coordinates')).toBeVisible()
  await page.evaluate(()=>{
    Object.defineProperty(document,'hidden',{value:true,configurable:true})
    document.dispatchEvent(new Event('visibilitychange'))
    Reflect.deleteProperty(document,'hidden')
  })
  await expect(page.locator('.coordinates')).toHaveCount(0)
  await page.reload()
  await expect(page.locator('canvas,table')).toHaveCount(0)
})

test.describe('narrow touch screen',()=>{
  test.use({hasTouch:true,viewport:{width:375,height:720},locale:'en-GB'})
  test('compare, reset and select one photo by touch',async({page})=>{
    await page.goto('/')
    await page.locator('#example').tap()
    await expect(page.locator('canvas')).toHaveCount(2)
    await page.locator('#filter').tap()
    await expect(page.locator('tbody tr')).toHaveCount(5)
    await page.locator('#gps-0').tap()
    await expect(page.locator('.coordinates')).toBeVisible()
    await page.locator('#clear').tap()
    await expect(page.locator('canvas,table')).toHaveCount(0)
    await expect(page.locator('h1')).toContainText('What does your photo reveal?')
    const chooser = page.waitForEvent('filechooser')
    await page.locator('#pick-0').tap()
    await (await chooser).setFiles(b)
    await expect(page.locator('.status')).toHaveText('EXIF not detected')
  })
})
