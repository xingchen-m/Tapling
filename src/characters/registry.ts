import { cat } from './cat/definition'
import { puff } from './puff/definition'
import type { CharacterDefinition } from './contract'

export const defaultCharacter = 'cat'
export const characters: Record<string, CharacterDefinition> = { cat }
export let currentCharacter = defaultCharacter
export let actor: CharacterDefinition = cat
export let skins = Object.keys(actor.skins)
function availableSlots(definition: CharacterDefinition) {
  return { hat: [], face: [], scarf: [], cape: [], desk: [], ...definition.wardrobe }
}
export let wardrobe = availableSlots(actor)

export function registerCharacter(id: string, definition: CharacterDefinition) {
  const catalog = definition.stations
  if (catalog) {
    const ids = new Set(catalog.groups.map(group => group.id))
    const desks = definition.wardrobe.desk ?? []
    const invalid = !definition.slots.includes('desk') || ids.size !== catalog.groups.length ||
      catalog.groups.some(group => (group.id === 'companion' ? group.desks.length !== 0 : !group.desks.length)
        || group.desks.some(id => !desks.some(desk => desk.id === id))) ||
      desks.some(({ id }) => !catalog.groups.some(group => group.id === catalog.defaultMode(id) && group.desks.includes(id)))
    if (invalid) throw Error('Invalid station catalog: ' + id)
  }
  if (
    !/^[a-z][a-z0-9_-]*$/.test(id) ||
    id === 'app' ||
    Object.hasOwn(characters, id) ||
    !Object.hasOwn(definition.skins, definition.defaultLook.skin) ||
    !definition.slots.every((slot) =>
      definition.wardrobe[slot]?.some((choice) => choice.id === definition.defaultLook[slot]),
    )
  )
    throw Error('Invalid character: ' + id)
  characters[id] = definition
}

registerCharacter('puff', puff)

// 只切换引用，动画与缩略图由各窗口在检测到角色切换后重建。
export function activateCharacter(id: string | null) {
  const next = id && Object.hasOwn(characters, id) ? id : defaultCharacter
  if (next === currentCharacter) return
  currentCharacter = next
  actor = characters[next]
  skins = Object.keys(actor.skins)
  wardrobe = availableSlots(actor)
}

// 同一窗口的角色卡片、缩略图和舞台共享准备工作。失败后允许下一次选择重试。
const preparations = new WeakMap<CharacterDefinition, Promise<void> | null>()
export function prepareCharacter(definition: CharacterDefinition) {
  if (!definition.prepare) return
  if (preparations.has(definition)) return preparations.get(definition)
  const pending = Promise.resolve().then(() => definition.prepare!()).then(
    () => { preparations.set(definition, null) },
    error => {
      preparations.delete(definition)
      throw error
    },
  )
  preparations.set(definition, pending)
  return pending
}
