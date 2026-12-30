import { element, t } from './ui'
export function inputSettings(input: HTMLElement) {
  const label = element(input, 'label', 'row')
  element(label, 'span', '', t('全局键鼠响应', 'Global input'))
  const error = element(
    label,
    'span',
    'error',
    t('请在系统设置中允许输入监控后重试', 'Allow Input Monitoring and try again'),
  )
  error.setAttribute('role', 'status')
  const check = element(label, 'input', 'switch')
  check.type = 'checkbox'
  check.setAttribute('role', 'switch')
  function syncInput() {
    const state = localStorage.getItem('inputStatus')
    check.disabled = state === 'pending' || state === 'enable' || state === 'disable'
    check.checked = check.disabled ? check.checked : state === 'enabled'
    error.hidden = state !== 'failed'
  }
  check.onchange = () => {
    localStorage.setItem('inputStatus', check.checked ? 'enable' : 'disable')
    syncInput()
  }
  window.addEventListener('storage', (e) => {
    if (e.key === 'inputStatus') syncInput()
  })
  syncInput()
  element(
    input,
    'p',
    'hint',
    t(
      '开启后，打字、点击和滚动会驱动双爪。不会保存输入内容。macOS 需要允许输入监控。',
      'Typing, clicks and scrolling animate the paws. Input is not saved. macOS requires Input Monitoring.',
    ),
  )
}
