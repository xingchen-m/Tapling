export interface MascotHit {
  zone: 'none' | 'head' | 'body' | 'play'
  part?: 'ear' | 'hat' | 'cheek' | 'nose' | 'forehead' | 'paw'
  device?: number | 'left' | 'middle' | 'right'
  nx: number
  ny: number
}

export type DeskHitTest = (x: number, y: number) => MascotHit
