import { caps, capIndex } from '../engine/input/keys'
import { changeControls, readControls, type ControlSwitch } from '../storage/controls'
import type { MascotInputEvent, MouseButton } from '../shared/types'
import { element, t } from './ui'

export interface Trial {
  start(): void
  input(event: MascotInputEvent): void
  stop(): void
}

export function toggleRow(
  parent: HTMLElement,
  label: string,
  checked: boolean,
  change: (on: boolean) => void,
) {
  const row = element(parent, 'label', 'row')
  element(row, 'strong', '', label)
  const check = element(row, 'input', 'switch')
  check.type = 'checkbox'
  check.checked = checked
  check.ariaLabel = label
  check.setAttribute('role', 'switch')
  check.onchange = () => change(check.checked)
  return check
}
function switches(parent: HTMLElement, options: [ControlSwitch, string][], refresh: () => void) {
  const group = element(parent, 'div', 'group')
  const controls = readControls()
  for (const [id, name] of options)
    toggleRow(group, name, controls[id], (on) => {
      changeControls({ [id]: on })
      refresh()
    })
  return group
}

export function dailySettings(parent: HTMLElement, refresh: () => void) {
  switches(parent, [['moments', t('日常彩蛋', 'Daily moments')]], refresh)
  element(parent, 'p', 'hint', t('闲置自主动作开启时，每天挥爪一次，深夜会打哈欠，睡着后偶尔做梦。', 'With idle actions on, wave daily, yawn at night and sometimes dream.'))
}

export function feedbackSettings(parent: HTMLElement, refresh: () => void) {
  element(parent, 'h2', '', t('电脑桌特效', 'Computer desk effects'))
  switches(
    parent,
    [
      ['bubbles', t('浮动键帽', 'Floating keycaps')],
      ['ripple', t('键盘波纹', 'Keyboard ripples')],
      ['sparks', t('拍击火花', 'Tap sparks')],
      ['ring', t('鼠标点击光环', 'Click rings')],
      ['combo', t('连击增强', 'Combo boost')],
    ],
    refresh,
  )
  const controls = readControls()
  element(parent, 'h2', '', t('浮动键帽样式', 'Floating keycaps'))
  const colors = element(parent, 'div', 'segmented')
  for (const [i, label] of [t('随主题', 'Auto'), t('樱粉', 'Rose'), t('薄荷', 'Mint'), t('琥珀', 'Amber')].entries()) {
    const button = element(colors, 'button', '', label)
    button.setAttribute('aria-pressed', String(i === controls.capColor))
    button.onclick = () => {
      changeControls({ capColor: i })
      for (const other of colors.children) other.setAttribute('aria-pressed', String(other === button))
      refresh()
    }
  }
  const box = element(parent, 'div', 'group')
  for (const field of ['capSize', 'capSpeed'] as const) {
    slider(box, field === 'capSize' ? t('字号', 'Size') : t('飘动速度', 'Speed'), 75, 150, controls[field], value => {
      changeControls({ [field]: value })
      refresh()
    })
  }
}

export function devices(parent: HTMLElement, refresh: () => void, trial: Trial, equip: () => void) {
  const actions = element(parent, 'div', 'trial-tools')
  const test = element(actions, 'button', 'btn-pill accent', t('试试键鼠反馈', 'Try mouse & keys'))
  const use = element(actions, 'button', 'btn-pill', t('换上电脑桌', 'Equip computer desk'))
  use.onclick = equip
  const area = element(
    parent,
    'div',
    'trial-area',
    t(
      '移动、点击或滚动鼠标，试按 A、D 或空格。仅此区域显示键名，按 Esc 结束。',
      'Move, click, scroll or press A, D or Space. Key names stay here. Esc to finish.',
    ),
  )
  area.tabIndex = 0
  area.hidden = true
  let mask = 0
  const end = () => {
    mask = 0
    if (area.hidden) return
    area.hidden = true
    trial.stop()
    test.textContent = t('试试键鼠反馈', 'Try mouse & keys')
  }
  test.onmousedown = (e) => {
    if (!area.hidden) e.preventDefault()
  }
  test.onclick = () => {
    if (!area.hidden) return end()
    area.hidden = false
    area.focus()
    trial.start()
    test.textContent = t('结束试玩', 'Finish')
  }
  area.onblur = end
  // 失焦或切换页面时释放试玩按键，避免保留键名。
  const blur = () => end()
  window.addEventListener('blur', blur)
  function key(e: KeyboardEvent) {
    if (area.hidden || e.key === 'Tab') return
    e.stopPropagation()
    if (e.key === 'Escape') {
      end()
      test.focus()
      return
    }
    const index = capIndex(e.code)
    if (index === undefined || (e.type === 'keydown' && (e.isComposing || e.metaKey || e.ctrlKey))) return
    e.preventDefault()
    const zone = caps[index].zone
    trial.input(
      e.type === 'keydown'
        ? { type: 'keyDown', zone, capX: index, repeat: e.repeat }
        : { type: 'keyUp', zone, capX: index },
    )
  }
  area.onkeydown = area.onkeyup = key
  // 同时按住多键时，第二个按键的变化通过 pointermove 到达。
  const buttons: MouseButton[] = ['left', 'right', 'middle']
  function syncButtons(e: PointerEvent) {
    if (mask === e.buttons) return
    for (let i = 0; i < buttons.length; i++) {
      const bit = 1 << i
      if ((mask ^ e.buttons) & bit)
        trial.input({ type: e.buttons & bit ? 'mouseDown' : 'mouseUp', button: buttons[i] })
    }
    mask = e.buttons
  }
  area.onpointerdown = (e) => {
    area.setPointerCapture(e.pointerId)
    syncButtons(e)
  }
  area.onpointerup = syncButtons
  area.onpointercancel = end
  area.onpointermove = (e) => {
    syncButtons(e)
    const box = area.getBoundingClientRect()
    trial.input({
      type: 'mouseMove',
      nx: ((e.clientX - box.x) * 2) / box.width - 1,
      ny: ((e.clientY - box.y) * 2) / box.height - 1,
    })
  }
  area.onwheel = (e) => {
    e.preventDefault()
    trial.input({ type: 'wheel', dy: -e.deltaY })
  }
  const config = element(parent, 'section', '')
  const controls = readControls()
  element(config, 'h2', '', t('键盘', 'Keyboard'))
  switches(
    config,
    [
      ['keyboard', t('键盘响应', 'Keyboard response')],
      ['depress', t('键帽按压', 'Depress keys')],
      ['typing', t('退格问号和复制彩蛋', 'Backspace and copy reactions')],
      ['burst', t('速打火苗和停手擦汗', 'Typing flame and cooldown wipe')],
    ],
    refresh,
  )
  const title = t('键帽显示模式', 'Keycap mode')
  element(config, 'h2', '', title)
  const tabs = element(config, 'div', 'segmented')
  tabs.setAttribute('role', 'group')
  tabs.setAttribute('aria-label', title)
  const hint = element(config, 'p', 'hint')
  hint.setAttribute('aria-live', 'polite')
  const windows = navigator.userAgent.includes('Windows')
  const modes = [
    ['dots', t('隐私模式', 'Privacy'), t('仅显示圆点，隐藏具体按键。', 'Show dots instead of key names.')],
    ['game', t('游戏模式', 'Gaming'), t('显示 WASD、方向键和空格，其余按键显示为圆点。', 'Show WASD, arrows and Space. Other keys appear as dots.')],
    ['letters', t('打字模式', 'Typing'), t('显示字母、数字、方向键和空格。输入密码或共享屏幕前，请切回隐私模式。', 'Show letters, digits, arrows and Space. Switch to Privacy before entering passwords or sharing your screen.')],
  ] as const
  function selectMode(active: string) {
    for (const button of tabs.querySelectorAll('button'))
      button.setAttribute('aria-pressed', String(button.value === active))
    hint.textContent = modes.find(([id]) => id === active)?.[2] ?? ''
  }
  for (const [id, label] of modes) {
    if (!windows && id === 'letters') continue
    const button = element(tabs, 'button', '', label)
    button.type = 'button'
    button.value = id
    button.onclick = () => {
      changeControls({ game: id !== 'dots', letters: id === 'letters' })
      selectMode(id)
      refresh()
    }
  }
  selectMode(windows && controls.letters ? 'letters' : controls.game ? 'game' : 'dots')
  element(config, 'h2', '', t('鼠标', 'Mouse'))
  const mouse = switches(
    config,
    [
      ['mouse', t('鼠标响应', 'Mouse response')],
      ['movement', t('移动跟随', 'Follow movement')],
      ['scroll', t('滚轮反馈', 'Scroll response')],
      ['right', t('鼠标放在右侧', 'Mouse on the right')],
    ],
    refresh,
  )
  slider(mouse, t('移动幅度', 'Travel'), 0, 100, controls.travel, (value) => {
    changeControls({ travel: value })
    refresh()
  })
  return () => {
    end()
    window.removeEventListener('blur', blur)
  }
}

export function slider(
  parent: HTMLElement,
  name: string,
  min: number,
  max: number,
  value: number,
  change: (v: number) => void,
) {
  const row = element(parent, 'label', 'row')
  element(row, 'strong', '', name)
  const bar = element(row, 'input', 'range')
  bar.ariaLabel = name
  bar.type = 'range'
  bar.min = String(min)
  bar.max = String(max)
  bar.value = String(value)
  const result = element(row, 'output', '', value + '%')
  bar.oninput = () => {
    result.textContent = bar.value + '%'
  }
  bar.onchange = () => change(bar.valueAsNumber)
}
