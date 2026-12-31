import { capIndex } from './keys'
import { appliedModeKey, keycapMode, readControls, controlsKey, type Controls } from '../../storage/controls'
import { Channel, invoke } from '@tauri-apps/api/core'
import type { MascotInputEvent } from '../../shared/types'

type Command = 'enable' | 'resume' | 'disable' | 'revoke'
type Message = (MascotInputEvent & { gameKey?: string }) | { permission: 'granted' | 'denied' | 'stopped' }

function devices(options: Controls) {
  const { keyboard, mouse } = options
  return {
    keyboard, mouse,
    scroll: mouse && options.scroll,
    movement: mouse && options.movement,
    game: keyboard && options.game,
    letters: keyboard && options.game && options.letters,
  }
}

// 只有桌宠窗口管理进程。inputStatus 用于窗口间通知，不能用正在停止的状态推断用户意图。
export function monitor(input: (event: MascotInputEvent) => void, releaseInput: () => void) {
  let generation = 0
  let connected = false
  let wanted = false
  let paused = false
  let requestAccess = false
  let options = devices(readControls())
  let queue = Promise.resolve()

  function disconnect() {
    generation++
    if (!connected) return
    connected = false
    releaseInput()
  }

  function sync(revoked = false) {
    disconnect()
    const version = generation
    const config = options
    const enabled = wanted && !paused && (config.keyboard || config.mouse)
    localStorage.setItem(appliedModeKey, 'pending')
    localStorage.setItem('inputStatus', enabled ? 'pending' : 'stopping')
    if (!wanted) localStorage.setItem('input', '0')

    function finish(status: 'enabled' | 'disabled' | 'denied' | 'failed' | 'inactive' | 'paused') {
      if (version !== generation) return
      if (status === 'enabled') connected = true
      else disconnect()
      wanted = connected || status === 'inactive' || status === 'paused'
      localStorage.setItem('input', wanted ? '1' : '0')
      localStorage.setItem(appliedModeKey, connected && config.keyboard ? keycapMode(config) : 'off')
      localStorage.setItem('inputStatus', status)
    }

    function receive(event: Message) {
      if (version !== generation) return
      if ('permission' in event) {
        if (event.permission === 'granted') return finish('enabled')
        return finish(event.permission === 'denied' ? 'denied' : 'failed')
      }
      if (!connected) return
      if (event.type === 'keyDown' || event.type === 'keyUp') {
        // storage 通知可能晚于 IPC。具体键名还需满足此刻的偏好，绝不信任通道传入的键位索引。
        const gameKey = event.gameKey
        delete event.gameKey
        delete event.capX
        if (config.game && gameKey) {
          const latest = readControls()
          if (latest.keyboard && latest.game &&
            (/^(Key[WASD]|Arrow(Left|Right|Up|Down)|Space|Escape)$/.test(gameKey) ||
              (config.letters && latest.letters && /^(Key[A-Z]|Digit[0-9])$/.test(gameKey))))
            event.capX = capIndex(gameKey)
        }
      }
      input(event)
    }

    // 失效请求不分配回调。串行调用让最后一次配置在旧进程停止后生效。
    queue = queue.then(async () => {
      if (version !== generation) return
      try {
        const events = enabled ? new Channel<Message>() : null
        if (events) events.onmessage = receive
        const request = enabled && requestAccess
        requestAccess = false
        await invoke('monitor', { ...config, enabled, request, events })
        if (!enabled) {
          if (wanted) finish(paused ? 'paused' : 'inactive')
          else finish(revoked ? 'denied' : 'disabled')
        }
      } catch {
        finish('failed')
      }
    })
  }

  function listen(command: Command) {
    wanted = command === 'enable' || command === 'resume'
    requestAccess = command === 'enable'
    sync(command === 'revoke')
  }

  function onChange(event: StorageEvent) {
    if (event.key === controlsKey || event.key === null) {
      const next = devices(readControls())
      const changed = (Object.keys(next) as (keyof typeof next)[]).some(key => next[key] !== options[key])
      options = next
      if (changed && wanted && !paused) sync()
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
  else {
    localStorage.setItem(appliedModeKey, 'off')
    localStorage.setItem('inputStatus', 'disabled')
  }
  return {
    dispose() {
      disconnect()
      window.removeEventListener('storage', onChange)
    },
    pause(value: boolean) {
      if (value === paused) return
      paused = value
      if (wanted) sync()
    },
  }
}
