import { actor, wardrobe } from '../characters/registry'
import type { MascotDesk } from '../shared/model'
import type { StationMode } from '../shared/stations'
import { chooseStation, readStation } from '../storage/stations'
import { trialTools, type Trial } from './devices'
import { action, element, icon, t } from './ui'
import { thumbnail } from './thumbnail'

interface Actions {
  refresh(): void
  openInput(): void
  preview(move: string): void
  trial: Trial
}

const modes = {
  pointer: {
    title: t('经典键鼠', 'Mouse & keys'),
    hint: t('一爪握鼠标，一爪敲键盘', 'Move the mouse and tap keys'),
    keys: ['KeyA', 'KeyK', 'Escape'],
    path: 'M12 2a7 7 0 0 1 7 7v6a7 7 0 0 1-14 0V9a7 7 0 0 1 7-7zm0 4v4',
  },
  typing: {
    title: t('双爪打字', 'Two paws'),
    hint: t('左右分区敲击，空格双爪齐拍', 'Type on both sides or tap Space'),
    keys: ['KeyA', 'KeyK', 'Space'],
    path: 'M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2zM6 9h.1m4 0h.1m4 0h.1m4 0h.1M6 12h.1m4 0h.1m4 0h.1m4 0h.1M8 15.5h8',
  },
  rhythm: {
    title: t('节奏拍击', 'Rhythm'),
    hint: t('跟随敲击节奏，左右交替拍打', 'Tap a beat with either paw'),
    keys: ['KeyA', 'KeyK', 'Space'],
    path: 'M3 10v4m4-9v14m5-17v20m5-15v10m4-7v4',
  },
  companion: {
    title: t('自由陪伴', 'Companion'),
    path: 'M10 3a9 9 0 1 0 11 11A8.4 8.4 0 0 1 10 3Zm8-1v6m-3-3h6',
  },
}

function deskName(id: MascotDesk) {
  const name = wardrobe.desk.find(item => item.id === id)?.name ?? id
  return t(actor.labels?.[id] ?? name, name)
}

function inputLink(parent: HTMLElement, open: () => void) {
  const link = action(parent, '', open, 'station-input')
  function sync() {
    const state = localStorage.getItem('inputStatus')
    const enabled = state === 'enabled'
    const status = enabled ? t('全局响应已开启', 'Global input on')
      : state === 'denied' ? t('等待输入授权', 'Allow input access')
      : state === 'paused' || state === 'inactive' ? t('全局响应已暂停', 'Input paused')
      : state === 'failed' ? t('重新连接键鼠', 'Reconnect input')
      : t('设置全局响应', 'Global input settings')
    link.ariaLabel = status
    link.textContent = status
    link.dataset.enabled = String(enabled)
    link.insertAdjacentHTML('beforeend', icon('chevron'))
  }
  sync()
  function update(event: StorageEvent) {
    if (event.key === 'inputStatus' || event.key === null) sync()
  }
  window.addEventListener('storage', update)
  return () => window.removeEventListener('storage', update)
}

export function stationPage(parent: HTMLElement, actions: Actions) {
  const { look, mode, resume } = readStation()
  const groups = actor.stations!.groups
  const group = groups.find(item => item.id === mode)!
  const choose = (id: StationMode, desk?: MascotDesk) => {
    if (chooseStation(id, desk)) actions.refresh()
  }
  if (group.scene && groups.every(item => item.scene && item.desks.length <= 1)) {
    const scenes = element(parent, 'div', 'grid station-scenes')
    scenes.setAttribute('role', 'group')
    scenes.ariaLabel = t('玩法', 'Play style')
    for (const { id, scene, desks } of groups) {
      if (!scene) continue
      const selected = group.id === id
      const card = action(scenes, t(scene.name, scene.english), () => { if (!selected) choose(id) }, 'card')
      card.dataset.mode = id
      card.setAttribute('aria-pressed', String(selected))
      card.style.setProperty('--backdrop', actor.skins[look.skin].backdrop)
      card.replaceChildren(thumbnail({ ...look, desk: desks[0] ?? look.desk }, 'full', false, id))
      element(card, 'strong', 'caption', t(scene.name, scene.english))
      if (selected) element(card, 'span', 'tick').innerHTML = icon('check')
    }
    element(parent, 'p', 'hint scene-hint', t(group.scene.description, group.scene.hint))
    const title = element(parent, 'div', 'station-title')
    element(title, 'h2', '', t('本地试玩，无需授权', 'Try locally without permission'))
    const stop = inputLink(title, actions.openInput)
    const cleanup = trialTools(parent, actions.trial, undefined, ['KeyA', 'KeyK', 'Space'])
    return () => { stop(); cleanup() }
  }
  const tabs = element(parent, 'div', 'segmented station-modes')
  tabs.setAttribute('role', 'group')
  tabs.ariaLabel = t('玩法', 'Play style')
  for (const { id } of groups) {
    const btn = action(tabs, modes[id].title, () => { if (group.id !== id) choose(id) })
    btn.dataset.mode = id
    btn.setAttribute('aria-pressed', String(group.id === id))
    btn.insertAdjacentHTML('afterbegin', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + modes[id].path + '"/></svg>')
  }
  if (group.id === 'companion') {
    const row = element(parent, 'div', 'station-rest')
    row.append(thumbnail(look, 'full', false, group.id))
    const info = element(row, 'div', '')
    element(info, 'strong', '', t('收起桌面，陪你休息', 'A little time together'))
    element(info, 'p', 'hint', t('保留穿搭，随时可以回到原来的工位。', 'Your previous setup is saved.'))
    if (resume) action(info, t('回到', 'Return to ') + deskName(look.desk), () => choose(resume, look.desk), 'btn-pill')
    if (actor.moves.length) {
      element(parent, 'h2', '', t('试试动作', 'Preview actions'))
      const moves = element(parent, 'div', 'station-moves')
      for (const { id, name, english } of actor.moves)
        action(moves, t(name, english), () => actions.preview(id), 'btn-pill')
    }
    return () => {}
  }
  const demo = element(parent, 'div', 'station-demo')
  const intro = element(demo, 'div', 'station-intro')
  const style = modes[group.id]
  element(intro, 'strong', '', style.hint)
  element(intro, 'span', '', t('点按键帽即可预览，无需授权', 'Tap a key to preview locally'))
  const cleanup = trialTools(demo, actions.trial, undefined, style.keys)
  const bar = element(parent, 'div', 'station-title')
  element(bar, 'h2', '', t('选择桌面', 'Choose a desk'))
  const stop = inputLink(bar, actions.openInput)
  const grid = element(parent, 'div', 'grid station-grid')
  for (const id of group.desks) {
    const selected = id === look.desk
    const card = action(grid, deskName(id), () => { if (!selected) choose(group.id, id) }, 'card')
    card.dataset.desk = id
    card.setAttribute('aria-pressed', String(selected))
    card.style.setProperty('--backdrop', actor.skins[look.skin].backdrop)
    card.replaceChildren(thumbnail({ ...look, desk: id }, 'full', false, group.id))
    element(card, 'span', 'caption', deskName(id))
    if (selected) element(card, 'span', 'tick').innerHTML = icon('check')
  }
  return () => { stop(); cleanup() }
}
