export const profiles = ['auto', 'performance', 'balanced', 'eco'] as const
export type PerformanceProfile = (typeof profiles)[number]

// 只调整可重建的缓存和预计算，不参与动画时钟或输入采样。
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
