import { cradle, ease, pulse, type PropPose } from './art'

const cream = '#fff5df'

export function drink(progress: number): PropPose {
  const t = progress * 5
  const lift = pulse(t, 0.35, 1.33, 3.48, 4.48)
  const sip = pulse(t, 1.12, 1.6, 1.97, 2.29) + pulse(t, 2.34, 2.72, 3.06, 3.46)
  return {
    ...cradle(-13 * lift, 40 * (1 - lift) + 8 * (1 - sip), true),
    blink: pulse(t, 1.31, 1.58, 2.01, 2.24) + pulse(t, 2.44, 2.7, 3.48, 3.86),
    mouth: ease((sip - 0.6) / 0.4),
    paint(art) {
      const c = art.ctx
      const x = 0.06 * Math.SQRT1_2, y = 0.066
      const h = 0.236 - 0.039 * sip, r = 0.054 - 0.034 * sip
      const handle = new Path2D()
      handle.ellipse(x + 0.201, y + 0.095, 0.11, 0.086, 0, 0, Math.PI * 2)
      handle.moveTo(x + 0.269, y + 0.095)
      handle.ellipse(x + 0.201, y + 0.095, 0.068, 0.044, 0, 0, -Math.PI * 2, true)
      c.lineWidth = 0.016
      art.fill(handle, cream)
      const mug = new Path2D()
      mug.moveTo(x - 0.195, y)
      mug.bezierCurveTo(x - 0.189, y + h, x - 0.139, y + h, x, y + h)
      mug.bezierCurveTo(x + 0.139, y + h, x + 0.189, y + h, x + 0.195, y)
      art.fill(mug, cream)
      art.oval(x, y, 0.195, r, cream)

      // 倾杯时杯口变窄，杯上的心形随杯身一起上移。
      c.save()
      c.translate(x, y)
      c.fillStyle = '#7c432e'
      c.beginPath()
      c.ellipse(0, 0.005, 0.17, r * 0.75, 0, 0, Math.PI * 2)
      c.fill()
      c.fillStyle = '#ffc989'
      c.beginPath()
      c.ellipse(-0.045, 0.006, 0.079, r * 0.36, 0, 0, Math.PI * 2)
      c.fill()
      c.translate(0, h * 0.56)
      c.fillStyle = '#ef8679'
      c.fill(new Path2D('M0 .048 C-.105 -.019 -.035 -.074 0 -.03 C.035 -.074 .105 -.019 0 .048'))
      c.restore()
    },
  }
}
