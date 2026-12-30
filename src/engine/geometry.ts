export interface MascotHit {
  zone: 'none' | 'head' | 'body' | 'play'
  nx: number
  ny: number
}

export type DeskHitTest = (x: number, y: number) => MascotHit
