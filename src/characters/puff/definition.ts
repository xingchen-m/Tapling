import type { CharacterDefinition } from '../contract'
import type { PuffMove } from './anatomy'
import { createSession } from './session'
import { puffSkins } from './skins'
import { puffDesks, puffLabels, puffStations } from './stations'
import { drawThumbnail } from './thumbnail'

export const puff: CharacterDefinition<PuffMove> = {
  name: '毛球',
  english: 'Puff',
  tagline: {
    name: '粗线涂鸦小毛球，随时发疯敲键盘',
    english: 'Chunky doodle fluff with big feelings',
  },
  skins: puffSkins,
  defaultLook: {
    skin: 'cream',
    hat: 'none',
    scarf: 'none',
    cape: 'none',
    face: 'none',
    desk: 'computer',
  },
  slots: ['desk'],
  wardrobe: { desk: puffDesks },
  labels: puffLabels,
  presets: [],
  computer: {
    defaultDesk: 'computer',
    includes: (desk) => desk === 'computer',
  },
  stations: puffStations,
  effects: false,
  personalities: ['playful', 'lively', 'laidBack', 'shy'],
  defaultPersonality: 'playful',
  options: {
    autonomous: true,
    petting: true,
    highFive: true,
    follow: true,
  },
  interactions: [
    {
      field: 'petting',
      name: '摸头互动',
      english: 'Petting',
      description: '轻抚头顶会眯眼摇尾，连点四下会崩溃尖叫。',
      hint: 'Stroke for smiles, tap four times for panic.',
    },
    {
      field: 'highFive',
      name: '举爪回应',
      english: 'Cheer',
      description: '点击身体或爪子，毛球会高举肉垫欢呼。',
      hint: 'Tap the body or paw for a cheer.',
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
    { id: 'scream', name: '崩溃尖叫', english: 'Panic scream' },
    { id: 'flop', name: '仰躺蹬腿', english: 'Flop & kick' },
    { id: 'frenzy', name: '疯狂敲打', english: 'Frenzy tap' },
    { id: 'cheer', name: '举爪欢呼', english: 'Cheer' },
    { id: 'nap', name: '毛团打盹', english: 'Fluff nap' },
  ],
  applyMirror(look, flip) {
    if (!look.controls || look.stationMode !== 'pointer') return false
    look.controls.right = flip
    return true
  },
  createSession,
  drawThumbnail,
}
