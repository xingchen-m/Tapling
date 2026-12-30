import type { VfxTheme } from './look'
export type PreviewMove = 'peekaboo' | 'highFive' | 'rhythm'
export interface InteractionOptions {
  autonomous: boolean
  petting: boolean
  peekaboo: boolean
  highFive: boolean
  follow: boolean
}
import type {
  MascotCape,
  MascotFace,
  MascotDesk,
  MascotCharacter,
  MascotSkin,
  MascotEffects,
  MascotHat,
  MascotInk,
  MascotPersonality,
  MascotScarf,
} from './model'

export type MascotExpression = 'normal' | 'focus' | 'happy' | 'wide' | 'drowsy' | 'sleep' | 'dizzy'

export type KeyZone =
  | 'leftTop'
  | 'leftMid'
  | 'leftBot'
  | 'rightTop'
  | 'rightMid'
  | 'rightBot'
  | 'space'
  | 'enter'
  | 'backspace'
  | 'mod'

export type MouseButton = 'left' | 'right' | 'middle'

export type MascotInputEvent =
  | { type: 'keyDown'; zone: KeyZone; capX?: number; repeat?: boolean; combo?: boolean }
  | { type: 'keyUp'; zone?: KeyZone; capX?: number }
  | { type: 'mod'; active: boolean }
  | { type: 'mouseMove'; nx: number; ny: number }
  | { type: 'mouseDown'; button: MouseButton; nx?: number; ny?: number }
  | { type: 'mouseUp'; button: MouseButton }
  | { type: 'wheel'; dy: number }

export interface Point {
  x: number
  y: number
}

export interface MascotOutfit {
  face: MascotFace
  desk: MascotDesk
  hat: MascotHat
  scarf: MascotScarf
  cape: MascotCape
}

export interface MascotAppearance extends MascotOutfit {
  skin: MascotSkin
  ink: MascotInk
  effects: MascotEffects
}

export interface MascotLoadout extends MascotAppearance, InteractionOptions {
  vfxTheme?: VfxTheme
  character: MascotCharacter
  personality: MascotPersonality
}
