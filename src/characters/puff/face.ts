import type { MascotHat } from '../../shared/model'
import { fill, oval, path, rim, shape, stroke, type Ctx, type PuffHits } from './drawing'
import type { PuffPose } from './pose'
import type { PuffSkin } from './skins'

const head = 'M-44 -25 Q-51 -63 -42 -62 Q-32 -62 -17 -43 Q1 -48 18 -43 Q36 -65 44 -61 Q51 -58 44 -25 Q59 -20 63 -10 L56 -6 Q67 2 66 10 Q62 15 55 16 Q60 24 51 31 Q32 44 0 44 Q-31 44 -51 31 Q-60 24 -55 16 Q-63 15 -66 10 Q-67 2 -56 -6 L-63 -10 Q-59 -20 -44 -25Z'

function patches(ctx: Ctx, skin: PuffSkin) {
  const { pattern, stripe, fur } = skin
  if (pattern === 'blaze') {
    fill(ctx, 'M-79 -78H-9Q-3 -24 -25 -10Q-42 1 -74 1ZM77 -78H8Q4 -23 28 -11Q51 -1 76 -4Z', fur)
  } else if (pattern === 'tabby') {
    fill(ctx, 'M-20 -53Q-17 -29 -10 -25L-9 -49M-6 -51Q-4 -25 1 -24Q6 -31 6 -50M13 -49L12 -28Q21 -33 22 -51', stripe)
    fill(ctx, 'M-73 -11L-43 -4Q-42 1 -72 2M-71 7L-45 9Q-46 15 -69 18M73 -11L43 -4Q42 1 72 2M71 7L45 9Q46 15 69 18', stripe)
    fill(ctx, 'M-48 38Q-29 27 -24 18Q-18 6 -9 7Q0 2 9 7Q19 6 24 18Q32 29 48 38V50H-48Z', '#fff8e6')
  } else {
    fill(ctx, 'M-48 38Q-43 27 -23 22Q-13 19 -12 12Q-9 6 -4 5Q0 -3 5 5Q13 7 14 15Q17 20 29 23Q47 27 48 42L0 53Z', '#fffaf2')
    fill(ctx, 'M-17 -49Q-12 -36 -19 -24Q-6 -28 1 -47M9 -49Q6 -35 0 -31Q13 -32 18 -47', stripe)
  }
}

function clip(ctx: Ctx, hat: MascotHat, pose: PuffPose, ink: string, dark: boolean, hits?: PuffHits) {
  if (hat === 'none') return
  ctx.save()
  const swing = pose.reduced ? 0 : Math.sin(pose.time * 4.4 - 0.35) * 0.06 + pose.tail * 0.3
  if (hat === 'sprout') {
    ctx.translate(-2, -41)
    ctx.rotate(swing - pose.headAngle * 0.48)
    stroke(ctx, 'M0 1Q3 -8 0 -14', ink, 3.7)
    const left = shape(ctx, 'M0 -12C-3 -24 -13 -27 -22 -24Q-21 -8 0 -12Z', '#96cc64', ink, 3.1, dark)
    const right = shape(ctx, 'M1 -12Q7 -30 24 -24Q19 -8 1 -12Z', '#b5df70', ink, 3.1, dark)
    stroke(ctx, 'M0 -12L-11 -18M2 -12L12 -18', '#528743', 2.2)
    hits?.mark('head', left)
    hits?.mark('head', right)
  } else if (hat === 'strawberry') {
    ctx.translate(38, -32)
    ctx.rotate(0.4 + swing)
    const berry = shape(ctx, 'M-15 -3C-14 -18 13 -19 15 -4C17 4 7 18 0 18C-7 17 -16 5 -15 -3Z', '#ff6071', ink, 3.4, dark)
    shape(ctx, 'M-13 -10Q-11 -17 -4 -14Q-6 -22 1 -20L5 -14Q11 -18 14 -11L4 -9Q-1 -2 -5 -9Z',
      '#8fbd56', ink, 2.6, dark)
    for (const [x,y] of [[-8,-2],[2,-2],[9,1],[-3,5],[3,10]]) oval(ctx, x, y, 1.5, 2.1, '#fff6c4')
    hits?.mark('head', berry)
  }
  ctx.restore()
}

function expression(ctx: Ctx, skin: PuffSkin, p: PuffPose) {
  const { expression: mood, blink, heat } = p
  const ink = skin.ink
  const eyes = skin.eye
  ctx.save()
  ctx.translate(p.faceX * 5 + p.roll * 3, p.faceY * 3.8)
  if (mood === 'panic') {
    stroke(ctx, 'M-31 -6L-18 1L-31 7M31 -6L18 1L31 7', eyes, 4.7)
    stroke(ctx, 'M-14 -13Q-9 -9 -5 -12M5 -13Q10 -9 14 -14', eyes, 2.9)
    ctx.save()
    ctx.translate(0, 4)
    ctx.scale(1, 0.82 + 0.20 * p.panic + 0.075 * Math.sin(p.time * 27))
    const mouth = shape(ctx, 'M-16 6C-17 -4 -8 -6 0 -2C9 -6 17 -4 16 7Q19 32 0 31Q-18 32 -16 6Z',
      '#b33c4a', ink, 3.6)
    ctx.save()
    ctx.clip(mouth)
    oval(ctx, 0, 30, 18, 16, '#ff8183')
    fill(ctx, 'M5 -1L10 9L14 0Z', '#fffef9')
    ctx.restore()
    stroke(ctx, mouth, ink, 3.6)
    ctx.restore()
    ctx.restore()
    return
  }
  const cheek = mood === 'peek' ? 11 : 8.8
  for (const side of [-1, 1]) {
    oval(ctx, side * 31, 12, cheek, 5.6, skin.cheek, side * -0.12)
    if (p.joy > 0.25 || p.hide > 0.4) {
      ctx.save()
      ctx.translate(side * 31, 12)
      stroke(ctx, 'M-2 -2L-4 2M3 -2L1 2', '#fff3e6', 1.6)
      ctx.restore()
    }
  }
  if (mood === 'happy') {
    stroke(ctx, 'M-29 3Q-22 -9 -14 3M14 3Q22 -9 29 3', eyes, 4.4)
  } else if (mood === 'sleep' || mood === 'pant') {
    stroke(ctx, 'M-30 1Q-22 8 -14 2 M14 2Q22 8 30 1', eyes, 4)
  } else {
    const open = (1 - p.effort * 0.8) * (1 - p.rest * 0.68) * blink
    for (const s of [-1, 1]) {
      const x = s * 21
      const radius = mood === 'surprise' ? 8.3 : mood === 'peek' ? 7.7 : 6.2
      oval(ctx, x, 0, radius, Math.max(1.5, (radius + 1.35) * open), eyes)
      if (open > 0.6) {
        if (skin.pattern === 'tuxedo') oval(ctx, x + p.faceX, 0, 3, 5 * open, ink)
        oval(ctx, x - 1.9, -2.9, 1.65, 1.7, '#fff')
      }
    }
    if (mood === 'focus') stroke(ctx, 'M-31 -12L-14 -8 M14 -8L31 -12', eyes, 3 + heat)
    if (mood === 'peek') stroke(ctx, 'M-30 -11L-16 -15M16 -15L30 -11', eyes, 2.8)
  }
  if (mood === 'sleep' || mood === 'pant' || mood === 'surprise') {
    const h = mood === 'pant' ? 7 + Math.sin(p.progress * 18) * 1.7 : 4.2
    oval(ctx, 0, 14, 5.7, h + 1.6, ink)
    oval(ctx, 0, 14, 3.2, h - 0.6, '#ff8680')
  } else {
    if (p.roll > 0.4 || p.palm > 0.45) shape(ctx, 'M-7 13Q0 30 7 13Z', '#ff8a83', ink, 2.8)
    fill(ctx, 'M-3.5 6Q0 4 3.5 6Q4 8 0 10Q-4 8 -3.5 6Z', ink)
    stroke(ctx, 'M-11 11Q-6 19 0 11Q6 19 11 11', ink, 3.5)
    if (skin.pattern === 'tabby') {
      for (const s of [-1, 1]) {
        oval(ctx, 15 * s, 16, 1.2, 1.2, ink)
        oval(ctx, 18 * s, 12, 1, 1, ink)
      }
    }
  }
  ctx.restore()
}

export function drawHead(ctx: Ctx, p: PuffPose, skin: PuffSkin, hat: MascotHat, dark: boolean, hits?: PuffHits) {
  ctx.save()
  ctx.translate(p.headX, p.headY)
  ctx.rotate(p.headAngle)
  ctx.scale(p.headWidth, p.headHeight)
  const outline = path(head)
  if (dark) rim(ctx, outline, 4.6)
  fill(ctx, outline, skin.body)
  hits?.mark('head', outline)
  ctx.save()
  ctx.clip(outline)
  fill(ctx, 'M-69 14Q-13 63 66 15L55 52H-55Z', skin.shade)
  patches(ctx, skin)
  ctx.restore()
  stroke(ctx, outline, skin.ink, 4.6)
  fill(ctx, 'M-39 -32L-40 -52Q-32 -49 -25 -39L-31 -38L-34 -42ZM39 -32L40 -52Q32 -49 25 -39L31 -38L34 -42Z', '#ffad9c')
  stroke(ctx, 'M-40 -33L-34 -42L-30 -37L-24 -40M40 -33L34 -42L30 -37L24 -40', skin.ink, 3)
  expression(ctx, skin, p)
  clip(ctx, hat, p, skin.ink, dark, hits)
  ctx.restore()
}
