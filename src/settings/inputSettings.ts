import { invoke } from '@tauri-apps/api/core'
import { element, t } from './ui'

export function inputSettings(input: HTMLElement) {
  const label = element(input, 'label', 'row')
  const text = element(label, 'div', '')
  const title = t('全局键鼠响应', 'Global input')
  element(text, 'strong', '', title)
  element(
    text,
    'p',
    'hint',
    t(
      '在其他应用打字、点击或滚动时，猫咪也会跟着拍爪。',
      'Your cat taps along when you type, click or scroll in other apps.',
    ),
  )
  const check = element(label, 'input', 'switch')
  check.type = 'checkbox'
  check.ariaLabel = title
  check.setAttribute('role', 'switch')
  const status = element(input, 'p', 'hint')
  status.setAttribute('role', 'status')
  const actions = element(input, 'div', 'segmented')
  actions.style.marginTop = '12px'
  function button(name: string, fn: () => void) {
    const item = element(actions, 'button', '', name)
    item.onclick = fn
    return item
  }
  const open = button(t('打开系统设置', 'Open Settings'), () => {
    void invoke('open_system_settings', { page: 'input' }).catch(() => {
      status.textContent = t(
        '请手动打开「系统设置 → 隐私与安全性 → 输入监控」。',
        'Open System Settings → Privacy & Security → Input Monitoring.',
      )
    })
  })
  button(t('重新检测', 'Check again'), () => void verify(true))
  open.style.color = 'var(--accent)'
  element(input, 'h2', '', t('输入隐私', 'Input privacy'))
  element(
    input,
    'p',
    'hint',
    t(
      '默认关闭。开启后仅在本机处理按键节奏、键位分区和鼠标事件，不保存或上传输入内容。关闭后立即停止监听。',
      'Off by default. Key timing, keyboard zones and mouse events stay on this device. Input is never saved or uploaded. Switch off to stop listening.',
    ),
  )

  function state() {
    return localStorage.getItem('inputStatus')
  }
  let revision = 0
  function sync() {
    revision++
    const value = state()
    const denied = value === 'denied'
    const pending = value === 'pending' || value === 'enable' || value === 'resume'
    const stopping = value === 'disable' || value === 'stopping' || value === 'revoke'
    check.disabled = stopping || (value === 'paused' && localStorage.getItem('input') !== '1')
    check.checked =
      pending ||
      denied ||
      value === 'enabled' ||
      value === 'inactive' ||
      (value === 'paused' && !check.disabled)
    actions.hidden = !denied
    status.className = value === 'failed' ? 'error' : 'hint'
    if (value === 'inactive') {
      status.textContent = t(
        '已暂停监听。开启下方任一设备即可恢复。',
        'Paused. Enable a device below to resume.',
      )
    } else if (value === 'paused') {
      status.textContent = t(
        '勿扰期间已暂停。请在桌面显示中恢复互动。',
        'Paused while hidden. Restore interaction in Display.',
      )
    } else if (denied) {
      status.textContent = t(
        '正在等待授权，尚未监听。请在「隐私与安全性 → 输入监控」中允许 Tapling，返回后会自动连接。关闭开关可取消。',
        'Waiting for access. Allow Tapling in Privacy & Security → Input Monitoring and return here to connect. Switch off to cancel.',
      )
    } else if (pending)
      status.textContent = t('正在连接，关闭开关可取消。', 'Connecting. Switch off to cancel.')
    else if (stopping) status.textContent = t('正在停止…', 'Stopping…')
    else if (value === 'failed')
      status.textContent = t(
        '监听已中断，请重新开启。若仍然失败，请重启 Tapling。',
        'Input stopped. Switch on again or restart Tapling.',
      )
    else if (value === 'enabled') status.textContent = t('已连接，试试敲一下键盘。', 'Connected. Try typing.')
    else
      status.textContent = t(
        '关闭时仍可直接点击、抚摸和拖动猫咪。',
        'You can still click, pet and drag your cat.',
      )
  }
  function set(command: 'enable' | 'disable' | 'resume' | 'revoke') {
    localStorage.setItem('inputStatus', command)
    sync()
  }
  async function verify(manual = false) {
    const before = state()
    if (before !== 'denied' && before !== 'enabled') return
    const current = ++revision
    try {
      const granted = await invoke<boolean>('input_access')
      if (revision !== current || state() !== before) return
      if (before === 'denied' && granted) set('resume')
      else if (before === 'enabled' && !granted) set('revoke')
      else if (manual && !granted)
        status.textContent = t(
          '仍未获得输入监控权限，请检查 Tapling 的开关并按系统提示重启。',
          'Still waiting. Check the Tapling switch and restart if prompted.',
        )
    } catch {
      if (revision === current)
        status.textContent = t('无法检查权限，请重启 Tapling。', 'Cannot check access. Restart Tapling.')
    }
  }
  check.onchange = () => set(check.checked ? 'enable' : 'disable')
  window.addEventListener('storage', (e) => {
    if (e.key === 'inputStatus') sync()
  })
  window.addEventListener('focus', () => void verify())
  sync()
}
