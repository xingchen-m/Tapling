import type { Moment } from './moments'

// Coordinates are relative to the desk. The drop follows the moving head.
export function paintMoment(c: CanvasRenderingContext2D, m: Moment, head: DOMMatrix, intensity = 1) {
  const { kind, t, amount } = m
  if (!amount || kind === 'hello' || kind === 'yawn') return
  c.save()
  c.globalAlpha *= amount * intensity
  c.strokeStyle = '#563e51'
  c.lineWidth = .018
  c.lineJoin = c.lineCap = 'round'
  function oval(x: number, y: number, w: number, h: number, color: string) {
    c.beginPath()
    c.ellipse(x, y, w, h, 0, 0, 2 * Math.PI)
    c.fillStyle = color
    c.fill()
    c.stroke()
  }
  function box(x: number, y: number, w: number, h: number, r: number, color: string) {
    c.beginPath()
    c.roundRect(x, y, w, h, r)
    c.fillStyle = color
    c.fill()
    c.stroke()
  }
  if (kind === 'wipe') {
    c.transform(head.a, head.b, head.c, head.d, head.e, head.f)
    const flick = Math.max(0, (t - .51) / .49)
    c.translate(.46 + .31 * flick, -.22 + .065 * t - .14 * Math.sin(flick * Math.PI))
    c.rotate(-.28 + flick)
    c.beginPath()
    c.moveTo(0, -.086)
    c.bezierCurveTo(.16, .12, -.16, .12, 0, -.086)
    c.fillStyle = '#80d7ff'
    c.fill()
    c.stroke()
    c.fillStyle = 'white'
    c.beginPath()
    c.arc(-.018, .016, .014, 0, 2 * Math.PI)
    c.fill()
  } else if (kind === 'question') {
    c.translate(.72, -.35 - .1 * amount)
    c.rotate(.14 * Math.sin(t * 8))
    c.textAlign = 'center'
    c.scale(.01, .01)
    c.font = '900 37px system-ui'
    c.lineWidth = 4
    c.strokeText('?', 0, 0)
    c.fillStyle = '#ffe691'
    c.fillText('?', 0, 0)
  } else if (kind === 'printer') {
    c.translate(-.59, .32 + .12 * (1 - amount))
    const feed = Math.max(0, Math.min(1, (t - .15) * 1.65))
    box(-.148, -.32 + .13 * feed, .296, .24, .02, '#fffdf4')
    box(-.23, -.17, .46, .235, .052, '#abb7ec')
    oval(.162, -.105, .024, .024, '#85ffd1')
    box(-.166, -.035, .332, .052, .025, '#634d78')
    c.save()
    c.scale(1, Math.max(.01, feed))
    box(-.14, -.01, .28, .225, .015, '#fffdf4')
    c.lineWidth = .01
    oval(0, .126, .05, .038, '#fa9db6')
    for (const i of [-1, 0, 1]) oval(i * .056, .058 + Math.abs(i) * .014, .018, .02, '#fa9db6')
    c.restore()
  } else {
    c.translate(-.76 + .035 * Math.sin(t * 8), -.27 - t * .21)
    oval(.18, .224, .022, .022, '#fffaf5')
    oval(.115, .155, .037, .037, '#fffaf5')
    oval(0, 0, .232, .136, '#fffaf5')
    c.translate(.022 * Math.sin(t * 10), 0)
    c.beginPath()
    c.moveTo(-.05, 0)
    c.lineTo(-.13, -.055)
    c.lineTo(-.13, .055)
    c.closePath()
    c.fillStyle = '#fc986d'
    c.fill()
    c.stroke()
    oval(.023, 0, .093, .062, '#ffb575')
    c.fillStyle = '#563e51'
    c.fillRect(.056, -.02, .022, .023)
  }
  c.restore()
}
