// bun prototypes/review/build.mjs [output.html]，双击即可离线对照正式渲染器。
import { resolve } from 'node:path'

const read = file => Bun.file(resolve(import.meta.dir, file))
const result = await Bun.build({
  entrypoints: [resolve(import.meta.dir, 'main.ts')],
  format: 'iife', target: 'browser', minify: true,
})
if (!result.success) throw new AggregateError(result.logs)
const [html, css, js, license, png] = await Promise.all([
  read('index.html').text(), read('style.css').text(), result.outputs[0].text(),
  read('../../public/Bongo-Cat-Mver-LICENSE.txt').text(), read('../../public/standard.png').arrayBuffer(),
])
const file = resolve(process.argv[2] ?? 'dist/review.html')
await Bun.write(file, html
  .replace('{{license}}', () => license)
  .replace('/* style */', () => css)
  .replace('{{atlas}}', () => 'data:image/png;base64,' + Buffer.from(png).toString('base64'))
  .replace('/* script */', () => js.replaceAll('</script', '<\\/script')))
console.log(file)
