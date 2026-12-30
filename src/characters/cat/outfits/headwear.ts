import type { HatPose } from './hat'
import { ScarfMotion } from './scarf'

type Layer = 'back' | 'front'
type Paint = string | CanvasGradient
const limit = (value: number) => Math.max(-1, Math.min(1, value))

// 沿用布料的阻尼解。耳根跟着头动，末端受耳根牵引，不能直接跟着头部同相转动。
export class HeadwearMotion {
  private readonly root = new ScarfMotion()
  private readonly tip = new ScarfMotion()

  reset() {
    this.root.reset()
    this.tip.reset()
  }

  sample(time: number, lift: number) {
    // 急转时保留弹簧内部的速度，只限制实际绘制的摆幅，避免绒球扫出边界。
    const swing = limit(this.root.sample(time * 1.36, lift))
    const secondary = limit(this.tip.sample(time * 0.87, swing))
    return { swing, secondary }
  }
}

// 固定绣片只在首次绘制时创建。会弯曲的耳廓和帽尖直接画在当前路径上，不进入缓存。
const embroidery = new Map<string, Path2D>()

function path(d: string) {
  let shape = embroidery.get(d)
  if (!shape) {
    shape = new Path2D(d)
    embroidery.set(d, shape)
  }
  return shape
}

function fill(ctx: CanvasRenderingContext2D, d: string, color: Paint, edge?: string, width = 2.6) {
  const shape = path(d)
  ctx.fillStyle = color
  ctx.fill(shape)
  if (edge) {
    ctx.strokeStyle = edge
    ctx.lineWidth = width
    ctx.stroke(shape)
  }
}

function stroke(ctx: CanvasRenderingContext2D, d: string, color: string, width: number) {
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.stroke(path(d))
}

function bead(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, color: Paint) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(x, y, radius, 0, 2 * Math.PI)
  ctx.fill()
}

function dye(ctx: CanvasRenderingContext2D, top: number, bottom: number, ...colors: string[]) {
  const wash = ctx.createLinearGradient(0, top, 0, bottom)
  colors.forEach((color, i) => wash.addColorStop(i / (colors.length - 1), color))
  return wash
}

// 所有帽子的檐口都落在 (±100, 0)。后檐从头后露出，前檐中间向上拱，给上望的眼睛腾位置。
function place(ctx: CanvasRenderingContext2D, pose: HatPose) {
  ctx.save()
  ctx.translate(pose.x, pose.y)
  ctx.rotate(pose.tilt)
  ctx.scale(pose.radius / 100, pose.radius / 100)
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
}

function lining(ctx: CanvasRenderingContext2D, color: string, edge: string) {
  fill(ctx, 'M-99 0Q-95 -27 0 -25Q95 -27 99 0C90 13 -90 13 -99 0Z', color, edge)
}

export function drawTigerHat(ctx: CanvasRenderingContext2D, pose: HatPose, layer: Layer) {
  place(ctx, pose)
  const edge = '#792617'
  if (layer === 'back') {
    lining(ctx, '#ad3520', edge)
    for (const side of [-1, 1]) {
      ctx.save()
      ctx.scale(side, 1)
      ctx.translate(65, -34)
      const lag = pose.secondary ?? 0
      ctx.rotate(0.16 + 0.34 * side * pose.swing + 0.21 * lag)
      ctx.scale(1, 1 + limit(lag - pose.swing) * 0.06)
      fill(ctx, 'M-17 0C-30 -21 -13 -38 7 -32C27 -29 29 -6 16 8Z', '#eb4321', edge)
      fill(ctx, 'M-12 -4C-23 -23 -4 -31 8 -26C23 -20 18 -4 12 1Z', '#ffda72')
      fill(ctx, 'M-7 -7C-15 -21 9 -27 12 -13Q13 -8 9 -3Z', '#a4291a')
      ctx.restore()
    }
  } else {
    const satin = dye(ctx, -58, 0, '#ffcb60', '#ff8c21', '#f54d1d', '#b41f13')
    fill(
      ctx,
      'M-100 0C-98 -34 -60 -54 -23 -51Q0 -65 23 -51C60 -54 98 -34 100 0Q94 6 78 0Q0 -13 -78 0Q-94 6 -100 0Z',
      satin,
      edge,
    )
    stroke(ctx, 'M-96 -3Q-82 -2 -57 -7Q0 -14 57 -7Q82 -2 96 -3', '#ffe285', 3.3)
    const ink = '#441c19'
    for (const side of [-1, 1]) {
      ctx.save()
      ctx.scale(side, 1)
      // 额纹、挑眉和两侧的虎斑都压在绣面里。高光按光源偏移，左右不互为镜像。
      fill(ctx, 'M73 -34Q74 -22 59 -19Q79 -18 82 -27ZM88 -22Q88 -15 76 -11Q89 -11 93 -15Z', ink)
      fill(ctx, 'M14 -32Q22 -52 47 -47Q56 -45 62 -37Q48 -42 44 -36Q26 -40 14 -32Z', '#ee3d16', edge, 2)
      fill(ctx, 'M14 -31Q23 -47 42 -42Q51 -40 56 -33Q45 -39 37 -35Q24 -29 14 -31Z', '#fff1bf')
      bead(ctx, 36, -26, 16, '#992712')
      bead(ctx, 36, -26, 14, '#ffdd62')
      bead(ctx, 36, -26, 11.7, '#fff9de')
      bead(ctx, 34, -25, 8.8, '#342223')
      bead(ctx, 34 - 2.7 * side, -28, 3.2, '#fffdf6')
      fill(ctx, 'M1 -19Q12 -23 22 -15Q26 -11 20 -8Q8 -5 0 -11Z', '#ffe8af')
      ctx.restore()
    }
    stroke(ctx, 'M-10 -49Q0 -46 10 -49M-8 -40H8M-12 -29Q0 -32 12 -29M0 -48V-31', ink, 4.5)
    fill(ctx, 'M-9 -19Q0 -23 9 -19Q10 -15 0 -11Q-10 -15 -9 -19Z', '#6d201a')
    stroke(ctx, 'M-4 -18L0 -18.5', '#ff9c68', 2.2)
  }
  ctx.restore()
}

function rabbitEar(ctx: CanvasRenderingContext2D, pose: HatPose, side: number, pearl: Paint, rose: Paint) {
  // 两耳一竖一斜。根部和耳尖分别控制曲线，回摆时先弯腰再舒展，内耳沿同一条中线收进去。
  const lag = pose.secondary ?? 0
  const bend = (side < 0 ? 3 : 9) + side * 9 * pose.swing
  const tip = (side < 0 ? 10 : 27) + side * (6 * pose.swing + 14 * lag)
  const y = (side < 0 ? -74 : -65) + (side < 0 ? 3 : -5) * limit(lag - pose.swing)
  ctx.save()
  ctx.scale(side, 1)
  ctx.translate(21, -17)
  ctx.beginPath()
  ctx.moveTo(-10, 2)
  ctx.bezierCurveTo(-18, -20, bend - 22, -49, tip - 11, y + 6)
  ctx.bezierCurveTo(tip - 4, y - 4, tip + 12, y - 2, tip + 14, y + 11)
  ctx.bezierCurveTo(tip + 19, y + 31, bend + 18, -17, 10, 2)
  ctx.closePath()
  ctx.fillStyle = pearl
  ctx.fill()
  ctx.strokeStyle = '#957054'
  ctx.lineWidth = 3.1
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(-3, -5)
  ctx.bezierCurveTo(-10, -25, bend - 12, -45, tip - 5, y + 13)
  ctx.bezierCurveTo(tip + 1, y + 4, tip + 7, y + 10, tip + 6, y + 21)
  ctx.bezierCurveTo(tip + 6, y + 35, bend + 9, -25, 4, -5)
  ctx.fillStyle = rose
  ctx.fill()
  ctx.restore()
}

export function drawRabbitCrown(ctx: CanvasRenderingContext2D, pose: HatPose, layer: Layer) {
  place(ctx, pose)
  if (layer === 'back') {
    const pearl = dye(ctx, -74, 0, '#fffefa', '#fff5dc', '#91c9c9')
    const rose = dye(ctx, -68, -11, '#ec837b', '#ffc0a5', '#ffe8c9')
    rabbitEar(ctx, pose, -1, pearl, rose)
    rabbitEar(ctx, pose, 1, pearl, rose)
    lining(ctx, '#7ab0ad', '#635338')
  } else {
    const jade = dye(ctx, -33, 0, '#87e7d8', '#278b91', '#0d4854')
    const gold = dye(ctx, -40, -6, '#ffe99e', '#f3b443', '#fff2ad')
    fill(ctx, 'M-99 0Q-95 -20 -59 -25Q0 -40 59 -25Q95 -20 99 0Q0 -16 -99 0Z', jade, '#624632')
    for (const side of [-1, 1]) {
      ctx.save()
      ctx.scale(side, 1)
      fill(ctx, 'M12 -15Q31 -41 74 -32Q63 -27 61 -22Q80 -23 93 -10Q58 -9 12 -15Z', '#fff9e7', '#a37941', 2.2)
      fill(ctx, 'M24 -15Q38 -24 59 -26Q48 -19 24 -15M46 -14Q67 -20 80 -13Z', '#b7dbd2')
      stroke(ctx, 'M7 -10Q59 -12 98 -2', '#ffdc78', 4)
      bead(ctx, 50, -16, 7.8, '#9b682f')
      bead(ctx, 50, -16, 6, '#ffe28a')
      bead(ctx, 50, -16, 4, '#199692')
      ctx.restore()
    }
    // 金月下托着翡翠，月牙尖角与两侧的云纹分开，缩到图标尺寸仍保留轮廓。
    fill(ctx, 'M-22 -40C-8 -19 8 -19 22 -40C31 -23 16 -5 0 -5C-16 -5 -31 -23 -22 -40Z', gold, '#865a2d')
    fill(ctx, 'M0 -51Q5 -38 12 -35Q5 -25 0 -25Q-5 -25 -12 -35Q-5 -38 0 -51Z', jade, '#ffda78')
    stroke(ctx, 'M-4 -35L-1 -39', '#eeffef', 2.7)
  }
  ctx.restore()
}

// 帽尖折在帽身前。折痕和下摆共用同一个端点，绒球再从端点下垂一小段。
function santaFold(ctx: CanvasRenderingContext2D, pose: HatPose, wool: Paint) {
  const bend = pose.swing
  const lag = pose.secondary ?? 0
  const x = -106 - 2 * bend
  const y = -26 + 14 * bend
  ctx.beginPath()
  ctx.moveTo(30, -49)
  ctx.bezierCurveTo(-11, -73, -66, -96 + 5 * bend, x - 5, y - 3)
  ctx.lineTo(x + 5, y + 4)
  ctx.quadraticCurveTo(-67, -56 + 8 * bend, -49, -51)
  ctx.quadraticCurveTo(-22, -60, 30, -49)
  ctx.fillStyle = dye(ctx, -73, -32, '#ff7560', '#e82931', '#99162c')
  ctx.fill()
  ctx.strokeStyle = '#91172b'
  ctx.lineWidth = 2.8
  ctx.stroke()
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(0.38 * lag)
  ctx.translate(0, 12 + 5 * lag)
  fill(
    ctx,
    'M-17 -2Q-19 -11 -10 -12Q-6 -21 1 -16Q9 -19 13 -11Q21 -8 16 -1Q20 6 12 10Q10 18 2 16Q-4 20 -10 14Q-17 15 -16 6Q-21 2 -17 -2Z',
    wool,
    '#90605b',
  )
  fill(ctx, 'M-15 1Q-6 10 0 4Q8 8 16 -2Q15 6 10 7Q9 14 2 12Q-5 17 -8 11Q-14 11 -15 1Z', '#ccd6e1')
  bead(ctx, -6, -7, 4.5, '#ffffff')
  ctx.restore()
}

export function drawSantaHat(ctx: CanvasRenderingContext2D, pose: HatPose, layer: Layer) {
  place(ctx, pose)
  if (layer === 'back') {
    lining(ctx, '#c5cedc', '#936663')
  } else {
    const velvet = dye(ctx, -67, -12, '#ff533f', '#df1927', '#97142c')
    fill(ctx, 'M-93 -10C-85 -47 -61 -64 -40 -66Q-14 -74 26 -51C54 -37 72 -45 95 -12Z', velvet, '#8c1c25')
    fill(ctx, 'M-77 -18Q-52 -53 -12 -50Q-46 -44 -58 -17M4 -34Q29 -20 72 -22L76 -16L6 -18Z', '#920e287a')
    fill(ctx, 'M-44 -27Q-34 -44 4 -48Q-23 -39 -28 -31Z', '#ff927187')
    const wool = dye(ctx, -21, 6, '#fffefa', '#fff3dc', '#b2c3db')
    fill(
      ctx,
      'M-98 0Q-104 -14 -90 -17Q-83 -24 -72 -21Q-65 -28 -51 -24Q-35 -31 -22 -26Q-12 -32 3 -27Q15 -32 28 -26Q39 -29 51 -23Q64 -26 73 -20Q83 -22 90 -16Q103 -13 99 0Q93 6 84 0Q71 3 64 -4Q52 0 43 -6Q30 -2 20 -7Q9 -3 1 -7Q-10 -2 -21 -7Q-39 -3 -43 -6Q-53 -1 -63 -4Q-75 2 -83 0Q-92 6 -98 0Z',
      wool,
      '#8f5956',
    )
    stroke(ctx, 'M-77 -16Q-66 -14 -56 -19M-30 -20Q-16 -24 1 -21', '#ffffff', 4.7)
    // 冬青钉在帽檐上，随整顶帽子转动。
    fill(
      ctx,
      'M56 -20Q42 -18 33 -34Q40 -32 42 -40Q55 -39 56 -20M56 -20Q64 -39 80 -33Q73 -29 79 -24Q66 -17 56 -20Z',
      '#127355',
      '#155044',
      2,
    )
    bead(ctx, 54, -17, 6, '#b21922')
    bead(ctx, 63, -20, 5.5, '#da182b')
    bead(ctx, 52, -19, 2, '#ffdb88')
    santaFold(ctx, pose, wool)
  }
  ctx.restore()
}

export function drawBeret(ctx: CanvasRenderingContext2D, pose: HatPose, layer: Layer) {
  place(ctx, pose)
  const edge = '#113942'
  if (layer === 'back') {
    lining(ctx, '#0c5054', edge)
  } else {
    const felt = dye(ctx, -56, -10, '#4fcbaf', '#168f87', '#11646b', '#103846')
    fill(ctx, 'M-23 -51Q-26 -60 -34 -65Q-34 -71 -25 -70Q-14 -66 -13 -52Z', '#288c85', edge)
    fill(
      ctx,
      'M-87 -2C-126 -5 -118 -40 -83 -52C-48 -65 -15 -53 17 -52C66 -50 107 -28 98 -6Q96 1 82 1Q-15 -16 -87 -2Z',
      felt,
      edge,
      3,
    )
    fill(
      ctx,
      'M-110 -21Q-104 -47 -71 -49Q-40 -55 -22 -49Q-94 -46 -110 -21M-9 -48Q54 -51 80 -27Q34 -44 -9 -48Z',
      '#98ebc58c',
    )
    fill(ctx, 'M-96 -9Q-71 -27 -23 -29Q-65 -21 -76 -6ZM26 -23Q62 -23 92 -13L86 -5Z', '#072f437a')
    ctx.save()
    ctx.translate(-53, -10)
    ctx.rotate(-0.78 + 0.08 * pose.swing)
    fill(ctx, 'M-5 4L-4 -52H4L5 4Z', '#e7983c', '#643a25')
    stroke(ctx, 'M-1 -43V-4', '#ffd374', 2.5)
    fill(ctx, 'M-6 -52Q-19 -62 1 -81Q0 -74 8 -68Q15 -59 6 -52Z', '#533234', '#3d2630', 2)
    fill(ctx, 'M-8 -60Q-12 -65 1 -81Q0 -72 8 -68Q2 -71 -2 -62Z', '#ff6041')
    fill(ctx, 'M-7 -55H7L5 -41H-5Z', '#f4cb7a', '#654832')
    stroke(ctx, 'M-5 -46H5', '#946632', 2.4)
    ctx.restore()
    fill(
      ctx,
      'M-100 0Q-99 -12 -84 -13Q0 -28 87 -11Q100 -9 100 0Q95 5 82 0Q0 -11 -82 0Q-95 5 -100 0Z',
      '#164954',
      edge,
    )
    stroke(ctx, 'M-94 -3Q-35 -16 31 -11Q78 -8 94 -3', '#f3c066', 3)
    bead(ctx, -49, -12, 8.6, '#764d2a')
    bead(ctx, -49, -12, 6.7, '#ffce65')
    bead(ctx, -51, -14, 2.8, '#fff0b8')
  }
  ctx.restore()
}
