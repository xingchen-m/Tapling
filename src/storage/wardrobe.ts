import { actor, skins, wardrobe } from '../characters/registry'
import { matches, type Look } from '../shared/look'

export type ShuffleMode = 'popular' | 'mix'
export function randomLook(current: Look, mode: ShuffleMode = 'popular', rng = Math.random): Look {
  const pick = <T>(items: readonly T[]) => items[Math.floor(rng() * items.length)]
  const other = actor.presets.filter((item) => !matches(item.look, current))
  if (mode === 'popular' && other.length) return pick(other).look
  const look = { ...actor.defaultLook, skin: pick(skins) }
  for (const slot of actor.slots) {
    const available = wardrobe[slot].filter((item) => item.id !== 'none')
    const chance = { hat: 1, face: 0.48, scarf: 0.62, cape: 0.35, desk: 1 }[slot]
    if (available.length && rng() < chance) Object.assign(look, { [slot]: pick(available).id })
  }
  actor.styleMix?.(look)
  // 有限回退，单一套装或固定随机种子也不会死循环。
  if (matches(look, current)) {
    const skin = skins.find((id) => id !== current.skin)
    if (skin) look.skin = skin
    else {
      for (const slot of actor.slots) {
        const alt = wardrobe[slot].find((option) => option.id !== current[slot] && option.id !== 'none')
        if (alt) {
          Object.assign(look, { [slot]: alt.id })
          break
        }
      }
      if (matches(look, current) && other.length) return other[0].look
    }
  }
  return look
}

export class LookHistory {
  private stack: Look[] = []
  private current?: Look
  observe(look: Look) {
    if (this.current) {
      if (matches(this.current, look)) return
      if (this.stack.length >= 50) this.stack.shift()
      this.stack.push(this.current)
    }
    this.current = look
  }
  get canUndo() {
    return this.stack.length > 0
  }
  undo() {
    const previous = this.stack.pop()
    if (previous) this.current = previous
    return previous
  }
}
