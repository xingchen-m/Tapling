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
  if (navigator.userAgent.includes('Windows')) {
    const rules = element(parent, 'div', 'display-group')
    element(rules, 'h2', '', t('置顶例外', 'Always-on-top exceptions'))
    element(rules, 'p', 'hint', t(
      '开启置顶后，切到这些应用时桌宠会让出位置，切走后恢复置顶。请选择游戏本体，按 .exe 文件名匹配。',
      'While always on top, yield to these apps until you switch away. Choose the game itself. Matching uses the .exe name.',
    ))
    const list = element(rules, 'div', 'group')
    const render = () => {
      list.replaceChildren()
      for (const name of display().exceptions) {
        const row = element(list, 'div', 'row')
        element(row, 'span', '', name).style.overflowWrap = 'anywhere'
        const remove = element(row, 'button', 'btn-pill', t('移除', 'Remove'))
        remove.setAttribute('aria-label', remove.textContent + ' ' + name)
        remove.onclick = () => {
          setDisplay({ exceptions: display().exceptions.filter(item => item !== name) })
          render()
        }
      }
    }
    const picker = element(rules, 'input', '')
    picker.type = 'file'
    picker.hidden = true
    picker.accept = '.exe'
    picker.multiple = true
    picker.onchange = () => {
      const exceptions = [...display().exceptions]
      for (const { name } of Array.from(picker.files ?? [])) {
        if (/\.exe$/i.test(name) && !exceptions.some(item => item.toLowerCase() === name.toLowerCase()))
          exceptions.push(name)
      }
      picker.value = ''
      setDisplay({ exceptions })
      render()
    }
    element(rules, 'button', 'btn-pill', t('添加应用…', 'Add apps…')).onclick = () => picker.click()
    render()
  }
  const reset = element(
    parent,
    'button',
    'btn-pill display-group',
    t('恢复显示并归位', 'Reset display & position'),
  )
  reset.onclick = () => {
    setDisplay({ ...displayDefaults, exceptions: display().exceptions })
    void invoke('position')
    resetView()
  }
}
