import { caps } from '../../../engine/input/keys'
import type { KeyZone, MouseButton } from '../../../shared/types'
import type { MouseState } from '../brain'

type Hand = 'left' | 'right' | 'both'
type Contact = { hand: Hand; key: number; age: number; count: number; mouse?: boolean }

const byZone: Record<KeyZone, number> = {
  leftTop: 1, leftMid: 3, leftBot: 5,
  rightTop: 8, rightMid: 10, rightBot: 12,
  space: 6, enter: 11, backspace: 13, mod: 0,
}

export function pawFor(zone: KeyZone): Hand {
  if (zone === 'space' || zone === 'enter') return 'both'
  return zone.startsWith('left') || zone === 'mod' ? 'left' : 'right'
}

// 只有本地试玩或用户允许的键位带有 capX。匿名输入一直按分区选音。
export function contactKey(zone: KeyZone, capX?: number) {
  const cap = capX === undefined ? undefined : caps[capX]
  return cap ? Math.min(13, Math.floor(cap.x)) : byZone[zone]
}

// 同一张按住表同时给动画和桌面供数，不能让一边松爪、另一边还在亮键。
export class HeldKeys {
  private contacts = new Map<KeyZone | number | MouseButton, Contact>()
  leftKey = byZone.leftMid
  rightKey = byZone.rightMid

  get size() {
    return this.contacts.size
  }

  has(device: MouseButton | KeyZone | number) {
    return this.contacts.has(device)
  }

  tap(key: number) {
    if (key < 7) this.leftKey = key
    else this.rightKey = key
  }

  private select({ key, hand }: Contact) {
    this.tap(key)
    if (hand === 'both') this.tap(13 - key)
  }

  press(zone: KeyZone, capX?: number, repeat = false, single = false): Hand | undefined {
    const id = capX ?? zone
    let contact = this.contacts.get(id)
    if (contact) {
      contact.age = 0
      if (repeat) return
      if (capX === undefined) contact.count = Math.min(255, contact.count + 1)
      this.contacts.delete(id)
    } else {
      const key = contactKey(zone, capX)
      const hand = !single && pawFor(zone) === 'both' ? 'both' : key < 7 ? 'left' : 'right'
      contact = { hand, key, age: 0, count: 1 }
    }
    this.contacts.set(id, contact)
    this.select(contact)
    if (!repeat) return contact.hand
  }

  release(zone?: KeyZone, capX?: number) {
    if (!zone) {
      for (const [id, contact] of this.contacts) {
        if (!contact.mouse) this.contacts.delete(id)
      }
      return this.restore()
    }
    const id = capX ?? zone
    const contact = this.contacts.get(id)
    if (!contact || --contact.count > 0) return
    this.contacts.delete(id)
    this.restore()
  }

  // 鼠标和按键共用落点顺序。另一侧松键、键盘失焦都不能抹掉仍按住的鼠标。
  mouseDown(button: MouseButton) {
    const key = button === 'left' ? 3 : button === 'right' ? 10 : 6
    const hand = button === 'middle' ? 'both' : button
    const contact: Contact = { hand, key, age: 0, count: 1, mouse: true }
    this.contacts.delete(button)
    this.contacts.set(button, contact)
    this.select(contact)
    return contact
  }

  mouseUp(button: MouseButton) {
    this.contacts.delete(button)
    this.restore()
  }

  // 保留最后一次触点给短按和回弹。仍按住的键按各自的落键顺序接回对应爪子。
  private restore() {
    for (const contact of this.contacts.values()) this.select(contact)
  }

  advance(dt: number) {
    let expired = false
    for (const [id, contact] of this.contacts) {
      if (contact.mouse) continue
      contact.age += dt
      if (contact.age <= 8) continue
      this.contacts.delete(id)
      expired = true
    }
    if (expired) this.restore()
  }

  held(mouse: MouseState) {
    let leftHeld = mouse.buttons.left || mouse.buttons.middle
    let rightHeld = mouse.buttons.right || mouse.buttons.middle
    for (const { hand } of this.contacts.values()) {
      if (hand !== 'right') leftHeld = true
      if (hand !== 'left') rightHeld = true
    }
    return { leftHeld, rightHeld }
  }
}
