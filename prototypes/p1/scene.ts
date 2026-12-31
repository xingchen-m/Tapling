import { renderer, type Skin } from '../p0/render'
import { catLayer, height, leftPalm, loadPair, strikePose, width } from './cat'
import { furniture, type Press, type Table } from './tables'
import { trace } from './view'

export interface Frame extends Press {
  x: number
  y: number
  buttons: string[]
  keys: number[]
  hand: number
  face: number
}

const contact = {
  wood: { left: strikePose(0.62, 0.60), right: 'hand/13' },
  bongo: { left: strikePose(0.72, 0.75), right: 'hand/12' },
}

function twoPaws(canvas: HTMLCanvasElement, skin: Skin, body: HTMLCanvasElement, raise: ReturnType<typeof leftPalm>, desk: Table) {
  const ctx = canvas.getContext('2d')!
  const palms = contact[desk]
  let last = -1
  return (pose: Frame) => {
    const { left, right, face } = pose
    const id = (face + 1) * 4 + Number(left) + 2 * Number(right)
    if (last === id) return
    last = id
    ctx.clearRect(0, 0, width, height)
    if (desk === 'wood') ctx.drawImage(body, 62, 0, 511, height, 62, 0, 511, height)
    else ctx.drawImage(body, 0, 0)
    if (!left) raise(ctx)
    if (!right) ctx.drawImage(skin.images.up, 0, 0)
    furniture(ctx, desk, pose)
    if (left) palms.left(ctx, skin)
    if (right) ctx.drawImage(skin.images[palms.right], 0, 0)
    if (face >= 0) ctx.drawImage(skin.images['face/' + face], 0, 0)
  }
}

type Desk = Table | 'pc'
export type Cells = Record<Desk, [HTMLCanvasElement, HTMLCanvasElement]>

export async function scenes(cells: Cells) {
  const pair = await loadPair()
  const bodies = pair.map(catLayer)
  document.body.style.setProperty('--trace', trace(bodies[0]))
  const lifted = pair.map(leftPalm)
  const paint = (['wood', 'bongo'] as const).flatMap(desk =>
    pair.map((skin, row) => twoPaws(cells[desk][row], skin, bodies[row], lifted[row], desk)),
  )
  // 电脑桌保留 P0 的原始渲染顺序、图层和输入参数，可以直接在两版之间对照。
  const setup = () => renderer(cells.pc[0], pair[0], cells.pc[1], pair[1])
  let pc = setup()
  let current: Frame
  function draw(pose: Frame) {
    current = pose
    for (const render of paint) render(pose)
    pc(pose.x, pose.y, pose.buttons, pose.keys, pose.hand, pose.face)
  }
  const lost = new Set()
  for (const canvas of cells.pc) {
    canvas.addEventListener('webglcontextlost', e => {
      e.preventDefault()
      lost.add(canvas)
    })
    canvas.addEventListener('webglcontextrestored', () => {
      lost.delete(canvas)
      if (lost.size) return
      pc = setup()
      draw(current)
    })
  }
  return draw
}
