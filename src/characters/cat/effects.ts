import { FixedPool } from '../../engine/render/fixedPool'
import { HeadwearMotion } from './outfits/headwear'
import { ScarfMotion } from './outfits/scarf'
import type { MascotAppearance } from '../../shared/types'
import { hearts } from '../../engine/effects/colors'
import type { VfxEvent } from './brain'
import type { Palette } from '../../engine/render/palette'
let heart: Path2D | undefined
interface GlyphFloat {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  age: number
  life: number
  kind: 'zzz' | 'mark'
  phase: number
}

const MAX_GLYPHS = 20
export class MascotVfx {
  // 三个自由端各自保留惯性，切换衣物时不会重置其他部件。
  readonly headwear = new HeadwearMotion()
  readonly scarf = new ScarfMotion()
  readonly cape = new ScarfMotion()
  private readonly glyphs = new FixedPool<GlyphFloat>(MAX_GLYPHS)
  private seed = 29
  private rand() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0
    return this.seed / 0x100000000
  }

  private mark(x: number, y: number, size: number, dx = 0, dy = -0.48) {
    this.glyphs.push({
      x,
      y,
      vx: dx,
      vy: dy,
      size,
      age: 0,
      life: 0.62,
      kind: 'mark',
      phase: this.rand() * Math.PI * 2,
    })
  }

  ingest(events: VfxEvent[], effects: MascotAppearance['effects'] = 'full') {
    if (effects === 'off') return
    for (const event of events) {
      if (event.type !== 'zzz') {
        this.mark(event.x, Math.max(-0.52, event.y), effects === 'full' ? 0.078 : 0.055)
        continue
      }
      this.glyphs.push({
        x: event.x,
        y: Math.max(-0.56, event.y),
        vx: 0.08,
        vy: -0.18,
        size: 0.13 + this.rand() * 0.04,
        age: 0,
        life: 2.0,
        kind: 'zzz',
        phase: this.rand() * Math.PI * 2,
      })
    }
  }
  update(step: number) {
    function advance(effect: { age: number; life: number }) {
      effect.age += step
      return effect.age < effect.life
    }

    this.glyphs.forEachAlive((g) => {
      if (!advance(g)) return false
      g.x += (g.vx + Math.sin(g.age * 4.2 + g.phase) * 0.06) * step
      g.y += g.vy * step
      return true
    })
  }
  hasActive() {
    return this.glyphs.hasActive()
  }
  clear() {
    this.headwear.reset()
    this.scarf.reset()
    this.cape.reset()
    this.glyphs.clear()
  }
  renderFront(ctx: CanvasRenderingContext2D, pal: Palette, dark: boolean, ink: MascotAppearance['ink']) {
    for (const g of this.glyphs.items()) {
      const p = g.age / g.life
      const alpha = p < 0.16 ? p / 0.16 : 1 - Math.pow((p - 0.16) / 0.84, 1.5)
      ctx.save()
      ctx.translate(g.x, g.y)
      ctx.globalAlpha = Math.max(0, alpha)
      if (g.kind === 'mark') {
        const r = g.size * (0.68 + 0.32 * Math.sin(p * Math.PI))
        ctx.rotate(Math.sin(g.phase + p) * 0.32)
        ctx.scale(r, r)
        ctx.fillStyle = dark ? hearts[ink].darkColor : hearts[ink].color
        heart ??= new Path2D(
          'M0 .87C-.24 .64 -1 .14 -1 -.34C-1 -.96 -.3 -1 0 -.57C.3 -1 1 -.96 1 -.34C1 .14 .24 .64 0 .87Z',
        )
        ctx.fill(heart)
      } else {
        ctx.fillStyle = dark ? '#FFFFFF' : pal.ink
        ctx.strokeStyle = dark ? 'rgba(12,12,16,0.9)' : 'rgba(255,255,255,0.9)'
        ctx.lineWidth = 0.032
        ctx.lineJoin = 'round'
        ctx.font = `700 ${g.size}px system-ui, sans-serif`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.strokeText('z', 0, 0)
        ctx.fillText('z', 0, 0)
      }
      ctx.restore()
    }
  }
}
