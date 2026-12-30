import type { VfxTheme } from '../../shared/look'
export interface CatSkin {
  vfxTheme?: VfxTheme
  name: string
  english: string
  coat: string
  coatTop?: string
  coatBottom?: string
  edge: string
  paw: string
  crease: string
  pad: string
  earFill?: string
  blushColor?: string
  ears: boolean
  blush: boolean
  line: number
  backdrop: string
  eyes: string
  eyeGlow?: string
  alpha?: number
}

const snow = {
  coat: '#fffdf9',
  coatTop: '#ffffff',
  coatBottom: '#f2efe9',
  edge: '#2d2833',
  paw: '#fffdf9',
  crease: '#4e4856',
  pad: '#ff9e8e',
  ears: false,
  blush: false,
  line: 0.04,
  backdrop: '#deebf8',
  eyes: '#26222c',
}

const soft = {
  ...snow,
  ears: true,
  blush: true,
  line: 0.036,
  eyes: '#4e373d',
  blushColor: '#fbd8e0',
}

export const catSkins = {
  classic: {
    ...snow,
    name: '经典白猫',
    english: 'Classic Snow',
    backdrop: '#dcecf9',
  },
  peach: {
    ...soft,
    name: '桃桃',
    english: 'Peachpaw',
    coat: '#fff2ec',
    coatTop: '#fffaf6',
    coatBottom: '#ffddd4',
    edge: '#63444b',
    eyes: '#5c4048',
    paw: '#ffeae4',
    crease: '#8a626b',
    pad: '#ff9683',
    earFill: '#ff8f7c',
    blushColor: '#ff9eb2',
    backdrop: '#ffe0d4',
  },
  ginger: {
    ...soft,
    name: '橘虎斑',
    english: 'Ginger Tabby',
    coat: '#ffb85a',
    coatTop: '#ffcf78',
    coatBottom: '#f79b42',
    edge: '#66381c',
    eyes: '#4a2914',
    paw: '#fff1d6',
    crease: '#8f5932',
    pad: '#ff9a80',
    earFill: '#ffd0a6',
    blushColor: '#ff9e7d',
    backdrop: '#ffefd0',
  },
  calico: {
    ...soft,
    name: '三花猫',
    english: 'Calico',
    coat: '#fff9f0',
    coatTop: '#fffcf7',
    coatBottom: '#f4e8d8',
    edge: '#503835',
    eyes: '#422c28',
    paw: '#fff8ee',
    crease: '#7a5e56',
    pad: '#ff9b8d',
    earFill: '#ffc2b2',
    backdrop: '#f6e4d2',
  },
  cow: {
    ...soft,
    name: '奶牛猫',
    english: 'Tuxedo',
    coat: '#fffdfa',
    coatTop: '#ffffff',
    coatBottom: '#ebeef0',
    edge: '#2d2b35',
    eyes: '#25232d',
    paw: '#ffffff',
    crease: '#555260',
    pad: '#ff9fa0',
    earFill: '#ffc6cb',
    backdrop: '#dbeae4',
  },
  black: {
    ...soft,
    name: '午夜黑猫',
    english: 'Midnight',
    coat: '#343041',
    coatTop: '#46415a',
    coatBottom: '#23202e',
    paw: '#2e2b3a',
    edge: '#16141d',
    eyes: '#ffe173',
    eyeGlow: '#ffd84d',
    crease: '#79728f',
    pad: '#d9899d',
    earFill: '#5d4a6b',
    blushColor: '#e8789866',
    backdrop: '#e3def7',
  },
  blue: {
    ...soft,
    name: '英短蓝胖',
    english: 'British Blue',
    coat: '#94a7bd',
    coatTop: '#b0c2d6',
    coatBottom: '#788ca4',
    edge: '#344152',
    eyes: '#f5a631',
    paw: '#a9bace',
    crease: '#56677c',
    pad: '#d89aa2',
    earFill: '#b8b0c4',
    blushColor: '#f2adc080',
    backdrop: '#d9e5f2',
  },
  siamese: {
    ...soft,
    name: '暹罗焦糖',
    english: 'Siamese',
    coat: '#f5e6d2',
    coatTop: '#fcf2e3',
    coatBottom: '#e5cdb0',
    edge: '#4f3526',
    eyes: '#4e8ed4',
    paw: '#5e4030',
    crease: '#84624d',
    pad: '#c78c82',
    earFill: '#7a5442',
    blushColor: '#f2b1a899',
    backdrop: '#efe2d2',
  },
  ragdoll: {
    ...soft,
    name: '奶油布偶',
    english: 'Ragdoll',
    coat: '#fff9f2',
    coatTop: '#ffffff',
    coatBottom: '#f2e6da',
    edge: '#5a4a4c',
    eyes: '#5aa2e0',
    paw: '#fffaf5',
    crease: '#8b7779',
    pad: '#ffadc0',
    earFill: '#f4c0c7',
    blushColor: '#f9ccd9',
    backdrop: '#f4e8f2',
  },
  panda: {
    ...soft,
    name: '国宝熊猫',
    english: 'Panda',
    coat: '#ffffff',
    coatTop: '#ffffff',
    coatBottom: '#f0f2f0',
    edge: '#26282e',
    eyes: '#1e2026',
    paw: '#2e3138',
    crease: '#565963',
    pad: '#d8a5aa',
    earFill: '#454852',
    blushColor: '#f7c1cc',
    backdrop: '#dcefe2',
  },
  gold: {
    vfxTheme: 'coins',
    ...soft,
    name: '黄金招财',
    english: 'Lucky Gold',
    coat: '#ffd452',
    coatTop: '#ffea8a',
    coatBottom: '#f2ab29',
    edge: '#7c4514',
    eyes: '#5a2810',
    paw: '#fff1a8',
    crease: '#a66d29',
    pad: '#ff9675',
    earFill: '#ffbe66',
    blushColor: '#ff916b99',
    backdrop: '#fff0c4',
  },
  rainbow: {
    vfxTheme: 'rainbow',
    ...soft,
    name: '彩虹糖霜',
    english: 'Nyan Rainbow',
    coat: '#fff6fb',
    coatTop: '#fff9fc',
    coatBottom: '#f4e8ff',
    edge: '#603b73',
    eyes: '#3e2450',
    paw: '#fff8fd',
    crease: '#8d69a3',
    pad: '#ff9bc7',
    earFill: '#ffb3d6',
    blushColor: '#ff9ec8b0',
    backdrop: '#f7ddf4',
  },
  pixel: {
    ...snow,
    name: '像素薄荷',
    english: 'Pixel Mint',
    coat: '#c6f5e4',
    coatTop: '#dcfff2',
    coatBottom: '#9fe6cd',
    paw: '#b2f0da',
    edge: '#1f4d43',
    eyes: '#163830',
    crease: '#3e7d6f',
    pad: '#ff9bb4',
    earFill: '#8adbc0',
    ears: true,
    line: 0.042,
    backdrop: '#cfeee8',
  },
  cyber: {
    ...soft,
    name: '赛博义体',
    english: 'Cybernetic',
    coat: '#2d3247',
    coatTop: '#3e4461',
    coatBottom: '#1c2030',
    paw: '#2a3045',
    edge: '#121521',
    eyes: '#5cf5ff',
    eyeGlow: '#32ecff',
    crease: '#62739e',
    pad: '#ff66b8',
    earFill: '#3ae8ff',
    blushColor: '#ff52b866',
    backdrop: '#d2dcf5',
  },
  electric: {
    vfxTheme: 'sparks',
    ...soft,
    name: '电光黄猫',
    english: 'Volt Yellow',
    coat: '#ffe14d',
    coatTop: '#fff182',
    coatBottom: '#f7c12a',
    edge: '#573a10',
    eyes: '#2b1e10',
    paw: '#ffe96e',
    crease: '#997023',
    pad: '#ff8a6b',
    earFill: '#3b3026',
    blushColor: '#ff5442',
    backdrop: '#fff4bd',
  },
  mint: {
    ...soft,
    name: '葱色歌姬',
    english: 'Mint Diva',
    coat: '#f4fffd',
    coatTop: '#ffffff',
    coatBottom: '#daf7f2',
    edge: '#24595e',
    eyes: '#25b5ad',
    paw: '#e3faf6',
    crease: '#528d91',
    pad: '#ff9fc0',
    earFill: '#5edbd0',
    blushColor: '#ffbdd0',
    backdrop: '#d0f4f0',
  },
  strawberry: {
    ...soft,
    name: '草莓奶油',
    english: 'Strawberry',
    coat: '#ffdae6',
    coatTop: '#fff3f7',
    coatBottom: '#ffadc8',
    edge: '#7c3650',
    eyes: '#5a2238',
    paw: '#fff3f7',
    crease: '#b56782',
    pad: '#ff7fa6',
    earFill: '#ff8fb3',
    blushColor: '#ff82aa99',
    backdrop: '#ffe0ec',
  },
  imp: {
    ...soft,
    name: '暗红魅影',
    english: 'Crimson Imp',
    coat: '#4a2638',
    coatTop: '#66314c',
    coatBottom: '#2d1522',
    paw: '#3d1e2e',
    edge: '#1f0d17',
    eyes: '#ff6978',
    eyeGlow: '#ff4259',
    crease: '#8a526d',
    pad: '#ff788e',
    earFill: '#b83254',
    blushColor: '#ff4d7a66',
    backdrop: '#f0d8e4',
  },
  galaxy: {
    vfxTheme: 'stars',
    ...soft,
    name: '深空星河',
    english: 'Starlight',
    coat: '#282d5e',
    coatTop: '#3e3578',
    coatBottom: '#1a1e42',
    paw: '#242854',
    edge: '#131630',
    eyes: '#fff1a6',
    eyeGlow: '#ffe270',
    crease: '#6770ab',
    pad: '#b59cff',
    earFill: '#6b63b8',
    blushColor: '#c9a6ff66',
    backdrop: '#d8dcf5',
  },
  ghost: {
    ...soft,
    name: '冰蓝幽灵',
    english: 'Frost Ghost',
    coat: '#e6f6ff',
    coatTop: '#f7fcff',
    coatBottom: '#c2e5fa',
    edge: '#3d6985',
    eyes: '#244b66',
    paw: '#dcf2ff',
    crease: '#6d9cb8',
    pad: '#ffaec9',
    earFill: '#9fd4f2',
    blushColor: '#a8dfff',
    alpha: 0.9,
    backdrop: '#d6effc',
  },
} satisfies Record<string, CatSkin>

// 跨过肩根的花纹以身体坐标保存。按皮肤惰性构造，双臂和头部复用矢量路径。
type Patch = { path: Path2D; paint: string | CanvasGradient; faceOnly?: boolean }
const patches = new WeakMap<CatSkin, Patch[]>()

function coatPatches(ctx: CanvasRenderingContext2D, skin: CatSkin) {
  const cached = patches.get(skin)
  if (cached) return cached
  const layers: Patch[] = []
  function layer(paint: Patch['paint'], faceOnly = false) {
    const path = new Path2D()
    layers.push({ path, paint, faceOnly })
    return path
  }
  function spot(path: Path2D, x: number, y: number, rx: number, ry: number, angle = 0) {
    path.moveTo(x + rx * Math.cos(angle), y + rx * Math.sin(angle))
    path.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2)
  }

  if (skin === catSkins.peach) {
    const crown = ctx.createRadialGradient(0.06, -0.44, 0.04, 0.06, -0.34, 0.56)
    crown.addColorStop(0, 'rgba(255, 166, 148, 0.34)')
    crown.addColorStop(0.55, 'rgba(255, 198, 186, 0.14)')
    crown.addColorStop(1, 'rgba(255, 224, 214, 0)')
    layer(crown).rect(-0.8, -0.68, 1.6, 1.2)
    for (const [x, y] of [
      [-0.36, 0.08],
      [0.42, 0.05],
    ]) {
      const cheek = ctx.createRadialGradient(x, y, 0.01, x, y, 0.18)
      cheek.addColorStop(0, 'rgba(255, 146, 166, 0.38)')
      cheek.addColorStop(1, 'rgba(255, 146, 166, 0)')
      spot(layer(cheek), x, y, 0.18, 0.12)
    }
  } else if (skin === catSkins.ginger) {
    const stripes = layer('#dc6b1e')
    spot(stripes, -0.08, -0.37, 0.042, 0.14, -0.22)
    spot(stripes, 0.05, -0.39, 0.044, 0.18, 0.02)
    spot(stripes, 0.18, -0.36, 0.042, 0.14, 0.24)
    spot(stripes, -0.5, 0.02, 0.14, 0.036, 0.18)
    spot(stripes, -0.52, 0.12, 0.12, 0.032, 0.12)
    spot(stripes, 0.57, -0.02, 0.15, 0.036, -0.14)
    spot(stripes, 0.58, 0.09, 0.13, 0.032, -0.1)
    spot(layer('#fff5e0', true), 0.02, 0.14, 0.24, 0.13, 0.06)
  } else if (skin === catSkins.calico) {
    spot(layer('#3b302e'), -0.34, -0.33, 0.36, 0.27, -0.32)
    spot(layer('#f0913c'), 0.45, -0.25, 0.34, 0.28, 0.36)
    spot(layer('#d47128'), 0.58, 0.13, 0.14, 0.1, -0.2)
    spot(layer('#4e3f3a'), -0.56, 0.18, 0.12, 0.09, 0.2)
  } else if (skin === catSkins.blue) {
    const gloss = ctx.createRadialGradient(-0.1, -0.28, 0.04, 0, -0.1, 0.62)
    gloss.addColorStop(0, 'rgba(255,255,255,0.28)')
    gloss.addColorStop(1, 'rgba(255,255,255,0)')
    layer(gloss).rect(-0.8, -0.65, 1.6, 1.2)
  } else if (skin === catSkins.pixel) {
    const dark = layer('#49b59b', true)
    const pale = layer('#79d6be', true)
    for (const [x, y] of [
      [-0.38, -0.42],
      [-0.22, -0.42],
      [-0.14, -0.34],
      [0.34, -0.35],
      [0.5, -0.35],
    ]) {
      dark.rect(x, y, 0.082, 0.082)
    }
    pale.rect(-0.3, -0.34, 0.082, 0.082)
    pale.rect(0.42, -0.27, 0.082, 0.082)
    const cheeks = layer('#8be0c9')
    cheeks.rect(-0.5, 0.08, 0.082, 0.082)
    cheeks.rect(0.54, 0.05, 0.082, 0.082)
  } else if (skin === catSkins.strawberry) {
    const cream = layer('#ff6e9c', true)
    cream.moveTo(-0.62, -0.26)
    cream.quadraticCurveTo(-0.4, -0.15, -0.24, -0.27)
    cream.quadraticCurveTo(-0.06, -0.12, 0.1, -0.26)
    cream.quadraticCurveTo(0.3, -0.12, 0.48, -0.24)
    cream.quadraticCurveTo(0.62, -0.14, 0.72, -0.22)
    cream.lineTo(0.72, -0.62)
    cream.lineTo(-0.62, -0.62)
    cream.closePath()
    const seeds = layer('#ffe994')
    for (const [x, y] of [
      [-0.28, 0.16],
      [0.34, 0.14],
      [-0.44, -0.04],
      [0.48, -0.06],
      [0.02, -0.32],
      [-0.18, -0.34],
      [0.24, -0.32],
    ]) {
      spot(seeds, x, y, 0.02, 0.032, 0.15)
    }
  } else if (skin === catSkins.galaxy) {
    const nebula = ctx.createLinearGradient(-0.5, -0.4, 0.55, 0.18)
    nebula.addColorStop(0, 'rgba(130, 110, 255, 0.45)')
    nebula.addColorStop(0.5, 'rgba(255, 130, 215, 0.32)')
    nebula.addColorStop(1, 'rgba(92, 224, 255, 0.28)')
    spot(layer(nebula), 0.05, -0.16, 0.65, 0.24, 0.22)
    const stars = layer('#fff9d6')
    for (const [x, y, r] of [
      [-0.36, -0.26, 0.036],
      [0.34, -0.28, 0.04],
      [-0.14, -0.35, 0.026],
      [0.52, -0.08, 0.028],
      [-0.48, 0.06, 0.024],
      [0.14, -0.22, 0.02],
    ]) {
      stars.moveTo(x, y - r)
      stars.quadraticCurveTo(x, y, x + r, y)
      stars.quadraticCurveTo(x, y, x, y + r)
      stars.quadraticCurveTo(x, y, x - r, y)
      stars.quadraticCurveTo(x, y, x, y - r)
    }
  }
  patches.set(skin, layers)
  return layers
}

export function markings(ctx: CanvasRenderingContext2D, skin: CatSkin, body: Path2D, torso?: DOMMatrix) {
  if (skin === catSkins.classic || skin === catSkins.black) return
  const layers = coatPatches(ctx, skin)
  if (torso && !layers.length) return
  ctx.save()
  ctx.clip(body)
  if (torso) ctx.transform(torso.a, torso.b, torso.c, torso.d, torso.e, torso.f)
  if (layers.length) {
    for (const { paint, path, faceOnly } of layers) {
      if (torso && faceOnly) continue
      ctx.fillStyle = paint
      ctx.fill(path)
    }
  } else if (skin === catSkins.cow) {
    // 奶牛猫经典中分刘海斑
    ctx.fillStyle = '#2d2b35'
    ctx.beginPath()
    ctx.ellipse(-0.3, -0.37, 0.36, 0.29, -0.38, 0, Math.PI * 2)
    ctx.ellipse(0.41, -0.33, 0.35, 0.28, 0.42, 0, Math.PI * 2)
    ctx.fill()
    // 鼻尖小墨点
    ctx.beginPath()
    ctx.ellipse(-0.02, -0.02, 0.04, 0.028, 0.08, 0, Math.PI * 2)
    ctx.fill()
  } else if (skin === catSkins.siamese) {
    // 暹罗经典重点色晕染（脸中 + 双耳尖）
    const mask = ctx.createRadialGradient(0.03, -0.02, 0.08, 0.03, -0.02, 0.36)
    mask.addColorStop(0, 'rgba(79, 50, 35, 0.88)')
    mask.addColorStop(0.55, 'rgba(110, 74, 52, 0.45)')
    mask.addColorStop(1, 'rgba(110, 74, 52, 0)')
    ctx.fillStyle = mask
    ctx.beginPath()
    ctx.ellipse(0.03, -0.02, 0.39, 0.26, 0.06, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#5c3c2b'
    ctx.beginPath()
    ctx.ellipse(-0.31, -0.44, 0.2, 0.22, -0.2, 0, Math.PI * 2)
    ctx.ellipse(0.52, -0.34, 0.2, 0.22, 0.2, 0, Math.PI * 2)
    ctx.fill()
  } else if (skin === catSkins.ragdoll) {
    // 布偶柔和双色开脸（浅奶咖双耳颊）
    ctx.fillStyle = 'rgba(196, 172, 158, 0.58)'
    ctx.beginPath()
    ctx.ellipse(-0.38, -0.34, 0.3, 0.24, -0.35, 0, Math.PI * 2)
    ctx.ellipse(0.49, -0.27, 0.31, 0.25, 0.38, 0, Math.PI * 2)
    ctx.fill()
    // 额头倒 V 奶油白高光
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.moveTo(0.04, -0.34)
    ctx.quadraticCurveTo(-0.15, -0.1, -0.28, 0.16)
    ctx.lineTo(0.32, 0.16)
    ctx.quadraticCurveTo(0.2, -0.1, 0.04, -0.34)
    ctx.fill()
  } else if (skin === catSkins.panda) {
    // 熊猫黑耳尖与软萌黑眼圈
    ctx.fillStyle = '#282a30'
    ctx.beginPath()
    ctx.ellipse(-0.31, -0.45, 0.22, 0.21, -0.2, 0, Math.PI * 2)
    ctx.ellipse(0.54, -0.36, 0.22, 0.21, 0.2, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#2c2f36'
    ctx.beginPath()
    ctx.ellipse(-0.22, -0.06, 0.145, 0.115, 0.32, 0, Math.PI * 2)
    ctx.ellipse(0.25, -0.03, 0.145, 0.115, -0.28, 0, Math.PI * 2)
    ctx.fill()
  } else if (skin === catSkins.gold) {
    // 招财猫额头金元宝/菱形高光与小福纹
    ctx.fillStyle = '#fff5b8'
    ctx.beginPath()
    ctx.moveTo(0.04, -0.35)
    ctx.quadraticCurveTo(0.11, -0.26, 0.14, -0.24)
    ctx.quadraticCurveTo(0.06, -0.2, 0.04, -0.13)
    ctx.quadraticCurveTo(0.01, -0.2, -0.06, -0.24)
    ctx.quadraticCurveTo(-0.01, -0.26, 0.04, -0.35)
    ctx.fill()
    ctx.strokeStyle = 'rgba(255,255,255,0.65)'
    ctx.lineWidth = 0.025
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.arc(-0.2, -0.28, 0.12, Math.PI * 1.15, Math.PI * 1.65)
    ctx.stroke()
  } else if (skin === catSkins.rainbow) {
    // Nyan 彩虹斜纹糖霜 + 白色小糖粒
    const colors = ['#ff8fa3', '#ffbd69', '#ffe86e', '#7ee3ab', '#78c6ff', '#bf94ff']
    ctx.save()
    ctx.rotate(0.16)
    colors.forEach((color, i) => {
      ctx.fillStyle = color
      ctx.fillRect(-0.72 + i * 0.255, -0.78, 0.265, 0.45)
    })
    ctx.fillStyle = 'rgba(255,255,255,0.85)'
    for (const [x, y] of [
      [-0.36, -0.44],
      [-0.08, -0.41],
      [0.24, -0.45],
      [0.48, -0.36],
    ]) {
      ctx.beginPath()
      ctx.arc(x, y, 0.024, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
  } else if (skin === catSkins.cyber) {
    // 赛博荧光电路纹
    ctx.strokeStyle = '#38f2ff'
    ctx.lineWidth = 0.022
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.moveTo(-0.46, -0.18)
    ctx.lineTo(-0.34, -0.18)
    ctx.lineTo(-0.26, -0.28)
    ctx.moveTo(0.54, -0.12)
    ctx.lineTo(0.4, -0.12)
    ctx.lineTo(0.32, -0.22)
    ctx.moveTo(0.02, -0.4)
    ctx.lineTo(0.02, -0.26)
    ctx.stroke()
    ctx.fillStyle = '#ff59b8'
    for (const [x, y] of [
      [-0.26, -0.28],
      [0.32, -0.22],
      [0.02, -0.26],
    ]) {
      ctx.beginPath()
      ctx.arc(x, y, 0.028, 0, Math.PI * 2)
      ctx.fill()
    }
  } else if (skin === catSkins.electric) {
    // 电光黄黑耳尖 & 闪电额纹
    ctx.fillStyle = '#2d2620'
    ctx.beginPath()
    ctx.ellipse(-0.32, -0.49, 0.16, 0.13, -0.25, 0, Math.PI * 2)
    ctx.ellipse(0.56, -0.4, 0.16, 0.13, 0.3, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#fff9c4'
    ctx.beginPath()
    ctx.moveTo(0.08, -0.35)
    ctx.lineTo(-0.02, -0.22)
    ctx.lineTo(0.05, -0.21)
    ctx.lineTo(-0.04, -0.1)
    ctx.lineTo(0.11, -0.25)
    ctx.lineTo(0.04, -0.26)
    ctx.closePath()
    ctx.fill()
  } else if (skin === catSkins.mint) {
    // 葱色歌姬渐层刘海挑染
    ctx.fillStyle = '#7de8dc'
    ctx.beginPath()
    ctx.moveTo(-0.46, -0.22)
    ctx.quadraticCurveTo(-0.18, -0.44, 0.06, -0.28)
    ctx.quadraticCurveTo(0.32, -0.42, 0.62, -0.12)
    ctx.lineTo(0.66, -0.48)
    ctx.lineTo(-0.5, -0.58)
    ctx.closePath()
    ctx.fill()
  } else if (skin === catSkins.imp) {
    // 暗红魅影额头小桃心纹与柔和暗紫高光
    ctx.fillStyle = '#d93860'
    ctx.beginPath()
    ctx.moveTo(0.03, -0.24)
    ctx.bezierCurveTo(-0.05, -0.32, -0.08, -0.24, 0.03, -0.16)
    ctx.bezierCurveTo(0.14, -0.24, 0.11, -0.32, 0.03, -0.24)
    ctx.fill()
  } else if (skin === catSkins.ghost) {
    // 冰蓝幽灵通透顶部高光
    const sheen = ctx.createLinearGradient(0, -0.48, 0, 0.05)
    sheen.addColorStop(0, 'rgba(255,255,255,0.75)')
    sheen.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = sheen
    ctx.beginPath()
    ctx.ellipse(0, -0.28, 0.45, 0.18, 0.06, 0, Math.PI * 2)
    ctx.fill()
  }

  ctx.restore()
}
