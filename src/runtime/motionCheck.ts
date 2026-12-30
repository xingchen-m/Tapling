import { invoke } from '@tauri-apps/api/core'
import type { MascotInputEvent } from '../shared/types'

// Opt-in, isolated desktop smoke test. Sample the normal animation loop, not a pose gallery.
export async function motionCheck(canvas: HTMLCanvasElement, send: (e: MascotInputEvent) => void, advance: (idle: number) => void) {
  const sheet = document.createElement('canvas')
  sheet.width = 5 * 208
  sheet.height = 6 * 176
  const g = sheet.getContext('2d')!
  g.fillStyle = '#e8edf5'
  g.fillRect(0, 0, sheet.width, sheet.height)
  const wait = (ms: number) => new Promise<void>(done => setTimeout(done, ms))
  await wait(400)
  const start = performance.now()
  const frames = [0, 840, 1230, 1500, 1650, 1900, 2120, 2350, 2480, 2560, 2640, 2720, 2800, 2910,
    3060, 3220, 3390, 3500, 3590, 3670, 3750, 3830, 3940, 4060, 4220]
  const sample = Promise.all(frames.map(async (ms, i) => {
    await wait(ms)
    const x = i % 5 * 208, y = Math.floor(i / 5) * 176
    g.drawImage(canvas, x, y, 208, 176)
    g.fillStyle = '#394363'
    g.fillText(Math.round(performance.now() - start) + ' ms', x + 6, y + 15)
  }))
  for (let i = 0; i < 19; i++) {
    await wait(Math.max(0, start + 120 + i * 80 - performance.now()))
    const zone = i % 2 ? 'rightMid' : 'leftMid'
    send({ type: 'keyDown', zone })
    await wait(32)
    send({ type: 'keyUp', zone })
  }
  await sample
  // Skip cooldowns without changing the system clock or normal preferences.
  for (const [i, idle] of [0, 0, 0, 32, 125].entries()) {
    advance(idle)
    if (i === 1 || i === 2) {
      const zone = i === 1 ? 'backspace' : 'leftBot'
      for (let j = 0; j < (i === 1 ? 6 : 1); j++) {
        send({ type: 'keyDown', zone, copier: i === 2 })
        send({ type: 'keyUp', zone })
      }
    }
    await wait([920, 945, 1580, 1170, 1450][i])
    g.drawImage(canvas, i * 208, 880, 208, 176)
  }
  const png = await new Promise<Blob | null>(done => sheet.toBlob(done))
  if (png) await invoke('save_motion_check', await png.arrayBuffer())
  await invoke('quit')
}
