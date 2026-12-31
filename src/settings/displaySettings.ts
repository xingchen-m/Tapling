import { invoke } from '@tauri-apps/api/core'
import { display, setDisplay, displayDefaults } from '../storage/display'
import { element, t, toggleRow } from './ui'
import { slider } from './devices'

export function displaySettings(parent: HTMLElement, refresh: () => void, resetView: () => void) {
  const options = display()
  element(parent, 'h2', '', t('桌宠模式', 'Companion mode'))
  const tabs = element(parent, 'div', 'segmented')
  const names = {
    interactive: t('互动', 'Interactive'),
    work: t('工作', 'Work'),
    hidden: t('勿扰', 'Hidden'),
  }
  const hints = {
    interactive: t(
      '可以拖动、抚摸桌宠，双击打开设置。',
      'Drag or pet your companion. Double-click to open settings.',
    ),
    work: t(
      '点击穿透桌宠，保留键鼠响应。从托盘或菜单栏切回互动模式。',
      'Clicks pass through. Switch back from the tray or menu bar.',
    ),
    hidden: t(
      '已隐藏桌宠并暂停响应。从托盘或菜单栏恢复。',
      'Hidden and paused. Restore via the tray or menu bar.',
    ),
  }
  const hint = element(parent, 'p', 'hint', hints[options.mode])
  for (const mode of ['interactive', 'work', 'hidden'] as const) {
    const button = element(tabs, 'button', '', names[mode])
    button.setAttribute('aria-pressed', String(mode === options.mode))
    button.onclick = () => {
      setDisplay({ mode })
      for (const tab of tabs.children) tab.setAttribute('aria-pressed', String(tab === button))
      hint.textContent = hints[mode]
    }
  }
  const group = element(parent, 'div', 'group display-group')
  slider(group, t('桌宠大小', 'Size'), 50, 200, options.size, (size) => setDisplay({ size }))
  slider(group, t('不透明度', 'Opacity'), 20, 100, options.opacity, (opacity) => setDisplay({ opacity }))
  for (const [key, label] of [
    ['top', t('始终置顶', 'Always on top')],
    ['snap', t('屏幕边缘吸附', 'Snap to edges')],
    ['flip', t('左右镜像', 'Mirror')],
    ['fade', t('工作时鼠标靠近自动淡出', 'Fade when approached in work mode')],
  ] as const)
    toggleRow(group, label, options[key], (value) => {
      setDisplay({ [key]: value })
      if (key === 'flip') refresh()
    })
  const reset = element(
    parent,
    'button',
    'btn-pill display-group',
    t('恢复显示并归位', 'Reset display & position'),
  )
  reset.onclick = () => {
    setDisplay(displayDefaults)
    void invoke('position')
    resetView()
  }
}
