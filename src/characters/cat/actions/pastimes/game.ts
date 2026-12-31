import { ink, paper, type PropPose } from './art'

export function game(t: number): PropPose {
  const wave = Math.sin(t * Math.PI * 6)
  const y = 0.38 + wave * 0.022
  return {
    left: { x: 206, y: 241 - 3 * wave, turn: 0.76 - 0.08 * wave },
    right: { x: 367, y: 274 + 5 * wave, turn: -0.76 - 0.07 * wave },
    paint(art) {
      art.box(-0.51, y, 1.02, 0.41, '#403c51')
      art.box(-0.5, y, 0.204, 0.41, '#65d4e7')
      art.box(0.296, y, 0.204, 0.41, '#ff7764')
      art.box(-0.25, y + 0.045, 0.5, 0.315, '#c4eeb7')
      art.line([[-0.225, y + 0.27], [0.21, y + 0.27]], '#427758')
      art.oval(0.15 * wave, y + 0.215 - (1 - wave * wave) * 0.105, 0.045, 0.045, '#f97d49')
      for (const side of [-1, 1]) {
        art.oval(0.397 * side, y + 0.11, 0.043, 0.043, ink)
        art.oval(0.397 * side, y + 0.24, 0.024, 0.024, paper)
      }
    },
  }
}
