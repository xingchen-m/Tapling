import type { MascotHat, MascotFace, MascotPersonality } from '../../../shared/model'

const hats = {
  box: 'peek',
  headphones: 'dance',
  crown: 'bow',
  frog: 'hop',
  wizard: 'fish',
  caishen: 'fortune',
  sleepcap: 'pillow',
} as const
type Surprise = (typeof hats)[keyof typeof hats] | 'shades'
export interface SurpriseFrame {
  kind: Surprise
  time: number
  weight: number
  beat: number
}

export class Surprises {
  private kind?: Surprise
  private next = 0
  private cooldown = new Map<Surprise, number>()
  private start?: number

  configure(hat?: MascotHat, face?: MascotFace) {
    const kind =
      hat && Object.hasOwn(hats, hat)
        ? hats[hat as keyof typeof hats]
        : face === 'shades'
          ? 'shades'
          : undefined
    if (this.kind !== kind) this.stop()
    this.kind = kind
  }
  stop() {
    this.start = undefined
  }
  get playing() {
    return this.start !== undefined
  }
  sample(
    now: number,
    idle: number,
    mood: MascotPersonality,
    random: () => number,
  ): SurpriseFrame | undefined {
    const kind = this.kind
    if (!kind) return
    if (this.start === undefined) {
      // 每隔一段时间才有一次机会，概率与刷新率无关。
      if (idle < 5 || idle > 42 || now < this.next || now < (this.cooldown.get(kind) ?? 0)) return
      this.next = now + 13
      if (random() > (mood === 'playful' || mood === 'lively' ? 0.4 : 0.24)) return
      this.cooldown.set(kind, now + 100)
      this.start = now
    }
    const time = (now - this.start) / 2.6
    if (time >= 1) {
      this.stop()
      return
    }
    const weight = Math.min(1, time * 5, (1 - time) * 5)
    return { kind, time, weight, beat: Math.sin(time * Math.PI * 8) * weight }
  }
}

export function drawSurprise(c: CanvasRenderingContext2D, { kind, time, weight, beat }: SurpriseFrame) {
  if (kind !== 'fish' && kind !== 'fortune' && kind !== 'pillow') return
  c.save()
  c.globalAlpha *= weight
  c.lineWidth = 0.019
  c.strokeStyle = '#694340'
  if (kind === 'pillow') {
    c.translate(-0.28, 0.39 + (1 - weight) * 0.33)
    c.rotate(0.15)
    c.fillStyle = '#d3d9ff'
    c.beginPath()
    c.roundRect(-0.41, -0.128, 0.82, 0.256, 0.114)
    c.fill()
    c.stroke()
    c.strokeStyle = '#fffaf9'
    c.setLineDash([0.036, 0.03])
    c.strokeRect(-0.3, -0.074, 0.6, 0.148)
  } else {
    c.translate(0.79 - 0.26 * Math.cos(time * Math.PI), -0.46 + 0.56 * Math.cos(time * Math.PI * 2))
    c.rotate(beat * 0.29)
    c.fillStyle = kind === 'fish' ? '#ff9953' : '#ffcc45'
    c.beginPath()
    if (kind === 'fish') {
      c.moveTo(-0.086, 0)
      c.lineTo(-0.211, -0.082)
      c.lineTo(-0.211, 0.082)
      c.closePath()
      c.moveTo(0.123, 0)
      c.ellipse(0, 0, 0.123, 0.08, 0, 0, 2 * Math.PI)
    } else {
      c.arc(0, 0, 0.126, 0, 2 * Math.PI)
    }
    c.fill()
    c.stroke()
    if (kind === 'fish') {
      c.fillStyle = '#533139'
      c.beginPath()
      c.arc(0.063, -0.014, 0.017, 0, 2 * Math.PI)
      c.fill()
    } else {
      c.strokeStyle = '#d68421'
      c.strokeRect(-0.04, -0.04, 0.08, 0.08)
    }
  }
  c.restore()
}
