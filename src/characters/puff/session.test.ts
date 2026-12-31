import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { controlDefaults } from '../../storage/controls'
import type { MascotLoadout } from '../../shared/types'
import { characters } from '../registry'
import { puff } from './definition'
import type { PuffMove } from './anatomy'

beforeAll(() => {
  vi.stubGlobal(
    'Path2D',
    class {
      moveTo() {}
      lineTo() {}
      quadraticCurveTo() {}
      bezierCurveTo() {}
      arc() {}
      ellipse() {}
      roundRect() {}
      closePath() {}
    },
  )
})
afterAll(() => vi.unstubAllGlobals())

function mockCtx() {
  const noop = vi.fn()
  return {
    save: noop,
    restore: noop,
    clearRect: noop,
    translate: noop,
    scale: noop,
    rotate: noop,
    beginPath: noop,
    moveTo: noop,
    lineTo: noop,
    quadraticCurveTo: noop,
    bezierCurveTo: noop,
    arc: noop,
    ellipse: noop,
    fillRect: noop,
    closePath: noop,
    clip: noop,
    fill: noop,
    stroke: noop,
    fillText: noop,
    lineCap: 'round',
    lineJoin: 'round',
    lineWidth: 1,
    fillStyle: '',
    strokeStyle: '',
    font: '',
    globalAlpha: 1,
  } as unknown as CanvasRenderingContext2D
}

function baseLoadout(overrides: Partial<MascotLoadout> = {}): MascotLoadout {
  return {
    character: 'puff',
    stationMode: 'pointer',
    controls: { ...controlDefaults },
    skin: 'cream',
    hat: 'none',
    scarf: 'none',
    cape: 'none',
    face: 'none',
    desk: 'computer',
    ink: 'classic',
    effects: 'off',
    personality: 'playful',
    autonomous: true,
    mimic: false,
    surprises: false,
    petting: true,
    highFive: true,
    peekaboo: false,
    follow: true,
    ...overrides,
  }
}

describe('puff character', () => {
  it('已通过注册表合法注册并声明工位与镜像', () => {
    expect(characters.puff).toBe(puff)
    expect(puff.stations?.groups.map((g) => g.id)).toEqual(['pointer', 'typing', 'companion'])
    const pointer = baseLoadout({ stationMode: 'pointer', controls: { ...controlDefaults, right: false } })
    expect(puff.applyMirror?.(pointer, true)).toBe(true)
    expect(pointer.controls?.right).toBe(true)
    const companion = baseLoadout({ stationMode: 'companion' })
    expect(puff.applyMirror?.(companion, true)).toBe(false)
  })

  it('会话支持键鼠输入、禁用忽略、全部动作预览和释放', () => {
    let ms = 0
    const session = puff.createSession({ now: () => ms, preview: false, checking: false })
    const ctx = mockCtx()
    session.configure(baseLoadout())
    const draw = (dark = false, reduced = false) =>
      session.draw({ ctx, width: 240, height: 200, now: ms, dark, reduced, pressed: false, dragging: false, hovered: false, prepareHits: false })

    draw()
    expect(session.active).toBe(false)
    expect(session.input?.({ type: 'keyDown', zone: 'leftMid' })).toBe(true)
    expect(session.active).toBe(true)
    session.input?.({ type: 'mouseMove', nx: 0.6, ny: -0.2 })
    session.input?.({ type: 'mouseDown', button: 'left' })
    ms += 50
    draw(true)
    session.releaseInput?.()
    session.input?.({ type: 'keyUp', zone: 'leftMid' })

    const moves: PuffMove[] = ['scream', 'flop', 'frenzy', 'cheer', 'nap']
    for (const m of moves) {
      session.preview?.(m)
      expect(session.active).toBe(true)
      ms += 100
      draw(false)
      ms += 100
      draw(true)
    }

    session.configure(baseLoadout({ controls: { ...controlDefaults, keyboard: false, mouse: false } }))
    expect(session.input?.({ type: 'keyDown', zone: 'leftMid' })).toBe(false)
    expect(session.input?.({ type: 'mouseDown', button: 'left' })).toBe(false)

    // 命中检测与连点反应
    expect(session.hit?.(120, 72)).toBe(true)
    expect(session.hit?.(2, 2)).toBe(false)
    for (let i = 0; i < 4; i++) {
      const done = session.press?.(120, 72)
      expect(done).toBeTypeOf('function')
      done?.()
    }
    expect(session.active).toBe(true)

    session.dispose()
    expect(session.active).toBe(false)
  })

  it('缩略图可覆盖不同取景与模式', () => {
    const ctx = mockCtx()
    for (const mode of ['pointer', 'typing', 'companion'] as const) {
      for (const framing of ['full', 'desk'] as const) {
        expect(() => puff.drawThumbnail(ctx, 150, 113, puff.defaultLook, framing, mode)).not.toThrow()
      }
    }
  })
})
