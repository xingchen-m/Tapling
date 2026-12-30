import { slots, lookOf, type Look } from '../characters/cat/presets'
import { interactionDefaults } from '../characters/cat/options'
import type { MascotLoadout } from '../shared/types'
import { personalities } from '../engine/behavior/personalities'
import { wardrobeChoices } from '../characters/cat/outfits/wardrobe'
import { wardrobeSeason } from '../characters/cat/outfits/season'
import { effectColors } from '../engine/effects/colors'
import { actor, currentCharacter, skins } from '../characters/registry'

export const effects = ['off', 'subtle', 'full'] as const
const season = wardrobeSeason()
export const wardrobe = {
  face: wardrobeChoices('face'),
  desk: wardrobeChoices('desk'),
  hat: wardrobeChoices('hat', season),
  scarf: wardrobeChoices('scarf', season),
  cape: wardrobeChoices('cape', season),
}

function read<T extends string>(key: string, choices: readonly T[], fallback = choices[0]): T {
  const value = localStorage.getItem(key)
  return choices.find((id) => id === value) ?? fallback
}

const key = currentCharacter + '.'
const lookKey = key + 'look'
export function migratePreferences(storage: Storage) {
  if (storage.getItem(lookKey) !== null) return
  const old = (field: string) => storage.getItem(key + field) ?? storage.getItem('peach.' + field)
  const look: Record<string, string> = { ...actor.defaultLook }
  for (const slot of slots) look[slot] = old(slot) ?? look[slot]
  look.skin =
    storage.getItem(key + 'skin') ?? (storage.getItem('character') === 'peach' ? 'peach' : actor.defaultSkin)
  for (const field of ['personality', 'ink', 'effects', 'lastEffects']) {
    const value = old(field)
    if (value !== null) storage.setItem(key + field, value)
  }
  storage.setItem(lookKey, JSON.stringify(look))
}
export function readLook(storage: Storage): Look {
  const result = { ...actor.defaultLook }
  try {
    const data = JSON.parse(storage.getItem(lookKey) ?? '{}')
    if (skins.includes(data?.skin)) result.skin = data.skin
    for (const slot of slots) {
      if (wardrobe[slot].some((item) => item.id === data?.[slot]))
        Object.assign(result, { [slot]: data[slot] })
    }
  } catch {
    return { ...actor.defaultLook }
  }
  return result
}

export function loadout(): MascotLoadout {
  const options = { ...interactionDefaults }
  for (const field of Object.keys(options) as (keyof typeof options)[]) {
    options[field] = localStorage.getItem(key + field) !== 'false'
  }
  return {
    character: currentCharacter,
    ...readLook(localStorage),
    ...options,
    personality: read(key + 'personality', personalities, actor.defaultPersonality),
    ink: read(key + 'ink', effectColors),
    effects: read(key + 'effects', effects, 'full'),
  }
}

// 整套穿戴只写一次，另一个窗口不会看到中间组合。
export function wear(look: Look) {
  localStorage.setItem(lookKey, JSON.stringify(lookOf(look)))
}
export function save<K extends Exclude<keyof MascotLoadout, 'character'>>(field: K, value: MascotLoadout[K]) {
  if (Object.hasOwn(actor.defaultLook, field)) wear({ ...readLook(localStorage), [field]: value })
  else localStorage.setItem(key + field, String(value))
}

export function restoreDefaults() {
  wear(actor.defaultLook)
  for (const field of [...Object.keys(interactionDefaults), 'personality', 'effects', 'ink', 'lastEffects'])
    localStorage.removeItem(key + field)
  // 授权尚未完成时也要取消，防止返回系统设置后自动恢复。
  if (localStorage.getItem('inputStatus') !== 'disabled' || localStorage.getItem('input') === '1')
    localStorage.setItem('inputStatus', 'disable')
}

export function watchPreferences(update: () => void) {
  const refresh = (event: StorageEvent) => {
    if (event.key === null || event.key.startsWith(currentCharacter + '.')) update()
  }
  window.addEventListener('storage', refresh)
  return () => window.removeEventListener('storage', refresh)
}
