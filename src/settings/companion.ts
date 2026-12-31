import { invoke } from '@tauri-apps/api/core'
import { changeControls, readControls } from '../storage/controls'
import { dayCount } from '../runtime/rhythm'
import { toggleRow } from './devices'
import { element, t } from './ui'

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
    total.textContent = t('今日敲击 ', 'Today · ') + dayCount().toLocaleString() + t(' 次 · 仅在本机记录次数', ' keys · Local count only')
  }
  update()
}

export function shortcutOptions(parent: HTMLElement) {
  element(parent, 'h2', '', t('隐藏与恢复快捷键', 'Hide or restore'))
  const keys = element(parent, 'div', 'segmented')
  const hint = element(parent, 'p', 'hint')
  const draw = () => {
    for (const b of keys.querySelectorAll('button')) {
      b.disabled = false
      b.setAttribute('aria-pressed', String(b.value === (localStorage.getItem('app.hideKey') || '')))
    }
  }
  for (const key of ['', 'Ctrl+Alt+H', 'Ctrl+Alt+J', 'Ctrl+Alt+P']) {
    const button = element(keys, 'button', '', key ? key : t('关闭', 'Off'))
    button.value = key
    button.ariaLabel = key || button.textContent
    button.onclick = async () => {
      if (button.getAttribute('aria-pressed') === 'true') return
      for (const b of keys.querySelectorAll('button')) b.disabled = true
      try {
        await invoke('set_hide_key', { key })
        localStorage.setItem('app.hideKey', key)
        hint.textContent = key || t('快捷键已关闭', 'Shortcut disabled')
      } catch {
        localStorage.setItem('app.hideKey', '')
        hint.textContent = t('快捷键不可用，请尝试其他组合。', 'Shortcut unavailable. Try another combination.')
      }
      draw()
    }
  }
  draw()
  hint.textContent = t('按 Ctrl + Alt 加所选字母，隐藏或恢复桌宠。', 'Press Ctrl + Alt and the selected letter to toggle visibility.')
}
