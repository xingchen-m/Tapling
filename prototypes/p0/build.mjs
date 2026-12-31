// bun prototypes/p0/build.mjs [output.html]
import { resolve } from 'node:path'

const here = import.meta.dir
const result = await Bun.build({
  entrypoints: [resolve(here, 'main.ts')],
  format: 'iife',
  target: 'browser',
  minify: true,
})
if (!result.success) throw new AggregateError(result.logs, 'Prototype build failed')
const html = await Bun.file(resolve(here, 'index.html')).text()
const css = await Bun.file(resolve(here, 'style.css')).text()
const bundle = await result.outputs[0].text()
const dest = resolve(process.argv[2] ?? 'dist/p0.html')
await Bun.write(dest, html.replace('/* styles */', () => css).replace('/* prototype */', () => bundle))
console.log(dest)
