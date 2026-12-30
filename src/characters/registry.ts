import { cat } from './cat/definition'
import type { MascotBrain } from './cat/brain'
import type { renderMascotScene } from './cat/renderer'
import type { MascotVfx } from './cat/effects'
import type { MascotHit } from '../engine/geometry'
import type { PreviewMove } from '../shared/types'
import type { Look, Preset, Slot, VfxTheme } from '../shared/look'
import type { InteractionOptions } from '../shared/types'
import type { MascotPersonality } from '../shared/model'

export type CharacterBrain = Pick<
  MascotBrain,
  | 'configure'
  | 'preview'
  | 'update'
  | 'advance'
  | 'active'
  | 'idleSeconds'
  | 'snapshot'
  | 'pet'
  | 'poke'
  | 'tapPlay'
  | 'setPointer'
  | 'setDragging'
  | 'setMotionEnabled'
  | 'setEffectsEnabled'
  | 'drainVfx'
  | 'setPersonality'
  | 'dispose'
  | 'onInput'
  | 'releaseInput'
>
interface Label {
  name: string
  english: string
}
export interface CharacterDefinition {
  name: string
  english: string
  skins: Readonly<Record<string, { name: string; english: string; backdrop: string; vfxTheme?: VfxTheme }>>
  presets: readonly Preset[]
  defaultLook: Look
  slots: readonly Slot[]
  wardrobe: { [K in Slot]?: readonly { id: Look[K]; name: string }[] }
  options: Partial<InteractionOptions>
  personalities: readonly MascotPersonality[]
  defaultPersonality: MascotPersonality
  interactions: readonly (Label & { field: keyof InteractionOptions; description: string; hint: string })[]
  moves: readonly (Label & { id: PreviewMove })[]
  Brain: new (...args: ConstructorParameters<typeof MascotBrain>) => CharacterBrain
  Effects: typeof MascotVfx
  render: typeof renderMascotScene
  tap: (brain: CharacterBrain, hit: MascotHit) => void
  styleMix?: (look: Look) => void
  migrate?: (storage: Storage) => void
}

export const characters: Record<string, CharacterDefinition> = { cat }
export let currentCharacter = 'cat'
export let actor = cat
export let skins = Object.keys(actor.skins)
function availableSlots(definition: CharacterDefinition) {
  return { hat: [], face: [], scarf: [], cape: [], desk: [], ...definition.wardrobe }
}
export let wardrobe = availableSlots(actor)

export function registerCharacter(id: string, definition: CharacterDefinition) {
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

// 只切换引用，动画与缩略图由各窗口在检测到角色切换后重建。
export function activateCharacter(id: string | null) {
  const next = id && Object.hasOwn(characters, id) ? id : 'cat'
  if (next === currentCharacter) return
  currentCharacter = next
  actor = characters[next]
  skins = Object.keys(actor.skins)
  wardrobe = availableSlots(actor)
}
