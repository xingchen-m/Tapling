import { cat } from '../../src/characters/cat/definition'
import { catLabels } from '../../src/characters/cat/outfits/labels'
import { MASCOT_PERSONALITIES } from '../../src/engine/behavior/personalities'
import type { Look, VfxTheme } from '../../src/shared/look'
import type { MascotPersonality, MascotDesk } from '../../src/shared/model'
import type { PreviewMove } from '../../src/shared/types'
import type { Moment } from '../../src/characters/cat/actions/moments'

export interface Card {
  name: string
  look: Look
  move?: PreviewMove
  moment?: Moment['kind']
  personality?: MascotPersonality
  duration?: number
  vfxTheme?: VfxTheme
}
export const sections = {
  motion: '动作', desks: '桌面', skins: '皮肤', pieces: '装扮', sets: '套装', compare: '基础对照',
}
export type Section = keyof typeof sections
const moments = [
  ['wipe', '擦汗', 1.88], ['yawn', '打哈欠', 2.78], ['hello', '挥手', 2.02],
  ['question', '疑问', 1.45], ['printer', '复印机', 2.14], ['dream', '做梦', 3.95],
] as const
const initial = ['wood', 'bongo', 'computer'] as const
export const desks = [...initial, ...cat.wardrobe.desk!.map(x => x.id).filter(id => !initial.some(d => d === id))]

export function catalog(section: Section, skin: string, desk: MascotDesk): Card[] {
  const look = { ...cat.defaultLook, skin, desk }
  if (section === 'compare') return ['classic', 'peach'].flatMap((id, i) => initial.map(d => ({
    name: (i ? '桃桃' : '白猫') + ' · ' + catLabels[d], look: { ...look, skin: id, desk: d },
  })))
  if (section === 'desks') return desks.map(d => ({ name: catLabels[d], look: { ...look, desk: d } }))
  if (section === 'skins') return Object.entries(cat.skins).map(([id, item]) =>
    ({ name: item.name, look: { ...look, skin: id } }))
  if (section === 'pieces') return (['hat','face','scarf','cape'] as const).flatMap(slot =>
    cat.wardrobe[slot]!.filter(x => x.id !== 'none').map(x => ({
      name: catLabels[x.id] ?? x.name, look: { ...look, [slot]: x.id },
    })))
  if (section === 'sets') return cat.presets.map(p => ({
    name: '#' + p.rank + '  ' + p.name, look: p.look, vfxTheme: p.vfxTheme,
  }))
  return [
    ...(['snack','drink','read','draw','play','game','highFive','peekaboo','rhythm'] as const).map(id => cat.moves.find(m => m.id === id)!).map(({ id, name }) => ({
      name, look, move: id, duration: id === 'highFive' ? 2.1 : id === 'peekaboo' ? 3.2 : 5,
    })),
    ...moments.map(([moment, name, duration]) => ({ name, look, moment, duration })),
    ...cat.personalities.map(personality => ({
      name: '招牌动作 · ' + MASCOT_PERSONALITIES[personality].name, look, personality, move: 'manner' as const,
      duration: 3.2,
    })),
  ]
}
