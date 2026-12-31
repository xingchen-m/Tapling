import type { MascotDesk } from '../../shared/model'
import type { StationCatalog, StationMode } from '../../shared/stations'
import { isComputer } from './desktop/computer'

const computers = ['rose', 'computer', 'office', 'gaming', 'terminal'] as const
const keyboards = ['rgb', 'hacker'] as const

// 旧穿搭没有模式。RGB 和终端键盘仍使用原本的三排分区拍击。
export function defaultCatMode(desk: MascotDesk): StationMode {
  return isComputer(desk) ? 'pointer' : 'rhythm'
}

export const catStations: StationCatalog = {
  defaultMode: defaultCatMode,
  groups: [
    { id: 'pointer', desks: computers },
    { id: 'typing', desks: [...keyboards, ...computers] },
    { id: 'rhythm', desks: ['bongo', 'wood', 'piano', 'arcade', 'dj', 'mahjong', ...keyboards] },
    { id: 'companion', desks: [] },
  ],
}
