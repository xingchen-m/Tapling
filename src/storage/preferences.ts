import { controlsKey, readControls } from './controls'
import { profiles, type PerformanceProfile } from '../engine/performance'
import { characterKey } from './look'
import { readStation, restoreStation } from './stations'
export { characterKey } from './look'
import { matches, type Look, type Slot } from '../shared/look'
import type { InteractionOptions, MascotLoadout } from '../shared/types'
import { effectColors } from '../engine/effects/colors'
import { actor, activateCharacter, characters, currentCharacter, wardrobe } from '../characters/registry'

export { wardrobe }
export const activityLevels = ['quiet', 'natural', 'active'] as const
export const themes = ['system', 'light', 'dark'] as const
type Theme = (typeof themes)[number]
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
  return readStation(storage).look
}

export function loadout() {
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
  const { look, mode: stationMode } = readStation()
  const kit = actor.presets.find((item) => matches(item.look, look))
  return {
    character: currentCharacter,
    stationMode,
    controls: readControls(),
    ...look,
    ...options,
    activityLevel: read(characterKey('activityLevel'), activityLevels, 'natural'),
    personality: read(characterKey('personality'), actor.personalities, actor.defaultPersonality),
    ink: read(characterKey('ink'), effectColors, kit?.ink ?? effectColors[0]),
    vfxTheme: kit?.vfxTheme ?? actor.skins[look.skin].vfxTheme,
    effects: read(characterKey('effects'), effects, 'full'),
  } satisfies MascotLoadout
}

export function wear(look: Look) {
  // 仅有一张桌子的角色，试穿、随机和衣橱都不能把陪伴场景切回办公。
  if (actor.stations && wardrobe.desk.length === 1) {
    const current = readStation()
    restoreStation(look, current.mode, current)
  } else restoreStation(look)
}
export function clearSlot(slot: Slot) {
  if (actor.slots.includes(slot)) save(slot, actor.defaultLook[slot])
}
export function clearOutfit() {
  wear({ ...actor.defaultLook, skin: readLook(localStorage).skin })
}
export function save<K extends Exclude<keyof MascotLoadout, 'character' | 'vfxTheme' | 'stationMode'>>(
  field: K,
  value: MascotLoadout[K],
) {
  if (Object.hasOwn(actor.defaultLook, field)) {
    const current = readStation()
    restoreStation({ ...current.look, [field]: value }, field === 'desk' ? undefined : current.mode, current)
  } else localStorage.setItem(characterKey(field), String(value))
}

// 快捷键另由 shortcutSettings 在系统确认注销后清除。
export function restoreDefaults() {
  restoreStation(actor.defaultLook, undefined, { last: {}, resume: undefined })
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
  localStorage.removeItem('app.dayCount')
  localStorage.removeItem('app.theme')
  localStorage.removeItem('app.performance')
  if (localStorage.getItem('inputStatus') !== 'disabled' || localStorage.getItem('input') === '1')
    localStorage.setItem('inputStatus', 'disable')
}

export function watchPreferences(update: (event: StorageEvent) => void, performanceChanged = update) {
  const refresh = (event: StorageEvent) => {
    const field = event.key
    if (field === 'app.performance') return performanceChanged(event)
    if (field === null || field === 'app.character') migratePreferences(localStorage)
    else if (
      field !== controlsKey &&
      field !== 'app.display' &&
      field !== 'app.theme' &&
      !field.startsWith(currentCharacter + '.')
    )
      return
    update(event)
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
