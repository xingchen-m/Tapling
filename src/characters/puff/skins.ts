import type { Look } from '../../shared/look'

// 脸、手臂和尾巴共用一套配色。花纹也按同一套毛色在各个姿势下绘制。
export const puffSkins = {
  cream: {
    name: '原味奶咖', english: 'Milk Tea', backdrop: '#f6e6d4',
    pattern: 'blaze', body: '#fffdf8', fur: '#e8bf91', shade: '#edddca', stripe: '#c99467',
    cheek: '#f8ad97', ink: '#54301f', eye: '#492419', pad: '#f89283',
    shell: '#fff0d9', edge: '#dda979', accent: '#ff9d54',
  },
  caramel: {
    name: '焦糖布丁', english: 'Caramel Tabby', backdrop: '#ffe9bf',
    pattern: 'tabby', body: '#ffbc60', fur: '#ffbc60', shade: '#e89040', stripe: '#bd6026',
    cheek: '#ff946d', ink: '#582d1c', eye: '#502611', pad: '#f08274',
    shell: '#fff3d6', edge: '#da9957', accent: '#ff864c',
  },
  soot: {
    name: '煤球小猫', english: 'Tuxedo', backdrop: '#d8dcef',
    pattern: 'tuxedo', body: '#494557', fur: '#494557', shade: '#363346', stripe: '#65637a',
    cheek: '#f5909f', ink: '#221e30', eye: '#ffe277', pad: '#f58595',
    shell: '#dedff7', edge: '#a498c9', accent: '#ae83fa',
  },
} as const

export type PuffSkin = (typeof puffSkins)[keyof typeof puffSkins]

export function skinFor(id: string): PuffSkin {
  return Object.hasOwn(puffSkins, id) ? puffSkins[id as keyof typeof puffSkins] : puffSkins.cream
}

export const puffHats = [
  { id: 'none', name: 'No clip' },
  { id: 'sprout', name: 'Matcha sprout' },
  { id: 'strawberry', name: 'Berry clip' },
] as const satisfies readonly { id: Look['hat']; name: string }[]

export function upgradeLook(raw: Readonly<Record<string, unknown>>) {
  if (raw.skin !== 'matcha' && raw.skin !== 'berry') return raw
  const clip = raw.skin === 'matcha' ? 'sprout' : 'strawberry'
  return { ...raw, skin: 'cream', hat: raw.hat && raw.hat !== 'none' ? raw.hat : clip }
}
