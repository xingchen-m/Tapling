import { cradle, ease, ink, pulse, type PropPose } from './art'

export function snack(progress: number): PropPose {
  const t = progress * 5
  const lift = pulse(t, 0.32, 1.05, 3.74, 4.6)
  const nibble = pulse(t, 0.88, 1.12, 1.27, 1.62) + pulse(t, 1.84, 2.09, 2.19, 2.51)
    + pulse(t, 2.74, 3.03, 3.23, 3.61)
  const dx = 3.5 * Math.sin((t - 1.1) * 4) * lift * (1 - nibble)
  const dy = 44 * (1 - lift) + 14 * (lift - nibble)
  const x = 0.06 * Math.SQRT1_2, y = 0.188
  return {
    ...cradle(dx, dy),
    blink: pulse(t, 1.27, 1.4, 1.52, 1.68) + pulse(t, 2.13, 2.23, 2.31, 2.49)
      + pulse(t, 3.13, 3.27, 3.6, 3.82),
    mouth: ease((nibble - 0.6) / 0.4),
    paint(art) {
      const tail = new Path2D()
      tail.moveTo(x - 0.14, y)
      tail.lineTo(x - 0.33, y + 0.12)
      tail.lineTo(x - 0.33, y - 0.12)
      tail.closePath()
      art.fill(tail, '#ffab58')
      art.oval(x, y, 0.219, 0.109, '#ffbd68')
      art.oval(x + 0.124, y - 0.012, 0.016, 0.016, ink)
      for (const offset of [-0.1, -0.035, 0.03])
        art.line([[x + offset, y - 0.05], [x + offset - 0.035, y + 0.034]], '#db712d')
    },
  }
}
