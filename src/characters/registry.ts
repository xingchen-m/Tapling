import { presets, defaultLook } from './cat/presets'
import { catSkins } from './cat/skins'
import { MascotBrain, tapMascot, isActive } from './cat/brain'
import { renderMascotScene } from './cat/renderer'
import { MascotVfx } from './cat/effects'

// 角色入口。新角色在此注册自己的行为、绘制与皮肤，换肤无需重建行为实例。
export const characters = {
  cat: {
    skins: catSkins,
    presets,
    defaultLook,
    defaultSkin: 'classic',
    defaultPersonality: 'playful',
    Brain: MascotBrain,
    Effects: MascotVfx,
    render: renderMascotScene,
    tap: tapMascot,
    isActive,
  },
} as const
export const currentCharacter = 'cat'
export const actor = characters[currentCharacter]
export const skins = Object.keys(actor.skins) as (keyof typeof actor.skins)[]
