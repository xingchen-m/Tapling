export interface MascotHit {
  zone: 'none' | 'head' | 'body' | 'play'
  part?: 'ear' | 'hat' | 'cheek' | 'nose' | 'forehead' | 'paw'
  device?: number | 'left' | 'middle' | 'right'
  /** 点中琴键、鼓面等可操作部件。普通桌沿和手掌仍能击掌。 */
  strike?: boolean
  nx: number
  ny: number
}

export type DeskHitTest = (x: number, y: number) => MascotHit
