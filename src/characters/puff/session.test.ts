import { describe, expect, it } from 'vitest'
import { DesktopInput } from '../../engine/input/desktop'
import { capIndex } from '../../engine/input/keys'
import { controlDefaults } from '../../storage/controls'
import type { MascotLoadout } from '../../shared/types'
import { characters } from '../registry'
import { puff } from './definition'
import { PuffBehavior, type Beat } from './behavior'
import { deskTarget, keys } from './desk'
import { followPose, hindTarget, pose } from './pose'

function look(partial: Partial<MascotLoadout> = {}): MascotLoadout {
  return {
    ...puff.defaultLook, character: 'puff', stationMode: 'pointer', controls: { ...controlDefaults },
    ink: 'classic', effects: 'off', personality: 'playful', autonomous: true, activityLevel: 'natural',
    mimic: false, surprises: false, petting: true, highFive: true, peekaboo: false, follow: true, ...partial,
  }
}

function behavior(overrides: Partial<MascotLoadout> = {}, preview = false) {
  const brain = new PuffBehavior(preview)
  brain.configure(look(overrides), 0)
  return brain
}

function frame(beat: Beat, time = 0, board = new DesktopInput().frame(time)) {
  return pose({ board, beat, companion: true, both: true, personality: 'playful', time, blink: 1,
    gazeX: 0, gazeY: 0, reduced: false, dragging: false, dragVx: 0, pressed: false })
}

describe('毛球', () => {
  it('把双爪打字并入键鼠场景，镜像叠加用户的鼠标方向', () => {
    expect(characters.puff).toBe(puff)
    expect(puff.stations?.groups.map(g => g.id)).toEqual(['pointer', 'companion'])
    for (const right of [true, false]) for (const flip of [true, false]) {
      const next = look({ controls: { ...controlDefaults, right } })
      expect(puff.applyMirror?.(next, flip)).toBe(true)
      expect(next.controls?.right).toBe(right !== flip)
    }
    expect(puff.applyMirror?.(look({ stationMode: 'companion' }), true)).toBe(false)
  })

  it.each([
    ['playful', 'snuggle'], ['lively', 'wave'], ['laidBack', 'doze'], ['shy', 'hide'],
  ] as const)('%s 预览与首次自主动作一致，干扰后不补播', (personality, move) => {
    const brain = behavior({ personality })
    expect(brain.sample(1, false, false).move).toBeUndefined()
    expect(brain.sample(25, false, false).move).toBe(move)
    brain.input(25.1, true)
    expect(brain.sample(25.2, false, false).move).toBeUndefined()
    const preview = behavior({ personality }, true)
    expect(preview.sample(25, false, false).move).toBeUndefined()
    preview.play('manner', 'preview', 26)
    expect(preview.sample(26.2, false, false).move).toBe(move)
  })

  it('陪伴节奏控制首次表演和冷却，安静保留主动互动与打盹', () => {
    const active = behavior({ activityLevel: 'active' })
    const normal = behavior()
    const quiet = behavior({ activityLevel: 'quiet' })
    expect(active.sample(10, false, false).move).toBe('snuggle')
    expect(normal.sample(10, false, false).move).toBeUndefined()
    expect(normal.sample(14, false, false).move).toBe('snuggle')
    expect(normal.sample(31, false, false).move).toBe('wave')
    expect(quiet.sample(20, false, false).move).toBeUndefined()
    quiet.play('highFive', 'highFive', 21, -1)
    expect(quiet.sample(21.1, false, false)).toMatchObject({ move: 'highFive', side: -1 })
    expect(quiet.sample(82, false, false).sleepy).toBeGreaterThan(0)
    expect(quiet.sample(112, false, false).asleep).toBe(true)
    quiet.input(112.2, true)
    expect(quiet.sample(112.3, false, false).sleepy).toBe(0)
    expect(behavior({ autonomous: false }).sample(121, false, false).asleep).toBe(false)
  })

  it('互动的关闭立即取消已开始的动作，连续点头不会越过开关', () => {
    const brain = behavior()
    brain.play('rub', 'petting', 0)
    expect(brain.moving).toBe(true)
    brain.configure(look({ petting: false, highFive: false }), 0.2)
    for (let i = 0; i < 4; i++) brain.play('smile', 'petting', 0.3 + i * 0.1)
    brain.play('kick', 'highFive', 0.8)
    expect(brain.sample(1, false, false).move).toBeUndefined()
    brain.play('scream', 'preview', 1.2)
    expect(brain.sample(1.4, false, false).move).toBe('scream')
    expect(brain.sample(1.5, false, true).move).toBeUndefined()
    expect(brain.sample(1.6, false, false).move).toBeUndefined()
  })

  it('连打只改变表情，不占用手。按住不喘气，松开才允许收尾，再按键立即取消', () => {
    const brain = behavior()
    for (let i = 0; i < 9; i++) brain.input(i / 10, true)
    expect(brain.sample(0.9, true, false)).toMatchObject({ heat: 1, move: undefined })
    expect(brain.sample(1.3, true, false).move).toBeUndefined()
    expect(brain.sample(1.4, false, false).move).toBe('cool')
    brain.input(1.45, true)
    expect(brain.sample(1.5, false, false).move).toBeUndefined()
    for (let i = 0; i < 9; i++) brain.input(2 + i / 10, true)
    expect(brain.sample(3.4, false, false).move).toBeUndefined()
  })

  it('长按重复、安静、关闭速打与抱鱼场景不会触发炸毛', () => {
    const repeat = behavior()
    repeat.input(0, true)
    for (let i = 1; i < 12; i++) repeat.input(i / 10, false, true)
    expect(repeat.sample(1.3, false, false).heat).toBe(0)
    for (const brain of [behavior({ stationMode: 'companion' }), behavior({ activityLevel: 'quiet' }),
      behavior({ controls: { ...controlDefaults, burst: false } })]) {
      for (let i = 0; i < 9; i++) brain.input(i / 10, true)
      expect(brain.sample(0.89, false, false).heat).toBe(0)
      expect(brain.sample(1.42, false, false).move).toBeUndefined()
    }
  })

  it('翻滚蹬腿时前爪抱住鱼，后脚交替发力。按键抢占后仍平滑回正', () => {
    const brain = behavior({ stationMode: 'companion' })
    brain.play('kick', 'preview', 0)
    const frames = Array.from({ length: 41 }, (_, i) => frame(brain.sample(0.9 + i * 0.016, false, false)))
    const heights = frames.map(p => hindTarget(p, -1).y - hindTarget(p, 1).y)
    expect(Math.min(...heights)).toBeLessThan(-15)
    expect(Math.max(...heights)).toBeGreaterThan(15)
    const last = frames.at(-1)!
    expect(last.roll).toBe(1)
    expect(last.fish).toBe(1)
    brain.input(1.55, true)
    const rest = frame(brain.sample(1.56, true, false))
    const first = followPose(last, rest, 0.016)
    expect(first.move).toBeUndefined()
    expect(first.headX).toBeGreaterThan(last.headX)
    expect(first.headX).toBeLessThan(rest.headX)
    expect(followPose(last, rest, 1)).toBe(rest)
  })

  it('左右同时按键、组合键回退和鼠标短按共用设备状态', () => {
    const pc = new DesktopInput()
    const a = capIndex('KeyA')!
    const k = capIndex('KeyK')!
    pc.input({ type: 'keyDown', zone: 'leftMid', capX: a }, 0)
    pc.input({ type: 'keyDown', zone: 'rightMid', capX: k }, 0.1)
    const both = pc.frame(0.2)
    expect(deskTarget(-1, both, true).x).toBe(21 + keys.find(key => key.cap === a)!.x)
    expect(deskTarget(1, both, true).x).toBe(21 + keys.find(key => key.cap === k)!.x)
    pc.input({ type: 'keyUp', zone: 'rightMid', capX: k }, 0.3)
    expect(pc.frame(0.31).contact).toBe(a)
    pc.input({ type: 'mouseDown', button: 'right' }, 0.32)
    pc.input({ type: 'mouseUp', button: 'right' }, 0.33)
    expect(pc.frame(0.35).pressed).toBe(4)
    expect(deskTarget(1, pc.frame(0.35), false).press).toBe(1)
    pc.advance(9, 0.2)
    expect(pc.holding).toBe(false)
  })

  it('会话隔离，关闭设备或换工位清除旧按压，销毁后不再接收输入', () => {
    let ms = 10
    const session = puff.createSession({ now: () => ms, preview: false, checking: false })
    const other = puff.createSession({ now: () => ms, preview: true, checking: false })
    session.configure(look())
    other.configure(look())
    expect(session.input?.({ type: 'keyDown', zone: 'leftMid' })).toBe(true)
    expect(session.active).toBe(true)
    expect(other.active).toBe(false)
    ms += 500
    session.configure(look({ stationMode: 'companion' }))
    expect(session.active).toBe(false)
    session.configure(look({ controls: { ...controlDefaults, keyboard: false, mouse: false } }))
    expect(session.input?.({ type: 'keyDown', zone: 'leftMid' })).toBe(false)
    expect(session.input?.({ type: 'mouseDown', button: 'right' })).toBe(false)
    session.dispose()
    expect(session.active).toBe(false)
    expect(session.input?.({ type: 'wheel', dy: 10 })).toBe(false)
    other.dispose()
  })
})
