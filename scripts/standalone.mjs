import {readFileSync, writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'

const read = file => readFileSync(new URL('../dist/'+file,import.meta.url), 'utf8')
const hash = source => "'sha256-"+createHash('sha256').update(source).digest('base64')+"'"
const source = read('index.html').replaceAll("&#39;","'")
const script = source.match(/<script [^>]+src="\.\/([^"]+)"><\/script>/)
const stylesheet = source.match(/<link rel="stylesheet" [^>]*href="\.\/([^"]+)"[^>]*>/)
if(!script || !stylesheet) throw Error('Vite output changed')
const js = read(script[1]).replace(/<\/script/gi,'<\\/script')
const css = read(stylesheet[1])
const output = source
  .replace("script-src 'self'",'script-src '+hash(js))
  .replace("style-src 'self'",'style-src '+hash(css))
  .replace(script[0],()=>'<script type="module">'+js+'</script>')
  .replace(stylesheet[0],()=>'<style>'+css+'</style>')
if(!output.includes(hash(js)) || !output.includes(hash(css)) || output.includes('./mark.svg') ||
   /(?:href|src)="\.\/assets\//.test(output)) throw Error('Incomplete portable build')
writeFileSync(new URL('../dist/PhotoUV.html',import.meta.url),output)
