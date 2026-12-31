import { execFileSync } from 'node:child_process'
import { copyFileSync } from 'node:fs'
import { basename, join } from 'node:path'

// 生产包、冒烟页面和基准页面共用资源。HTTP 服务只允许这些输出文件，不暴露临时源码。
const assets = [
  ['index.html', 'text/html; charset=utf-8'],
  ['src/settings/tapling.css', 'text/css'],
  ['src/settings/stations.css', 'text/css'],
  ['src/settings/meadow.svg', 'image/svg+xml'],
  ['public/standard.png', 'image/png'],
  ['public/Bongo-Cat-Mver-LICENSE.txt', 'text/plain; charset=utf-8'],
]
const script = 'tapling.js'
export const siteTypes = new Map([[script, 'text/javascript']])
for (const [source, type] of assets) siteTypes.set(basename(source), type)

/** @param {string} dir */
export function copyAssets(dir) {
  for (const [source] of assets) copyFileSync(source, join(dir, basename(source)))
}

/** @param {string} dir */
export function bundleScript(dir, entry = 'src/runtime/deskRuntime.ts') {
  execFileSync('bun', ['build', entry, '--minify', '--outfile', join(dir, script)], { stdio: 'inherit' })
}
