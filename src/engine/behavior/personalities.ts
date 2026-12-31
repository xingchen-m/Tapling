import type { MascotPersonality } from '../../shared/model'

interface PersonalitySpec {
  name: string
  english: string

  // 自主行为的基础间隔与打断后的冷却时间（秒）。动作权重由调度器维护。
  baseGap: number
  interruptGap: number
}

export const MASCOT_PERSONALITIES: Record<MascotPersonality, PersonalitySpec> = {
  curious: {
    name: '好奇',
    english: 'Curious',
    baseGap: 1.1,
    interruptGap: 1.2,
  },
  laidBack: {
    name: '慵懒',
    english: 'Laid-back',
    baseGap: 2,
    interruptGap: 2.4,
  },
  lively: {
    name: '活泼',
    english: 'Lively',
    baseGap: 0.88,
    interruptGap: 1,
  },
  shy: {
    name: '腼腆',
    english: 'Shy',
    baseGap: 1.45,
    interruptGap: 1.8,
  },
  aloof: {
    name: '高冷',
    english: 'Aloof',
    baseGap: 1.75,
    interruptGap: 2.1,
  },
  playful: {
    name: '顽皮',
    english: 'Playful',
    baseGap: 1.25,
    interruptGap: 1.45,
  },
}

export const personalities = ['playful', 'curious', 'laidBack', 'lively', 'shy', 'aloof'] as const
