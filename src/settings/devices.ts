import { actor } from '../characters/registry'
import { caps, capIndex } from '../engine/input/keys'
import { appliedModeKey, controlsKey, keycapMode, changeControls, readControls, type Controls, type ControlSwitch } from '../storage/controls'
import type { MascotInputEvent, MouseButton } from '../shared/types'
import { element, t, toggleRow } from './ui'

export interface Trial {
  start(): void
  input(event: MascotInputEvent): void
  stop(): void
}

function switches(parent: HTMLElement, controls: Controls, options: [ControlSwitch, string][], refresh: () => void) {
  const group = element(parent, 'div', 'group')
  for (const [id, name] of options)
    toggleRow(group, name, controls[id], (on) => {
      changeControls({ [id]: on })
      refresh()
    })
  return group
}

export function dailySettings(parent: HTMLElement, controls: Controls, refresh: () => void) {
  switches(parent, controls, [['moments', t('日常彩蛋', 'Daily moments')]], refresh)
  element(parent, 'p', 'hint', t('闲置自主动作开启时，每天挥爪一次，深夜会打哈欠，睡着后偶尔做梦。', 'With idle actions on, wave daily, yawn at night and sometimes dream.'))
}

export function feedbackSettings(parent: HTMLElement, controls: Controls, refresh: () => void) {
  element(parent, 'h2', '', t('电脑桌特效', 'Computer desk effects'))
  switches(
    parent,
    controls,
    [
      ['bubbles', t('浮动键帽', 'Floating keycaps')],
      ['ripple', t('键盘波纹', 'Keyboard ripples')],
      ['sparks', t('拍击火花', 'Tap sparks')],
      ['ring', t('鼠标点击光环', 'Click rings')],
      ['combo', t('连击增强', 'Combo boost')],
    ],
    refresh,
  )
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

export function trialTools(parent: HTMLElement, trial: Trial, equip?: () => void, samples?: readonly string[]) {
  const actions = element(parent, 'div', 'trial-tools')
  const label = samples ? t('键鼠试玩', 'Try it') : t('试试键鼠反馈', 'Try mouse & keys')
  let timer = 0
  if (samples) {
    const keys = element(actions, 'div', 'sample-keys')
    for (const code of samples) {
      const capX = capIndex(code)!
      const { zone, label } = caps[capX]
      const name = code === 'Escape' ? 'Esc' : code === 'Space' ? t('空格', 'Space') : label
      const key = element(keys, 'button', 'sample-key', name)
      key.ariaLabel = t('试按 ', 'Tap ') + name
      key.onclick = () => {
        if (!timer) trial.start()
        window.clearTimeout(timer)
        trial.input({ type: 'keyDown', capX, zone })
        trial.input({ type: 'keyUp', capX, zone })
        timer = window.setTimeout(end, 850)
      }
    }
  }
  const test = element(actions, 'button', 'btn-pill accent', label)
  if (equip) {
    const use = element(actions, 'button', 'btn-pill', t('换上电脑桌', 'Equip computer desk'))
    use.onclick = () => {
      equip()
      use.remove()
    }
  }
  const area = element(
    parent,
    'div',
    'trial-area',
    t('在这里按键、移动或点击鼠标，按 Esc 结束试玩。', 'Type, move or click here. Press Esc to finish.'),
  )
  area.tabIndex = 0
  area.hidden = true
  let mask = 0
  const end = () => {
    mask = 0
    if (area.hidden && !timer) return
    window.clearTimeout(timer)
    timer = 0
    area.hidden = true
    trial.stop()
    test.textContent = label
  }
  test.onmousedown = (e) => {
    if (!area.hidden) e.preventDefault()
  }
  test.onclick = () => {
    if (!area.hidden) return end()
    if (timer) end()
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
  function move(e: PointerEvent) {
    syncButtons(e)
    const box = area.getBoundingClientRect()
    trial.input({
      type: 'mouseMove',
      positioned: true,
      nx: ((e.clientX - box.x) * 2) / box.width - 1,
      ny: ((e.clientY - box.y) * 2) / box.height - 1,
    })
  }
  area.onpointerdown = (e) => {
    area.setPointerCapture(e.pointerId)
    move(e)
  }
  area.onpointerup = syncButtons
  area.onpointercancel = end
  area.onpointermove = move
  area.oncontextmenu = (e) => e.preventDefault()
  area.onwheel = (e) => {
    e.preventDefault()
    trial.input({ type: 'wheel', dy: -e.deltaY })
  }
  return () => {
    end()
    window.removeEventListener('blur', blur)
  }
}

export function devices(parent: HTMLElement, controls: Controls, refresh: () => void, trial: Trial, equip?: () => void) {
  const cleanup = trialTools(parent, trial, equip)
  const config = element(parent, 'section', '')
  element(config, 'h2', '', t('键盘', 'Keyboard'))
  const keyboard: [ControlSwitch, string][] = [['keyboard', t('键盘响应', 'Keyboard response')]]
  if (actor.computer) keyboard.push(['depress', t('键帽按压', 'Depress keys')])
  if (actor.computer?.shortcuts) keyboard.push(['typing', t('退格问号和复制彩蛋', 'Backspace and copy reactions')])
  const burst = actor.computer?.burst
  if (burst) keyboard.push(['burst', t(burst.name, burst.english)])
  switches(config, controls, keyboard, refresh)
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
    ['game', t('游戏模式', 'Gaming'), t('显示 WASD、方向键、空格和 Esc，其余按键显示为圆点。', 'Show WASD, arrows, Space and Esc. Other keys appear as dots.')],
    ['letters', t('打字模式', 'Typing'), t('显示字母、数字、方向键、空格和 Esc。输入密码或共享屏幕前，请切回隐私模式。', 'Show letters, digits, arrows, Space and Esc. Switch to Privacy before entering passwords or sharing your screen.')],
  ] as const
  function selectMode(mode = keycapMode(readControls())) {
    const active = !windows && mode === 'letters' ? 'game' : mode
    const applied = localStorage.getItem(appliedModeKey)
    const pending = !!applied && applied !== 'off' && applied !== mode
    tabs.setAttribute('aria-busy', String(pending))
    for (const button of tabs.querySelectorAll('button'))
      button.setAttribute('aria-pressed', String(!pending && button.value === active))
    hint.textContent = pending
      ? t('正在切换，请等待确认后再输入敏感信息。', 'Switching. Wait for confirmation before typing sensitive information.')
      : modes.find(([id]) => id === active)?.[2] ?? ''
  }
  function syncMode(event: StorageEvent) {
    if (event.key === appliedModeKey || event.key === controlsKey) selectMode()
  }
  window.addEventListener('storage', syncMode)
  for (const [id, label] of modes) {
    if (!windows && id === 'letters') continue
    const button = element(tabs, 'button', '', label)
    button.type = 'button'
    button.value = id
    button.onclick = () => {
      changeControls({ game: id !== 'dots', letters: id === 'letters' })
      selectMode()
      refresh()
    }
  }
  selectMode(keycapMode(controls))
  element(config, 'h2', '', t('鼠标', 'Mouse'))
  const mouseControls: [ControlSwitch, string][] = [
    ['mouse', t('鼠标响应', 'Mouse response')],
    ['movement', t('移动跟随', 'Follow movement')],
    ['scroll', t('滚轮反馈', 'Scroll response')],
  ]
  if (actor.computer) mouseControls.push(['right', t('鼠标放在右侧', 'Mouse on the right')])
  const mouse = switches(config, controls, mouseControls, refresh)
  if (actor.computer) slider(mouse, t('移动幅度', 'Travel'), 0, 100, controls.travel, (value) => {
    changeControls({ travel: value })
    refresh()
  })
  return () => {
    window.removeEventListener('storage', syncMode)
    cleanup()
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
