import { DesktopInput } from '../../../engine/input/desktop'
import { keyboardFor } from './computer'
import { KeyReach } from './reach'

export { holdTimeout } from '../../../engine/input/desktop'

export class Computer extends DesktopInput {
  private readonly bend?: KeyReach

  constructor(readonly full = false) {
    const bend = full ? new KeyReach() : undefined
    super(bend && {
      clear: () => bend.clear(),
      lift: now => bend.lift(now),
      select: (index, right, now) => bend.select(index === undefined ? undefined : keyboardFor(right).keys[index], now),
    })
    this.bend = bend
  }

  cancelReach() {
    this.bend?.clear()
  }

  reaching(now: number) {
    return this.bend?.moving(now) ?? false
  }

  frame(now: number) {
    return { ...super.frame(now), reach: this.bend?.frame(now) }
  }
}

export type ComputerFrame = ReturnType<Computer['frame']>
