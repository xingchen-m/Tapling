// 同一张毛色图供身体、手背和动态前臂使用。花纹在换肤时绘制一次，不在每帧重复裁剪。
// 原点为 P0 脸部，横轴沿两眼方向。耳尖约在 (-.14,-.57) / (.74,-.48)。
type Ctx = CanvasRenderingContext2D
type Paint = string | CanvasGradient

function spot(ctx: Ctx, paint: Paint, x: number, y: number, rx: number, ry: number, angle = 0) {
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2)
  ctx.fillStyle = paint
  ctx.fill()
}

function fill(ctx: Ctx, color: string, shape: string) {
  ctx.fillStyle = color
  ctx.fill(new Path2D(shape))
}

function tips(ctx: Ctx, color: string, radius: number) {
  spot(ctx, color, -0.14, -0.57, radius, radius * 0.9, -0.14)
  spot(ctx, color, 0.74, -0.48, radius, radius * 0.96, 0.2)
}

export const patterns = {
  peach(ctx: Ctx) {
    const crown = ctx.createRadialGradient(0.06, -0.44, 0.04, 0.06, -0.34, 0.56)
    crown.addColorStop(0, 'rgba(255, 166, 148, 0.34)')
    crown.addColorStop(0.55, 'rgba(255, 198, 186, 0.14)')
    crown.addColorStop(1, 'rgba(255, 224, 214, 0)')
    ctx.fillStyle = crown
    ctx.fillRect(-0.8, -0.68, 1.6, 1.2)
    for (const [x, y] of [[-0.36, 0.08], [0.42, 0.05]]) {
      const cheek = ctx.createRadialGradient(x, y, 0.01, x, y, 0.18)
      cheek.addColorStop(0, 'rgba(255, 146, 166, 0.38)')
      cheek.addColorStop(1, 'rgba(255, 146, 166, 0)')
      spot(ctx, cheek, x, y, 0.18, 0.12)
    }
  },

  ginger(ctx: Ctx) {
    const stripes = '#dc6b1e'
    spot(ctx, stripes, -0.08, -0.37, 0.042, 0.14, -0.22)
    spot(ctx, stripes, 0.05, -0.39, 0.044, 0.18, 0.02)
    spot(ctx, stripes, 0.18, -0.36, 0.042, 0.14, 0.24)
    spot(ctx, stripes, -0.5, 0.02, 0.14, 0.036, 0.18)
    spot(ctx, stripes, -0.52, 0.12, 0.12, 0.032, 0.12)
    spot(ctx, stripes, 0.57, -0.02, 0.15, 0.036, -0.14)
    spot(ctx, stripes, 0.58, 0.09, 0.13, 0.032, -0.1)
    spot(ctx, '#fff5e0', 0, 0.12, 0.24, 0.14, 0.06)
  },

  calico(ctx: Ctx) {
    spot(ctx, '#3b302e', -0.34, -0.4, 0.36, 0.245, -0.32)
    spot(ctx, '#f0913c', 0.5, -0.28, 0.34, 0.255, 0.36)
    spot(ctx, '#d47128', 0.58, 0.13, 0.14, 0.1, -0.2)
    spot(ctx, '#4e3f3a', -0.56, 0.18, 0.12, 0.09, 0.2)
  },

  cow(ctx: Ctx) {
    const ink = '#2d2b35'
    spot(ctx, ink, -0.32, -0.41, 0.36, 0.25, -0.38)
    spot(ctx, ink, 0.47, -0.39, 0.39, 0.25, 0.42)
    spot(ctx, ink, -0.05, -0.122, 0.032, 0.022, 0.08)
  },

  blue(ctx: Ctx) {
    const gloss = ctx.createRadialGradient(-0.1, -0.28, 0.04, 0, -0.1, 0.62)
    gloss.addColorStop(0, 'rgba(255,255,255,0.28)')
    gloss.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = gloss
    ctx.fillRect(-0.8, -0.65, 1.6, 1.2)
  },

  siamese(ctx: Ctx) {
    const mask = ctx.createRadialGradient(0.02, -0.05, 0.125, 0.02, -0.05, 0.465)
    mask.addColorStop(0, 'rgba(79, 50, 35, 0.94)')
    mask.addColorStop(0.55, 'rgba(110, 74, 52, 0.64)')
    mask.addColorStop(1, 'rgba(110, 74, 52, 0)')
    ctx.fillStyle = mask
    ctx.fillRect(-0.5, -0.53, 1, 0.96)
    tips(ctx, '#5c3c2b', 0.236)
  },

  ragdoll(ctx: Ctx) {
    const cream = 'rgba(196, 172, 158, 0.58)'
    spot(ctx, cream, -0.32, -0.34, 0.3, 0.24, -0.35)
    spot(ctx, cream, 0.54, -0.27, 0.31, 0.25, 0.38)
    fill(ctx, '#ffffff', 'M.04 -.34 Q-.15 -.10 -.28 .16 L.32 .16 Q.2 -.10 .04 -.34 Z')
  },

  panda(ctx: Ctx) {
    tips(ctx, '#282a30', 0.232)
    // P0 的两眼间距和高度差都比旧轮廓大，眼圈跟随各自的眼窝。
    spot(ctx, '#2c2f36', -0.255, -0.068, 0.126, 0.102, -0.43)
    spot(ctx, '#2c2f36', 0.29, -0.035, 0.126, 0.102, 0.43)
  },

  gold(ctx: Ctx) {
    fill(ctx, '#fff5b8', 'M.04 -.35 Q.11 -.26 .14 -.24 Q.06 -.2 .04 -.13 Q.01 -.2 -.06 -.24 Q-.01 -.26 .04 -.35 Z')
    ctx.strokeStyle = 'rgba(255,255,255,0.65)'
    ctx.lineWidth = 0.025
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.arc(-0.2, -0.28, 0.12, Math.PI * 1.15, Math.PI * 1.65)
    ctx.stroke()
  },

  rainbow(ctx: Ctx) {
    const colors = ['#ff8fa3', '#ffbd69', '#ffe86e', '#7ee3ab', '#78c6ff', '#bf94ff']
    ctx.rotate(0.08)
    colors.forEach((color, i) => {
      ctx.fillStyle = color
      ctx.fillRect(-0.48 + i * 0.207, -0.78, 0.213, 0.517)
    })
    for (const [x, y] of [[-0.27, -0.31], [-0.08, -0.41], [0.18, -0.33], [0.47, -0.3]]) {
      spot(ctx, '#ffffffd9', x, y, 0.021, 0.021)
    }
  },

  pixel(ctx: Ctx) {
    ctx.fillStyle = '#49b59b'
    for (const [x, y] of [[-0.32, -0.38], [-0.16, -0.38], [-0.08, -0.3], [0.34, -0.3], [0.5, -0.3]]) {
      ctx.fillRect(x, y, 0.082, 0.082)
    }
    ctx.fillStyle = '#79d6be'
    ctx.fillRect(-0.24, -0.3, 0.082, 0.082)
    ctx.fillRect(0.42, -0.22, 0.082, 0.082)
    ctx.fillStyle = '#8be0c9'
    ctx.fillRect(-0.5, 0.08, 0.082, 0.082)
    ctx.fillRect(0.54, 0.05, 0.082, 0.082)
  },

  cyber(ctx: Ctx) {
    ctx.strokeStyle = '#38f2ff'
    ctx.lineWidth = 0.022
    ctx.lineCap = ctx.lineJoin = 'round'
    ctx.stroke(new Path2D('M-.46 -.18 H-.34 L-.26 -.28 M.54 -.12 H.4 L.32 -.22 M.02 -.4 V-.26'))
    for (const [x, y] of [[-0.26, -0.28], [0.32, -0.22], [0.02, -0.26]]) {
      spot(ctx, '#ff59b8', x, y, 0.028, 0.028)
    }
  },

  electric(ctx: Ctx) {
    tips(ctx, '#2d2620', 0.168)
    fill(ctx, '#fff9c4', 'M.08 -.35 L-.02 -.22 L.05 -.21 L-.04 -.1 L.11 -.25 L.04 -.26 Z')
  },

  mint(ctx: Ctx) {
    fill(ctx, '#7de8dc', 'M-.46 -.22 Q-.18 -.44 .06 -.28 Q.32 -.42 .62 -.12 L.66 -.48 L-.5 -.58 Z')
  },

  strawberry(ctx: Ctx) {
    fill(ctx, '#ff6e9c', 'M-.62 -.26 Q-.4 -.15 -.24 -.27 Q-.06 -.12 .1 -.26 Q.3 -.12 .48 -.24 Q.62 -.14 .72 -.22 L.72 -.62 H-.62 Z')
    for (const [x, y] of [
      [-0.28, 0.16], [0.34, 0.14], [-0.44, -0.04], [0.48, -0.06],
      [0.02, -0.32], [-0.18, -0.34], [0.24, -0.32],
    ]) {
      spot(ctx, '#ffe994', x, y, 0.02, 0.032, 0.15)
    }
  },

  imp(ctx: Ctx) {
    fill(ctx, '#d93860', 'M.03 -.24 C-.05 -.32 -.08 -.24 .03 -.16 C.14 -.24 .11 -.32 .03 -.24 Z')
  },

  galaxy(ctx: Ctx) {
    const nebula = ctx.createLinearGradient(-0.5, -0.4, 0.55, 0.18)
    nebula.addColorStop(0, 'rgba(130, 110, 255, 0.45)')
    nebula.addColorStop(0.5, 'rgba(255, 130, 215, 0.32)')
    nebula.addColorStop(1, 'rgba(92, 224, 255, 0.28)')
    spot(ctx, nebula, 0.05, -0.16, 0.65, 0.24, 0.22)
    ctx.fillStyle = '#fff9d6'
    ctx.beginPath()
    for (const [x, y, r] of [
      [-0.36, -0.26, 0.036], [0.34, -0.28, 0.04], [-0.14, -0.35, 0.026],
      [0.52, -0.08, 0.028], [-0.48, 0.06, 0.024], [0.14, -0.22, 0.02],
    ]) {
      ctx.moveTo(x, y - r)
      ctx.quadraticCurveTo(x, y, x + r, y)
      ctx.quadraticCurveTo(x, y, x, y + r)
      ctx.quadraticCurveTo(x, y, x - r, y)
      ctx.quadraticCurveTo(x, y, x, y - r)
    }
    ctx.fill()
  },

  ghost(ctx: Ctx) {
    const sheen = ctx.createLinearGradient(0, -0.48, 0, 0.05)
    sheen.addColorStop(0, 'rgba(255,255,255,0.75)')
    sheen.addColorStop(1, 'rgba(255,255,255,0)')
    spot(ctx, sheen, 0, -0.28, 0.45, 0.18, 0.06)
  },
}
