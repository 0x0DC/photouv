import {defineConfig} from 'vitest/config'

const policy = [
  "default-src 'none'", "script-src 'self'", "style-src 'self'",
  "img-src 'self' data:", "connect-src 'none'", "base-uri 'none'",
  "form-action 'none'", "object-src 'none'"
].join('; ')

export default defineConfig({
  base: './',
  build: { target:'es2022', modulePreload:{polyfill:false} },
  test: {include:['tests/**/*.test.ts']},
  plugins: [{
    name:'photouv-csp', apply:'build',
    transformIndexHtml() {
      return [{tag:'meta',attrs:{'http-equiv':'Content-Security-Policy',content:policy},injectTo:'head-prepend' as const}]
    }
  }]
})
