import type { CharacterDefinition } from '../contract'
import { createSession } from './session'
import { puffHats, puffSkins, upgradeLook } from './skins'
import { puffStations } from './stations'
import { drawThumbnail } from './thumbnail'
import { manners, type PuffMove } from './behavior'

export const puff: CharacterDefinition<PuffMove> = {
  name: '毛球',
  english: 'Puff',
  tagline: {
    name: '赶稿会炸毛，闲了就抱鱼。',
    english: 'Frantic typist. Devoted fish cuddler.',
  },
  skins: puffSkins,
  defaultLook: {
    skin: 'cream', hat: 'none', scarf: 'none', cape: 'none', face: 'none', desk: 'computer',
  },
  slots: ['hat', 'desk'],
  wardrobe: { hat: puffHats, desk: [{ id: 'computer', name: 'Doodle desk' }] },
  labels: { computer: '涂鸦键鼠桌', none: '不佩戴', sprout: '抹茶芽芽', strawberry: '草莓发夹' },
  presets: [],
  upgradeLook,
  computer: {
    defaultDesk: 'computer',
    includes: desk => desk === 'computer',
    burst: { name: '速打炸毛和停手喘气', english: 'Typing panic and cooldown' },
  },
  stations: puffStations,
  personalities: ['playful', 'lively', 'laidBack', 'shy'],
  defaultPersonality: 'playful',
  manners,
  options: { autonomous: true, petting: true, highFive: true, follow: true },
  interactions: [
    {
      field: 'petting', name: '摸头互动', english: 'Petting',
      description: '点一下会眯眼，来回轻抚会歪头蹭你。',
      hint: 'Tap for a smile or stroke back and forth for a nuzzle.',
    },
    {
      field: 'highFive', name: '逗毛球', english: 'Play with Puff',
      description: '点爪子击掌，点尾巴炸毛。在抱鱼陪伴里点小鱼，它会抱住鱼蹬腿。',
      hint: 'Tap a paw for a high five, the tail for a squeal or the fish for bunny kicks.',
    },
    {
      field: 'follow', name: '眼神跟随', english: 'Eye tracking',
      description: '视线跟随鼠标移动。', hint: 'Follow the pointer with the eyes.',
    },
  ],
  moves: [
    { id: 'manner', name: '性格招牌动作', english: 'Signature move' },
    { id: 'scream', name: '崩溃尖叫', english: 'Panic scream' },
    { id: 'kick', name: '抱鱼蹬蹬', english: 'Bunny kicks' },
  ],
  applyMirror(look, flip) {
    if (!look.controls || look.stationMode !== 'pointer') return false
    look.controls.right = look.controls.right !== flip
    return true
  },
  createSession,
  drawThumbnail,
}
