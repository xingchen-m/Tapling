import { actor } from '../characters/registry'
import { invoke } from '@tauri-apps/api/core'

export const english = navigator.language.startsWith('en')
export const t = (zh: string, en: string) => (english ? en : zh)

export function skinName(id: keyof typeof actor.skins) {
  const skin = actor.skins[id]
  return t(skin.name, skin.english)
}

const paths = {
  heart: 'M12 21 3.5 12.6C-2 6.7 5.5-1 12 5.9 18.5-1 26 6.7 20.5 12.6Z',
  save: 'M6 4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v17l-6-4-6 4V4Z',
  filter: 'M3 5h18l-7 8v5l-4 2v-7L3 5Z',
  chevron: 'm6 9 6 6 6-6',
  close: 'M6 6l12 12M18 6 6 18',
  kits: 'm12 2 3 6.6 7.1 1-5.2 5.1 1.2 7.1L12 18.3l-6.2 3.5L7 14.7 1.8 9.6l7.1-1z',
  shuffle: 'M3 6h3c5 0 6 12 11 12h4m-3-3 3 3-3 3M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-3-3 3 3-3 3',
  undo: 'M4 4v6h6M4 10a8.5 8.5 0 1 1 1 7',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm5 12 4.5 4.5',

  skin: 'M3 11 4 4l5 3a10 10 0 0 1 6 0l5-3 1 7c3 13-21 13-18 0ZM8 12v1m8-1v1m-6 2q2 2 4 0',
  stations: 'M3 14h18M5 14v7m14-7v7M6 4h12v7H6zM12 11v3M9 18h6',
  outfit: 'M8 3 2 6l2 6 3-1v10h10V11l3 1 2-6-6-3a4 4 0 0 1-8 0Z',
  traits: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M8 9v1m8-1v1m-8 4q4 5 8 0',
  input:
    'M5 3h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM7 7h.1m3.2 0h.1m3.2 0h.1m3.2 0h.1M9 11h6m-3 4v4q0 2-2 2H7',
  check: 'm5 12 4.5 4.5L19 7',
  paw: 'M7 14q5-8 10 0c6 8-2 6-5 6s-11 2-5-6ZM3 8q-2 1 0 4t2-2q0-3-2-2ZM8 3q-2 1-1 4t3-1q0-4-2-3Zm8 0q2 1 1 4t-3-1q0-4 2-3Zm5 5q2 1 0 4t-2-2q0-3 2-2Z',

  swap: 'M4 8h15l-4.5-4.5M20 16H5l4.5 4.5',
  effects: 'M10 4Q11 12 18 13Q11 14 10 22Q9 14 2 13Q9 12 10 4ZM18 2v6m-3-3h6',
  reset: 'M4 4h16v16H4zM9 9l7 7m-5 0h5v-5',
  display: 'M4 3h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2M12 17v4m-5 0h10',
  tools: 'M4 8h16v12H4zM9 8V5h6v3M4 12q8 3 16 0m-8 0v3',
  settings:
    'M5 6h2m5 0h7M5 12h8m5 0h1M5 18h2m5 0h7 M7 6a2.4 2.4 0 1 0 4.8 0 2.4 2.4 0 1 0-4.8 0M13 12a2.4 2.4 0 1 0 4.8 0 2.4 2.4 0 1 0-4.8 0M7 18a2.4 2.4 0 1 0 4.8 0 2.4 2.4 0 1 0-4.8 0',
  power: 'M12 2v9M6.6 5.3a8.8 8.8 0 1 0 10.8 0',
  none: 'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M5.7 18.3 18.3 5.7',
  playful: 'M6 10l3 1-3 1m9-1v.3M9 15q3 2 6 0m-4 1v1a1.4 1.4 0 0 0 2.8 0v-1',
  curious:
    'M7.4 10a1.1 1.5 0 1 0 2.2 0 1.1 1.5 0 1 0-2.2 0m7 0a1.1 1.5 0 1 0 2.2 0 1.1 1.5 0 1 0-2.2 0M11 16a1 1 0 1 0 2 0 1 1 0 1 0-2 0',
  laidBack: 'M6 11q2 2 4 0m4 0q2 2 4 0M11 16h2',
  lively: 'M6 11q2-4 4 0m4 0q2-4 4 0M8.5 14h7q-3.5 7-7 0Z',
  shy: 'M8.5 11v.5m7-.5v.5M10 15q2 2 4 0M5 13.5l-.4 1m2.8-1L7 14.5m10-1-.4 1m2.8-1-.4 1',
  aloof: 'M6.5 10h3m5 0h3m-9.5.5v1m8-1v1M10.5 16h3',
}

export function icon(name: keyof typeof paths, face = false) {
  return (
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    (face ? '<circle cx="12" cy="12" r="10"/>' : '') +
    '<path d="' +
    paths[name] +
    '"/></svg>'
  )
}

export function openSettings() {
  void invoke('settings').catch(console.error)
}

export function element<K extends keyof HTMLElementTagNameMap>(
  parent: HTMLElement,
  tag: K,
  className: string,
  text?: string,
) {
  const node = document.createElement(tag)
  node.className = className
  if (text) node.textContent = text
  parent.append(node)
  return node
}

export function action(parent: HTMLElement, label: string, handler: () => void, className = 'action') {
  const button = element(parent, 'button', className, label)
  button.ariaLabel = label
  button.onclick = handler
  return button
}

// 保持整行都是 label 的点击区域，授权、失败重试和禁用状态由调用方管理。
export function toggleRow(
  parent: HTMLElement,
  label: string,
  checked: boolean,
  change: (on: boolean) => void,
  description?: string | HTMLParagraphElement,
) {
  const row = element(parent, 'label', 'row')
  const text = description ? element(row, 'div', '') : row
  element(text, 'strong', '', label)
  if (typeof description === 'string') element(text, 'p', 'hint', description)
  else if (description) text.append(description)
  const check = element(row, 'input', 'switch')
  check.type = 'checkbox'
  check.checked = checked
  check.ariaLabel = label
  check.setAttribute('role', 'switch')
  check.onchange = () => change(check.checked)
  return check
}
