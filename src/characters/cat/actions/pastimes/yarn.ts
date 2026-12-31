import type { PropPose } from './art'

export function yarn(t: number): PropPose {
  const wave = Math.sin(t * Math.PI * 6)
  const x = 0.43 * wave
  const y = 0.64 - 0.15 * (1 - wave * wave)
  return {
    left: { x: 212 - 6 * wave, y: 222 + 20 * Math.max(0, -wave), turn: 0.73 + 0.10 * wave },
    right: { x: 372 - 7 * wave, y: 248 + 24 * Math.max(0, wave), turn: -0.86 + 0.08 * wave },
    paint(art) {
      art.oval(x, y, 0.133, 0.133, '#e98198')
      for (const offset of [-0.057, 0, 0.057])
        art.line([[x - 0.088, y - 0.064 + offset], [x + 0.081, y + 0.062 + offset]], '#ffdbcf', 0.018)
      art.line([[x, y + 0.119], [x + 0.17, y + 0.14], [x + 0.27, y + 0.09], [x + 0.34, y + 0.11]], '#cc647d')
    },
  }
}
