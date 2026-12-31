import { temperament } from '../options'
import type { RenderOptions } from '../renderer'
import type { MascotSnapshot } from '../brain'
import type { PlayPose } from './paws'
import type { planProps } from '../standard/props'

function smooth(t: number) {
  const p = Math.max(0, Math.min(1, t))
  return p * p * (3 - 2 * p)
}

function deskPose(snap: MascotSnapshot, opts: RenderOptions, play: PlayPose) {
  const { mouse, activity } = snap
  const shy = snap.personality === 'shy'
  const aloof = snap.personality === 'aloof'
  const playful = !shy && !aloof && snap.personality !== 'laidBack'
  const following = (!!opts.lookX || !!opts.lookY) && !(aloof && activity?.kind === 'watch')
  const pose = {
    x: 0,
    y: aloof ? -0.022 : 0,
    tilt: 0,
    squash: aloof ? -0.025 : 0,
    lookX:
      opts.follow === false
        ? 0
        : following
          ? (opts.lookX ?? 0)
          : mouse.active
            ? mouse.nx * 0.65 - 0.2
            : play.x * 0.45,
    lookY:
      opts.follow === false
        ? 0
        : following
          ? (opts.lookY ?? 0)
          : mouse.active
            ? mouse.ny * 0.35 + 0.18
            : 0,
    leftEye: 1,
    rightEye: 1,
    aloof,
  }
  if (opts.dragActive) return pose
  if (!activity) {
    if (opts.reducedMotion) return pose
    const { spring, side, x, y } = play
    const impact = play.impact * temperament[snap.personality].strike
    pose.tilt += 0.042 * side + 0.05 * x
    pose.y += impact * 0.036 - spring * 0.026 + y * 0.024
    pose.squash += impact * 0.038
    const effort = smooth(snap.comboHeat) * (snap.computer?.settings.combo === false ? 0.4 : 1)
    switch (snap.personality) {
      case 'curious':
        pose.lookY += effort * 0.66
        pose.lookX += side * 0.39
        pose.tilt += side * 0.06
        break
      case 'playful':
        pose.x += side * 0.036
        pose.tilt += effort * side * 0.08
        break
      case 'lively':
        pose.y -= spring * 0.078
        pose.squash += 0.036 * impact
        pose.x += side * 0.044
        break
      case 'laidBack':
        pose.y += 0.062 * effort
        pose.tilt -= 0.06 * effort
        pose.leftEye = pose.rightEye = 0.88 - effort * 0.18
        break
      case 'aloof':
        pose.tilt *= 0.3
        pose.lookY += 0.3 * effort
        pose.leftEye = pose.rightEye = 0.84
        break
    }
    if (shy) {
      // 连打时缩肩睁眼，前爪仍然完全服从实际键鼠。
      const tension = smooth((snap.comboHeat - 0.3) / 0.5)
      pose.y += tension * 0.049
      pose.squash += tension * 0.065
      pose.leftEye = pose.rightEye = 1 + tension * 0.15
      pose.y += tension * 0.04
    }
    return pose
  }
  function glance(x: number, y: number, weight: number) {
    pose.lookX += (x - pose.lookX) * weight
    pose.lookY += (y - pose.lookY) * weight
  }
  if (activity.kind === 'rhythm') {
    const { reach, left, right } = activity.frame
    const side = right - left
    const impact = (left + right) * (playful ? 1 : 0.72)
    glance(side * 0.78, 0.84, reach)
    if (aloof) return pose
    pose.x = side * 0.044
    pose.y = impact * 0.065 - reach * 0.024
    pose.tilt = side * 0.09
    pose.squash = impact * 0.057
  } else if (activity.kind === 'watch') {
    const { x, y, strength } = activity
    // 指针仍在角色上时淡出普通跟随，让专属动作接管头部。躲到桌沿后时耳朵不再跟着光标转。
    const reaction = Math.max(snap.cat.hide, snap.cat.left, snap.cat.right)
    const weight = smooth(strength) * (1 - smooth(reaction))
    glance(x * 1.5, y * 1.3, weight)
    if (aloof) return pose
    if (shy) {
      const lean = x * weight
      pose.x = 0.115 * lean
      pose.y = 0.028 * lean
      pose.tilt = 0.23 * lean
      pose.squash = -0.052 * lean
      pose.rightEye = 1 + 0.12 * Math.abs(lean)
    } else {
      // 眼睛可追到屏幕边缘。身体只在两前爪之间小幅移重心。
      const follow = snap.personality === 'laidBack' ? weight * 0.55 : weight
      const side = x * follow
      pose.x = side * 0.027
      pose.y = (y * 0.03 - 0.026) * follow
      pose.tilt = side * 0.105
    }
  }
  return pose
}

// 收拢输入、性格和导演的意图。这里的姿态与桌面种类无关，抬爪和道具使用同一份变换。
export function postureFor(snap: MascotSnapshot, opts: RenderOptions, play: PlayPose, props?: ReturnType<typeof planProps>) {
  const time = opts.time
  const dragActive = !!opts.dragActive
  const pose = deskPose(snap, opts, play)
  const cat = snap.cat
  const surprise = !opts.reducedMotion && !dragActive ? snap.surprise : undefined
  if (surprise) {
    const { kind, weight, beat } = surprise
    if (kind === 'dance') {
      pose.tilt += beat * 0.175
      pose.y += Math.abs(beat) * 0.067
    }
    if (kind === 'bow') {
      pose.y += weight * 0.08
      pose.tilt -= weight * 0.15
      pose.leftEye *= 1 - weight
      pose.rightEye *= 1 - weight
    }
    if (kind === 'hop') {
      pose.y -= Math.max(0, beat) * 0.16
      pose.squash += Math.max(0, -beat) * 0.12
    }
    if (kind === 'fish' || kind === 'fortune') {
      pose.lookX = weight
      pose.lookY = -0.88 * weight
      pose.tilt += beat * 0.056
    }
    if (kind === 'pillow') {
      pose.y += weight * 0.086
      pose.tilt += weight * 0.19
    }
  }
  const touch = !opts.reducedMotion && !dragActive ? snap.touch : undefined
  if (touch) {
    pose.x += touch.lean
    pose.y -= touch.lift
    pose.tilt += touch.lean * 1.32
    pose.squash += touch.tuck
    pose.leftEye *= 1 - touch.blink
    pose.rightEye *= 1 - touch.blink
  }
  const cue = opts.head
  if (cue && !dragActive && !opts.reducedMotion) {
    pose.tilt += cue.tilt
    pose.y -= cue.lift
    pose.lookX += cue.glance
    pose.lookY -= 4 * cue.lift
    pose.leftEye *= 1 - cue.blink
    pose.rightEye *= 1 - cue.blink
  }
  if (snap.gesture && !dragActive) {
    const { look, lift, blink } = snap.gesture
    pose.lookX = look
    pose.y -= 0.13 * lift
    pose.leftEye *= 1 - blink
    pose.rightEye *= 1 - blink
  }
  const slide = smooth(cat.hide / 0.41)
  // 低头与完全藏身分开，停在中间的探头帧应露出眼睛。
  pose.y += 0.18 * cat.hide + 0.255 * cat.hide ** 2 + 0.357 * cat.hide ** 5
  pose.x += slide * 0.215 + cat.sway * 0.061 * (1 - slide)
  pose.tilt += cat.sway * 0.098 * (1 - cat.hide) - 0.16 * cat.hide
  // 待机逐渐转为慢呼吸，用真实闲置时长取相位，睡眠降帧后仍保持原来的呼吸周期。
  const rest =
    !snap.activity && (snap.expression === 'drowsy' || snap.expression === 'sleep') && !dragActive
      ? smooth((snap.idleSeconds - 45) / 45)
      : 0
  const inhale = Math.sin((snap.idleSeconds - 45) * 1.76)
  const idle = Math.sin(time * temperament[snap.personality].breath) * (1 - rest) * (pose.aloof ? 0.38 : 1)
  const breath = opts.reducedMotion ? 0 : idle * 0.02 + rest * inhale * 0.043
  pose.tilt -= rest * 0.054
  pose.y += rest * 0.11
  // 减少动态时由工位逻辑停掉自主活动，主动点播仍要看得到道具。
  if (props && snap.pastime) {
    const { kind, amount, progress } = snap.pastime
    const { blink, lift } = props
    pose.leftEye *= 1 - blink
    pose.rightEye *= 1 - blink
    pose.lookY = 0.85 * amount * (1 - lift)
    pose.lookX = Math.sin(progress * Math.PI * 6) * amount * (1 - lift) * 0.6
    pose.y += (kind === 'read' ? -0.018 : 0.045 - 0.14 * lift) * amount
  }
  const drive = opts.reducedMotion || dragActive ? 0 : (opts.effort ?? 0)
  if (drive) {
    pose.y += drive * (.054 + .018 * play.impact)
    pose.lookY += drive * .74
    pose.squash += drive * .036
    pose.tilt += drive * play.side * .028
  }
  opts.transition?.apply(pose)
  const hiding = !!cat.hide || !!opts.transition?.clipping
  const squash = opts.reducedMotion ? 0 : snap.squash * 0.16 + pose.squash
  const slideY = hiding ? Math.max(0, pose.y) * 212 : 0
  const stretch = 1 + breath - (hiding ? 0 : pose.y * 0.47 + squash * 0.2)
  const shiftX = pose.x * (hiding ? 134 : 90)
  const turn = pose.tilt * (hiding ? 0.52 : 0.40)
  // 围绕两爪之间的桌沿起伏，手掌和设备仍在自己的落点。
  const transform = new DOMMatrix().translateSelf(300 + shiftX, 204 + slideY)
    .rotateSelf(turn * 180 / Math.PI)
    .scaleSelf(1, stretch)
    .translateSelf(-300, -204)
  return { pose, transform, slideY, breath, touch, surprise }
}

export type Posture = ReturnType<typeof postureFor>
