import { Channel, invoke } from '@tauri-apps/api/core'
import type { MascotInputEvent } from '../../shared/types'
// 全局输入仅由桌宠窗口持有。设置窗口即使在权限请求期间关闭，也不会中断已建立的监听。
export function monitor(input: (event: MascotInputEvent) => void) {
  let generation = 0
  function listen(enabled: boolean, request: boolean) {
    const version = ++generation
    localStorage.setItem('inputStatus', 'pending')
    function releaseInput() {
      input({ type: 'keyUp' })
      input({ type: 'mod', active: false })
      for (const button of ['left', 'right', 'middle'] as const) input({ type: 'mouseUp', button })
    }
    const finish = (status: 'enabled' | 'disabled' | 'failed') => {
      if (version !== generation) return
      if (status !== 'enabled') {
        generation++
        releaseInput()
      }
      localStorage.setItem('input', status === 'enabled' ? '1' : '0')
      localStorage.setItem('inputStatus', status)
    }
    const events = new Channel<MascotInputEvent | { permission: string }>()
    events.onmessage = (event) => {
      if (version !== generation) return
      if ('permission' in event) {
        finish(event.permission === 'granted' ? 'enabled' : 'failed')
      } else input(event)
    }
    void invoke('monitor', { enabled, request, events })
      .then(() => {
        if (!enabled) finish('disabled')
      })
      .catch(() => finish('failed'))
  }
  function onChange(event: StorageEvent) {
    if (event.key === 'inputStatus' && (event.newValue === 'enable' || event.newValue === 'disable')) {
      listen(event.newValue === 'enable', true)
    }
  }
  window.addEventListener('storage', onChange)
  if (localStorage.getItem('input') === '1') listen(true, false)
  else localStorage.setItem('inputStatus', 'disabled')
  return () => {
    generation++
    window.removeEventListener('storage', onChange)
  }
}
