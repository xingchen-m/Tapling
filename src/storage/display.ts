export const displayKey = 'app.display'
export const displayDefaults = {
  size: 100,
  opacity: 100,
  top: true,
  snap: true,
  flip: false,
  fade: true,
  mode: 'interactive' as 'interactive' | 'work' | 'hidden',
}
export type Display = typeof displayDefaults
export function display(): Display {
  const result = { ...displayDefaults }
  try {
    const data = JSON.parse(localStorage.getItem(displayKey) ?? '{}')
    if (data.mode === 'work' || data.mode === 'hidden') result.mode = data.mode
    if (Number.isFinite(data.size)) result.size = Math.max(50, Math.min(200, Math.round(data.size)))
    if (Number.isFinite(data.opacity)) result.opacity = Math.max(20, Math.min(100, data.opacity))
    for (const key of ['top', 'snap', 'flip', 'fade'] as const)
      if (typeof data[key] === 'boolean') result[key] = data[key]
  } catch {
    /* 保留可交互的默认状态 */
  }
  return result
}

export function setDisplay(patch: Partial<Display>) {
  localStorage.setItem(displayKey, JSON.stringify({ ...display(), ...patch }))
}
