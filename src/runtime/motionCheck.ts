import { invoke } from '@tauri-apps/api/core'
import type { MascotInputEvent } from '../shared/types'
import { capIndex } from '../engine/input/keys'

// 隐藏 WebView 可能暂停 rAF 和定时器。沿用真实的输入与绘制入口，用模拟时钟采样。
// 这张图只检查动作与绘制，帧率和 CPU 另用 bench 的真实时钟测量。
export async function motionCheck(
  canvas: HTMLCanvasElement,
  send: (e: MascotInputEvent) => void,
  advance: (idle: number) => void,
  draw: (ms: number) => void,
  equip: () => void,
) {
  const sheet = document.createElement('canvas')
  sheet.width = 5 * 208
  sheet.height = 7 * 176
  const g = sheet.getContext('2d')!
  g.fillStyle = '#e8edf5'
  g.fillRect(0, 0, sheet.width, sheet.height)
  let now = 0
  function runTo(ms: number) {
    while (now < ms) {
      now = Math.min(now + 16, ms)
      draw(now)
    }
  }
  function sample(i: number) {
    const x = (i % 5) * 208,
      y = Math.floor(i / 5) * 176
    g.drawImage(canvas, x, y, 208, 176)
    if (i < 25) {
      g.fillStyle = '#394363'
      g.fillText(now + ' ms', x + 6, y + 15)
    }
  }
  const frames = [
    0, 840, 1230, 1500, 1650, 1900, 2120, 2350, 2480, 2560, 2640, 2720, 2800, 2910, 3060, 3220, 3390, 3500,
    3590, 3670, 3750, 3830, 3940, 4060, 4220,
  ]
  let event = 0
  for (const [i, ms] of frames.entries()) {
    while (event < 38) {
      const stroke = Math.floor(event / 2)
      const time = 120 + stroke * 80 + (event % 2) * 32
      if (time > ms) break
      runTo(time)
      const zone = stroke % 2 ? 'rightMid' : 'leftMid'
      send({ type: event % 2 ? 'keyUp' : 'keyDown', zone })
      event++
    }
    runTo(ms)
    sample(i)
  }

  for (const [i, idle] of [0, 0, 0, 32, 125].entries()) {
    advance(idle)
    if (i === 1 || i === 2) {
      const zone = i === 1 ? 'backspace' : 'leftBot'
      for (let j = 0; j < (i === 1 ? 6 : 1); j++) {
        send({ type: 'keyDown', zone, copier: i === 2 })
        send({ type: 'keyUp', zone })
      }
    }
    runTo(now + [920, 945, 1580, 1170, 1450][i])
    sample(i + 25)
  }
  // 最后一行只在检查窗口临时换装。复用真实键鼠入口，检查抬腰、落键、长按和释放。
  advance(0)
  equip()
  runTo(now + 400)
  sample(30)
  const capX = capIndex('Escape')!
  send({ type: 'keyDown', zone: 'leftTop', capX })
  runTo(now + 60)
  sample(31)
  runTo(now + 60)
  sample(32)
  runTo(now + 360)
  sample(33)
  send({ type: 'keyUp', zone: 'leftTop', capX })
  runTo(now + 240)
  sample(34)
  const png = await new Promise<Blob | null>((done) => sheet.toBlob(done))
  if (!png) throw Error('无法生成动作检查图')
  await invoke('save_motion_check', await png.arrayBuffer())
}
