import type { CatSkin } from '../skins'
import type { Point, KeyZone } from '../../../shared/types'
import type { MascotSnapshot } from '../brain'

type Side = 'left' | 'right'

export function pawFor(zone: KeyZone) {
  if (zone === 'space' || zone === 'enter') return 'both'
  return zone.startsWith('left') || zone === 'mod' ? 'left' : 'right'
}

const limit = (n: number) => Math.max(0, Math.min(1, n))

const contactTime = 0.04
const liftTime = 0.04

class PawStroke {
  // 负值表示正在抬爪，归零时触底。高速连击最多预留下一拍，停手后不补播。
  age = 1
  private released = 1
  private pending = false

  strike() {
    if (this.age < 0) return
    if (this.age < contactTime) {
      this.pending = true
      return
    }
    this.age = Math.min(0, this.released - liftTime)
    this.released = 0
  }

  advance(dt: number, held: boolean) {
    this.age = Math.min(1, this.age + dt)
    if (this.pending && this.age >= contactTime) {
      this.age -= contactTime + liftTime
      this.pending = false
    }
    this.released = held ? 0 : Math.min(this.released + dt, Math.max(0, this.age - contactTime))
  }
}

// 按键与鼠标分别保持按压状态，短促点按也要让落掌可见。
export class CatPaws {
  private aim = { x: 0, y: 0 }
  private left = new PawStroke()
  private right = new PawStroke()
  private holds = new Map<string, { hand: Side | 'both'; count: number; age: number }>()

  get hasHeldKeys() {
    return this.holds.size > 0
  }

  key(zone: KeyZone, capX: number | undefined, repeat = false) {
    const id = zone + (capX ?? '')
    const hand = pawFor(zone)
    const held = this.holds.get(id)
    if (held) {
      held.age = 0
      // 跨应用只能识别分区，同区多个键要等最后一个松开。
      if (repeat) return
      if (capX === undefined) held.count++
    } else this.holds.set(id, { hand, count: 1, age: 0 })
    if (!repeat) this.strike(hand)
  }

  release(zone?: KeyZone, capX?: number) {
    if (!zone) return this.holds.clear()
    const id = zone + (capX ?? '')
    const held = this.holds.get(id)
    if (held && --held.count === 0) this.holds.delete(id)
  }

  strike(hand: Side | 'both') {
    if (hand !== 'right') this.left.strike()
    if (hand !== 'left') this.right.strike()
  }

  advance(dt: number, mouse: MascotSnapshot['mouse'], pointer?: Point) {
    // 切换应用时可能丢失抬键事件。
    for (const [id, held] of this.holds) {
      held.age += dt
      if (held.age > 8) this.holds.delete(id)
    }
    const follow = 1 - Math.exp(-dt * 14)
    // 直接互动时，使用本地指针，离开后再平滑回到全局输入。
    this.aim.x += ((pointer?.x ?? (mouse.active ? mouse.nx : 0)) - this.aim.x) * follow
    this.aim.y += ((pointer?.y ?? (mouse.active ? mouse.ny : 0)) - this.aim.y) * follow
    const { leftHeld, rightHeld } = this.held(mouse)
    this.left.advance(dt, leftHeld)
    this.right.advance(dt, rightHeld)
  }

  private held(mouse: MascotSnapshot['mouse']) {
    let leftHeld = mouse.buttons.left || mouse.buttons.middle
    let rightHeld = mouse.buttons.right || mouse.buttons.middle
    for (const { hand } of this.holds.values()) {
      if (hand !== 'right') leftHeld = true
      if (hand !== 'left') rightHeld = true
    }
    return { leftHeld, rightHeld }
  }

  get active() {
    return Math.min(this.left.age, this.right.age) < 0.36
  }

  frame(mouse: MascotSnapshot['mouse']) {
    return {
      ...this.aim,
      left: this.left.age,
      right: this.right.age,
      ...this.held(mouse),
      active: this.active,
    }
  }
}

function stroke(age: number, held: boolean, beat: number) {
  if (age < 0) return { press: 0, rebound: 0, flash: false }
  const press = held || age < contactTime ? 1 : beat
  const rebound = age >= 0.3 ? 0 : Math.sin(Math.PI * limit((age - 0.085) / 0.215))
  return { press, rebound: held ? 0 : rebound, flash: age < 0.09 || beat > 0.6 }
}

export function playPose(snap: MascotSnapshot, reduced: boolean) {
  const play = snap.play
  const rhythm = snap.activity?.kind === 'rhythm' ? snap.activity.frame : undefined
  const left = stroke(play.left, play.leftHeld, rhythm?.left ?? 0)
  const right = stroke(play.right, play.rightHeld, rhythm?.right ?? 0)
  const impact = Math.max(left.press, right.press)
  const spring = Math.max(left.rebound, right.rebound)
  const side = right.press - left.press
  const motion = reduced ? 0 : 1
  return {
    left,
    right,
    impact,
    pianoKey: snap.pianoKey,
    pressure: snap.pressure,
    discAngle: reduced ? 0 : snap.discAngle,
    wave: reduced ? 0 : Math.min(1, snap.comboHeat * 1.1 + snap.pressure * 0.3),
    sweep: snap.sweep,
    spring,
    side,
    motion,
    x: play.x,
    y: play.y,
  }
}

export type PlayPose = NonNullable<ReturnType<typeof playPose>>

type PawScene = {
  skin: CatSkin
  surface: DOMMatrix
  torso: DOMMatrix
  edge: number
  hat: boolean
  targets: Record<Side, Point>
  pose: MascotSnapshot['cat']
  resting: boolean
  play: PlayPose
  showTicks: boolean
}

function pads(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, skin: CatSkin) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)
  ctx.fillStyle = skin.pad
  ctx.beginPath()
  ctx.ellipse(0, 0.032, 0.045, 0.038, 0, 0, Math.PI * 2)
  ctx.fill()
  for (const i of [-1, 0, 1]) {
    ctx.beginPath()
    ctx.ellipse(i * 0.055, -0.05 + Math.abs(i) * 0.022, 0.021, 0.024, i * 0.4, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

// 肩根跟随身体，掌心跟随接触面。只描外缘，内侧的填充与胸口相接。
export function drawCatPaws(ctx: CanvasRenderingContext2D, scene: PawScene) {
  const { surface, torso, edge, hat, targets, pose, resting, play, showTicks } = scene
  const local = surface.inverse().multiply(torso)
  const paths: Path2D[] = []
  ctx.save()
  ctx.transform(surface.a, surface.b, surface.c, surface.d, surface.e, surface.f)
  ctx.lineCap = ctx.lineJoin = 'round'
  function draw(side: Side) {
    const left = side === 'left'
    const sign = left ? -1 : 1
    const rim = new Path2D()
    // 性格动作从趴桌姿势起手，真实按键仍优先落掌。
    const lift = limit(pose[side])
    const down = play[side].press > 0.18 || (resting && lift < 0.2 && !pose.hide)
    const rise = lift * 0.19 - pose.hide * 0.43
    const shoulder = local.transformPoint(
      left ? (hat ? { x: -0.481, y: -0.245 } : { x: -0.341, y: -0.322 }) : { x: 0.674, y: -0.036 },
    )
    const palm = down
      ? targets[side]
      : { x: (left ? -0.555 : 0.456) + pose.sway * 0.06 + sign * lift * 0.05, y: edge - 0.145 - rise }
    const { x, y } = palm
    const fill = new Path2D()
    if (down) {
      // 近侧手臂从耳根向外展开，远侧手臂从胸前斜伸，爪尖向同一方向落下。
      if (left) {
        rim.moveTo(shoulder.x, shoulder.y)
        rim.bezierCurveTo(shoulder.x - 0.12, shoulder.y + 0.13, x - 0.26, y - 0.22, x - 0.224, y - 0.075)
      } else {
        rim.moveTo(x - 0.071, edge - 0.089)
        rim.quadraticCurveTo(x - 0.226, edge + 0.021, x - 0.224, y - 0.075)
      }
      rim.bezierCurveTo(x - 0.205, y + 0.045, x + 0.06, y + 0.016, x + 0.205, edge - 0.003)
      fill.addPath(rim)
      fill.lineTo(x + 0.15, edge - 0.092)
      if (left) {
        const chest = local.transformPoint({ x: -0.319, y: 0.036 })
        fill.lineTo(chest.x, chest.y)
      }
    } else {
      const base = edge - 0.018 + pose.hide * 0.16
      rim.moveTo(x - 0.12, base)
      rim.bezierCurveTo(
        x - 0.215,
        edge - 0.302 - rise,
        x + 0.039,
        edge - 0.357 - rise,
        x + 0.115,
        edge - 0.169 - rise,
      )
      if (lift > 0) rim.lineTo(x + 0.115 + lift * 0.013, y - 0.024 + lift * 0.31)
      fill.addPath(rim)
      fill.lineTo(x + 0.128, base)
      fill.closePath()
      if (left) {
        const join = { x: x + 0.08, y: edge - 0.226 - rise }
        rim.moveTo(shoulder.x, shoulder.y)
        rim.quadraticCurveTo(shoulder.x - 0.086, shoulder.y + 0.121, join.x, join.y)
        const chest = local.transformPoint({ x: -0.319, y: 0.04 })
        fill.moveTo(x + 0.015, edge - 0.11 - rise)
        fill.lineTo(join.x, join.y)
        fill.quadraticCurveTo(shoulder.x - 0.086, shoulder.y + 0.121, shoulder.x, shoulder.y)
        fill.lineTo(chest.x, chest.y)
        fill.lineTo(chest.x, base)
        fill.lineTo(x + 0.012, base)
      }
    }
    fill.closePath()
    if (scene.skin.alpha !== undefined) ctx.globalAlpha *= scene.skin.alpha
    ctx.fillStyle = scene.skin.paw
    ctx.fill(fill)
    ctx.globalAlpha = 1
    ctx.strokeStyle = scene.skin.edge
    ctx.lineWidth = scene.skin.line
    ctx.stroke(rim)
    if (!down) pads(ctx, x, y, sign * 0.19, scene.skin)
    else if (showTicks && play[side].flash) {
      ctx.strokeStyle = '#e0554c'
      ctx.lineWidth = 0.021
      ctx.beginPath()
      for (const angle of [0.1, 0.85, 1.55]) {
        const dx = sign * Math.cos(angle)
        const dy = Math.sin(angle)
        ctx.moveTo(x + dx * 0.231, y - 0.064 + dy * 0.12)
        ctx.lineTo(x + dx * 0.28, y - 0.064 + dy * 0.162)
      }
      ctx.stroke()
    }
    const hit = new Path2D()
    hit.addPath(fill, surface)
    paths.push(hit)
  }
  draw('left')
  draw('right')
  ctx.restore()
  return paths
}
