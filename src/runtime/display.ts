import { Channel, invoke, isTauri } from '@tauri-apps/api/core'
import { display, displayKey, setDisplay } from '../storage/display'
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
  let options = display()
  let proximity = 0,
    moved = 0
  let disposed = false,
    checking = false
  let lastSize = 0
  let chain = Promise.resolve()
  function alpha(distance: number) {
    const fade = options.mode === 'work' && options.fade
    canvas.style.opacity = String(
      (options.opacity / 100) * (fade ? 0.2 + 0.8 * Math.min(1, distance / 90) : 1),
    )
  }
  async function checkDistance() {
    if (checking) return
    checking = true
    try {
      const distance = await invoke<number>('cursor_distance')
      if (!disposed) alpha(distance)
    } catch {
      // 某些桌面环境无法读到光标，不影响穿透和固定透明度。
      clearInterval(proximity)
      alpha(100)
    } finally {
      checking = false
    }
  }
  function settle(restore = false) {
    const saved = localStorage.getItem('app.location')?.split(',').map(Number)
    const xy = restore && saved?.length === 2 && saved.every(Number.isInteger) ? saved : null
    const snap = options.snap
    chain = chain
      .then(async () => {
        if (disposed) return
        const point = await invoke<number[]>('settle', { xy, snap })
        if (point) localStorage.setItem('app.location', point.join(','))
      })
      .catch(console.error)
  }
  function sync() {
    options = display()
    const { mode, top, size } = options
    clearInterval(proximity)
    alpha(100)
    if (mode === 'work' && options.fade) proximity = window.setInterval(checkDistance, 85)
    pause(mode === 'hidden')
    const resize = size !== lastSize
    const initial = !lastSize
    lastSize = size
    chain = chain
      .then(async () => {
        if (disposed) return
        await invoke('configure_display', { mode, top, size: resize ? size : null })
      })
      .catch(console.error)
    if (resize || mode !== 'hidden') settle(initial)
  }
  function changed(e: StorageEvent) {
    if (!e.key || e.key === displayKey) sync()
    if (e.key === 'app.hideKey' && !e.newValue) void invoke('set_hide_key', { key: '' })
  }
  let restoreMode: 'interactive' | 'work' = 'interactive'
  const events = new Channel<string>()
  events.onmessage = (command) => {
    if (disposed) return
    if (command === 'moved') {
      clearTimeout(moved)
      moved = window.setTimeout(settle, 280)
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
      if (options.mode !== 'hidden') restoreMode = options.mode
      setDisplay({ mode: options.mode === 'hidden' ? restoreMode : 'hidden' })
      sync()
    } else if (command === 'interactive' || command === 'work') {
      setDisplay({ mode: command })
      sync()
    }
  }
  window.addEventListener('storage', changed)
  void invoke('connect_display', { events })
  const key = localStorage.getItem('app.hideKey')
  if (key) void invoke('set_hide_key', { key }).catch(() => localStorage.removeItem('app.hideKey'))
  sync()
  return () => {
    disposed = true
    window.removeEventListener('storage', changed)
    clearInterval(proximity)
    clearTimeout(moved)
  }
}
