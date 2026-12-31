// bun prototypes/p1/build.mjs [output.html]
import { resolve } from 'node:path'

const root = import.meta.dir
const input = resolve(root, '../p0/mver')
const folder = resolve(input, 'img/standard')
const assets = {}
for (const file of [...new Bun.Glob('**/*.png').scanSync({ cwd: folder })].sort()) {
  const bytes = await Bun.file(resolve(folder, file)).arrayBuffer()
  assets[file.slice(0, -4)] = Buffer.from(bytes).toString('base64')
}

const build = await Bun.build({
  entrypoints: [resolve(root, 'main.ts')],
  format: 'iife',
  target: 'browser',
  minify: true,
})
if (!build.success) throw new AggregateError(build.logs, 'P1 构建失败')
const html = await Bun.file(resolve(root, 'index.html')).text()
const css = await Bun.file(resolve(root, 'style.css')).text()
const license = await Bun.file(resolve(input, 'LICENSE')).text()
const script = await build.outputs[0].text()
const output = resolve(process.argv[2] ?? 'dist/p1.html')
const page = html
  .replace('{{license}}', () => license)
  .replace('/* style */', () => css)
  .replace('{{sprites}}', () => JSON.stringify(assets))
  .replace('/* prototype */', () => script)
await Bun.write(output, page)
console.log(output)
