import type { MascotSkin } from './model'
import type { MascotOutfit } from './types'

export type Look = MascotOutfit & { skin: MascotSkin }

export interface Preset {
  id: string
  name: string
  english: string
  category: string
  rank: number
  look: Look
}

export const slots = ['hat', 'face', 'scarf', 'cape', 'desk'] as const
export type Slot = (typeof slots)[number]
export function lookOf({ skin, hat, face, scarf, cape, desk }: Look): Look {
  return { skin, hat, face, scarf, cape, desk }
}

export function matches(a: Look, b: Look) {
  return a.skin === b.skin && slots.every((slot) => a[slot] === b[slot])
}

export function searchPresets(items: readonly Preset[], query: string, category: string) {
  const term = query.trim().toLocaleLowerCase()
  return items
    .filter(
      (p) =>
        (!category || category === p.category) &&
        [p.name, p.english, p.category, p.id, String(p.rank)].some((label) =>
          label.toLocaleLowerCase().includes(term),
        ),
    )
    .sort((a, b) => a.rank - b.rank)
}
