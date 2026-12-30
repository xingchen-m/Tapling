import type { MascotPersonality } from '../../shared/model'

export const interactionDefaults = {
  autonomous: true,
  mimic: true,
  surprises: true,
  petting: true,
  peekaboo: true,
  highFive: true,
  follow: true,
}
export type CatOptions = typeof interactionDefaults
export type { PreviewMove } from '../../shared/types'
export const temperament: Record<MascotPersonality, { breath: number; strike: number }> = {
  playful: { breath: 2.4, strike: 1 },
  curious: { breath: 2.1, strike: 0.86 },
  laidBack: { breath: 1.6, strike: 0.65 },
  lively: { breath: 2.85, strike: 1.28 },
  shy: { breath: 2.3, strike: 0.72 },
  aloof: { breath: 1.8, strike: 0.58 },
}
