import { expect, it } from 'vitest'
import { capIndex, caps } from '../../engine/input/keys'
import { controlDefaults } from '../../storage/controls'
import { MascotBrain } from './brain'
import { interactionDefaults } from './options'
import { catStations } from './stations'
import { cat } from './definition'

function key(code: string, type: 'keyDown' | 'keyUp' = 'keyDown') {
  const capX = capIndex(code)!
  return { type, zone: caps[capX].zone, capX }
}

const typing = { ...interactionDefaults, desk: 'rose', stationMode: 'typing' } as const

it('13 张桌面都有默认玩法，每个可选工位对应现有装扮', () => {
  const desks = cat.wardrobe.desk.map(item => item.id)
  expect(desks).toHaveLength(13)
  for (const desk of desks) {
    const mode = catStations.defaultMode(desk)
    expect(catStations.groups.find(group => group.id === mode)?.desks).toContain(desk)
  }
  for (const group of catStations.groups)
    for (const desk of group.desks) expect(desks).toContain(desk)
})

it('双爪独立落键，空格齐拍，松开回到仍按住的键，不受鼠标位置影响', () => {
  const brain = new MascotBrain()
  brain.configure({ ...typing, controls: { ...controlDefaults, right: true } })
  brain.onInput(key('KeyA'))
  brain.onInput(key('KeyK'))
  const pair = { leftContact: capIndex('KeyA'), rightContact: capIndex('KeyK') }
  expect(brain.snapshot().computer).toMatchObject(pair)
  brain.onInput(key('Space'))
  expect(brain.snapshot().computer).toMatchObject({ leftContact: capIndex('Space'), rightContact: capIndex('Space') })
  brain.onInput(key('Space', 'keyUp'))
  brain.onInput({ type: 'mouseDown', button: 'left' })
  expect(brain.snapshot().computer).toMatchObject({ ...pair, pressed: 0 })
  brain.onInput(key('Enter'))
  expect(brain.snapshot().computer).toMatchObject({ ...pair, rightContact: capIndex('Enter') })
  brain.releaseInput()
  expect(brain.snapshot().computer).toMatchObject({ leftContact: -1, rightContact: -1, stamps: [] })
})

it('切换玩法清除按住的键、连击和探身，旧抬键不能唤醒新工位', () => {
  const brain = new MascotBrain()
  brain.configure({ ...typing, stationMode: 'pointer' })
  brain.onInput(key('Escape'))
  expect(brain.update(0.08).computer?.reach).toBeDefined()
  brain.configure(typing)
  expect(brain.snapshot().computer).toMatchObject({ lit: [], stamps: [], reach: undefined })
  expect(brain.onInput(key('Escape', 'keyUp'))).toBe(false)
  brain.setMotionEnabled(false)
  brain.onInput(key('KeyK'))
  expect(brain.snapshot().computer).toMatchObject({ rightContact: capIndex('KeyK'), stamps: [] })
  brain.configure({ ...typing, stationMode: 'companion' })
  expect(brain.snapshot()).toMatchObject({ computer: undefined, comboHeat: 0 })
  brain.configure(typing)
  expect(brain.snapshot().computer?.lit).toEqual([])
})
