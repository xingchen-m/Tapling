import type { MascotSnapshot } from '../brain'
import type { Moment } from './moments'

type HandOwner = 'surface' | 'gesture' | 'grip' | 'moment' | 'drag'
export interface ActionIntent {
  readonly left: HandOwner
  readonly right: HandOwner
  readonly mouth: 'face' | 'prop' | 'moment'
}

const onDesk: ActionIntent = { left: 'surface', right: 'surface', mouth: 'face' }
const carried: ActionIntent = { left: 'drag', right: 'drag', mouth: 'face' }
const holding: ActionIntent = { left: 'grip', right: 'grip', mouth: 'face' }
const eating: ActionIntent = { ...holding, mouth: 'prop' }

// 只决定谁控制各部位，不分配具体爪形或坐标。左右均指用户看到的方向。
export function resolveIntent(s: MascotSnapshot, moment?: Moment, dragging = false): ActionIntent {
  if (dragging || s.dragging) return carried
  if (s.mod || s.play.leftHeld || s.play.rightHeld) return onDesk
  const prop = s.pastime
  if (prop?.returning) return onDesk
  if (prop) return prop.kind === 'drink' || prop.kind === 'snack' ? eating : holding

  // 击掌带有一次自身的拍击。真实输入会先取消 reaction，再来接管爪子。
  if (s.play.active && !s.reaction) return onDesk
  if (s.cat.hide || s.cat.left || s.cat.right) {
    return {
      left: s.cat.hide || s.cat.left ? 'gesture' : 'surface',
      right: s.cat.hide || s.cat.right ? 'gesture' : 'surface',
      mouth: 'face',
    }
  }
  if (moment?.reach) {
    const mirrored = s.computer?.settings.right
    return {
      left: mirrored ? 'moment' : 'surface',
      right: mirrored ? 'surface' : 'moment',
      mouth: moment.kind === 'yawn' ? 'moment' : 'face',
    }
  }
  return onDesk
}
