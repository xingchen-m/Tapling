import { invoke } from '@tauri-apps/api/core'
import { changeControls, readControls } from '../storage/controls'
import { dayCount } from '../runtime/rhythm'
import { element, t, toggleRow } from './ui'

export function dailyCountText() {
  return t('今日敲击 ', 'Today · ') + dayCount().toLocaleString() + t(' 次 · 仅在本机记录次数', ' keys · Local count only')
}

export function companionOptions(parent: HTMLElement) {
  const controls = readControls()
  element(parent, 'h2', '', t('日常陪伴', 'Daily companion'))
  const group = element(parent, 'div', 'group')
  toggleRow(group, t('整点喝水提醒', 'Hourly water break'), controls.hourly, hourly => changeControls({ hourly }))
  const counter = toggleRow(group, t('今日敲击统计', 'Daily key count'), controls.countKeys, countKeys => {
    changeControls({ countKeys })
    update()
  })
  const total = element(group, 'p', 'hint inset')
  total.dataset.daily = 'true'
  function update() {
    total.hidden = !counter.checked
    total.textContent = dailyCountText()
  }
  update()
}

// 页面重新渲染时复用按钮，避免请求未完成时再次注册。恢复默认也走同一条队列。
export function shortcutSettings() {
  const keys = document.createElement('div')
  keys.className = 'segmented'
  const hint = document.createElement('p')
  hint.className = 'hint'
  hint.setAttribute('role', 'status')
  hint.textContent = t('按 Ctrl + Alt 加所选字母，隐藏或恢复桌宠。', 'Press Ctrl + Alt and the selected letter to toggle visibility.')
  let pending = Promise.resolve()
  let busy = false
  function draw() {
    const current = localStorage.getItem('app.hideKey') || ''
    for (const b of keys.querySelectorAll('button')) {
      b.disabled = busy
      b.setAttribute('aria-pressed', String(b.value === current))
    }
  }
  function apply(key: string) {
    busy = true
    draw()
    const request = pending.then(async () => {
      try {
        await invoke('set_hide_key', { key })
        if (key) localStorage.setItem('app.hideKey', key)
        else localStorage.removeItem('app.hideKey')
        hint.textContent = key || t('快捷键已关闭', 'Shortcut disabled')
      } catch {
        hint.textContent = t('快捷键设置失败，已保留原设置。', 'Could not change shortcut. Previous setting kept.')
      } finally {
        if (pending === request) busy = false
        draw()
      }
    })
    pending = request
  }
  for (const key of ['', 'Ctrl+Alt+H', 'Ctrl+Alt+J', 'Ctrl+Alt+P']) {
    const button = element(keys, 'button', '', key || t('关闭', 'Off'))
    button.value = key
    button.ariaLabel = key || button.textContent
    button.onclick = () => {
      if (button.getAttribute('aria-pressed') !== 'true') apply(key)
    }
  }
  window.addEventListener('storage', event => {
    if (event.key === 'app.hideKey') draw()
  })
  return {
    show(parent: HTMLElement) {
      element(parent, 'h2', '', t('隐藏与恢复快捷键', 'Hide or restore'))
      parent.append(keys, hint)
      draw()
    },
    reset() {
      if (busy || localStorage.getItem('app.hideKey')) apply('')
    },
  }
}
