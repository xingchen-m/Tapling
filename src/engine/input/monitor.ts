import { capIndex } from './keys'
import { readControls, controlsKey } from '../../storage/controls'
import { Channel, invoke } from '@tauri-apps/api/core'
import type { MascotInputEvent } from '../../shared/types'

type Command = 'pause' | 'enable' | 'resume' | 'disable' | 'revoke'
type Result = 'enabled' | 'disabled' | 'denied' | 'failed'
type Message = (MascotInputEvent & { gameKey?: string }) | { permission: 'granted' | 'denied' | 'stopped' }

// 只在桌宠窗口启动辅助进程。设置窗口可以随时关闭，只有明确开启才允许弹出系统授权。
export function monitor(input: (event: MascotInputEvent) => void) {
  let generation = 0
  let paused = false
  let options = readControls()
  let queue = Promise.resolve()
  function release() {
    input({ type: 'keyUp' })
    input({ type: 'mod', active: false })
    for (const button of ['left', 'right', 'middle'] as const) input({ type: 'mouseUp', button })
  }
  function listen(command: Command) {
    if (paused && (command === 'enable' || command === 'resume')) {
      localStorage.setItem('inputStatus', 'paused')
      return
    }
    const version = ++generation
    const suspended = (command === 'enable' || command === 'resume') && !options.keyboard && !options.mouse
    const enabled = !suspended && (command === 'enable' || command === 'resume')
    localStorage.setItem('inputStatus', enabled ? 'pending' : 'stopping')
    if (!enabled && !suspended && command !== 'pause') localStorage.setItem('input', '0')
    function finish(status: Result) {
      if (version !== generation) return
      if (status !== 'enabled') {
        generation++
        release()
      }
      localStorage.setItem('input', status === 'enabled' ? '1' : '0')
      localStorage.setItem('inputStatus', status)
    }
    let connected = false
    const events = new Channel<Message>()
    events.onmessage = (event) => {
      if (version !== generation || !enabled) return
      if ('permission' in event) {
        switch (event.permission) {
          case 'granted':
            connected = true
            return finish('enabled')
          case 'denied':
            return finish('denied')
          default:
            return finish('failed')
        }
      }
      if (!connected) return
      if (event.type === 'keyDown' || event.type === 'keyUp') {
        // 试玩的键位索引不能从全局通道透传。按显示模式校验键名。
        const gameKey = event.gameKey
        delete event.gameKey
        delete event.capX
        if (
          options.keyboard &&
          options.game &&
          gameKey &&
          (/^(Key[WASD]|Arrow(Left|Right|Up|Down)|Space)$/.test(gameKey) ||
            (options.letters && /^(Key[A-Z]|Digit[0-9])$/.test(gameKey)))
        )
          event.capX = capIndex(gameKey)
      }
      input(event)
    }
    // 原生调用只等待进程启动，不等待用户授权。串行执行避免旧的启动覆盖新的关闭。
    queue = queue.then(async () => {
      if (version !== generation) return
      try {
        await invoke('monitor', {
          enabled,
          request: command === 'enable',
          events,
          keyboard: options.keyboard,
          mouse: options.mouse,
          scroll: options.mouse && options.scroll,
          letters: options.letters && options.game && options.keyboard,
          game: options.game && options.keyboard,
          movement: options.mouse && options.movement,
        })
        if (suspended) {
          if (version === generation) {
            localStorage.setItem('input', '1')
            localStorage.setItem('inputStatus', 'inactive')
          }
          return
        }
        if (command === 'pause') {
          if (version === generation) localStorage.setItem('inputStatus', 'paused')
          return
        }
        if (!enabled) finish(command === 'revoke' ? 'denied' : 'disabled')
      } catch {
        finish('failed')
      }
    })
  }

  function onChange(event: StorageEvent) {
    if (event.key === controlsKey || event.key === null) {
      const previous = options
      options = readControls()
      if (
        options.keyboard !== previous.keyboard ||
        options.mouse !== previous.mouse ||
        (options.mouse && options.scroll) !== (previous.mouse && previous.scroll) ||
        options.letters !== previous.letters ||
        (options.game && options.keyboard) !== (previous.game && previous.keyboard) ||
        (options.mouse && options.movement) !== (previous.mouse && previous.movement)
      ) {
        if (['enabled', 'inactive', 'pending'].includes(localStorage.getItem('inputStatus') ?? '')) {
          release()
          listen('resume')
        }
      }
    }
    if (event.key !== 'inputStatus') return
    const command = event.newValue
    if (command === 'enable' || command === 'resume' || command === 'disable' || command === 'revoke')
      listen(command)
  }
  window.addEventListener('storage', onChange)
  const previous = localStorage.getItem('inputStatus')
  if (previous === 'disable' || previous === 'stopping' || previous === 'pending' || previous === 'revoke')
    listen('disable')
  else if (localStorage.getItem('input') === '1') listen('resume')
  else localStorage.setItem('inputStatus', 'disabled')
  return {
    dispose() {
      generation++
      window.removeEventListener('storage', onChange)
    },
    pause(value: boolean) {
      if (value === paused) return
      paused = value
      if (value && ['enabled', 'pending'].includes(localStorage.getItem('inputStatus') ?? '')) listen('pause')
      else if (!value && localStorage.getItem('input') === '1') listen('resume')
      else if (!value && localStorage.getItem('inputStatus') === 'paused')
        localStorage.setItem('inputStatus', 'disabled')
    },
  }
}
