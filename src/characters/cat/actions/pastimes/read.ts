import { ease, paper, type PropPose } from './art'

export function read(t: number): PropPose {
  const turn = Math.cos(ease((t - 0.38) / 0.27) * Math.PI)
  return {
    left: { x: 200, y: 244, turn: 0.76 },
    right: { x: 358 - 40 * (1 - turn * turn), y: 274 - 22 * (1 - turn * turn), turn: -0.81 * turn * turn },
    paint(art) {
      art.box(-0.54, 0.31, 1.08, 0.48, '#806255')
      for (const x of [-0.5, 0]) {
        art.box(x, 0.31, 0.5, 0.43, paper)
        for (let i = 0; i < 4; i++) {
          const y = 0.39 + i * 0.073
          art.line([[x + 0.09, y], [x + 0.38 - (i % 2) * 0.08, y]], '#b39778')
        }
      }
      if (Math.abs(turn) < 0.99)
        art.box(Math.min(0, turn * 0.49), 0.3, 0.49 * Math.abs(turn), 0.42, '#f2e6c8')
    },
  }
}
