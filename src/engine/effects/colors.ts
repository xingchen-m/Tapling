import type { MascotInk } from '../../shared/model'
export const hearts = {
  classic: { name: 'Rose', color: '#cc4662', darkColor: '#ff9aae' },
  gold: { name: 'Honey', color: '#bc6908', darkColor: '#ffc753' },
  cinnabar: { name: 'Coral', color: '#b42b19', darkColor: '#ff674c' },
  moonlight: { name: 'Periwinkle', color: '#40538c', darkColor: '#92abef' },
  frost: { name: 'Ice blue', color: '#287b98', darkColor: '#81dcff' },
} satisfies Record<MascotInk, { name: string; color: string; darkColor: string }>
export const effectColors = Object.keys(hearts) as MascotInk[]
