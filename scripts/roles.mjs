// 这个入口仅用于临时测试包。正式应用只注册猫咪。
import assert from 'node:assert/strict'
import { bundleScript } from './siteAssets.mjs'
import { writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

export async function checkRoles(browser, dir, url) {
  const entry = join(dir, 'roles.ts')
  writeFileSync(entry, `
    import { duck } from ${JSON.stringify(resolve('examples/duck.ts'))}
    import { characters, registerCharacter } from ${JSON.stringify(resolve('src/characters/registry.ts'))}
    const stats = window.stats = { created: [], disposed: [], draws: {}, keys: [], loads: 0 }
    registerCharacter('duck', { ...duck, prepare() {
      stats.loads++
      if (location.search.includes('fail')) return Promise.reject(Error('simulated unavailable asset'))
      if (location.search.includes('defer'))
        return new Promise(resolve => { window.finishLoading = resolve })
      return Promise.resolve()
    }})
    for (const [id, actor] of Object.entries(characters)) {
      const create = actor.createSession
      actor.createSession = context => {
        stats.created.push(id)
        const session = create(context)
        const { draw, dispose, input, configure } = session
        session.draw = frame => { draw(frame); stats.draws[id] = (stats.draws[id] ?? 0) + 1 }
        session.configure = value => { configure(value); stats.look = value }
        session.dispose = () => { dispose(); stats.disposed.push(id) }
        session.input = event => {
          if (event.type === 'keyDown') stats.keys.push([id, event.capX])
          return input?.(event)
        }
        return session
      }
    }
    import(${JSON.stringify(resolve('src/runtime/deskRuntime.ts'))})
  `)
  bundleScript(dir, entry)
  const context = await browser.newContext({ locale: 'zh-CN', viewport: { width: 920, height: 600 } })
  const errors = []
  context.setDefaultTimeout(4000)
  try {
    await context.addInitScript(() => {
      window.calls = []
      window.__TAURI_INTERNALS__ = {
        metadata: { currentWindow: { label: location.search.includes('settings') ? 'settings' : 'main' } },
        invoke: async name => { window.calls.push(name); return name === 'startup' ? 'development' : false },
        transformCallback: () => 1, unregisterCallback() {},
      }
    })
    const [page, desk] = await Promise.all([context.newPage(), context.newPage()])
    for (const tab of [page, desk]) tab.on('pageerror', e => errors.push(e.message))
    await page.goto(url + '?settings&defer')
    await page.waitForFunction(() => window.stats?.draws.cat)
    await desk.goto(url)
    await desk.waitForFunction(() => window.stats?.draws.cat)
    const button = name => page.getByRole('button', { name, exact: true })
    const section = name => page.locator('.top-tab[data-section="' + name + '"]')
    const rolesTrigger = page.locator('.role-trigger')
    const stats = (target = page) => target.evaluate(() => window.stats)
    await page.locator('.stage-shortcut').click()
    await page.locator('[data-mode="typing"]').click()
    await page.locator('[data-desk="rose"]').click()
    await desk.waitForFunction(() => window.stats.look.stationMode === 'typing' && window.stats.look.desk === 'rose')
    await rolesTrigger.click()
    const stale = await button('鸭子').locator('canvas').elementHandle()
    await button('鸭子').click()
    await desk.waitForFunction(() => window.stats.draws.duck)
    await button('猫咪').click()
    await page.evaluate(() => window.finishLoading())
    await page.waitForFunction(() => window.stats.created.length === 2)
    await button('鸭子').locator('canvas:not(.pending)').waitFor()
    assert.ok(await stale.evaluate(canvas => !canvas.isConnected && canvas.classList.contains('pending')),
      '资源就绪后不再绘制被移除的缩略图')
    await stale.dispose()
    assert.deepEqual((await stats()).created, ['cat', 'cat'], '慢加载不应覆写用户后选的角色')
    assert.equal((await stats()).loads, 1, '舞台和角色卡共用一次资源准备')
    await button('鸭子').click()
    await page.waitForFunction(() => window.stats.draws.duck)
    assert.equal(await section('stations').isVisible(), false)
    assert.equal(await button('撤销').isDisabled(), true)
    if (process.env.TAPLING_SHOTS) await page.screenshot({ path: join(process.env.TAPLING_SHOTS, 'roles.png') })
    await section('appearance').click()
    assert.equal(await page.locator('.subtab:visible').count(), 0, '鸭子外观页仅显示皮肤')
    await button('雪团').click()
    await desk.waitForFunction(() => window.stats.look.skin === 'snow')
    await section('behavior').click()
    await button('拍拍翅膀').click()
    assert.equal(await button('喝咖啡').count(), 0)
    await section('input').click()
    assert.equal(await button('换上电脑桌').count(), 0)
    await button('试试键鼠反馈').click()
    await page.locator('.trial-area').press('a')
    await rolesTrigger.click()
    await button('猫咪').click()
    await desk.waitForFunction(() => window.stats.look.character === 'cat')
    for (const win of [page, desk]) {
      const { look, disposed, created } = await stats(win)
      assert.equal(look.stationMode, 'typing')
      assert.equal(look.desk, 'rose')
      assert.deepEqual(created.slice(0, -1), disposed, '旧角色必须逐次释放')
    }
    assert.deepEqual((await stats()).keys.map(([id]) => id), ['duck'])
    assert.deepEqual((await stats(desk)).keys, [], '设置试玩不投递到桌宠')
    assert.equal(await section('stations').isVisible(), true)
    assert.equal(await page.evaluate(() => window.calls.filter(name => name === 'focus_window').length), 1)
    // 注册的扩展不可用时回到默认角色，用户之前的穿搭应完整保留。
    await page.goto(url + '?settings&fail')
    await rolesTrigger.click()
    await button('鸭子').click()
    await page.waitForFunction(() => window.stats.created.length > 1)
    assert.equal((await stats()).look.character, 'cat')
    assert.equal((await stats()).look.stationMode, 'typing')
    await page.route('**/standard.png', route => route.abort(), { times: 1 })
    await page.goto(url + '?settings&retry')
    await button('角色加载失败，点此重试').click()
    await page.waitForFunction(() => window.stats.draws.cat)
    assert.equal((await stats()).look.desk, 'rose')
    assert.deepEqual(errors, [])
    console.log('独立角色注册、慢加载切换、两窗口状态隔离与会话释放通过')
  } finally {
    await context.close()
  }
}
