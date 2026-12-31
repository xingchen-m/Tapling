import type { MascotDesk } from './model'

export type StationMode = 'pointer' | 'typing' | 'rhythm' | 'companion'

export interface StationGroup {
  readonly id: StationMode
  readonly desks: readonly MascotDesk[]
}

export interface StationCatalog {
  readonly groups: readonly StationGroup[]
  defaultMode(desk: MascotDesk): StationMode
}
