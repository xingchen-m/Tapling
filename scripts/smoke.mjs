import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromiumShell } from './headless.mjs'
import { pathToFileURL } from 'node:url'
import { webkit, chromium } from 'playwright'

const dir = mkdtempSync(join(tmpdir(), 'tapling-smoke-'))
try {
  // 不运行开发服务器，不写 dist、原生辅助程序或 Rust 的构建目录。
  for (const file of ['index.html', 'src/settings/tapling.css', 'src/settings/meadow.svg']) {
    copyFileSync(file, join(dir, file.split('/').pop()))
  }
  execFileSync('bun', [
    'build',
    'src/runtime/deskRuntime.ts',
    '--minify',
    '--outfile',
    join(dir, 'tapling.js'),
  ])
  const engine = process.argv.includes('--webkit') ? webkit : chromium
  const browser = await engine.launch({
    headless: true,
    executablePath: engine === chromium ? chromiumShell() : undefined,
  })
  try {
    const page = await browser.newPage({ viewport: { width: 920, height: 600 }, locale: 'zh-CN' })
    page.setDefaultTimeout(3000)
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.addInitScript(() => {
      window.__TAURI_INTERNALS__ = {
        metadata: { currentWindow: { label: 'settings' } },
        invoke: async (cmd) => {
          if (cmd === 'focus_window')
            sessionStorage.focusCalls = String(Number(sessionStorage.focusCalls || 0) + 1)
          return cmd === 'startup' ? 'development' : false
        },
      }
    })
    await page.goto(pathToFileURL(join(dir, 'index.html')).href + '?settings')
    await page.waitForSelector('.tab')
    const focusCalls = () => page.evaluate(() => Number(sessionStorage.focusCalls))
    assert.equal(await focusCalls(), 1, '新建设置窗需要显示一次')
    const title = page.locator('.capsule strong')
    const original = await title.innerText()
    await page.getByRole('button', { name: '随机一套' }).click()
    await page.getByRole('button', { name: '撤销' }).click()
    assert.equal(await title.innerText(), original)
    assert.equal(await page.locator('.tab:visible').count(), 10)
    await page.locator('[data-tip="性格与动作"]').click()
    const natural = page.getByRole('button', { name: '自然陪伴' })
    assert.equal(await natural.getAttribute('aria-pressed'), 'true')
    for (const name of ['活跃陪伴', '安静陪伴', '自然陪伴']) {
      const choice = page.getByRole('button', { name })
      await choice.click()
      if (name === '安静陪伴') {
        await page.reload()
        await page.locator('[data-tip="性格与动作"]').click()
      }
      assert.equal(await choice.getAttribute('aria-pressed'), 'true')
      assert.equal(await title.innerText(), original)
    }
    for (const tab of await page.locator('.tab:visible').all()) {
      await tab.click()
      assert.equal(await tab.getAttribute('aria-current'), 'true')
      console.log(engine.name(), await tab.getAttribute('data-tip'))
      if ((await tab.getAttribute('data-tip')) === '键鼠响应') {
        await page.getByText('试试键鼠反馈').click()
        const area = page.locator('.trial-area')
        await area.press('a')
        await area.click()
        await area.press('Escape')
        assert.ok(await area.isHidden())
      }
      for (const control of await page
        .locator('.switch:visible:enabled:not([aria-label="全局键鼠响应"])')
        .all()) {
        const before = await control.isChecked()
        for (const x of [10, 28, 19, 10]) {
          const old = await control.isChecked()
          await control.click({ position: { x, y: 11 } })
          assert.equal(await control.isChecked(), !old, await control.getAttribute('aria-label'))
        }
        assert.equal(await control.isChecked(), before)
      }
    }
    await page.locator('[data-tip="桌面显示"]').click()
    const mirror = page.getByRole('switch', { name: '左右镜像' })
    await page.mouse.click(854, 422)
    assert.equal(await mirror.isChecked(), true)
    await page.reload()
    await page.locator('[data-tip="桌面显示"]').click()
    assert.equal(await mirror.isChecked(), true)
    await page.mouse.click(700, 422)
    assert.equal(await mirror.isChecked(), false)
    for (const mode of ['工作', '勿扰', '互动']) {
      const button = page.locator('.segmented').getByRole('button', { name: mode, exact: true })
      await button.click()
      assert.equal(await button.getAttribute('aria-pressed'), 'true')
    }
    for (const slider of await page.locator('input[type=range]:visible').all()) {
      const old = await slider.inputValue()
      await slider.press('ArrowLeft')
      assert.notEqual(await slider.inputValue(), old)
    }
    await page.getByText('恢复显示并归位').click()
    assert.deepEqual(
      await page.locator('input[type=range]:visible').evaluateAll((xs) => xs.map((x) => x.value)),
      ['100', '100'],
    )
    assert.equal(await focusCalls(), 1, '热更新或重载不能再次聚焦设置窗')
    // 隐藏 WebView 不可依赖 rAF 推进时间。用假桥检查采样全程没有显示、聚焦或注册监听。
    const background = await browser.newPage()
    background.on('pageerror', (e) => errors.push(e.message))
    await background.addInitScript(() => {
      Object.defineProperty(document, 'hidden', { get: () => true })
      window.requestAnimationFrame = () => {
        throw Error('隐藏的采样页不应请求动画帧')
      }
      window.calls = []
      window.__TAURI_INTERNALS__ = {
        metadata: { currentWindow: { label: 'main' } },
        invoke: async (cmd, data) => {
          window.calls.push(cmd)
          if (cmd === 'save_motion_check') window.sheetSize = data.byteLength
          return cmd === 'motion_check'
        },
      }
    })
    await background.goto(pathToFileURL(join(dir, 'index.html')).href)
    await background.waitForFunction(() => window.calls.includes('quit'), undefined, {
      polling: 50,
      timeout: 10000,
    })
    assert.deepEqual(await background.evaluate(() => window.calls), [
      'motion_check',
      'save_motion_check',
      'quit',
    ])
    assert.ok(await background.evaluate(() => window.sheetSize > 10000))
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
} finally {
  rmSync(dir, { recursive: true, force: true })
}
