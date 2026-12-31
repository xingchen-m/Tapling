import { isFullDesk } from '../desktop/computer'
import { arcade, turntables } from './console'
import { keyboardSurface } from './keyboard'
import { tea } from './tea'
import { workstation } from './workstation'
import type { Surface, SurfaceState } from './types'

export function variantSurface(state: SurfaceState): Surface {
  const { desk } = state
  if (isFullDesk(desk)) return workstation(state, desk)
  switch (desk) {
    case 'piano':
    case 'rgb':
    case 'hacker':
      return keyboardSurface(state, desk)
    case 'dj': return turntables(state)
    case 'arcade': return arcade(state)
    case 'mahjong': return tea(state)
    default: throw new Error('请从统一桌面入口加载 ' + desk)
  }
}
