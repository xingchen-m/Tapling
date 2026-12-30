import { Channel, invoke } from '@tauri-apps/api/core'
import type { MascotInputEvent } from '../../shared/types'

type Command = 'enable' | 'resume' | 'disable' | 'revoke'
type Result = 'enabled' | 'disabled' | 'denied' | 'failed'
type Message = MascotInputEvent | { permission: 'granted' | 'denied' | 'stopped' }

// 只在桌宠窗口启动辅助进程。设置窗口可以随时关闭，只有明确开启才允许弹出系统授权。
export function monitor(input: (event: MascotInputEvent) => void) {
  let generation = 0
  let queue = Promise.resolve()
  function listen(command: Command) {
    const version = ++generation
    const enabled = command === 'enable' || command === 'resume'
    localStorage.setItem('inputStatus', enabled ? 'pending' : 'stopping')
    if (!enabled) localStorage.setItem('input', '0')
    function finish(status: Result) {
      if (version !== generation) return
      if (status !== 'enabled') {
        generation++
        input({ type: 'keyUp' })
        input({ type: 'mod', active: false })
        for (const button of ['left', 'right', 'middle'] as const) input({ type: 'mouseUp', button })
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
      if (connected) input(event)
    }
    // 原生调用只等待进程启动，不等待用户授权。串行执行避免旧的启动覆盖新的关闭。
    queue = queue.then(async () => {
      if (version !== generation) return
      try {
        await invoke('monitor', { enabled, request: command === 'enable', events })
        if (!enabled) finish(command === 'revoke' ? 'denied' : 'disabled')
      } catch {
        finish('failed')
      }
    })
  }

  function onChange(event: StorageEvent) {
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
  return () => {
    generation++
    window.removeEventListener('storage', onChange)
  }
}
