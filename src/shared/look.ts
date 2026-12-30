import type { MascotSkin, MascotInk } from './model'
import type { MascotOutfit } from './types'

export type Look = MascotOutfit & { skin: MascotSkin }

export interface Preset {
  id: string
  name: string
  english: string
  category: string
  rank: number
  look: Look
  vfxTheme?: VfxTheme
  ink?: MascotInk
}

export type VfxTheme = 'rainbow' | 'matrix' | 'coins' | 'stars' | 'sparks' | 'jets'
export const slots = ['hat', 'face', 'scarf', 'cape', 'desk'] as const
export type Slot = (typeof slots)[number]
export function lookOf({ skin, hat, face, scarf, cape, desk }: Look): Look {
  return { skin, hat, face, scarf, cape, desk }
}

export function matches(a: Look, b: Look) {
  return a.skin === b.skin && slots.every((slot) => a[slot] === b[slot])
}

export interface Library {
  favorites: readonly string[]
  recent: readonly string[]
  custom: readonly Preset[]
}

export function searchPresets(items: readonly Preset[], query: string, category: string, library?: Library) {
  const term = query
    .trim()
    .toLocaleLowerCase()
    .replace(/^#(?=\d)/, '')
  let source = items
  if (category === 'custom') source = library?.custom ?? []
  else if (category === 'favorites' || category === 'recent') {
    const map = new Map([...items, ...(library?.custom ?? [])].map((item) => [item.id, item]))
    source = (library?.[category] ?? []).flatMap((id) => map.get(id) ?? [])
  } else if (category) source = items.filter((p) => p.category === category)

  const result = source.filter((p) =>
    [p.name, p.english, p.category, p.id, p.rank ? String(p.rank) : ''].some((label) =>
      label.toLocaleLowerCase().includes(term),
    ),
  )
  return category === 'recent' || category === 'favorites' || category === 'custom'
    ? result
    : result.sort((a, b) => a.rank - b.rank)
}
