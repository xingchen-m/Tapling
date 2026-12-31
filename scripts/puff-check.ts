import { DesktopInput } from '../src/engine/input/desktop'
import { caps } from '../src/engine/input/keys'
import { controlDefaults } from '../src/storage/controls'
import { puff } from '../src/characters/puff/definition'
import { drawPuff } from '../src/characters/puff/anatomy'
import { PuffHits, stageScale } from '../src/characters/puff/drawing'
import { keys, layout } from '../src/characters/puff/desk'
import { pose } from '../src/characters/puff/pose'
import { puffHats, puffSkins } from '../src/characters/puff/skins'
import type { MascotLoadout } from '../src/shared/types'

// 复用生产路径和实际 Canvas 矩阵。单测检查动作时序，这里验证真实的可点区域与画布边界。
function checkPuff() {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  const hits = new PuffHits()
  let contacts = 0, poses = 0
  for (const size of [0.5, 1, 2]) for (const dpr of [1, 2]) {
    const width = 260 * size, height = 220 * size
    canvas.width = width * dpr
    canvas.height = height * dpr
    ctx.scale(dpr, dpr)
    const unit = stageScale(width, height)
    const at = (x: number, y: number) => hits.locate(width / 2 + x * unit, height / 2 + y * unit)
    for (const right of [false, true]) {
      const pc = new DesktopInput()
      pc.configure({ ...controlDefaults, right })
      const draw = (now: number) => {
        const board = pc.frame(now)
        const body = pose({
          beat: { progress: 0, side: 1, heat: 0, asleep: false, sleepy: 0 },
          board, both: board.contact >= 0, companion: false, time: now, personality: 'playful', blink: 1,
          gazeX: 0, gazeY: 0, reduced: false, pressed: false, dragging: false, dragVx: 0,
        })
        drawPuff(ctx, width, height, body, board, false, puffSkins.cream, 'none', true, hits)
        return layout(board)
      }
      const desk = draw(0)
      if (at(0, -15) !== 'head' || at(86, 11) !== 'tail' || at(-109, -89) || at(0, -74))
        throw Error('毛球头、尾或透明区命中错误')
      if (at(desk.mx, desk.my + 15) !== 'mouse') throw Error('鼠标底部无法点按')
      for (const [i, key] of keys.entries()) {
        const time = i + 1
        const zone = caps[key.cap].zone
        const x = desk.x + key.x, y = desk.y + key.y
        const check = () => {
          if (at(x, y) !== key.cap) throw Error(`键心错误 ${caps[key.cap].code} @${size} × ${dpr}，实际命中 ${at(x, y)}`)
          contacts++
        }
        check()
        pc.input({ type: 'keyDown', zone, capX: key.cap }, time)
        draw(time)
        check()
        pc.input({ type: 'keyUp', zone, capX: key.cap }, time + 0.1)
        pc.advance(time + 0.5, 0.1)
        draw(time + 0.5)
      }
    }
  }

  const width = canvas.width = 260, height = canvas.height = 220
  function border() {
    const data = ctx.getImageData(0, 0, width, height).data
    const solid = (x: number, y: number) => data[(y * width + x) * 4 + 3] > 20
    for (let i = 0; i < width; i++) if (solid(i, 0) || solid(i, height - 1)) return true
    for (let i = 0; i < height; i++) if (solid(0, i) || solid(width - 1, i)) return true
    return false
  }
  for (const stationMode of ['pointer', 'companion'] as const) {
    for (const [i, skin] of Object.keys(puffSkins).entries()) {
      let now = 0
      const session = puff.createSession({ now: () => now, preview: true, checking: false })
      const base: MascotLoadout = {
        ...puff.defaultLook, skin, stationMode, hat: puffHats[i].id, character: 'puff', ink: 'classic',
        effects: 'off', personality: 'playful', autonomous: false, petting: true, highFive: true,
        follow: true, mimic: false, surprises: false, peekaboo: false, controls: { ...controlDefaults },
      }
      const draw = () => session.draw({ ctx, width, height, now, dark: true, reduced: false,
        dragging: false, pressed: false, hovered: false, prepareHits: false })
      session.configure(base)
      draw()
      const tap = () => session.press?.(130, 88)?.()
      tap()
      if (!session.active) throw Error('点击头部未回应')
      session.configure({ ...base, petting: false })
      for (let n = 0; n < 4; n++) tap()
      if (session.active) throw Error('摸头关闭后仍在响应')
      if (stationMode === 'companion') {
        session.press?.(130, 163)?.()
        if (!session.active) throw Error('点击鱼腹未触发蹬腿')
        now += 3000
        draw()
      }
      for (const personality of puff.personalities) {
        session.configure({ ...base, personality })
        for (const { id } of puff.moves) {
          if (id !== 'manner' && personality !== 'playful') continue
          session.preview?.(id)
          for (let index = 0; index < 48; index++) {
            now += 80
            draw()
            if (border()) throw Error(`${skin} ${stationMode} ${id} ${personality} 第 ${index} 帧超出画布`)
            poses++
          }
        }
      }
      session.dispose()
    }
  }
  return { contacts, poses }
}

Object.assign(window, { checkPuff })
