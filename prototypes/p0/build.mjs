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
const license = await Bun.file(resolve(here, 'mver/LICENSE')).text()
const folder = resolve(here, 'mver/img/standard')
const sprites = {}
for (const path of Array.from(new Bun.Glob('**/*.png').scanSync({ cwd: folder })).sort()) {
  const bytes = await Bun.file(resolve(folder, path)).arrayBuffer()
  sprites[path.slice(0, -4)] = Buffer.from(bytes).toString('base64')
}
const bundle = await result.outputs[0].text()
const dest = resolve(process.argv[2] ?? 'dist/p0.html')
await Bun.write(dest, html
  .replace('{{license}}', () => license)
  .replace('{{sprites}}', () => JSON.stringify(sprites))
  .replace('/* prototype */', () => bundle))
console.log(dest)
