import type { MascotDesk } from './model'

export type StationMode = 'pointer' | 'typing' | 'rhythm' | 'companion'

export interface StationGroup {
  readonly id: StationMode
  readonly desks: readonly MascotDesk[]
  /** 单一场景可把玩法本身作为选择项，无须再显示同一张桌子的选择卡。 */
  readonly scene?: { name: string; english: string; description: string; hint: string }
}

export interface StationCatalog {
  readonly groups: readonly StationGroup[]
  defaultMode(desk: MascotDesk): StationMode
}
