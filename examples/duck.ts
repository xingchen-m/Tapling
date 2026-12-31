// 最小的源码扩展示例。仅由测试入口注册，正式应用不导入。
import type { CharacterDefinition } from '../src/characters/contract'

function paint(ctx: CanvasRenderingContext2D, w: number, h: number, skin: string, flap = 0, gaze = 0) {
  const scale = Math.min(w / 154, h / 115)
  const ink = '#604130'
  const body = skin === 'snow' ? '#fffaf3' : '#ffe188'
  const shape = (path: string, fill: string) => {
    const p = new Path2D(path)
    ctx.fillStyle = fill
    ctx.fill(p)
    ctx.stroke(p)
  }
  ctx.save()
  ctx.translate(w / 2, h / 2)
  ctx.scale(scale, scale)
  ctx.lineWidth = 2.6
  ctx.lineJoin = 'round'
  ctx.strokeStyle = ink
  ctx.translate(0, -flap * 8)
  shape('M-16 -1 C-32 -9 -29 -32 -10 -37 Q-15 -47 -2 -39 C24 -43 38 -16 23 0 Q42 6 51 -3 Q56 34 9 38 C-50 44 -56 10 -16 -1Z', body)
  shape('M-35 -12 Q-24 -19 -13 -11 Q-19 -2 -35 -6 Q-41 -9 -35 -12Z', '#f59343')
  ctx.fillStyle = ink
  ctx.beginPath()
  ctx.arc(-5 + gaze, -18, 2.8, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#ffab8d'
  ctx.beginPath()
  ctx.ellipse(4, -10, 6, 3.5, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.translate(2, 11)
  ctx.rotate(-flap * 0.8)
  shape('M-9 0 Q-4 -14 29 -3 C26 13 0 20 -9 0Z', skin === 'snow' ? '#f4e7d6' : '#ffcc5a')
  ctx.restore()
}

export const duck: CharacterDefinition<'flap'> = {
  name: '鸭子', english: 'Duck',
  tagline: { name: '轻点一下，拍拍翅膀', english: 'Tap to flap' },
  skins: {
    yellow: { name: '小黄鸭', english: 'Buttercup', backdrop: '#ffefd3' },
    snow: { name: '雪团', english: 'Snow', backdrop: '#dbeffd' },
  },
  defaultLook: { skin: 'yellow', hat: 'none', scarf: 'none', cape: 'none', face: 'none', desk: 'wood' },
  slots: [], wardrobe: {}, presets: [],
  options: { follow: true },
  interactions: [{ field: 'follow', name: '眼神跟随', english: 'Eye tracking',
    description: '看向光标。', hint: 'Look at the pointer.' }],
  personalities: ['curious'], defaultPersonality: 'curious',
  moves: [{ id: 'flap', name: '拍拍翅膀', english: 'Flap wings' }],
  drawThumbnail(ctx, width, height, look) { paint(ctx, width, height, look.skin) },
  createSession({ now }) {
    let skin = 'yellow', follow = false, gaze = 0, width = 1, height = 1, last = -Infinity
    const flap = () => { last = now() }
    return {
      configure(look) { skin = look.skin; follow = look.follow },
      get active() { return now() - last < 360 },
      hit(x, y) {
        const r = Math.min(width / 154, height / 115)
        return ((x - width / 2) / (50 * r)) ** 2 + ((y - height / 2) / (43 * r)) ** 2 <= 1
      },
      hover(e) { gaze = e ? (e.offsetX / width - 0.5) * 6 : 0 },
      press() { return flap },
      preview: flap,
      input(e) {
        if (e.type !== 'keyDown' && e.type !== 'mouseDown') return false
        flap()
        return true
      },
      draw(frame) {
        const { ctx, now, reduced } = frame
        width = frame.width
        height = frame.height
        ctx.clearRect(0, 0, width, height)
        const progress = Math.max(0, Math.min(1, (now - last) / 360))
        paint(ctx, width, height, skin, reduced ? 0 : Math.sin(Math.PI * progress), follow ? gaze : 0)
      },
      dispose() { last = -Infinity },
    }
  },
}
