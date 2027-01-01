import { Channel, invoke, isTauri } from '@tauri-apps/api/core'
import { display, displayKey, setDisplay, type Display } from '../storage/display'
import { changeControls, controlsKey } from '../storage/controls'
import { getFavorites, getCustomPresets, wear, loadout, recordRecent } from '../storage/preferences'
import { randomLook } from '../storage/wardrobe'
import { matches } from '../shared/look'
import { actor } from '../characters/registry'

export function mountDisplay(
  canvas: HTMLCanvasElement,
  pause: (paused: boolean) => void,
  refresh: () => void,
) {
  if (!isTauri()) return
  let options: Display
  let proximity = 0,
    moved = 0
  let disposed = false,
    checking = false
  let applied: Display | undefined
  let distance = 100
  let chain = Promise.resolve()
  function alpha() {
    const fade = options.mode === 'work' && options.fade
    canvas.style.opacity = String(
      (options.opacity / 100) * (fade ? 0.2 + 0.8 * Math.min(1, distance / 90) : 1),
    )
  }
  async function checkDistance() {
    if (checking) return
    checking = true
    const timer = proximity
    try {
      const value = await invoke<number>('cursor_distance')
      if (disposed || timer !== proximity) return
      distance = value
      alpha()
    } catch {
      // 某些桌面环境无法读到光标，不影响穿透和固定透明度。
      if (disposed || timer !== proximity) return
      clearInterval(proximity)
      proximity = 0
      distance = 100
      alpha()
    } finally {
      checking = false
    }
  }
  async function settle(snap: boolean, restore = false, reset = false) {
    if (disposed) return
    const saved = restore ? localStorage.getItem('app.location')?.split(',').map(Number) : undefined
    const xy = saved?.length === 2 && saved.every(Number.isInteger) ? saved : null
    const point = await invoke<number[]>('settle', { xy, snap, reset })
    if (point && !disposed) localStorage.setItem('app.location', point.join(','))
  }
  function sync(reset = false) {
    const previous = options
    const next = display()
    options = next
    const fade = next.mode === 'work' && next.fade
    if (fade !== (previous?.mode === 'work' && previous.fade)) {
      clearInterval(proximity)
      distance = 100
      proximity = fade ? window.setInterval(checkDistance, 85) : 0
    }
    if (!previous || previous.opacity !== next.opacity || previous.mode !== next.mode || previous.fade !== next.fade)
      alpha()
    if (!previous || (previous.mode === 'hidden') !== (next.mode === 'hidden'))
      pause(next.mode === 'hidden')

    // 在队列里和上一次成功应用的配置比较，保证连续缩放、归位及失败重试的顺序。
    chain = chain
      .then(async () => {
        if (disposed) return
        const size = applied?.size === next.size ? null : next.size
        const mode = applied?.mode === next.mode ? null : next.mode
        const top = applied?.top === next.top ? null : next.top
        const changedRules = JSON.stringify(applied?.exceptions) !== JSON.stringify(next.exceptions)
        if (size !== null || mode !== null || top !== null || changedRules)
          await invoke('configure_display', { mode, top, size, ...(changedRules ? { exceptions: next.exceptions } : {}) })
        const show = applied?.mode === 'hidden' && next.mode !== 'hidden'
        if (reset || size !== null || applied?.snap !== next.snap || show)
          await settle(next.snap, !applied && !reset, reset)
        applied = next
      })
      .catch(error => {
        // 一次配置可能只完成了缩放，下一次要完整同步，不能信任旧尺寸。
        applied = undefined
        console.error(error)
      })
  }
  function changed(e: StorageEvent) {
    if (!e.key || e.key === displayKey) sync()
  }
  const events = new Channel<string>()
  events.onmessage = (command) => {
    if (disposed) return
    if (command === 'moved') {
      clearTimeout(moved)
      moved = window.setTimeout(() => {
        chain = chain.then(() => settle(options.snap)).catch(console.error)
      }, 280)
    } else if (['dots', 'game', 'letters'].includes(command)) {
      changeControls({ game: command !== 'dots', letters: command === 'letters' })
      window.dispatchEvent(new StorageEvent('storage', { key: controlsKey }))
    } else if (command === 'favorite') {
      const custom = getCustomPresets()
      const all = [...custom, ...actor.presets]
      const list = getFavorites(custom).flatMap(id => all.filter(item => item.id === id))
      if (!list.length) return void invoke('settings')
      const current = loadout()
      wear(list[(list.findIndex(item => matches(item.look, current)) + 1) % list.length].look)
      refresh()
    } else if (command === 'random') {
      const look = randomLook(loadout())
      wear(look)
      const item = actor.presets.find((item) => matches(item.look, look))
      if (item) recordRecent(item.id)
      refresh()
    } else if (command === 'pause') {
      const current = display()
      setDisplay({ mode: current.mode === 'hidden' ? current.restoreMode : 'hidden' })
      sync()
    } else if (command === 'reset') {
      clearTimeout(moved)
      setDisplay({ mode: 'interactive' })
      sync(true)
    } else if (command === 'interactive' || command === 'work') {
      setDisplay({ mode: command })
      sync()
    }
  }
  window.addEventListener('storage', changed)
  void invoke('connect_display', { events })
  const key = localStorage.getItem('app.hideKey')
  if (key) void invoke('set_hide_key', { key }).catch(() => {
    if (localStorage.getItem('app.hideKey') === key) localStorage.removeItem('app.hideKey')
  })
  sync()
  return () => {
    disposed = true
    window.removeEventListener('storage', changed)
    clearInterval(proximity)
    clearTimeout(moved)
  }
}
