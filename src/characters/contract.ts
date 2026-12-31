import type { InteractionOptions, MascotInputEvent, MascotLoadout } from '../shared/types'
import type { Look, Preset, Slot, VfxTheme } from '../shared/look'
import type { MascotPersonality } from '../shared/model'
import type { StationCatalog, StationMode } from '../shared/stations'

export type Framing = 'full' | Slot
export interface SessionContext {
  /** 与动画帧同源的毫秒时钟，动作检查时由采样器驱动。 */
  now: () => number
  preview: boolean
  checking: boolean
}

export interface CharacterFrame {
  ctx: CanvasRenderingContext2D
  width: number
  height: number
  now: number
  dark: boolean
  reduced: boolean
  pressed: boolean
  dragging: boolean
  hovered: boolean
  prepareHits: boolean
}

export interface CharacterSession<Move extends string = string> {
  configure(loadout: MascotLoadout): void
  draw(frame: CharacterFrame): void
  dispose(): void
  readonly active?: boolean
  readonly idleSeconds?: number
  input?(event: MascotInputEvent): boolean
  releaseInput?(): void
  preview?(move: Move): void
  motion?(enabled: boolean, pressed: boolean): void
  hit?(x: number, y: number): boolean
  /** 捕获按下时的命中，只有松手确认点击时才调用返回的回调。 */
  press?(x: number, y: number): (() => void) | void
  hover?(event: PointerEvent | null): void
  drag?(active: boolean, vx?: number, vy?: number): void
  advanceCheck?(idle: number): void
}

interface Label {
  name: string
  english: string
}
export interface CharacterDefinition<Move extends string = string> {
  name: string
  english: string
  tagline?: Label
  skins: Readonly<Record<string, { name: string; english: string; backdrop: string; vfxTheme?: VfxTheme }>>
  presets: readonly Preset[]
  defaultLook: Look
  slots: readonly Slot[]
  wardrobe: { [K in Slot]?: readonly { id: Look[K]; name: string }[] }
  labels?: Readonly<Record<string, string>>
  computer?: {
    defaultDesk: Look['desk']
    includes: (desk: Look['desk']) => boolean
    shortcuts?: boolean
    burst?: Label
  }
  dailyMoments?: boolean
  options: Partial<InteractionOptions>
  personalities: readonly MascotPersonality[]
  manners?: Partial<Record<MascotPersonality, Label>>
  defaultPersonality: MascotPersonality
  prepare?: () => Promise<void>
  interactions: readonly (Label & { field: keyof InteractionOptions; description: string; hint: string })[]
  moves: readonly (Label & { id: Move })[]
  effects?: boolean
  stations?: StationCatalog
  /** 可对本次配置副本调整布局。返回 true 时由角色自己镜像，避免反转文字。 */
  applyMirror?(loadout: MascotLoadout, flip: boolean): boolean
  createSession(context: SessionContext): CharacterSession<Move>
  drawThumbnail(ctx: CanvasRenderingContext2D, width: number, height: number, look: Look, framing: Framing, mode?: StationMode): void
  checkLook?: Look
  styleMix?: (look: Look) => void
  /** 旧穿搭和分享码共用同一转换，结果还需按当前角色的目录校验。 */
  upgradeLook?: (raw: Readonly<Record<string, unknown>>) => Record<string, unknown>
  migrate?: (storage: Storage) => void
}
