import { it, expect, vi, afterEach } from 'vitest'
import { migratePreferences, readLook, wear, save, loadout, restoreDefaults } from './preferences'
import { defaultLook, matches, searchPresets } from '../characters/cat/presets'
function memory(values: Record<string, string> = {}) {
  const store = {
    get length() {
      return Object.keys(values).length
    },
    key: (i: number) => Object.keys(values)[i] ?? null,
    clear: () => {
      values = {}
    },
    getItem: (key: string) => values[key] ?? null,
    setItem: (key: string, v: string) => {
      values[key] = v
    },
    removeItem: (key: string) => delete values[key],
  } as Storage
  vi.stubGlobal('localStorage', store)
  return store
}
afterEach(() => {
  vi.unstubAllGlobals()
})
it('首次迁移桃桃并在换肤时保留装扮', () => {
  const store = memory({ character: 'peach', 'peach.hat': 'tiger', 'peach.effects': 'off' })
  migratePreferences(store)
  expect(loadout()).toMatchObject({ skin: 'peach', hat: 'tiger', effects: 'off' })
  save('skin', 'black')
  migratePreferences(store)
  expect(readLook(store)).toMatchObject({ skin: 'black', hat: 'tiger' })
  restoreDefaults()
  expect(readLook(store)).toEqual(defaultLook)
})
it('损坏的记录回落到默认值', () => {
  expect(readLook(memory({ 'cat.look': '!' }))).toEqual(defaultLook)
  expect(readLook(memory({ 'cat.look': '{"skin":"bad","desk":"bongo"}' }))).toEqual({
    ...defaultLook,
    desk: 'bongo',
  })
})
it('套装排序和穿戴，换单件不改动配方', () => {
  memory()
  const kits = [2, 1].map((rank) => ({
    name: 'Test' + rank,
    id: String(rank),
    rank,
    category: 'band',
    look: { ...defaultLook, desk: 'bongo' as const },
  }))
  const result = searchPresets(kits, 'test', 'band')
  expect(result.map((p) => p.rank)).toEqual([1, 2])
  expect(searchPresets(kits, '2', 'band')).toHaveLength(1)
  expect(searchPresets(kits, '', 'other')).toHaveLength(0)
  wear(result[0].look)
  expect(matches(loadout(), result[0].look)).toBe(true)
  save('face', 'round')
  expect(matches(loadout(), result[0].look)).toBe(false)
  expect(loadout().desk).toBe('bongo')
})
