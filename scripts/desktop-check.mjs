import assert from 'node:assert/strict'

// 两个独立页面共享真实 storage，只有原生接口由测试控制。不会申请系统权限或注册快捷键。
export async function checkDesktop(browser, url) {
  const context = await browser.newContext({ locale: 'zh-CN', viewport: { width: 920, height: 600 } })
  context.setDefaultTimeout(4000)
  const errors = []
  try {
    await context.addInitScript(() => {
      window.isTauri = true
      window.calls = []
      window.__TAURI_INTERNALS__ = {
        metadata: { currentWindow: { label: location.search ? 'settings' : 'main' } },
        transformCallback: () => 1,
        async invoke(cmd, args) {
          window.calls.push(cmd)
          if (cmd === 'monitor') window.helper = args
          if (cmd === 'connect_display') window.desktop = args.events
          if (cmd === 'set_hide_key' && args.key === 'Ctrl+Alt+J') throw Error('shortcut busy')
          if (cmd === 'configure_display' && args.mode) window.mode = args.mode
          if (cmd === 'startup') return 'development'
          if (cmd === 'settle') return [120, 200]
          return false
        },
      }
    })
    const desk = await context.newPage()
    const panel = await context.newPage()
    for (const tab of [desk, panel]) tab.on('pageerror', e => errors.push(e.message))
    await desk.goto(url)
    await desk.waitForFunction(() => window.desktop)
    await panel.goto(url + '?settings')
    const routes = {
      键鼠响应: ['input'],
      热门套装: ['appearance', 'kits'],
      辅助工具: ['app', 'tools'],
      通用设置: ['app', 'settings'],
      桌面显示: ['app', 'display'],
    }
    const open = async title => {
      const [section, page] = routes[title]
      await panel.locator('.top-tab[data-section="' + section + '"]').click()
      if (page) await panel.locator('.subtab[data-page="' + page + '"]').click()
    }
    const button = name => panel.getByRole('button', { name, exact: true })
    const toggle = name => panel.getByRole('switch', { name, exact: true }).click()
    const grant = () => desk.evaluate(() => window.helper.events.onmessage({ permission: 'granted' }))
    await open('键鼠响应')
    await button('游戏模式').click()
    await toggle('全局键鼠响应')
    await desk.waitForFunction(() => window.helper?.game && window.helper.request)
    await grant()
    await panel.waitForFunction(() => localStorage['app.appliedKeycapMode'] === 'game')
    await button('隐私模式').click()
    await desk.waitForFunction(() => window.helper.enabled && !window.helper.game)
    assert.equal(await button('隐私模式').getAttribute('aria-pressed'), 'false')
    await grant()
    await panel.locator('button[value="dots"][aria-pressed="true"]').waitFor()
    await open('辅助工具')
    await toggle('今日敲击统计')
    await open('键鼠响应')
    await button('试试键鼠反馈').click()
    await panel.locator('.trial-area').press('a')
    assert.equal(await panel.evaluate(() => localStorage.getItem('app.dayCount')), null)
    await panel.locator('.trial-area').press('Escape')
    await desk.evaluate(() => window.helper.events.onmessage({ type: 'keyDown', zone: 'leftMid' }))
    await panel.waitForFunction(() => localStorage['app.dayCount']?.endsWith('|1'))
    await toggle('全局键鼠响应')
    await desk.waitForFunction(() => !window.helper.enabled)
    await open('通用设置')
    await button('Ctrl+Alt+H').click()
    await button('Ctrl+Alt+J').click()
    await panel.getByText('快捷键设置失败，已保留原设置。').waitFor()
    assert.equal(await button('Ctrl+Alt+H').getAttribute('aria-pressed'), 'true')
    assert.equal(await panel.evaluate(() => localStorage['app.hideKey']), 'Ctrl+Alt+H')
    await panel.locator('.settings button[value=""]').click()
    await panel.waitForFunction(() => !localStorage['app.hideKey'])
    await open('桌面显示')
    await button('工作').click()
    await desk.waitForFunction(() => window.mode === 'work')
    await button('勿扰').click()
    await desk.waitForFunction(() => window.mode === 'hidden')
    await desk.evaluate(() => window.desktop.onmessage('pause'))
    await desk.waitForFunction(() => window.mode === 'work')
    assert.equal(await desk.evaluate(() => window.calls.includes('set_hide_key')), false)
    // 在同一负载下数实际发送到桥的命令和整页重建，不依赖运行机器的帧率。
    await open('键鼠响应')
    await button('试试键鼠反馈').click()
    await panel.evaluate(() => {
      window.renders = 0
      new MutationObserver(records => {
        window.renders += records.filter(record => record.addedNodes.length).length
      }).observe(document.querySelector('.toolbar'), { childList: true })
    })
    const counts = await desk.evaluate(async () => {
      window.calls.length = 0
      const key = 'app.display'
      for (let opacity = 99; opacity >= 60; opacity--) {
        const oldValue = localStorage[key]
        localStorage[key] = JSON.stringify({ ...JSON.parse(oldValue), opacity })
        dispatchEvent(new StorageEvent('storage', { key, oldValue, newValue: localStorage[key] }))
      }
      window.desktop.onmessage('game')
      await new Promise(resolve => setTimeout(resolve, 0))
      return ['configure_display', 'settle'].map(cmd => window.calls.filter(call => call === cmd).length)
    })
    await panel.locator('button[value="game"][aria-pressed="true"]').waitFor()
    const rebuilds = await panel.evaluate(() => window.renders)
    const trial = await panel.locator('.trial-area').isVisible()
    console.log('40 次透明度调整、1 次托盘键帽切换', { counts, rebuilds, trial })
    assert.deepEqual(counts, [0, 0])
    assert.equal(rebuilds, 0)
    assert.ok(trial)
    assert.ok(await panel.locator('.trial-area').evaluate(area => area === document.activeElement))
    await panel.locator('.trial-area').press('Escape')
    await open('热门套装')
    const search = panel.getByRole('searchbox')
    await search.fill('猫')
    await panel.evaluate(() => {
      window.search = document.activeElement
      document.querySelector('.content').scrollTop = 100
      window.scrollBefore = document.querySelector('.content').scrollTop
      window.syncDone = false
      window.addEventListener('storage', e => {
        if (e.key === 'app.controls') window.syncDone = true
      })
    })
    await desk.evaluate(() => {
      window.desktop.onmessage('interactive')
      window.desktop.onmessage('dots')
    })
    await panel.waitForFunction(() => window.syncDone)
    assert.ok(await search.evaluate(el => el === window.search && document.activeElement === el))
    assert.ok(await panel.evaluate(() => document.querySelector('.content').scrollTop === window.scrollBefore))
    assert.equal(await search.inputValue(), '猫')
    await open('通用设置')
    await button('Ctrl+Alt+P').click()
    await button('恢复默认设置').click()
    await button('再次点击确认恢复默认并关闭全局输入').click()
    await panel.waitForFunction(() => !localStorage['app.hideKey'])
    assert.equal(await panel.evaluate(() => window.calls.filter(name => name === 'set_hide_key').length), 5)
    assert.equal(await desk.evaluate(() => window.calls.includes('set_hide_key')), false)
    assert.deepEqual(errors, [])
    console.log('双窗口模式确认、计数隔离、快捷键冲突和勿扰恢复通过')
  } finally {
    await context.close()
  }
}
