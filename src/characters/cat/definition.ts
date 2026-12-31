import { presets, defaultLook, slots } from './presets'
import { catSkins } from './skins'
import { MascotBrain } from './brain'
import { renderMascotScene } from './renderer'
import { prepareAtlas } from './standard/atlas'
import { MascotVfx } from './effects'
import { interactionDefaults, type PreviewMove } from './options'
import { wardrobeChoices } from './outfits/wardrobe'
import { catLabels } from './outfits/labels'
import { isComputer } from './desktop/computer'
import { wardrobeSeason } from './outfits/season'
import { personalities } from '../../engine/behavior/personalities'
import type { CharacterDefinition } from '../contract'
import { catStations } from './stations'
import { createSession } from './session'
import { drawThumbnail } from './thumbnail'
const season = wardrobeSeason()
export const cat = {
  name: '猫咪',
  english: 'Cat',
  tagline: { name: '爱拍键盘，也爱打盹', english: 'Loves typing and naps' },
  skins: catSkins,
  presets,
  defaultLook,
  slots,
  labels: catLabels,
  computer: { defaultDesk: 'computer', includes: isComputer },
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
    { id: 'draw', name: '偷偷画画', english: 'Sketch' },
    { id: 'read', name: '翻漫画', english: 'Comics' },
    { id: 'drink', name: '喝咖啡', english: 'Coffee' },
    { id: 'play', name: '拨毛线球', english: 'Yarn' },
    { id: 'snack', name: '偷吃小鱼干', english: 'Snack' },
    { id: 'game', name: '玩游戏机', english: 'Game' },
    { id: 'manner', name: '性格招牌动作', english: 'Signature move' },
    { id: 'peekaboo', name: '躲猫猫', english: 'Peekaboo' },
    { id: 'highFive', name: '亮掌击掌', english: 'High five' },
    { id: 'rhythm', name: '节奏拍爪', english: 'Drum roll' },
  ],
  personalities,
  defaultPersonality: 'playful',
  prepare: prepareAtlas,
  effects: true,
  stations: catStations,
  applyMirror(look, flip) {
    if (!look.controls) return false
    if (look.stationMode === 'typing') look.controls.right = flip
    else if (look.stationMode === 'pointer') look.controls.right = look.controls.right !== flip
    else return false
    return true
  },
  createSession,
  drawThumbnail,
  checkLook: { skin: 'peach', desk: 'rose', hat: 'none', scarf: 'none', face: 'none', cape: 'none' },
  Brain: MascotBrain,
  Effects: MascotVfx,
  render: renderMascotScene,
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
} satisfies CharacterDefinition<PreviewMove> & {
  Brain: typeof MascotBrain
  Effects: typeof MascotVfx
  render: typeof renderMascotScene
}
