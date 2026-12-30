import { presets, defaultLook, slots } from './presets'
import { catSkins } from './skins'
import { MascotBrain, tapMascot, isActive } from './brain'
import { renderMascotScene } from './renderer'
import { MascotVfx } from './effects'
import { interactionDefaults } from './options'
import { wardrobeChoices } from './outfits/wardrobe'
import { wardrobeSeason } from './outfits/season'
import { personalities } from '../../engine/behavior/personalities'
import type { CharacterDefinition } from '../registry'
const season = wardrobeSeason()
export const cat: CharacterDefinition = {
  name: '猫咪',
  english: 'Cat',
  skins: catSkins,
  presets,
  defaultLook,
  slots,
  wardrobe: {
    face: wardrobeChoices('face'),
    desk: wardrobeChoices('desk'),
    hat: wardrobeChoices('hat', season),
    scarf: wardrobeChoices('scarf', season),
    cape: wardrobeChoices('cape', season),
  },
  options: interactionDefaults,
  interactions: [
    {
      field: 'petting',
      name: '摸头互动',
      english: 'Petting',
      description: '轻抚头顶，猫咪会眯起眼睛。',
      hint: 'Stroke the head for a smile.',
    },
    {
      field: 'peekaboo',
      name: '躲猫猫',
      english: 'Peekaboo',
      description: '光标靠近时，猫咪会藏到桌后。',
      hint: 'Move close to make the cat hide.',
    },
    {
      field: 'highFive',
      name: '击掌回应',
      english: 'High five',
      description: '点击爪子或桌面，猫咪会亮出肉垫。',
      hint: 'Click a paw or the desk for a high five.',
    },
    {
      field: 'follow',
      name: '眼神跟随',
      english: 'Eye tracking',
      description: '视线跟随鼠标移动。',
      hint: 'Follow the pointer with the eyes.',
    },
  ],
  moves: [
    { id: 'peekaboo', name: '躲猫猫', english: 'Peekaboo' },
    { id: 'highFive', name: '亮掌击掌', english: 'High five' },
    { id: 'rhythm', name: '节奏拍爪', english: 'Drum roll' },
  ],
  personalities,
  defaultPersonality: 'playful',
  Brain: MascotBrain,
  Effects: MascotVfx,
  render: renderMascotScene,
  tap: tapMascot,
  isActive,
  styleMix(look) {
    if (look.hat === 'astro' || look.hat === 'box') look.face = 'none'
    if (look.cape === 'jetpack' && look.hat !== 'astro') look.cape = 'none'
    if (look.hat === 'hood' || look.hat === 'frog') look.scarf = 'none'
  },
  migrate(storage) {
    if (storage.getItem('cat.look') !== null) return
    const old = (field: string) => storage.getItem('cat.' + field) ?? storage.getItem('peach.' + field)
    const look: Record<string, string> = { ...defaultLook }
    for (const slot of slots) look[slot] = old(slot) ?? look[slot]
    look.skin =
      storage.getItem('cat.skin') ?? (storage.getItem('character') === 'peach' ? 'peach' : defaultLook.skin)
    for (const field of ['personality', 'ink', 'effects', 'lastEffects']) {
      const value = old(field)
      if (value !== null) storage.setItem('cat.' + field, value)
    }
    storage.setItem('cat.look', JSON.stringify(look))
  },
}
