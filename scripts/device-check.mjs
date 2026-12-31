// 只在内存中打包，在无头浏览器内直接调用角色渲染器，不启动网站或原生输入监听。
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { chromiumShell } from './headless.mjs'

const code = execFileSync('bun', ['build', 'scripts/device-check.ts', '--target=browser'], { encoding: 'utf8' })
const atlas = 'data:image/png;base64,' + readFileSync('public/standard.png').toString('base64')
const browser = await chromium.launch({ headless: true, executablePath: chromiumShell() })
try {
  const page = await browser.newPage()
  await page.addScriptTag({ type: 'module', content: code })
  console.log(await page.evaluate(url => window.checkDevices(url), atlas))
} finally {
  await browser.close()
}
