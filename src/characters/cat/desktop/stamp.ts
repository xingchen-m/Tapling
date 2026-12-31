import type { ComputerFrame } from './controller'
import type { KeyPosition } from './computer'

const capColors = ['', '#ff90ae', '#63e3d2', '#ffce58']

// 两列沿键盘外侧交错上浮。全键盘占满下沿，起点要在最上排之外，避免浮字沿键心穿过脸。
export function paintStamps(
  c: CanvasRenderingContext2D, f: ComputerFrame, alpha: number, bottom: number,
  ink: string, accent: string, text: string,
  keys?: readonly KeyPosition[],
) {
  if (!alpha || !f.settings.bubbles) return
  for (let n = f.stamps.length - 1; n >= 0; n--) {
    const age = (f.now - f.stamps[n].at) * f.settings.capSpeed / 100
    const x = n % 2 ? 580 : 528
    // 远端浮字从耳朵上方升起。按键决定起点，收爪时已出现的浮字不会跟着掉下来。
    const high = keys?.[f.stamps[n].index].edge === 'outer' && f.stamps[n].label !== '•'
    const y = (high ? 34 : bottom) - age * 135 - n * 29
    paintStamp(c, f, n, x, y, age, alpha, ink, accent, text)
  }
}

function paintStamp(
  c: CanvasRenderingContext2D, f: ComputerFrame, n: number, x: number, y: number, age: number,
  alpha: number, ink: string, accent: string, text: string,
) {
  const color = capColors[f.settings.capColor]
  const stamp = f.stamps[n]
  const scale = 0.78 + 0.22 * Math.min(1, age * 18) + 0.1 * Math.sin(Math.PI * Math.min(1, age * 9))
  c.save()
  c.globalAlpha *= alpha * Math.max(0, Math.min(1, (0.72 - age) * 3.8)) * (1 - n * 0.16)
  c.translate(x, y)
  const zoom = scale * f.settings.capSize * 222 / 10000
  c.scale(f.settings.right ? -zoom : zoom, zoom)
  if (stamp.label === '•') {
    c.beginPath()
    c.arc(0, 0, 4.2, 0, Math.PI * 2)
    c.fillStyle = color || accent
    c.fill()
    c.lineWidth = 2.2
    c.strokeStyle = ink
    c.stroke()
  } else {
    c.font = '800 13.5px system-ui'
    c.textBaseline = 'middle'
    c.textAlign = 'center'
    c.lineJoin = 'round'
    c.lineWidth = 3.6
    c.strokeStyle = ink
    const width = Math.min(20, 39 / zoom)
    c.strokeText(stamp.label, 0, 0, width)
    c.fillStyle = color || text
    c.fillText(stamp.label, 0, 0, width)
  }
  c.restore()
}
