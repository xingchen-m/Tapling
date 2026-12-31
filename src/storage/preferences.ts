import { controlsKey, readControls } from './controls'
import { profiles, type PerformanceProfile } from '../engine/performance'
import { characterKey, normalizeLook } from './look'
export { characterKey } from './look'
import { lookOf, matches, type Look, type Slot } from '../shared/look'
import type { InteractionOptions, MascotLoadout } from '../shared/types'
import { effectColors } from '../engine/effects/colors'
import { actor, activateCharacter, characters, currentCharacter, wardrobe } from '../characters/registry'

export { wardrobe }
export const activityLevels = ['quiet', 'natural', 'active'] as const
export const themes = ['system', 'light', 'dark'] as const
export type Theme = (typeof themes)[number]
export const effects = ['off', 'subtle', 'full'] as const
function read<T extends string>(key: string, choices: readonly T[], fallback = choices[0]): T {
  const value = localStorage.getItem(key)
  return choices.find((id) => id === value) ?? fallback
}
export function getPerformanceProfile() {
  return read('app.performance', profiles)
}
export function setPerformanceProfile(profile: PerformanceProfile) {
  localStorage.setItem('app.performance', profile)
}

export function getTheme() {
  return read('app.theme', themes)
}
export function setTheme(theme: Theme) {
  localStorage.setItem('app.theme', theme)
}

export function migratePreferences(storage: Storage) {
  activateCharacter(storage.getItem('app.character'))
  actor.migrate?.(storage)
}
export function selectCharacter(id: string) {
  if (!Object.hasOwn(characters, id)) return false
  localStorage.setItem('app.character', id)
  migratePreferences(localStorage)
  return true
}

export function readLook(storage: Storage): Look {
  try {
    return normalizeLook(JSON.parse(storage.getItem(characterKey('look')) ?? '{}'))
  } catch {
    return { ...actor.defaultLook }
  }
}

export function loadout(): MascotLoadout {
  const options: InteractionOptions = {
    autonomous: false,
    mimic: false,
    surprises: false,
    petting: false,
    highFive: false,
    peekaboo: false,
    follow: false,
  }
  for (const field of Object.keys(actor.options) as (keyof InteractionOptions)[]) {
    const stored = localStorage.getItem(characterKey(field))
    options[field] = stored === null ? !!actor.options[field] : stored === 'true'
  }
  const look = readLook(localStorage)
  const kit = actor.presets.find((item) => matches(item.look, look))
  return {
    character: currentCharacter,
    controls: readControls(),
    ...look,
    ...options,
    activityLevel: read(characterKey('activityLevel'), activityLevels, 'natural'),
    personality: read(characterKey('personality'), actor.personalities, actor.defaultPersonality),
    ink: read(characterKey('ink'), effectColors, kit?.ink ?? effectColors[0]),
    vfxTheme: kit?.vfxTheme ?? actor.skins[look.skin].vfxTheme,
    effects: read(characterKey('effects'), effects, 'full'),
  }
}

export function wear(look: Look) {
  localStorage.setItem(characterKey('look'), JSON.stringify(normalizeLook(lookOf(look))))
}
export function clearSlot(slot: Slot) {
  if (actor.slots.includes(slot)) wear({ ...readLook(localStorage), [slot]: actor.defaultLook[slot] })
}
export function clearOutfit() {
  wear({ ...actor.defaultLook, skin: readLook(localStorage).skin })
}
export function save<K extends Exclude<keyof MascotLoadout, 'character' | 'vfxTheme'>>(
  field: K,
  value: MascotLoadout[K],
) {
  if (Object.hasOwn(actor.defaultLook, field)) wear({ ...readLook(localStorage), [field]: value })
  else localStorage.setItem(characterKey(field), String(value))
}

export function restoreDefaults() {
  wear(actor.defaultLook)
  for (const field of [
    ...Object.keys(actor.options),
    'personality',
    'activityLevel',
    'effects',
    'ink',
    'lastEffects',
    'shuffle',
  ])
    localStorage.removeItem(characterKey(field))
  localStorage.removeItem('app.location')
  localStorage.removeItem('app.display')
  localStorage.removeItem(controlsKey)
  localStorage.removeItem('app.hideKey')
  localStorage.removeItem('app.dayCount')
  localStorage.removeItem('app.theme')
  localStorage.removeItem('app.performance')
  if (localStorage.getItem('inputStatus') !== 'disabled' || localStorage.getItem('input') === '1')
    localStorage.setItem('inputStatus', 'disable')
}

export function watchPreferences(update: () => void, performanceChanged = update) {
  const refresh = (event: StorageEvent) => {
    const field = event.key
    if (field === 'app.performance') return performanceChanged()
    if (field === null || field === 'app.character') migratePreferences(localStorage)
    else if (
      field !== controlsKey &&
      field !== 'app.display' &&
      field !== 'app.theme' &&
      !field.startsWith(currentCharacter + '.')
    )
      return
    update()
  }
  window.addEventListener('storage', refresh)
  return () => window.removeEventListener('storage', refresh)
}

export {
  getFavorites,
  toggleFavorite,
  recordRecent,
  getRecent,
  getCustomPresets,
  saveCustomPreset,
  deleteCustomPreset,
  exportPreset,
  importPreset,
} from './library'
