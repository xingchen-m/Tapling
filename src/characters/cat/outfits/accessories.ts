import type { MascotFace } from '../../../shared/model'

type Ctx = CanvasRenderingContext2D

function disc(ctx: Ctx, x: number, y: number, r: number, color: string) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fillStyle = color
  ctx.fill()
}

export function faceAccessory(ctx: Ctx, face: MascotFace, spacing: number) {
  if (face === 'none') return
  ctx.save()
  ctx.translate(0, -0.022)
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'

  if (face === 'shades') {
    // 经典 Deal With It 像素墨镜（带斜白像素高光）
    const ink = '#1c1b24'
    ctx.fillStyle = ink
    ctx.fillRect(-spacing - 0.165, -0.072, (spacing + 0.165) * 2, 0.036)
    for (const sign of [-1, 1]) {
      const x = spacing * sign
      ctx.fillStyle = ink
      ctx.fillRect(x - 0.155, -0.056, 0.31, 0.088)
      ctx.fillRect(x - 0.12, 0.032, 0.24, 0.042)
      ctx.fillRect(x - 0.085, 0.074, 0.17, 0.032)
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(x - 0.105, -0.036, 0.04, 0.04)
      ctx.fillRect(x - 0.065, 0.004, 0.04, 0.04)
      ctx.fillRect(x - 0.025, 0.044, 0.036, 0.028)
    }
  } else if (face === 'round') {
    // 复古金棕圆框眼镜（含反光镜片与鼻梁架）
    const frame = '#4d3a2c'
    for (const sign of [-1, 1]) {
      const x = spacing * sign
      const lens = ctx.createRadialGradient(x - 0.04, -0.04, 0.01, x, 0, 0.12)
      lens.addColorStop(0, 'rgba(255,255,255,0.45)')
      lens.addColorStop(1, 'rgba(180,220,255,0.16)')
      ctx.beginPath()
      ctx.arc(x, 0.008, 0.118, 0, Math.PI * 2)
      ctx.fillStyle = lens
      ctx.fill()
      ctx.strokeStyle = frame
      ctx.lineWidth = 0.024
      ctx.stroke()
      ctx.strokeStyle = 'rgba(255,255,255,0.72)'
      ctx.lineWidth = 0.016
      ctx.beginPath()
      ctx.arc(x, 0.008, 0.082, Math.PI * 1.15, Math.PI * 1.52)
      ctx.stroke()
    }
    ctx.strokeStyle = frame
    ctx.lineWidth = 0.024
    ctx.beginPath()
    ctx.moveTo(-spacing + 0.118, 0)
    ctx.quadraticCurveTo(0, -0.038, spacing - 0.118, 0)
    ctx.moveTo(-spacing - 0.118, -0.006)
    ctx.lineTo(-spacing - 0.19, -0.035)
    ctx.moveTo(spacing + 0.118, -0.006)
    ctx.lineTo(spacing + 0.19, -0.035)
    ctx.stroke()
  } else if (face === 'vr') {
    // 全息赛博 VR 护目镜（霓虹渐变镜面）
    ctx.fillStyle = '#1b1d33'
    ctx.beginPath()
    ctx.roundRect(-0.43, -0.115, 0.86, 0.225, 0.085)
    ctx.fill()
    ctx.strokeStyle = '#0d0f1d'
    ctx.lineWidth = 0.024
    ctx.stroke()
    const visor = ctx.createLinearGradient(-0.37, -0.06, 0.37, 0.06)
    visor.addColorStop(0, '#30f2ff')
    visor.addColorStop(0.5, '#a86eff')
    visor.addColorStop(1, '#ff59b8')
    ctx.beginPath()
    ctx.roundRect(-0.36, -0.065, 0.72, 0.115, 0.05)
    ctx.fillStyle = visor
    ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,0.68)'
    ctx.beginPath()
    ctx.roundRect(-0.31, -0.044, 0.22, 0.028, 0.014)
    ctx.fill()
    ctx.beginPath()
    ctx.roundRect(-0.04, -0.044, 0.06, 0.028, 0.014)
    ctx.fill()
  } else if (face === 'patch') {
    // 皮革海盗独眼眼罩
    ctx.strokeStyle = '#251e29'
    ctx.lineWidth = 0.026
    ctx.beginPath()
    ctx.moveTo(-0.38, -0.21)
    ctx.lineTo(0.5, 0.07)
    ctx.stroke()
    ctx.beginPath()
    ctx.ellipse(spacing, 0.008, 0.135, 0.12, -0.12, 0, Math.PI * 2)
    const leather = ctx.createRadialGradient(spacing - 0.04, -0.03, 0.01, spacing, 0.008, 0.14)
    leather.addColorStop(0, '#5a4e66')
    leather.addColorStop(1, '#1e1924')
    ctx.fillStyle = leather
    ctx.fill()
    ctx.strokeStyle = '#120f17'
    ctx.lineWidth = 0.024
    ctx.stroke()
    disc(ctx, spacing - 0.045, -0.036, 0.024, 'rgba(255,255,255,0.72)')
  } else if (face === 'blush') {
    // 元气少女感双颊桃粉腮红 + 三道漫画斜纹
    for (const sign of [-1, 1]) {
      const cx = sign * (spacing + 0.125)
      const glow = ctx.createRadialGradient(cx, 0.095, 0.01, cx, 0.095, 0.115)
      glow.addColorStop(0, 'rgba(255, 118, 152, 0.68)')
      glow.addColorStop(1, 'rgba(255, 118, 152, 0)')
      ctx.fillStyle = glow
      ctx.beginPath()
      ctx.ellipse(cx, 0.095, 0.115, 0.068, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = '#ff6991'
      ctx.lineWidth = 0.018
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath()
        ctx.moveTo(cx + i * 0.045 + 0.012, 0.065)
        ctx.lineTo(cx + i * 0.045 - 0.018, 0.122)
        ctx.stroke()
      }
    }
  } else if (face === 'bandage') {
    // 软萌脸颊创可贴
    ctx.translate(spacing + 0.11, 0.095)
    ctx.rotate(-0.34)
    ctx.beginPath()
    ctx.roundRect(-0.118, -0.052, 0.236, 0.104, 0.042)
    ctx.fillStyle = '#f2b88a'
    ctx.fill()
    ctx.strokeStyle = '#8c5a37'
    ctx.lineWidth = 0.018
    ctx.stroke()
    ctx.fillStyle = '#fff5ea'
    ctx.beginPath()
    ctx.roundRect(-0.048, -0.042, 0.096, 0.084, 0.016)
    ctx.fill()
    ctx.fillStyle = '#d48d5d'
    for (const dx of [-0.084, -0.068, 0.068, 0.084]) {
      disc(ctx, dx, -0.016, 0.008, '#c77f52')
      disc(ctx, dx, 0.016, 0.008, '#c77f52')
    }
  } else if (face === 'monocle') {
    // 贵族金边单片眼镜 + 细金链
    const x = spacing
    ctx.beginPath()
    ctx.arc(x, 0.008, 0.124, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(210, 240, 255, 0.24)'
    ctx.fill()
    ctx.strokeStyle = '#f5be3d'
    ctx.lineWidth = 0.026
    ctx.stroke()
    ctx.strokeStyle = '#8f5d14'
    ctx.lineWidth = 0.009
    ctx.stroke()
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'
    ctx.lineWidth = 0.016
    ctx.beginPath()
    ctx.arc(x, 0.008, 0.084, Math.PI * 1.15, Math.PI * 1.55)
    ctx.stroke()
    // 细金链
    ctx.strokeStyle = '#f2b938'
    ctx.lineWidth = 0.016
    ctx.beginPath()
    ctx.moveTo(x + 0.124, 0.025)
    ctx.quadraticCurveTo(x + 0.21, 0.14, x + 0.16, 0.24)
    ctx.stroke()
  } else if (face === 'star') {
    // 彩虹波普四角星星贴纸
    const star = (cx: number, cy: number, r: number, color: string, edge: string) => {
      ctx.beginPath()
      ctx.moveTo(cx, cy - r)
      ctx.quadraticCurveTo(cx, cy, cx + r, cy)
      ctx.quadraticCurveTo(cx, cy, cx, cy + r)
      ctx.quadraticCurveTo(cx, cy, cx - r, cy)
      ctx.quadraticCurveTo(cx, cy, cx, cy - r)
      ctx.fillStyle = color
      ctx.fill()
      ctx.strokeStyle = edge
      ctx.lineWidth = 0.014
      ctx.stroke()
    }
    star(-spacing - 0.14, 0.085, 0.078, '#ffe866', '#d98a14')
    star(spacing + 0.14, 0.072, 0.072, '#ff85b3', '#b83268')
    star(spacing + 0.22, -0.02, 0.044, '#7be6ff', '#2188b8')
  }

  ctx.restore()
}
