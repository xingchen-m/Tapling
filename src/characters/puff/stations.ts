import type { StationCatalog } from '../../shared/stations'

export const puffDesks = [
  { id: 'computer', name: 'Doodle desk' },
  { id: 'wood', name: 'Study desk' },
] as const

export const puffLabels = {
  computer: '涂鸦键鼠桌',
  wood: '极简木桌',
} as const

export const puffStations: StationCatalog = {
  defaultMode: (desk) => (desk === 'computer' ? 'pointer' : 'typing'),
  groups: [
    { id: 'pointer', desks: ['computer'] },
    { id: 'typing', desks: ['computer', 'wood'] },
    { id: 'companion', desks: [] },
  ],
}
