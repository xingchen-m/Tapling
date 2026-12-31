import type { Pastime } from '../../../shared/types'
import type { PropPose } from './pastimes/art'
import { sketch } from './pastimes/draw'
import { drink } from './pastimes/drink'
import { game } from './pastimes/game'
import { read } from './pastimes/read'
import { snack } from './pastimes/snack'
import { yarn } from './pastimes/yarn'

// 每个动作只根据自己的进度采样一次，绘制道具和定位双爪使用同一份结果。
export const pastimes = {
  draw: sketch,
  drink,
  game,
  read,
  snack,
  play: yarn,
} satisfies Record<Pastime, (progress: number) => PropPose>
