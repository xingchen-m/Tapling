import type { MascotPersonality } from '../../shared/model'

export interface PersonalitySpec {
  id: MascotPersonality
  name: string

  // 自主行为的基础间隔与打断后的冷却时间（秒）。动作权重由调度器维护。
  baseGap: number
  interruptGap: number
}

export const MASCOT_PERSONALITIES: Record<MascotPersonality, PersonalitySpec> = {
  curious: {
    id: 'curious',
    name: 'Curious',
    baseGap: 1.1,
    interruptGap: 1.2,
  },
  laidBack: {
    id: 'laidBack',
    name: 'Laid-back',
    baseGap: 2,
    interruptGap: 2.4,
  },
  lively: {
    id: 'lively',
    name: 'Lively',
    baseGap: 0.88,
    interruptGap: 1,
  },
  shy: {
    id: 'shy',
    name: 'Shy',
    baseGap: 1.45,
    interruptGap: 1.8,
  },
  aloof: {
    id: 'aloof',
    name: 'Aloof',
    baseGap: 1.75,
    interruptGap: 2.1,
  },
  playful: {
    id: 'playful',
    name: 'Playful',

    baseGap: 1.25,
    interruptGap: 1.45,
  },
}

export const personalities = ['playful', 'curious', 'laidBack', 'lively', 'shy', 'aloof'] as const
