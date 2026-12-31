import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { bundleScript, copyAssets } from './siteAssets.mjs'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromiumShell } from './headless.mjs'
import { checkRoles } from './roles.mjs'
import { checkDesktop } from './desktop-check.mjs'
import { testSite } from './testSite.mjs'
import { webkit, chromium } from 'playwright'

async function checkKits(page) {
  const button = name => page.getByRole('button', { name, exact: true })
  const view = name => page.getByRole('tab', { name, exact: true })
  const search = page.getByRole('searchbox')
  const cards = page.locator('.kit-tile')
  const all = await cards.count()
  await button('主题筛选').click()
  await page.getByRole('option', { name: '经典本命', exact: true }).click()
  assert.ok(await cards.count() < all)
  await search.fill('经典邦戈猫')
  assert.equal(await cards.count(), 1)
  await button('收藏经典邦戈猫').click()
  await view('收藏').click()
  await page.locator('.subtab[data-page="skin"]').click()
  await page.locator('.subtab[data-page="kits"]').click()
  assert.equal(await search.inputValue(), '经典邦戈猫')
  assert.equal(await view('收藏').getAttribute('aria-selected'), 'true')
  await button('取消收藏经典邦戈猫').click()
  assert.equal(await cards.count(), 0)
  await button('保存搭配').click()
  await page.getByRole('textbox', { name: '套装名称' }).fill('回归搭配')
  await button('保存套装').click()
  assert.equal(await view('我的衣橱').getAttribute('aria-selected'), 'true')
  assert.equal(await search.inputValue(), '')
  await button('管理回归搭配').click()
  await button('删除').click()
  await button('确认删除').click()
  await view('全部').click()
  assert.equal(await cards.count(), all)
}

const dir = mkdtempSync(join(tmpdir(), 'tapling-smoke-'))
const site = await testSite(dir)
try {
  // 不运行开发服务器，不写 dist、原生辅助程序或 Rust 的构建目录。
  copyAssets(dir)
  bundleScript(dir)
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
    assert.equal((await page.request.get(site.url + 'src/runtime/deskRuntime.ts')).status(), 404)
    await page.goto(site.url + '?settings')
    await page.waitForSelector('.top-tab')
    const focusCalls = () => page.evaluate(() => Number(sessionStorage.focusCalls))
    assert.equal(await focusCalls(), 1, '新建设置窗需要显示一次')
    const title = page.locator('.capsule strong')
    const original = await title.innerText()
    await page.getByRole('button', { name: '随机一套' }).click()
    await page.getByRole('button', { name: '撤销' }).click()
    assert.equal(await title.innerText(), original)
    assert.equal(await page.locator('.top-tab:visible').count(), 5)
    assert.equal(await page.locator('.role-chip:visible').count(), 2)
    const lastTab = await page.locator('.top-tab:visible').last().boundingBox()
    assert.ok(lastTab && lastTab.x + lastTab.width <= 920 - 140, '顶栏右侧需给 Windows 窗口按钮留出安全距离')
    await checkKits(page)
    const originalLook = await page.evaluate(() => JSON.parse(localStorage['cat.look']))
    const station = () => page.evaluate(() => JSON.parse(localStorage['cat.look']))
    await page.locator('.stage-shortcut').click()
    assert.equal((await station()).stationMode, 'pointer')
    assert.equal(await page.locator('.station-demo').evaluate(el => getComputedStyle(el).display), 'grid')
    await page.getByRole('button', { name: '试按 Esc' }).click()
    for (const [mode, count] of [['pointer', 5], ['typing', 7], ['rhythm', 8], ['companion', 0]]) {
      await page.locator('[data-mode="' + mode + '"]').click()
      assert.equal((await station()).stationMode, mode)
      assert.equal(await page.locator('[data-desk]').count(), count)
    }
    await page.locator('.station-rest button').click()
    assert.equal((await station()).stationMode, 'rhythm')
    await page.locator('[data-mode="typing"]').click()
    await page.locator('[data-desk="rose"]').click()
    await page.locator('[data-mode="companion"]').click()
    await page.reload()
    await page.locator('.top-tab[data-section="stations"]').click()
    await page.locator('.station-rest button').click()
    assert.equal((await station()).stationMode, 'typing')
    assert.equal((await station()).desk, 'rose')
    assert.equal((await station()).skin, originalLook.skin)
    assert.equal(await page.evaluate(() => localStorage.getItem('input')), null)
    await page.locator('.top-tab[data-section="behavior"]').click()
    const equipped = await title.innerText()
    const natural = page.getByRole('button', { name: '自然陪伴' })
    assert.equal(await natural.getAttribute('aria-pressed'), 'true')
    for (const name of ['活跃陪伴', '安静陪伴', '自然陪伴']) {
      const choice = page.getByRole('button', { name })
      await choice.click()
      if (name === '安静陪伴') {
        await page.reload()
        await page.locator('.top-tab[data-section="behavior"]').click()
      }
      assert.equal(await choice.getAttribute('aria-pressed'), 'true')
      assert.equal(await title.innerText(), equipped)
    }
    for (const section of await page.locator('.top-tab:visible').all()) {
      await section.click()
      assert.equal(await section.getAttribute('aria-current'), 'true')
      const sectionId = await section.getAttribute('data-section')
      const subtabs = await page.locator('.subtab:visible').all()
      const targets = subtabs.length ? subtabs : [null]
      for (const sub of targets) {
        if (sub) {
          await sub.click()
          assert.equal(await sub.getAttribute('aria-current'), 'true')
        }
        const label = sub ? await sub.getAttribute('data-tip') : await section.getAttribute('aria-label')
        console.log(engine.name(), label)
        if (sectionId === 'input') {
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
    }
    await page.locator('.top-tab[data-section="app"]').click()
    await page.locator('.subtab[data-page="display"]').click()
    const mirror = page.getByRole('switch', { name: '左右镜像' })
    const box = await mirror.boundingBox()
    assert.ok(box)
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
    assert.equal(await mirror.isChecked(), true)
    await page.reload()
    await page.locator('.top-tab[data-section="app"]').click()
    await page.locator('.subtab[data-page="display"]').click()
    assert.equal(await mirror.isChecked(), true)
    const box2 = await mirror.boundingBox()
    assert.ok(box2)
    await page.mouse.click(box2.x - 120, box2.y + box2.height / 2)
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
    // 验证正式注册的第二角色毛球（puff）可直接在顶栏切换、换肤、预览动作并保留猫咪状态
    const catBefore = await page.evaluate(() => localStorage['cat.look'])
    await page.locator('.top-tab[data-section="appearance"]').click()
    await page.locator('.subtab[data-page="kits"]').click()
    await page.locator('.role-chip[data-role="puff"]').click()
    assert.equal(await page.locator('.subtab[data-page="skin"]').getAttribute('aria-selected'), 'true')
    assert.equal(await page.locator('.subtab[data-page="kits"], .subtab[data-page="outfit"]').count(), 0)
    const puffLook = () => page.evaluate(() => JSON.parse(localStorage['puff.look']))
    await page.getByRole('button', { name: '焦糖布丁', exact: true }).click()
    await page.getByRole('button', { name: '抹茶芽芽', exact: true }).click()
    assert.equal((await puffLook()).hat, 'sprout')
    await page.locator('.stage-shortcut').click()
    assert.equal(await page.locator('.station-scenes [data-mode]').count(), 2)
    await page.locator('.station-scenes [data-mode="companion"]').click()
    await page.getByRole('button', { name: '试按 空格' }).click()
    await page.locator('.top-tab[data-section="appearance"]').click()
    await page.getByRole('button', { name: '随机一套' }).click()
    assert.equal((await puffLook()).stationMode, 'companion')
    await page.getByRole('button', { name: '撤销' }).click()
    assert.equal((await puffLook()).skin, 'caramel')
    assert.equal((await puffLook()).hat, 'sprout')
    await page.getByRole('button', { name: '保存搭配' }).click()
    await page.getByRole('textbox', { name: '套装名称' }).fill('毛球试穿')
    await page.getByRole('button', { name: '保存套装' }).click()
    await page.getByRole('button', { name: '毛球试穿', exact: true }).waitFor()
    await page.locator('.top-tab[data-section="behavior"]').click()
    assert.equal(await page.getByRole('switch', { name: '日常彩蛋' }).count(), 0)
    await page.getByRole('button', { name: '腼腆', exact: true }).click()
    await page.getByRole('button', { name: '崩溃尖叫', exact: true }).click()
    await page.getByRole('button', { name: '抱鱼蹬蹬', exact: true }).click()
    await page.reload()
    assert.equal((await puffLook()).stationMode, 'companion')
    assert.equal(await page.evaluate(() => localStorage['puff.personality']), 'shy')
    await page.locator('.role-chip[data-role="cat"]').click()
    assert.equal(await page.evaluate(() => localStorage['cat.look']), catBefore)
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
    await background.goto(site.url)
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
    const drawing = await browser.newPage()
    await drawing.addScriptTag({
      type: 'module', content: execFileSync('bun', ['build', 'scripts/puff-check.ts', '--target=browser'], { encoding: 'utf8' }),
    })
    console.log(engine.name(), '毛球键心与动画边界', await drawing.evaluate(() => window.checkPuff()))
    await drawing.close()
    await checkDesktop(browser, site.url)
    if (engine === chromium) await checkRoles(browser, dir, site.url)
  } finally {
    await browser.close()
  }
} finally {
  site.close()
  rmSync(dir, { recursive: true, force: true })
}
