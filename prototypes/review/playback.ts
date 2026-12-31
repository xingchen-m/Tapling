import { isComputer, isFullDesk } from '../../src/characters/cat/desktop/computer'
import { Scene, key } from './scene'
import type { Card } from './catalog'

const sweep = [[0,0],[-1,-1],[1,-1],[1,1],[-1,1],[0,0]]
const strikes = ['KeyA','KeyK','KeyD','KeyL','KeyQ','KeyI','KeyW','KeyK','KeyF','KeyJ','KeyA','KeyL']
const pads = ['KeyW','KeyS','KeyA','KeyD','Digit1','Digit6','KeyE','Space','KeyQ','KeyR','KeyA','KeyD']
const full = ['Escape','KeyS','KeyA','KeyD','Digit1','Backspace','KeyE','Space','Tab','KeyR','KeyA','KeyD']

// 演示时间只决定输入时刻。掌形、回弹、抢占、键光和鼠标位置仍由正式渲染链处理。
export class Playback {
  private prev = new Set<string>()
  private mouse = false
  readonly scene: Scene
  time = 0
  constructor(canvas: HTMLCanvasElement, readonly card: Card, mirror = false) {
    this.scene = new Scene(canvas, card, mirror)
  }
  frame(t: number, interrupt = false, skipPaint = false) {
    const pc = isComputer(this.card.look.desk)
    const keys = isFullDesk(this.card.look.desk) ? full : pc ? pads : strikes
    const dt = Math.max(0, t - this.time)
    this.time = t
    const down = new Set<string>()
    let click = false
    if (!this.card.duration) {
      const f = Math.max(0, Math.min(5, (t - 0.3) * 1.02))
      const i = Math.min(4, Math.floor(f)), u = (1 - Math.cos((f - i) * Math.PI)) / 2
      const [x, y] = sweep[i], [nx,ny] = sweep[i+1]
      if (pc) this.scene.input({type: 'mouseMove', positioned: true, nx: x + (nx-x)*u, ny: y + (ny-y)*u})
      const n = (t - 0.34) / 0.37
      if (n >= 0 && n < keys.length && n % 1 < 0.60) down.add(keys[Math.floor(n)])
      if (t > 4.95 && t < 5.50) {
        down.add('KeyW')
        down.add('KeyK')
      }
      click = pc && ((t > 0.93 && t < 1.34) || (t > 2.88 && t < 3.4) || (t > 4.95 && t < 5.5))
    } else if (interrupt) {
      const start = Math.min(this.card.duration * 0.46, 2.26)
      const n = (t - start) / 0.31
      if (n >= 0 && n < 4 && n % 1 < 0.65) down.add(keys[Math.floor(n)])
      click = pc && n >= 0 && n < 1
    }
    for (const code of this.prev) if (!down.has(code)) this.scene.input(key(code, false))
    for (const code of down) if (!this.prev.has(code)) this.scene.input(key(code, true))
    if (click !== this.mouse) this.scene.input({ type: click ? 'mouseDown' : 'mouseUp', button: 'left' })
    this.prev = down
    this.mouse = click
    this.scene.draw(dt, skipPaint)
  }
  dispose() {
    this.scene.dispose()
  }
}
