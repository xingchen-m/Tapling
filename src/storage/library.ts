import { actor, currentCharacter } from '../characters/registry'
import type { Look, Preset } from '../shared/look'
import { characterKey, normalizeLook } from './look'

type List = 'favorites' | 'recent'
function array(field: string): unknown[] {
  try {
    const value = JSON.parse(localStorage.getItem(characterKey(field)) ?? '[]')
    return Array.isArray(value) ? value : []
  } catch {
    return []
  }
}
function write(field: string, value: unknown) {
  localStorage.setItem(characterKey(field), JSON.stringify(value))
}

function valid(id: string, custom: readonly Preset[]) {
  return actor.presets.some((p) => p.id === id) || custom.some((p) => p.id === id)
}
function ids(field: List, custom: readonly Preset[]) {
  const known = new Set([...actor.presets, ...custom].map((p) => p.id))
  return [...new Set(array(field).filter((id): id is string => typeof id === 'string' && known.has(id)))]
}
export const getFavorites = (custom = getCustomPresets()) => ids('favorites', custom)
export const getRecent = (custom = getCustomPresets()) => ids('recent', custom).slice(0, 8)
export function toggleFavorite(id: string) {
  const custom = getCustomPresets()
  if (!valid(id, custom)) return false
  const list = getFavorites(custom)
  const add = !list.includes(id)
  write('favorites', add ? [id, ...list] : list.filter((i) => i !== id))
  return add
}
export function recordRecent(id: string) {
  const custom = getCustomPresets()
  if (valid(id, custom)) write('recent', [id, ...getRecent(custom).filter((i) => i !== id)].slice(0, 8))
}

function isObject(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}
function nameOf(value: unknown) {
  return typeof value === 'string' ? value.trim().slice(0, 32) : ''
}
export function getCustomPresets(): Preset[] {
  const items: Preset[] = []
  const seen = new Set<string>()
  for (const entry of array('customPresets')) {
    if (
      !isObject(entry) ||
      !isObject(entry.look) ||
      typeof entry.id !== 'string' ||
      !entry.id.startsWith('user-') ||
      seen.has(entry.id)
    )
      continue
    const name = nameOf(entry.name)
    if (!name) continue
    seen.add(entry.id)
    items.push({
      id: entry.id,
      name,
      english: name,
      rank: 0,
      category: 'custom',
      look: normalizeLook(entry.look),
    })
  }
  return items
}
function store(items: Preset[]) {
  write(
    'customPresets',
    items.map(({ id, name, look }) => ({ id, name, look })),
  )
}
export function saveCustomPreset(name: string, look: Look, overwriteId?: string) {
  const items = getCustomPresets()
  const clean = nameOf(name)
  if (!clean || (overwriteId !== undefined && !items.some((p) => p.id === overwriteId)))
    throw Error('Invalid preset')
  const id = overwriteId ?? 'user-' + crypto.randomUUID()
  const item = { id, name: clean, english: clean, rank: 0, category: 'custom', look: normalizeLook(look) }
  store([item, ...items.filter((p) => p.id !== id)])
  return item
}
export function deleteCustomPreset(id: string) {
  const items = getCustomPresets()
  const remaining = items.filter((p) => p.id !== id)
  if (remaining.length === items.length) return
  store(remaining)
  write('favorites', getFavorites(remaining))
  write('recent', getRecent(remaining))
}
export function exportPreset(item: Pick<Preset, 'name' | 'look'>) {
  return JSON.stringify({
    version: 1,
    character: currentCharacter,
    name: item.name,
    look: normalizeLook(item.look),
  })
}
export function importPreset(code: string) {
  if (code.length > 8192) throw Error('Invalid code')
  const data: unknown = JSON.parse(code)
  if (
    !isObject(data) ||
    data.version !== 1 ||
    data.character !== currentCharacter ||
    !isObject(data.look) ||
    typeof data.look.skin !== 'string' ||
    !nameOf(data.name)
  )
    throw Error('Invalid code')
  return saveCustomPreset(nameOf(data.name), normalizeLook(data.look))
}
