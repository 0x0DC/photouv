import {spawnSync} from 'node:child_process'
import {mkdirSync, mkdtempSync, rmSync} from 'node:fs'
import {createRequire} from 'node:module'

// Avoid keeping Firefox metadata in the developer's macOS home.
const root = new URL('../', import.meta.url)
const local = new URL('artifacts/',root)
mkdirSync(local,{recursive:true})
const home = mkdtempSync(new URL('browser-',local))
try {
  const cmd = createRequire(import.meta.url).resolve('@playwright/test/cli')
  const result = spawnSync(process.execPath,[cmd,'test',...process.argv.slice(2)],{
    stdio:'inherit',env:{...process.env,...(process.platform==='darwin'?{PHOTO_TEST_HOME:home}:{})}
  })
  if (result.error) throw result.error
  process.exitCode = result.status ?? 1
} finally {
  if(process.platform==='darwin') spawnSync('/bin/chmod',['-RPN',home])
  rmSync(home,{recursive:true,force:true,maxRetries:3})
}
