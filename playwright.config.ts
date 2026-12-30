import {defineConfig} from '@playwright/test'

const baseURL = 'http://127.0.0.1:4712'
const home = process.env.PHOTO_TEST_HOME
export default defineConfig({
  testDir: './tests/e2e',
  use: {baseURL, locale:'it-IT', viewport:{width:1366,height:850}, reducedMotion:'reduce'},
  projects: [
    {name:'chrome', use:{browserName:'chromium', channel:process.env.PLAYWRIGHT_CHROMIUM_CHANNEL || 'chrome'}},
    {name:'webkit', use:{browserName:'webkit'}},
    {name:'firefox', use:{browserName:'firefox', launchOptions:home?{env:{...process.env,CFFIXED_USER_HOME:home} as Record<string,string>}:undefined}}
  ],
  webServer:{command:'npm run preview -- --port 4712 --strictPort', url:baseURL, reuseExistingServer:false},
  workers:2,
  reporter:'list'
})
