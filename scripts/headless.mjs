import { existsSync, readdirSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { chromium } from 'playwright'

// macOS 即便以 headless 参数启动完整浏览器也可能激活应用。默认只使用无窗口的 Headless Shell。
export function chromiumShell() {
  if (process.env.CHROMIUM_PATH) return process.env.CHROMIUM_PATH
  let dir = dirname(chromium.executablePath())
  while (!/^chromium-\d+$/.test(basename(dir)) && dirname(dir) !== dir) dir = dirname(dir)
  if (dirname(dir) !== dir) {
    const cache = dirname(dir)
    const preferred = basename(dir).replace('chromium-', 'chromium_headless_shell-')
    const versions = (existsSync(cache) ? readdirSync(cache) : []).filter((name) =>
      /^chromium_headless_shell-\d+$/.test(name),
    )
    versions.sort((a, b) => b.localeCompare(a, 'en', { numeric: true }))
    for (const name of new Set([preferred, ...versions])) {
      const folder = join(cache, name)
      if (!existsSync(folder)) continue
      for (const sub of readdirSync(folder)) {
        if (!sub.startsWith('chrome-headless-shell-') && sub !== 'chrome-headless-shell') continue
        const shell = join(
          folder,
          sub,
          process.platform === 'win32' ? 'chrome-headless-shell.exe' : 'chrome-headless-shell',
        )
        if (existsSync(shell)) return shell
      }
    }
  }
  throw Error(
    '缺少 Chrome Headless Shell。请执行 bunx playwright install --only-shell chromium 或配置 CHROMIUM_PATH。',
  )
}
