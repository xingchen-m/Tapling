export const controlDefaults = {
  keyboard: true,
  mouse: true,
  movement: true,
  scroll: true,
  depress: true,
  right: false,
  game: false,
  letters: false,
  bubbles: true,
  ripple: true,
  ring: true,
  sparks: true,
  combo: true,
  travel: 100,
  capSize: 100,
  capSpeed: 100,
  capColor: 0,
  burst: true,
  moments: true,
  typing: true,
  hourly: false,
  countKeys: false,
}
export type Controls = typeof controlDefaults
export type ControlSwitch = { [K in keyof Controls]: Controls[K] extends boolean ? K : never }[keyof Controls]
export const controlsKey = 'app.controls'
// 主窗口确认已启用的键帽模式，和设置窗口写入的期望模式分开。
export const appliedModeKey = 'app.appliedKeycapMode'
export function keycapMode(controls: Pick<Controls, 'game' | 'letters'>) {
  return !controls.game ? 'dots' : controls.letters ? 'letters' : 'game'
}

export function readControls(raw?: string | null): Controls {
  const value = { ...controlDefaults }
  try {
    if (raw === undefined) raw = localStorage.getItem(controlsKey)
    const data = JSON.parse(raw ?? '{}')
    // 旧版本的日常彩蛋还包含问号与复印机，拆分时尊重原来的关闭选择。
    if (data.moments === false && typeof data.typing !== 'boolean') value.typing = false
    for (const field of Object.keys(value) as (keyof Controls)[]) {
      if (field === 'capSize' || field === 'capSpeed' || field === 'capColor') {
        const [min, max] = field === 'capColor' ? [0, 3] : [75, 150]
        if (Number.isInteger(data[field])) value[field] = Math.min(max, Math.max(min, data[field]))
      } else if (field === 'travel') {
        if (Number.isFinite(data.travel)) value.travel = Math.min(100, Math.max(0, data.travel))
      } else if (typeof data[field] === 'boolean') value[field] = data[field]
    }
  } catch {
    /* 损坏的配置仍使用隐私模式 */
  }
  return value
}
export function changeControls(patch: Partial<Controls>) {
  localStorage.setItem(controlsKey, JSON.stringify({ ...readControls(), ...patch }))
}

// 托盘只改键帽模式。其余设备开关、特效等仍需刷新相应控件。
export function onlyKeycapModeChanged(event: StorageEvent) {
  const before = readControls(event.oldValue)
  const after = readControls(event.newValue)
  return (Object.keys(after) as (keyof Controls)[]).every(key =>
    key === 'game' || key === 'letters' || before[key] === after[key])
}
