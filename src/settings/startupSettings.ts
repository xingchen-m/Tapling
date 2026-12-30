import { invoke } from '@tauri-apps/api/core'
import { element, t } from './ui'

type Status = 'disabled' | 'enabled' | 'approval' | 'development'

// 以系统状态为准。只绑定一次焦点事件，页面重新渲染时复用原有控件。
export function startupSettings() {
  const group = document.createElement('div')
  group.className = 'group'
  const row = element(group, 'label', 'row')
  const text = element(row, 'div', '')
  const title = t('开机自启', 'Open at login')
  element(text, 'strong', '', title)
  const hint = element(text, 'p', 'hint')
  hint.setAttribute('role', 'status')
  const check = element(row, 'input', 'switch')
  check.type = 'checkbox'
  check.ariaLabel = title
  check.setAttribute('role', 'switch')
  const open = element(group, 'button', '', t('打开系统设置', 'Open Settings'))
  open.hidden = true
  open.onclick = () => {
    void invoke('open_system_settings', { page: 'login' }).catch(() => {
      hint.textContent = t('请手动打开系统设置，查看启动项。', 'Open your system’s startup settings manually.')
    })
  }
  const retry = element(group, 'button', '', t('重试', 'Retry'))
  retry.hidden = true
  retry.onclick = () => void refresh()
  let busy = false
  let registered = false

  async function refresh(enabled?: boolean) {
    if (busy) return
    busy = true
    check.disabled = true
    retry.hidden = true
    try {
      const state = await invoke<Status>('startup', { enabled: enabled ?? null })
      registered = state === 'enabled' || state === 'approval'
      open.hidden = state !== 'approval' && !(state === 'enabled' && navigator.userAgent.includes('Windows'))
      check.disabled = state === 'development'
      hint.className = 'hint'
      switch (state) {
        case 'development':
          hint.textContent = t('请在安装版中开启，开发版不会修改登录项。', 'Available in the installed release only.')
          break
        case 'approval':
          hint.textContent = t('还需在系统「登录项」中允许 Tapling。', 'Allow Tapling in System Settings → Login Items.')
          break
        case 'enabled':
          hint.textContent = t('已添加登录项，下次登录时自动显示桌宠。', 'Registered to start the next time you sign in.')
          break
        case 'disabled':
          hint.textContent = t('登录电脑时自动显示桌宠。', 'Show your pet when you sign in.')
      }
    } catch {
      hint.className = 'error'
      hint.textContent = t('无法访问登录项，请确认 Tapling 已安装后重试。', 'Cannot access login items. Check the installation and retry.')
      retry.hidden = false
    } finally {
      check.checked = registered
      busy = false
    }
  }
  check.onchange = () => void refresh(check.checked)
  window.addEventListener('focus', () => {
    if (group.isConnected) void refresh()
  })
  return (parent: HTMLElement) => {
    parent.append(group)
    void refresh()
  }
}
