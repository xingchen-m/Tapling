export const controlDefaults = {
  keyboard: true,
  mouse: true,
  movement: true,
  scroll: true,
  depress: true,
  right: false,
  game: false,
  bubbles: true,
  ripple: true,
  ring: true,
  sparks: true,
  combo: true,
  travel: 75,
}
export type Controls = typeof controlDefaults
export type ControlSwitch = Exclude<keyof Controls, 'travel'>
export const controlsKey = 'app.controls'

export function readControls(): Controls {
  const value = { ...controlDefaults }
  try {
    const data = JSON.parse(localStorage.getItem(controlsKey) ?? '{}')
    for (const field of Object.keys(value) as (keyof Controls)[]) {
      if (field === 'travel') {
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
