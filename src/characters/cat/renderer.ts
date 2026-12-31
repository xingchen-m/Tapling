import type { DeskHitTest } from '../../engine/geometry'
import type { MascotAppearance } from '../../shared/types'
import type { PostureTransition } from './actions/transition'
import type { WorkCue } from './actions/working'
import type { Moment } from './actions/moments'
import type { MascotSnapshot } from './brain'
import type { MascotVfx } from './effects'
import { getPalette } from '../../engine/render/palette'
import { capIndex } from '../../engine/input/keys'
import { Computer } from './desktop/controller'
import type { StationMode } from '../../shared/stations'
import { defaultCatMode } from './stations'
import { isFullDesk } from './desktop/computer'
import { resolveIntent } from './actions/intent'
import { paintMoment } from './actions/momentArt'
import { drawSurprise } from './actions/surprises'
import { behindDesk, bodyLayer, composite, occlude, project } from './anatomy/layers'
import { postureFor } from './anatomy/posture'
import { bendPose } from './anatomy/bend'
import { playPose } from './anatomy/paws'
import { handFor } from './anatomy/arms'
import { hitTest } from './anatomy/hit'
import { wear } from './anatomy/wear'
import { atlas, type Ctx } from './standard/atlas'
import { bentColors, colorsFor } from './standard/coat'
import { portrait } from './standard/portrait'
import { planProps } from './standard/props'
import { surface } from './surfaces'
import { rimLine } from './surfaces/base'
import { catSkins, type CatSkin } from './skins'

export interface RenderOptions {
  transition?: PostureTransition
  head?: Readonly<WorkCue>
  moment?: Moment
  effort?: number
  dark: boolean
  prepareHits?: boolean
  outfit?: MascotAppearance & { stationMode?: StationMode }
  reducedMotion?: boolean
  time: number
  blink: number
  dragActive?: boolean
  dragVx?: number
  dragVy?: number
  follow?: boolean
  lookX?: number
  lookY?: number
}

const idleDevice = new Computer().frame(0)
const beatKey = capIndex('KeyS')!

// 节奏表演只借用同帧的设备目标，不写回真实的按键记录。
function devicePose(snap: MascotSnapshot) {
  const f = snap.computer ?? idleDevice
  if (snap.activity?.kind !== 'rhythm' || f.contact >= 0 || f.pressed) return f
  const { left, right } = snap.activity.frame
  if (right > 0.42) return {
    ...f, contact: beatKey, lit: [{ index: beatKey, pressure: right, exact: true }],
  }
  return left > 0.42 ? { ...f, pressed: 1 } : f
}

export function renderMascotScene(
  ctx: Ctx,
  width: number,
  height: number,
  snap: MascotSnapshot,
  vfx: MascotVfx,
  opts: RenderOptions,
): DeskHitTest {
  if (!atlas) throw Error('绘制前必须完成猫咪图集加载')
  const { dark, reducedMotion: reduced = false, dragActive = false, outfit } = opts
  const skin: CatSkin = catSkins[(outfit?.skin ?? 'classic') as keyof typeof catSkins] ?? catSkins.classic
  const colors = colorsFor(skin, atlas)
  const desk = outfit?.desk ?? 'wood'
  const alpha = reduced || outfit?.effects === 'off' ? 0 : outfit?.effects === 'subtle' ? 0.48 : 1
  const mode = outfit?.stationMode ?? defaultCatMode(desk)
  const device = mode === 'pointer' ? devicePose(snap) : snap.computer ?? idleDevice
  const flipped = (mode === 'pointer' || mode === 'typing') && device.settings.right
  const moment = dragActive || reduced ? undefined : opts.moment
  const play = playPose(snap, reduced)
  if (mode === 'companion' && snap.activity?.kind !== 'rhythm') {
    play.impact *= 0.2
    play.spring *= 0.2
    play.side *= 0.2
  }
  const stage = surface(atlas, { desk, mode, play, device, alpha, heat: snap.comboHeat, reduced, dark })
  const intent = resolveIntent(snap, moment, dragActive)
  const holding = intent.left === 'grip'
  const pastime = !dragActive && (holding || snap.pastime?.returning) ? snap.pastime : undefined
  const props = pastime && planProps(pastime)
  const posture = postureFor(snap, opts, play, holding ? props : undefined)
  const { transform: body, pose, surprise } = posture
  const clothes = wear(snap, opts, vfx, posture)
  const mouth = intent.mouth === 'moment' ? moment?.mouth : intent.mouth === 'prop' ? props?.mouth : 0
  const tilt = dragActive && !reduced ? (opts.dragVx ?? 0) * 0.1 : 0
  const projection = project(ctx, width, height, !!clothes.hat, flipped, tilt)
  const bend = mode === 'pointer' && device.reach && !reduced && isFullDesk(desk) && posture.slideY <= 6 &&
    intent.left === 'surface' && intent.right === 'surface'
    ? bendPose(device.reach, projection.headroom) : undefined
  const art = bend?.amount ? bentColors(colors, skin, bend) : colors
  const plan = { art, body, snap, intent, moment, props, flipped, bend, slideY: posture.slideY }
  const liftMouse = snap.activity?.kind === 'rhythm' && snap.activity.frame.reach > 0.2
    && snap.activity.frame.left < 0.42 && stage.left.kind === 'mouse'
  const left = handFor('left', liftMouse ? { kind: 'up' } : stage.left, plan)
  const right = handFor('right', stage.right, plan)

  const layer = bodyLayer(ctx, skin.alpha ?? 1)
  behindDesk(layer, body)
  const torso = bend?.amount ? bend : undefined
  portrait(layer, art, pose, snap, opts, clothes, left.shoulder, mouth ?? 0, torso)
  if (left.behind) left.draw(layer)
  if (right.behind) right.draw(layer)
  layer.restore()

  // 道具退场即让出按键、爪子和命中。退场最后一帧也不覆盖新的键光。
  if (props && !holding) props.draw(ctx)
  ctx.save()
  if (holding && pastime) {
    const opacity = ctx.globalAlpha
    ctx.globalAlpha = opacity * pastime.amount
    rimLine(ctx)
    ctx.globalAlpha = opacity * (1 - pastime.amount)
  }
  if (ctx.globalAlpha > 0) stage.draw(ctx)
  ctx.restore()
  const prop = holding ? props?.draw(ctx) : undefined
  occlude(ctx, layer)
  if (!left.behind) left.draw(layer)
  if (!right.behind) right.draw(layer)
  composite(ctx, layer, skin.alpha ?? 1)

  if (alpha) {
    if (!holding && !dragActive) stage.feedback?.(ctx)
    ctx.translate(300, 151)
    ctx.scale(224, 224)
    if (surprise) drawSurprise(ctx, surprise)
    if (moment) paintMoment(ctx, moment, new DOMMatrix(), alpha)
    vfx.renderFront(ctx, getPalette(dark), dark, outfit?.ink ?? 'classic')
  }
  ctx.restore()
  return hitTest({ ...projection, body, flipped, surface: stage, left, right, hat: clothes.hat, prop, bend: torso })
}
