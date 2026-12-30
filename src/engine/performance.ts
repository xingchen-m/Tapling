export const profiles = ['auto', 'performance', 'balanced', 'eco'] as const
export type PerformanceProfile = (typeof profiles)[number]

// 缓存限制与帧率相互独立，输入始终按事件时间推进。
export function thumbnailLimit(profile: PerformanceProfile, cores: number) {
  switch (profile) {
    case 'performance': return 240
    case 'balanced': return 128
    case 'eco': return 64
    case 'auto': return cores >= 8 ? 192 : cores >= 4 ? 128 : 64
  }
}

export function prepareHits(profile: PerformanceProfile, frameLag: number) {
  return profile === 'performance' || (profile === 'auto' && frameLag < 4)
}

export function idleFps(profile: PerformanceProfile, seconds: number) {
  if (seconds >= 90) return profile === 'performance' ? 10 : profile === 'eco' ? 6 : 8
  if (seconds >= 45) return profile === 'performance' ? 15 : 12
  return profile === 'performance' ? 30 : profile === 'eco' ? 15 : 24
}
