import { actor, currentCharacter, skins, wardrobe } from '../characters/registry'
import type { Look } from '../shared/look'
export function characterKey(field: string) {
  return currentCharacter + '.' + field
}
export function normalizeLook(input: unknown): Look {
  const result = { ...actor.defaultLook }
  if (!input || typeof input !== 'object' || Array.isArray(input)) return result
  const raw = input as Record<string, unknown>
  const data = actor.upgradeLook?.(raw) ?? raw
  if (typeof data.skin === 'string' && skins.includes(data.skin)) result.skin = data.skin
  for (const slot of actor.slots) {
    const item = wardrobe[slot].find((it) => it.id === data[slot])
    if (item) Object.assign(result, { [slot]: item.id })
  }
  return result
}
