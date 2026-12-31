import type { Framing } from '../contract'
import type { Look } from '../../shared/look'
import type { StationMode } from '../../shared/stations'
import { drawPuff } from './anatomy'
import { puffSkins } from './skins'
import { puffStations } from './stations'

export function drawThumbnail(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  look: Look,
  framing: Framing,
  stationMode?: StationMode,
) {
  const skin = puffSkins[look.skin as keyof typeof puffSkins] ?? puffSkins.cream
  const mode = stationMode ?? puffStations.defaultMode(look.desk)
  ctx.save()
  if (framing === 'desk') {
    ctx.translate(width / 2, height / 2)
    ctx.scale(0.95, 0.95)
    ctx.translate(-width / 2, -height / 2 - 12)
  }
  drawPuff(ctx, width, height, {
    skin,
    mode,
    desk: look.desk,
    dark: false,
    reduced: true,
    time: 0,
    blink: 1,
    lookX: 0,
    lookY: 0,
    leftTap: 0.45,
    rightTap: 0.45,
    mouseX: 0,
    mouseY: 0,
    mousePress: 0,
    keyLitCol: 2,
    keyLitRow: 1,
    keyLit: false,
    comboHeat: 0,
    moveT: 0,
    mood: 'normal',
    wag: 0,
    bounce: 0,
    flipped: false,
    dragging: false,
    dragVx: 0,
  })
  ctx.restore()
}
