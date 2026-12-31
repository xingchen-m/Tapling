import { actor, currentCharacter, characters, prepareCharacter } from '../characters/registry'
import { thumbnailLimit } from '../engine/performance'
import { getPerformanceProfile } from '../storage/preferences'
import { action, element, icon } from './ui'
import type { Look } from '../shared/look'

import type { Framing } from '../characters/contract'
import type { StationMode } from '../shared/stations'
export type { Framing } from '../characters/contract'

const cache = new Map<string, HTMLCanvasElement>()
let limit = thumbnailLimit(getPerformanceProfile(), navigator.hardwareConcurrency)

// 保留常用套装，其他取景按最近使用顺序淘汰。全是套装时仍受总上限约束。
function trimCache() {
  while (cache.size > limit) {
    let oldest: string | undefined
    let fullCount = 0
    for (const key of cache.keys()) {
      oldest ??= key
      if (!key.startsWith('full|')) {
        oldest = key
        break
      }
      if (++fullCount > actor.presets.length) break
    }
    if (oldest === undefined) break
    cache.delete(oldest)
  }
}

export function syncThumbnailLimit() {
  limit = thumbnailLimit(getPerformanceProfile(), navigator.hardwareConcurrency)
  trimCache()
}

function cachedCanvas(key: string) {
  const source = cache.get(key)
  if (source) {
    cache.delete(key)
    cache.set(key, source)
  }
  return source
}

function canvas() {
  const target = document.createElement('canvas')
  target.width = 300
  target.height = 226
  return target
}

const pendingQueue: Array<{ target: HTMLCanvasElement; paint: () => void }> = []
const BATCH_PER_FRAME = 4

function flushQueue() {
  let painted = 0
  while (painted < BATCH_PER_FRAME && pendingQueue.length) {
    const job = pendingQueue.shift()!
    if (!job.target.isConnected) continue
    job.paint()
    painted++
  }
  if (pendingQueue.length) requestAnimationFrame(flushQueue)
}

// 每个任务固定角色与搭配，角色列表可同时加载多个头像，不切换当前角色。
function render(id: string, look: Look, framing: Framing, defer: boolean, mode?: StationMode) {
  const definition = characters[id]
  const key = framing + '|' + JSON.stringify([id, mode, look.skin, look.hat, look.face, look.scarf, look.cape, look.desk])
  const target = canvas()
  function paint() {
    let source = cachedCanvas(key)
    if (!source) {
      source = canvas()
      const ctx = source.getContext('2d')!
      ctx.scale(2, 2)
      definition.drawThumbnail(ctx, 150, 113, look, framing, mode)
      cache.set(key, source)
      trimCache()
    }
    target.getContext('2d')!.drawImage(source, 0, 0)
    target.classList.remove('pending')
  }
  function ready() {
    if (defer && !cache.has(key) && typeof requestAnimationFrame === 'function') {
      target.classList.add('pending')
      if (pendingQueue.push({ target, paint }) === 1) requestAnimationFrame(flushQueue)
    } else paint()
  }
  const pending = prepareCharacter(definition)
  if (pending) {
    target.classList.add('pending')
    pending.then(() => {
      if (target.isConnected) ready()
    }, () => target.classList.remove('pending'))
  } else ready()
  return target
}

export function thumbnail(look: Look, framing: Framing = 'full', defer = false, mode?: StationMode) {
  return render(currentCharacter, look, framing, defer, mode)
}

export function characterThumbnail(id: string) {
  return render(id, characters[id].defaultLook, 'full', false)
}

export function lookCard(
  grid: HTMLElement,
  label: string,
  previewLook: Look,
  selected: boolean,
  onClick: () => void,
  framing: Framing = 'full',
  defer = false,
  isNone = false,
) {
  const button = action(grid, label, onClick, isNone ? 'card is-none' : 'card')
  button.replaceChildren(thumbnail(previewLook, framing, defer))
  button.style.setProperty('--backdrop', actor.skins[previewLook.skin].backdrop)
  element(button, 'span', 'caption', label)
  button.setAttribute('aria-pressed', String(selected))
  if (selected) element(button, 'span', 'tick').innerHTML = icon('check')
  return button
}
