const snow = {
  coat: '#fff',
  edge: '#22232a',
  paw: '#fff',
  crease: '#41414b',
  pad: '#ff927e',
  ears: false,
  blush: false,
  line: 0.046,
  backdrop: '#deebf8',
  eyes: '#22232a',
}
const soft = { ...snow, ears: true, blush: true, line: 0.036, eyes: '#493339' }
export const catSkins = {
  classic: { ...snow, name: '白猫', english: 'Snow' },
  peach: {
    ...soft,
    name: '桃桃',
    english: 'Peachpaw',
    coat: '#fffdfb',
    edge: '#60484e',
    eyes: '#60484e',
    paw: '#fff4ef',
    crease: '#85666c',
    pad: '#ffa693',
    backdrop: '#ffe6d7',
  },
  ginger: {
    ...soft,
    name: '橘猫',
    english: 'Ginger',
    coat: '#ffb755',
    edge: '#66381e',
    paw: '#ffefcf',
    backdrop: '#ffefcb',
  },
  calico: { ...soft, name: '三花', english: 'Calico', edge: '#503835', backdrop: '#f5e5d3' },
  cow: { ...soft, name: '奶牛', english: 'Tuxedo', backdrop: '#dcebe4' },
  black: {
    ...soft,
    name: '黑猫',
    english: 'Midnight',
    coat: '#34303f',
    paw: '#34303f',
    edge: '#18161e',
    eyes: '#ffdf72',
    crease: '#908c98',
    backdrop: '#e6e1fa',
  },
  rainbow: { ...soft, name: '彩虹猫', english: 'Rainbow', edge: '#663e72', backdrop: '#f6dff3' },
  gold: {
    ...soft,
    name: '黄金猫',
    english: 'Lucky',
    coat: '#ffd65d',
    edge: '#844d1b',
    paw: '#ffef80',
    backdrop: '#fff1ce',
  },
  pixel: { ...snow, name: '像素猫', english: 'Pixel', coat: '#bbf2de', paw: '#bbf2de', backdrop: '#d2e6f2' },
}
export type CatSkin = (typeof catSkins)[keyof typeof catSkins]
export function markings(ctx: CanvasRenderingContext2D, skin: CatSkin, body: Path2D, bounce: number) {
  if (skin === catSkins.classic || skin === catSkins.peach || skin === catSkins.black) return
  ctx.save()
  ctx.clip(body)
  ctx.translate(0, bounce)
  if (skin === catSkins.ginger) {
    ctx.fillStyle = '#da6b21'
    for (const i of [-1, 0, 1]) {
      ctx.beginPath()
      ctx.ellipse(0.09 + i * 0.123, -0.4, 0.038, i === 0 ? 0.18 : 0.14, 0.12 * i, 0, Math.PI * 2)
      ctx.fill()
    }
  } else if (skin === catSkins.calico || skin === catSkins.cow) {
    for (const i of [-1, 1]) {
      ctx.fillStyle = i === 1 && skin === catSkins.calico ? '#ed9945' : '#38343b'
      ctx.beginPath()
      ctx.ellipse(0.12 + i * 0.47, -0.36, 0.35, 0.28, i * 0.42, 0, Math.PI * 2)
      ctx.fill()
    }
  } else if (skin === catSkins.rainbow) {
    const colors = ['#ff939b', '#ffc978', '#fce680', '#8dd9b0', '#80c7ff', '#bc9bf3']
    ctx.rotate(0.18)
    colors.forEach((color, i) => {
      ctx.fillStyle = color
      ctx.fillRect(-0.7 + i * 0.26, -0.8, 0.27, 0.61)
    })
  } else if (skin === catSkins.pixel) {
    ctx.fillStyle = '#4aab93'
    for (const [x, y] of [
      [-0.3, -0.32],
      [-0.22, -0.24],
      [-0.14, -0.32],
      [0.39, -0.21],
      [0.47, -0.29],
    ])
      ctx.fillRect(x, y, 0.082, 0.082)
  } else {
    ctx.fillStyle = '#fff4be'
    ctx.beginPath()
    ctx.moveTo(0.05, -0.37)
    ctx.lineTo(0.13, -0.25)
    ctx.lineTo(0.05, -0.15)
    ctx.lineTo(-0.03, -0.25)
    ctx.fill()
  }
  ctx.restore()
}
