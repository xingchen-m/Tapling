import { actor, currentCharacter } from '../characters/registry'
import { thumbnailLimit } from '../engine/performance'
import { getPerformanceProfile } from '../storage/preferences'
import type { Look } from '../shared/look'

export type Framing = 'full' | 'hat' | 'face' | 'scarf' | 'cape' | 'desk'

let owner = currentCharacter
let still = new actor.Brain().update(0)
let restingStill = { ...still, gesture: { look: 0, lift: 0, blink: 0 } }
let effects = new actor.Effects()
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

const framingOffset: Record<Framing, { tx: number; ty: number; scale: number }> = {
  full: { tx: 0, ty: 0, scale: 0.88 },
  hat: { tx: 0, ty: 14, scale: 0.85 },
  face: { tx: 0, ty: -2, scale: 1.14 },
  scarf: { tx: 0, ty: -14, scale: 1.06 },
  cape: { tx: 0, ty: -6, scale: 0.84 },
  desk: { tx: 0, ty: -28, scale: 0.92 },
}

// 脸饰、颈饰和披风缩略图使用平趴净姿；脸饰与颈饰临时切换为原木桌避免高邦戈鼓遮挡，不影响左侧实时舞台。
function normalizeForFraming(look: Look, framing: Framing) {
  const cleanDesk = framing === 'face' || framing === 'scarf'
  const effectiveLook: Look = cleanDesk ? { ...look, desk: 'wood' } : look
  const snap = framing === 'face' || framing === 'scarf' || framing === 'cape' ? restingStill : still
  return { effectiveLook, snap }
}

function lookKey(look: Look, framing: Framing) {
  return `${framing}|${look.skin}|${look.hat}|${look.face}|${look.scarf}|${look.cape}|${look.desk}`
}

function renderToCanvas(look: Look, framing: Framing) {
  const canvas = document.createElement('canvas')
  canvas.width = 300
  canvas.height = 226
  const ctx = canvas.getContext('2d')!
  const { tx, ty, scale } = framingOffset[framing]
  const { snap } = normalizeForFraming(look, framing)
  ctx.scale(2, 2)
  ctx.translate(75, 56.5)
  ctx.scale(scale, scale)
  ctx.translate(-75 + tx, -56.5 + ty)
  actor.render(ctx, 150, 113, snap, effects, {
    dark: false,
    time: 0,
    blink: 1,
    reducedMotion: true,
    outfit: { ...look, effects: 'off', ink: 'classic' },
  })
  return canvas
}

function getOrRender(effectiveLook: Look, framing: Framing) {
  const key = lookKey(effectiveLook, framing)
  let source = cachedCanvas(key)
  if (!source) {
    source = renderToCanvas(effectiveLook, framing)
    cache.set(key, source)
    trimCache()
  }
  return source
}

type PendingJob = {
  target: HTMLCanvasElement
  effectiveLook: Look
  framing: Framing
}

const pendingQueue: PendingJob[] = []
let rafScheduled = false
const BATCH_PER_FRAME = 4

function flushQueue() {
  rafScheduled = false
  let painted = 0
  while (painted < BATCH_PER_FRAME && pendingQueue.length > 0) {
    const job = pendingQueue.shift()!
    if (!job.target.isConnected) continue
    const source = getOrRender(job.effectiveLook, job.framing)
    const ctx = job.target.getContext('2d')
    if (ctx) {
      ctx.clearRect(0, 0, job.target.width, job.target.height)
      ctx.drawImage(source, 0, 0)
    }
    job.target.classList.remove('pending')
    painted++
  }
  if (pendingQueue.length > 0) {
    rafScheduled = true
    requestAnimationFrame(flushQueue)
  }
}

// 缩略图按搭配和取景缓存；未缓存的屏外卡片可按 rAF 分批绘制并柔和淡入，保证切页零卡顿。
export function thumbnail(look: Look, framing: Framing = 'full', defer = false) {
  if (owner !== currentCharacter) {
    owner = currentCharacter
    pendingQueue.length = 0
    cache.clear()
    still = new actor.Brain().update(0)
    restingStill = { ...still, gesture: { look: 0, lift: 0, blink: 0 } }
    effects = new actor.Effects()
  }
  const { effectiveLook } = normalizeForFraming(look, framing)
  const key = lookKey(effectiveLook, framing)
  const clone = document.createElement('canvas')
  clone.width = 300
  clone.height = 226

  const cached = cachedCanvas(key)
  if (cached) {
    clone.getContext('2d')!.drawImage(cached, 0, 0)
    return clone
  }

  if (defer && typeof requestAnimationFrame === 'function') {
    clone.classList.add('pending')
    pendingQueue.push({ target: clone, effectiveLook, framing })
    if (!rafScheduled) {
      rafScheduled = true
      requestAnimationFrame(flushQueue)
    }
    return clone
  }

  const source = getOrRender(effectiveLook, framing)
  clone.getContext('2d')!.drawImage(source, 0, 0)
  return clone
}
