export const rhythmDuration = 2.4

// 共用落爪时刻，按开演后经过的秒数采样。迟到的角色直接加入当前拍，不追补前面的动作。
const strikes = [0.32, 0.62, 1.02, 1.32, 1.62, 2]

function smooth(value: number) {
  const t = Math.max(0, Math.min(1, value))
  return t * t * (3 - 2 * t)
}

function beatAt(elapsed: number) {
  for (let i = 0; i < strikes.length; i++) {
    const offset = elapsed - strikes[i]
    if (offset < -0.11 || offset > 0.17) continue
    const press = smooth(1 + offset / 0.11) - smooth((offset - 0.02) / 0.15)
    return i % 2 === 0 ? -press : press
  }
  return 0
}

export function sampleRhythm(elapsed: number) {
  const beat = beatAt(elapsed)
  return {
    reach: smooth(elapsed / 0.25) * smooth((rhythmDuration - elapsed) / 0.26),
    left: Math.max(0, -beat),
    right: Math.max(0, beat),
  }
}

export function tailBeat(elapsed: number) {
  return Math.abs(beatAt(elapsed - 0.12))
}
