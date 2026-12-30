import type { MascotPersonality } from '../../shared/model'
import { MASCOT_PERSONALITIES } from './personalities'
// 这是动作意图，具体的落点、身体部位与环境约束由各自的执行器掌握。
const choices = {
  // 各性格的相对权重和同一动作的最短间隔（秒）。
  manner: {
    curious: 1.18,
    laidBack: 0.84,
    lively: 1.25,
    shy: 0.7,
    aloof: 0.68,
    playful: 1.3,
    cooldown: 14,
  },
  idle: {
    curious: 0.45,
    laidBack: 1.6,
    lively: 0.3,
    shy: 1.1,
    aloof: 1.7,
    playful: 0.82,
    cooldown: 0,
  },
} satisfies Record<string, Record<MascotPersonality, number> & { cooldown: number }>
export type BehaviorIntent = keyof typeof choices
export type BehaviorWeights = Partial<Record<BehaviorIntent, number>>
const intents = Object.keys(choices) as BehaviorIntent[]

export class MascotBehavior {
  private next = 0
  private ready = new Map<BehaviorIntent, number>()
  private recent: BehaviorIntent[] = []
  constructor(
    private personality: MascotPersonality = 'curious',
    private seed = Math.floor(Math.random() * 0x100000000),
  ) {}

  // Mulberry32 仅在选择和开始动作时推进，和物理、眨眼、粒子的随机序列无关。
  private random() {
    this.seed = (this.seed + 0x6d2b79f5) | 0
    let n = Math.imul(this.seed ^ (this.seed >>> 15), 1 | this.seed)
    n ^= n + Math.imul(n ^ (n >>> 7), 61 | n)
    return ((n ^ (n >>> 14)) >>> 0) / 0x100000000
  }

  setPersonality(personality: MascotPersonality) {
    if (this.personality === personality) return
    this.personality = personality
  }

  choose(now: number, weights: BehaviorWeights): BehaviorIntent | null {
    if (now < this.next) return null
    // 空集也留出短暂观察期。冷却与近期记忆则必须等执行器确认开始才计入。
    this.next = now + 0.8
    let sum = 0
    const options: [BehaviorIntent, number][] = []
    for (const intent of intents) {
      const weight = weights[intent]
      if (!weight || weight < 0 || !Number.isFinite(weight) || now < (this.ready.get(intent) ?? 0)) continue
      const repeat = this.recent[0] === intent ? 0.14 : this.recent[1] === intent ? 0.5 : 1
      sum += weight * choices[intent][this.personality] * repeat
      options.push([intent, sum])
    }
    if (!sum || !Number.isFinite(sum)) return null
    const target = this.random() * sum
    return options.find(([, limit]) => target < limit)?.[0] ?? null
  }

  start(intent: BehaviorIntent, now: number) {
    this.ready.set(intent, now + choices[intent].cooldown)
    this.recent = [intent, ...this.recent.slice(0, 1)]
    const gap = MASCOT_PERSONALITIES[this.personality].baseGap * (1 + this.random() * 0.65)
    this.next = now + gap
  }

  interrupt(now: number) {
    this.next = now + MASCOT_PERSONALITIES[this.personality].interruptGap
  }
}
