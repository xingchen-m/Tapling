import type { StationMode } from '../../../shared/stations'
import type { MascotDesk } from '../../../shared/model'
import type { MascotHit } from '../../../engine/geometry'
import type { PlayPose } from '../anatomy/paws'
import type { ComputerFrame } from '../desktop/controller'
import type { Ctx, Rect } from '../standard/atlas'

// 所有位置以 P0 的 612 × 352 画布为准。桌面决定操作目标，手臂系统决定轮廓。
export type HandTarget =
  | { kind: 'up' }
  | { kind: 'mouse' | 'curve'; fx: number; fy: number }
  | { kind: 'key'; tile: Rect }
  | { kind: 'strike'; x: number; y: number }

export interface SurfaceState {
  desk: MascotDesk
  mode?: StationMode
  device: ComputerFrame
  play: PlayPose
  alpha: number
  heat: number
  reduced: boolean
  dark: boolean
}

export interface Surface {
  left: HandTarget
  right: HandTarget
  draw(ctx: Ctx): void
  hit(x: number, y: number): { device?: MascotHit['device']; nx?: number } | undefined
  feedback?(ctx: Ctx): void
}
