import type { MascotSkin } from '../../shared/model'
import type { MascotOutfit } from '../../shared/types'
export type Look = MascotOutfit & { skin: MascotSkin }
export interface Preset {
  id: string
  name: string
  category: string
  rank: number
  look: Look
}

// 在这里增加套装。示例见 README；排名由内容维护者提供。
export const presets: readonly Preset[] = []
export const defaultLook: Look = {
  skin: 'classic',
  hat: 'none',
  face: 'none',
  scarf: 'none',
  cape: 'none',
  desk: 'wood',
}
export const slots = ['hat', 'face', 'scarf', 'cape', 'desk'] as const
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
        [p.name, p.category, p.id, String(p.rank)].some((label) => label.toLocaleLowerCase().includes(term)),
    )
    .sort((a, b) => a.rank - b.rank)
}
