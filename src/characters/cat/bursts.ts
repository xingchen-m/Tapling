import type { MascotEffects } from '../../shared/model'
import type { VfxTheme } from '../../shared/look'
import type { MascotSnapshot } from './brain'

const candy = ['#ff5786', '#ffb63c', '#ffe868', '#44e0a4', '#58bdff', '#b895ff']
const jet = ['#57e9ff', '#bdfaff', '#fff6ce']
const strokes: Partial<Record<VfxTheme, string>> = {
  matrix: '#00bd6c',
  coins: '#b66b00',
  sparks: '#ee9004',
}
const capacity = 32
const newParticle = () => ({
  x: 0,
  y: 0,
  vx: 0,
  vy: 0,
  life: 0,
  span: 1,
  r: 0,
  phase: 0,
  color: '',
  kind: 'stars' as VfxTheme,
})
let star: Path2D | undefined, bolt: Path2D | undefined, coin: Path2D | undefined

// 循环复用固定数量的粒子。一次绘制最多响应最后一拍，不补播后台输入。
export class BurstPool {
  private readonly particles = Array.from({ length: capacity }, newParticle)
  private cursor = 0
  private seed = 73
  count = 0
  private rand() {
    this.seed = (Math.imul(1664525, this.seed) + 1013904223) >>> 0
    return this.seed / 4294967296
  }
  clear() {
    for (let i = 0; i < capacity; i++) this.particles[i].life = 0
    this.count = 0
  }
  emit(snap: Readonly<MascotSnapshot>, kind: VfxTheme, level: MascotEffects) {
    if (level === 'off') return
    const jets = kind === 'jets'
    const n = level === 'subtle' ? (jets ? 2 : 1) : snap.comboHeat > 0.65 ? 6 : 4
    for (let i = 0; i < n; i++) {
      const g = this.particles[this.cursor]
      this.cursor = (this.cursor + 1) % capacity
      if (g.life <= 0) this.count++
      const side = jets ? (i % 2 ? 1 : -1) : snap.pianoKey < 7 ? -1 : 1
      g.kind = kind
      g.x = side * (jets ? 0.76 : 0.44) + (this.rand() - 0.5) * 0.14
      g.y = jets ? 0.32 : 0.39 + side * 0.065
      g.vx = side * (0.19 + this.rand() * 0.83)
      g.vy = jets ? 0.65 + snap.comboHeat * 0.65 + this.rand() * 0.4 : -0.92 - this.rand() * 1.24
      g.life = g.span = (jets ? 0.22 : 0.4) + this.rand() * 0.18
      g.phase = this.rand() * 6.28
      g.r = (0.039 + 0.027 * this.rand()) * (level === 'subtle' ? 0.74 : 1)
      g.color =
        kind === 'rainbow'
          ? candy[Math.floor(this.rand() * 6)]
          : jets
            ? jet[i % 3]
            : kind === 'stars'
              ? '#99e7ff'
              : '#ffdf38'
    }
  }
  update(dt: number) {
    for (let i = 0; i < capacity; i++) {
      const g = this.particles[i]
      if (g.life <= 0) continue
      g.life -= dt
      if (g.life <= 0) {
        this.count--
        continue
      }
      g.x += g.vx * dt
      g.y += g.vy * dt
      if (g.kind !== 'matrix' && g.kind !== 'jets') g.vy += dt * 4.25
    }
  }
  draw(ctx: CanvasRenderingContext2D) {
    // 同主题粒子共享描边；保留原池顺序，避免改变半透明叠绘。
    ctx.save()
    let theme: VfxTheme | undefined
    let color: string | undefined
    for (let i = 0; i < capacity; i++) {
      const g = this.particles[i]
      if (g.life <= 0) continue
      if (theme !== g.kind) {
        theme = g.kind
        if (theme !== 'jets') {
          ctx.lineWidth = theme === 'matrix' ? 0.34 : 0.16
          ctx.strokeStyle = strokes[theme] ?? '#fffdf2'
        }
      }
      const fill = theme === 'matrix' ? '#00cd77' : g.color
      if (fill !== color) ctx.fillStyle = color = fill
      const t = g.life / g.span
      const r = g.r * (0.55 + 0.45 * t)
      ctx.save()
      ctx.globalAlpha *= Math.min(1, t * 2.5)
      ctx.translate(g.x, g.y)
      ctx.scale(r, r)
      switch (g.kind) {
        case 'jets':
          ctx.rotate(-Math.atan2(g.vx, g.vy))
          ctx.beginPath()
          ctx.ellipse(0, 0, 0.45, 1.7 * t, 0, 0, Math.PI * 2)
          ctx.fill()
          break
        case 'matrix':
          if (g.phase < 3.14) ctx.strokeRect(-0.53, -0.87, 1.06, 1.74)
          else {
            ctx.fillRect(-0.18, -0.98, 0.36, 1.96)
            ctx.fillRect(-0.55, -0.98, 0.55, 0.32)
          }
          break
        case 'coins':
          coin ??= new Path2D('M1 0A1 1 0 1 0 -1 0A1 1 0 1 0 1 0 M-.31 -.31H.31V.31H-.31Z')
          ctx.scale(0.3 + 0.7 * Math.abs(Math.cos(g.phase + t * 6)), 1)
          ctx.fill(coin, 'evenodd')
          ctx.stroke(coin)
          break
        case 'sparks':
          bolt ??= new Path2D('M.16 -1.6L-.91 .18H-.12L-.42 1.55L1 -.32H.24L.75 -1.6Z')
          ctx.rotate(g.phase * 0.45 - 1.35)
          ctx.fill(bolt)
          ctx.stroke(bolt)
          break
        default:
          star ??= new Path2D(
            'M0 -1.15L.32 -.39L1.12 -.32L.52 .24L.7 1.08L0 .64L-.7 1.08L-.52 .24L-1.12 -.32L-.32 -.39Z',
          )
          ctx.rotate(g.phase + t * 3)
          ctx.fill(star)
          ctx.stroke(star)
      }
      ctx.restore()
    }
    ctx.restore()
  }
}
