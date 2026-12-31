import { DesktopInput } from '../../engine/input/desktop'
import type { Look } from '../../shared/look'
import type { StationMode } from '../../shared/stations'
import type { Framing } from '../contract'
import { drawPuff } from './anatomy'
import { pose } from './pose'
import { skinFor } from './skins'

const board = new DesktopInput().frame(0)

export function drawThumbnail(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  look: Look,
  framing: Framing,
  stationMode?: StationMode,
) {
  const companion = stationMode === 'companion'
  const state = pose({
    beat: { side: 1, progress: 0, heat: 0, sleepy: 0, asleep: false },
    board, companion, both: false, personality: 'playful',
    time: 0, blink: 1, gazeX: 0, gazeY: 0, reduced: true, dragging: false, dragVx: 0, pressed: false,
  })
  ctx.save()
  if (framing === 'hat') {
    ctx.translate(width / 2, height * 0.72)
    ctx.scale(1.52, 1.52)
    ctx.translate(-width / 2, -height / 2)
  }
  drawPuff(ctx, width, height, state, board, companion, skinFor(look.skin), look.hat, false)
  ctx.restore()
}
