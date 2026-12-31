import { MascotBrain } from '../src/characters/cat/brain'
import { momentPose } from '../src/characters/cat/actions/moments'
import { facePose, pawTransform } from '../src/characters/cat/anatomy/arms/posed'
import { bendPose, keyPaw } from '../src/characters/cat/anatomy/bend'
import { Computer } from '../src/characters/cat/desktop/controller'
import { planProps } from '../src/characters/cat/standard/props'
import { catStations } from '../src/characters/cat/stations'
import { plane, rim, slope } from '../src/characters/cat/surfaces/plane'
import { board, keycaps, keyboardFor, layout, mouseButtons, mouseTarget } from '../src/characters/cat/desktop/computer'
import { MascotVfx } from '../src/characters/cat/effects'
import { interactionDefaults } from '../src/characters/cat/options'
import { defaultLook } from '../src/characters/cat/presets'
import { renderMascotScene } from '../src/characters/cat/renderer'
import { prepareAtlas, sheet } from '../src/characters/cat/standard/atlas'
import { boardPoint, keys } from '../src/characters/cat/standard/keys'
import { armAt } from '../src/characters/cat/standard/mouse'
import { capIndex, caps } from '../src/engine/input/keys'
import { controlDefaults } from '../src/storage/controls'

// 平移和旋转不会改变两个主轴的长度。用面积和长度平方和同时检查拉伸、剪切、翻转。
function checkPaws() {
  let checked = 0
  function check(m: DOMMatrix, kind: string, i: number) {
    const area = m.a * m.d - m.b * m.c
    const size = m.a ** 2 + m.b ** 2 + m.c ** 2 + m.d ** 2
    if (!(Math.abs(area - 0.92) < 1e-6 && Math.abs(size - (1 + 0.92 ** 2)) < 1e-6))
      throw Error(kind + ' 第 ' + i + ' 帧改变了爪形')
    checked++
  }
  for (let i = 0; i <= 150; i++) {
    const progress = i / 150
    for (const kind of ['snack', 'drink', 'draw', 'read', 'play', 'game'] as const) {
      const { left, right } = planProps({ kind, progress, amount: Math.min(1, i / 14, (150 - i) / 14) })
      check(pawTransform(true, left), kind, i)
      check(pawTransform(false, right), kind, i)
    }
    for (const kind of ['wipe', 'yawn'] as const)
      check(pawTransform(false, facePose(momentPose(kind, progress))), kind, i)
  }
  for (const right of [false, true]) {
    const board = new Computer(true)
    board.configure({ ...controlDefaults, right })
    const body = new DOMMatrix().translateSelf(3, 2).rotateSelf(2).scaleSelf(1, 0.98)
    for (const [i, key] of keyboardFor(right).keys.entries()) {
      if (!key.edge) continue
      board.input({ type: 'keyDown', zone: caps[i].zone, capX: i }, 0)
      board.input({ type: 'keyUp', zone: caps[i].zone, capX: i }, 0.25)
      for (let tick = 0; tick <= 40; tick++) {
        const pose = bendPose(board.frame(tick / 100).reach!, 128)
        if (pose.p < 0) continue
        const hand = keyPaw(pose, body)
        check(hand, caps[i].code, tick)
        if (tick >= 10 && tick <= 25) {
          const tip = hand.transformPoint({ x: 436, y: 327 })
          if (Math.hypot(tip.x - key.x, tip.y - key.y) > 0.01) throw Error('键心偏移 ' + caps[i].code)
        }
      }
      board.input({ type: 'keyUp' }, 0.5)
    }
  }
  return checked
}

async function checkDevices(url: string) {
  await prepareAtlas(url)
  const poses = checkPaws()
  const ctx = sheet(612, 352, true)
  let keyHits = 0, mouseHits = 0
  for (const desk of ['computer', 'office', 'gaming', 'terminal', 'rose'] as const) {
    for (const right of [false, true]) {
      const classic = desk === 'computer'
      const controls = { ...controlDefaults, right }
      const brain = new MascotBrain()
      const vfx = new MascotVfx()
      const outfit = { ...defaultLook, desk, ink: 'classic', effects: 'full' } as const
      const check = (ok: boolean, name: string) => {
        if (!ok) throw Error(desk + (right ? ' 右侧鼠标 ' : ' 左侧鼠标 ') + name)
      }
      const screenX = (x: number) => right ? 612 - x : x
      const draw = (snap = brain.snapshot()) => renderMascotScene(ctx, 612, 352, snap, vfx, {
        dark: false, time: 0, blink: 0, outfit,
      })
      brain.configure({ ...interactionDefaults, desk, controls })
      const hit = draw()
      const pos = layout(armAt(0.5, 0.5), right)
      const points = classic ? keys : pos.keyboard.keys.map((p, index) => ({ ...p, index }))
      for (const k of points) {
        const p = classic && right ? boardPoint(k.x, k.y) : k
        check(hit(screenX(p.x), p.y).device === k.index, '键帽 ' + k.index)
        keyHits++
      }
      for (const nx of [-1, 0, 1]) for (const ny of [-1, 0, 1]) {
        brain.onInput({ type: 'mouseMove', nx, ny, positioned: true })
        const frame = brain.snapshot().computer!
        const target = mouseTarget(frame, false)
        const arm = classic ? armAt(0.5 + nx * (right ? -0.5 : 0.5), 0.5 + ny * 0.5) : armAt(target.fx, target.fy)
        const mouse = layout(arm, right).mouse
        const hit = draw()
        for (const button of ['left', 'middle', 'right'] as const) {
          // 依据原图按键填色区域取样，独立于命中分界与点击光环的计算。
          const [x, y] = button === 'middle' ? [37, 60] : (button === 'left') !== right ? [52, 68] : [32, 46]
          const p = classic ? { x: arm.x + x, y: arm.y + y } : mouse.project(mouseButtons[button], 18)
          check(hit(screenX(p.x), p.y).device === button, button + ' 行程 ' + nx + ',' + ny)
          mouseHits++
        }
      }
      brain.releaseInput()
      brain.tapPlay(0, 'middle')
      draw()
      if (classic) {
        const arm = armAt(0.5, 0.5)
        const [r, , b] = ctx.getImageData(screenX(arm.x + 37), arm.y + 60, 1, 1).data
        check(b > r + 80, '中键没有点亮滚轮')
      }
      const d = capIndex('KeyD')!
      if (!classic) {
        const index = capIndex(right ? 'Backspace' : 'Escape')!
        brain.tapPlay(0, index)
        const bent = draw(brain.update(0.12))
        const target = pos.keyboard.keys[index]
        check(bent(screenX(target.x), target.y).device === index, '弯腰后键心不能再次点击')
        check(bent(screenX(396), 120).zone === 'head', '弯腰后脸部命中丢失')
        check(bent(screenX(180), 38).zone === 'none', '轮廓外空白区拦截点击')
        brain.releaseInput()
      }
      for (let i = 0; i < 100; i++) {
        brain.tapPlay(0, d)
        brain.update(0.008)
      }
      const snap = brain.snapshot()
      const device = snap.computer!
      check(device.contact === d && device.stamps.length === 4, '连按落爪或浮字上限')
      // 同一快照只切换浮字，像素差应在键盘外侧，不能遮脸或被整层隐藏。
      const pixels = () => new Uint32Array(ctx.getImageData(0, 0, 612, 352).data.buffer)
      draw(snap)
      const full = pixels()
      draw({ ...snap, computer: { ...device, stamps: [] } })
      const bare = pixels()
      let changes = 0
      for (let i = 0; i < full.length; i++) if (full[i] !== bare[i]) {
        check(screenX(i % 612) > 495, '浮字覆盖角色')
        changes++
      }
      check(changes > 0, '没有浮字')
      const quiet = brain.update(1).computer!
      check(quiet.contact < 0 && !quiet.lit.length && !quiet.stamps.length, '停手后仍在重播')
      const muted = { ...controls, ripple: false, ring: false, bubbles: false }
      brain.configure({ ...interactionDefaults, desk, controls: muted })
      brain.tapPlay(0, d)
      brain.tapPlay(0, 'right')
      brain.configure({ ...interactionDefaults, desk, controls })
      const resumed = brain.update(0.02).computer!
      check(resumed.pressed === 4 && resumed.contact === d && resumed.sparkAge < 0.17, '开关误伤其他反馈')
      check(!resumed.stamps.length && resumed.flashAge === Infinity && resumed.clickAge === Infinity, '开关重播旧特效')
    }
  }
  let typingHits = 0
  const scale = 530 / board.w
  for (const desk of catStations.groups.find(group => group.id === 'typing')!.desks) {
    const brain = new MascotBrain()
    const outfit = { ...defaultLook, desk, stationMode: 'typing', ink: 'classic', effects: 'full' } as const
    const draw = (mode: 'typing' | 'companion') => renderMascotScene(ctx, 612, 352, brain.snapshot(), new MascotVfx(), {
      dark: false, time: 0, blink: 0, outfit: { ...outfit, stationMode: mode },
    })
    for (const right of [false, true]) {
      brain.configure({ ...interactionDefaults, ...outfit, controls: { ...controlDefaults, right } })
      const hit = draw('typing')
      const x = right ? 584 : 54, axis = right ? -scale : scale
      const keyboard = plane(x, rim(x) + 3, axis, slope * axis)
      for (const [index, cap] of keycaps.entries()) {
        const p = keyboard.project(cap.x, cap.y)
        if (hit(right ? 612 - p.x : p.x, p.y).device !== index) throw Error(desk + ' 双爪键帽命中错误 ' + index)
        typingHits++
      }
    }
    brain.configure({ ...interactionDefaults, desk, stationMode: 'companion' })
    const rest = draw('companion')
    if (rest(540, 324).zone !== 'none') throw Error(desk + ' 收起后仍拦截点击')
    brain.dispose()
  }
  return '键帽 ' + keyHits + ' 处，双爪键帽 ' + typingHits + ' 处，鼠标 ' + mouseHits + ' 处，手型变换 ' + poses + ' 次，全部通过'
}

Object.assign(window, { checkDevices })
