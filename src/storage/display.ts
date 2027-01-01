export const displayKey = 'app.display'
export const displayDefaults = {
  size: 100,
  opacity: 100,
  top: true,
  exceptions: [] as string[],
  snap: true,
  flip: false,
  fade: true,
  restoreMode: 'interactive' as 'interactive' | 'work',
  mode: 'interactive' as 'interactive' | 'work' | 'hidden',
}
export type Display = typeof displayDefaults
export function display(): Display {
  const result = { ...displayDefaults }
  try {
    const data = JSON.parse(localStorage.getItem(displayKey) ?? '{}')
    if (Array.isArray(data.exceptions)) {
      result.exceptions = data.exceptions.filter((name: unknown) =>
        typeof name === 'string' && /^[^\\/]+\.exe$/i.test(name))
    }
    if (data.mode === 'work' || data.mode === 'hidden') result.mode = data.mode
    if (result.mode === 'work' || (result.mode === 'hidden' && data.restoreMode === 'work'))
      result.restoreMode = 'work'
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
  const next = { ...display(), ...patch }
  if (next.mode !== 'hidden') next.restoreMode = next.mode
  localStorage.setItem(displayKey, JSON.stringify(next))
}
