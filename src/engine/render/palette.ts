const day = { ink: '#191716', shadow: 'rgba(22, 21, 20, 0.2)' }
const night = { ink: '#F4F1EA', shadow: 'rgba(10, 10, 14, 0.44)' }
export type Palette = typeof day
export function getPalette(dark: boolean) {
  return dark ? night : day
}
