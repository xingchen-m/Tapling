import type { Framing } from '../contract'
import type { Look } from '../../shared/look'
import type { StationMode } from '../../shared/stations'
import { MascotBrain } from './brain'
import { MascotVfx } from './effects'
import { renderMascotScene } from './renderer'

const framingOffset: Record<Framing, { tx: number; ty: number; scale: number }> = {
  full: { tx: 0, ty: 0, scale: 0.88 },
  hat: { tx: 0, ty: 24, scale: 1.18 },
  face: { tx: 0, ty: 4, scale: 1.32 },
  scarf: { tx: 0, ty: -10, scale: 1.2 },
  cape: { tx: 0, ty: 0, scale: 0.96 },
  desk: { tx: 0, ty: -26, scale: 0.94 },
}

// 复用桌面的落掌姿态。预览不发送输入，也不触发拍击标记。
function thumbnailPoses() {
  const brain = new MascotBrain({ autonomous: false })
  const still = brain.update(0)
  const resting = { ...still, play: { ...still.play, leftHeld: true, rightHeld: true } }
  brain.dispose()
  return { still, resting }
}

let poses: ReturnType<typeof thumbnailPoses> | undefined
const effects = new MascotVfx()

export function drawThumbnail(
  ctx: CanvasRenderingContext2D, width: number, height: number, look: Look, framing: Framing, stationMode?: StationMode,
) {
  poses ??= thumbnailPoses()
  const { tx, ty, scale } = framingOffset[framing]
  const snap = framing === 'face' || framing === 'scarf' || framing === 'cape' ? poses.resting : poses.still
  ctx.translate(width / 2, height / 2)
  ctx.scale(scale, scale)
  ctx.translate(-width / 2 + tx, -height / 2 + ty)
  const closeup = framing === 'hat' || framing === 'face' || framing === 'scarf' || framing === 'cape'
  const desk = closeup ? 'wood' : look.desk
  const outfit = {
    ...look,
    desk,
    stationMode: closeup ? ('companion' as const) : stationMode,
    effects: 'off' as const,
    ink: 'classic' as const,
  }
  renderMascotScene(ctx, width, height, snap, effects, {
    dark: false, time: 0, blink: 1, reducedMotion: true, outfit,
  })
}
