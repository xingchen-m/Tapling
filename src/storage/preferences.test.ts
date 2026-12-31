import { it, expect, vi, afterEach } from 'vitest'
import {
  getFavorites,
  toggleFavorite,
  getRecent,
  recordRecent,
  getCustomPresets,
  saveCustomPreset,
  deleteCustomPreset,
  exportPreset,
  importPreset,
  clearOutfit,
  clearSlot,
  getTheme,
  getPerformanceProfile,
  setPerformanceProfile,
  setTheme,
  selectCharacter,
  watchPreferences,
  migratePreferences,
  readLook,
  wear,
  save,
  loadout,
  restoreDefaults,
  wardrobe,
} from './preferences'
import { defaultLook, presets, PRESET_CATEGORIES } from '../characters/cat/presets'
import { matches, searchPresets, slots } from '../shared/look'
import { skins, registerCharacter, characters } from '../characters/registry'
import { duck } from '../../examples/duck'
import { readStation, restoreStation, chooseStation, equipComputer } from './stations'
import { randomLook, LookHistory } from './wardrobe'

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
  const store = memory({ character: 'peach', 'peach.hat': 'santa', 'peach.effects': 'off' })
  migratePreferences(store)
  expect(loadout()).toMatchObject({ skin: 'peach', hat: 'santa', effects: 'off' })
  save('skin', 'black')
  migratePreferences(store)
  expect(readLook(store)).toMatchObject({ skin: 'black', hat: 'santa' })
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

it('老毛球的抹茶、草莓和木桌在穿搭、衣橱、分享码中统一转换，不覆盖源数据', () => {
  const legacy = JSON.stringify({ skin: 'matcha', hat: 'none', stationMode: 'typing', desk: 'wood' })
  const store = memory({
    'puff.look': legacy,
    'puff.customPresets': JSON.stringify([{ id: 'user-old', name: '珍藏', look: { skin: 'berry', desk: 'wood' } }]),
    'puff.favorites': '["user-old"]',
  })
  try {
    selectCharacter('puff')
    expect(loadout()).toMatchObject({ skin: 'cream', hat: 'sprout', desk: 'computer', stationMode: 'pointer' })
    expect(store.getItem('puff.look')).toBe(legacy)
    expect(getCustomPresets()[0].look).toMatchObject({ skin: 'cream', hat: 'strawberry' })
    expect(getFavorites()).toEqual(['user-old'])
    const imported = importPreset(JSON.stringify({ name: '抹茶', character: 'puff', version: 1, look: JSON.parse(legacy) }))
    expect(imported.look).toEqual(readLook(store))
    expect(chooseStation('companion')).toBe(true)
    wear({ ...imported.look, skin: 'soot' })
    expect(loadout()).toMatchObject({ skin: 'soot', hat: 'sprout', stationMode: 'companion' })
    save('hat', 'crown')
    expect(loadout().hat).toBe('none')
    selectCharacter('cat')
    save('hat', 'sprout')
    expect(loadout().hat).toBe('none')
  } finally {
    selectCharacter('cat')
  }
})

it('套装排序和穿戴，换单件不改动配方', () => {
  memory()
  const kits = [2, 1].map((rank) => ({
    name: 'Test' + rank,
    english: 'English' + rank,
    id: String(rank),
    rank,
    category: 'band',
    look: { ...defaultLook, desk: 'bongo' as const },
  }))
  const result = searchPresets(kits, 'test', 'band')
  expect(result.map((p) => p.rank)).toEqual([1, 2])
  expect(searchPresets(kits, 'english2', 'band')).toHaveLength(1)
  expect(searchPresets(kits, '2', 'band')).toHaveLength(1)
  expect(searchPresets(kits, '', 'other')).toHaveLength(0)
  wear(result[0].look)
  expect(matches(loadout(), result[0].look)).toBe(true)
  save('face', 'round')
  expect(matches(loadout(), result[0].look)).toBe(false)
  expect(loadout().desk).toBe('bongo')
})

it('Top 30 精选套装数据完整且全部槽位合法', () => {
  expect(presets).toHaveLength(30)
  const ids = new Set<string>()
  const ranks = presets.map((p) => p.rank).sort((a, b) => a - b)
  expect(ranks).toEqual(Array.from({ length: 30 }, (_, i) => i + 1))

  const validCats = new Set<string>(PRESET_CATEGORIES)
  for (const preset of presets) {
    expect(ids.has(preset.id)).toBe(false)
    ids.add(preset.id)
    expect(validCats.has(preset.category)).toBe(true)
    expect(skins).toContain(preset.look.skin)
    for (const slot of slots) {
      const validIds = wardrobe[slot].map((item) => item.id)
      expect(validIds).toContain(preset.look[slot])
    }
  }

  expect(searchPresets(presets, '邦戈', '')[0]?.id).toBe('classic-bongo')
  expect(searchPresets(presets, 'astronaut', '')[0]?.id).toBe('star-astronaut')
  expect(searchPresets(presets, '16', '')[0]?.id).toBe('lucky-caishen')
  expect(searchPresets(presets, '', '国风节庆').length).toBeGreaterThanOrEqual(4)
})

it('收藏、最近和自建套装的损坏数据均安全回落', () => {
  memory({ 'cat.favorites': '{', 'cat.recent': 'null', 'cat.customPresets': '[1,{},null]' })
  expect(getFavorites()).toEqual([])
  expect(getRecent()).toEqual([])
  expect(getCustomPresets()).toEqual([])
  expect(toggleFavorite('missing')).toBe(false)
})
it('收藏可取消，最近按使用顺序去重且最多 8 套，筛选保留顺序', () => {
  const storage = memory()
  const id = presets[3].id
  expect(toggleFavorite(id)).toBe(true)
  expect(JSON.parse(storage.getItem('cat.favorites')!)).toEqual([id])
  for (const p of presets.slice(0, 10)) recordRecent(p.id)
  recordRecent(id)
  const library = { favorites: getFavorites(), recent: getRecent(), custom: [] }
  expect(library.recent).toEqual([id, ...[9, 8, 7, 6, 5, 4, 2].map((i) => presets[i].id)])
  expect(searchPresets(presets, '', 'recent', library).map((p) => p.id)).toEqual(library.recent)
  expect(searchPresets(presets, 'rainbow', 'favorites', library)).toEqual([presets[3]])
  expect(toggleFavorite(id)).toBe(false)
  expect(getFavorites()).toEqual([])
})
it('单槽和整套清空保留皮肤，撤销逐步回退并跳过相同穿搭', () => {
  const store = memory(),
    history = new LookHistory()
  const look = presets[9].look
  wear(look)
  history.observe(readLook(store))
  clearSlot('hat')
  const bare = readLook(store)
  expect(bare).toEqual({ ...look, hat: defaultLook.hat })
  history.observe(bare)
  history.observe(bare)
  clearOutfit()
  expect(readLook(store)).toEqual({ ...defaultLook, skin: look.skin })
  history.observe(readLook(store))
  expect(history.undo()).toEqual(bare)
  history.observe(bare)
  expect(history.undo()).toEqual(look)
  expect(history.canUndo).toBe(false)
})
it.each(['popular', 'mix'] as const)('%s 连续抽取 10 次不重复，固定种子也能回退', (mode) => {
  let look = presets[0].look
  for (let i = 0; i < 10; i++) {
    const next = randomLook(look, mode, () => 0)
    expect(matches(next, look)).toBe(false)
    if (mode === 'mix') expect(next.hat).not.toBe('none')
    else expect(presets.some((item) => matches(item.look, next))).toBe(true)
    look = next
  }
})
it('自建衣橱按 ID 覆盖和删除，分享码只传递名称与穿搭', () => {
  memory()
  const item = saveCustomPreset(' 我的猫 ', presets[1].look)
  toggleFavorite(item.id)
  recordRecent(item.id)
  const updated = saveCustomPreset('周末', presets[9].look, item.id)
  expect(getCustomPresets()).toEqual([updated])
  const code = exportPreset(updated)
  expect(JSON.parse(code)).not.toHaveProperty('id')
  const other = importPreset(code)
  expect(other.id).not.toBe(item.id)
  expect(other.look).toEqual(updated.look)
  toggleFavorite(other.id)
  recordRecent(other.id)
  expect(getFavorites()).toEqual([other.id, item.id])
  expect(getRecent()).toEqual([other.id, item.id])
  deleteCustomPreset(item.id)
  expect(getCustomPresets()).toEqual([other])
  expect(getRecent()).toEqual([other.id])
  expect(getFavorites()).toEqual([other.id])
  deleteCustomPreset(other.id)
  expect(getRecent()).toEqual([])
  expect(getFavorites()).toEqual([])
  expect(() => saveCustomPreset('', defaultLook)).toThrow()
  expect(() => importPreset('{')).toThrow()
  expect(() => importPreset(code.replace('"cat"', '"duck"'))).toThrow()
})
it('失效配件单独回落，未知字段不进入存储', () => {
  memory({
    'cat.customPresets': JSON.stringify([
      {
        id: 'user-old',
        name: '旧搭配',
        look: { skin: 'peach', hat: 'missing', desk: 'bad', face: 'round', unknown: 1 },
      },
    ]),
  })
  expect(getCustomPresets()[0].look).toEqual({ ...defaultLook, skin: 'peach', face: 'round' })
})
it('角色切换隔离衣橱、开关与穿搭，主题共享，跨窗口只响应当前角色', () => {
  const storage = memory()
  vi.stubGlobal('window', new EventTarget())
  const update = vi.fn()
  const stop = watchPreferences(update)
  const sync = (key: string) => window.dispatchEvent(Object.assign(new Event('storage'), { key }))
  registerCharacter('duck', duck)
  try {
    setTheme('dark')
    wear(presets[9].look)
    toggleFavorite(presets[9].id)
    sync('cat.favorites')
    sync('cat.recent')
    sync('app.theme')
    expect(update).toHaveBeenCalledTimes(3)
    expect(selectCharacter('duck')).toBe(true)
    expect(loadout()).toMatchObject({ character: 'duck', skin: 'yellow', follow: true, petting: false })
    expect(getTheme()).toBe('dark')
    expect(getFavorites()).toEqual([])
    expect(loadout().stationMode).toBeUndefined()
    expect(chooseStation('pointer')).toBe(false)
    expect(equipComputer(update)).toBeUndefined()
    save('skin', 'snow')
    expect(JSON.parse(storage.getItem('duck.look')!).skin).toBe('snow')
    expect(wardrobe.desk).toEqual([])
    sync('cat.look')
    expect(update).toHaveBeenCalledTimes(3)
    storage.setItem('app.character', 'cat')
    sync('app.character')
    expect(loadout()).toMatchObject(presets[9].look)
    expect(getFavorites()).toEqual([presets[9].id])
    stop()
    sync('cat.look')
    expect(update).toHaveBeenCalledTimes(4)
  } finally {
    selectCharacter('cat')
    delete characters.duck
    stop()
  }
})
it('套装优先于皮肤主题，手动墨色优先于推荐色', () => {
  memory()
  for (const [i, theme] of [
    [4, 'rainbow'],
    [10, 'matrix'],
    [14, 'sparks'],
    [16, 'coins'],
    [24, 'jets'],
  ] as const) {
    wear(presets[i - 1].look)
    expect(loadout().vfxTheme).toBe(theme)
  }
  expect(loadout().ink).toBe('moonlight')
  save('ink', 'frost')
  clearSlot('cape')
  expect(loadout()).toMatchObject({ ink: 'frost', vfxTheme: 'stars' })
})

it('性能模式跨窗口同步，非法值及恢复默认回到智能模式', () => {
  const storage = memory({ 'app.performance': 'invalid' })
  vi.stubGlobal('window', new EventTarget())
  expect(getPerformanceProfile()).toBe('auto')
  const update = vi.fn()
  const sync = vi.fn()
  const stop = watchPreferences(update, sync)
  for (const mode of ['eco', 'balanced', 'performance'] as const) {
    setPerformanceProfile(mode)
    window.dispatchEvent(Object.assign(new Event('storage'), { key: 'app.performance' }))
    expect(getPerformanceProfile()).toBe(mode)
  }
  expect(sync).toHaveBeenCalledTimes(3)
  expect(update).not.toHaveBeenCalled()
  stop()
  restoreDefaults()
  expect(storage.getItem('app.performance')).toBeNull()
  expect(getPerformanceProfile()).toBe('auto')
})

it('分离日常和键盘彩蛋，陪伴节奏按角色保存，不修改性格、穿搭和输入权限', () => {
  const store = memory({ 'app.controls': '{"moments":false}', input: '1', 'cat.activityLevel': 'invalid' })
  const original = loadout()
  expect(original.activityLevel).toBe('natural')
  expect(original.controls).toMatchObject({ moments: false, typing: false })
  save('activityLevel', 'quiet')
  expect(loadout()).toEqual({ ...original, activityLevel: 'quiet' })
  expect(store.getItem('input')).toBe('1')
  restoreDefaults()
  expect(loadout().activityLevel).toBe('natural')
})

it('旧版桌面选用原玩法，损坏或不兼容的工位记录不会覆盖有效的穿搭', () => {
  const store = memory({ 'cat.look': '{"skin":"peach","desk":"rose"}' })
  expect(readStation()).toMatchObject({ mode: 'pointer', look: { skin: 'peach', desk: 'rose' } })
  store.setItem('cat.look', '{"desk":"rgb","stationMode":"pointer","lastDesks":{"pointer":"piano","typing":"expired"}}')
  expect(readStation()).toMatchObject({ mode: 'rhythm', last: { rhythm: 'rgb' } })
  expect(chooseStation('typing', 'piano')).toBe(false)
  expect(chooseStation('pointer')).toBe(true)
  expect(loadout()).toMatchObject({ desk: 'rose', stationMode: 'pointer' })
  expect(store.getItem('input')).toBeNull()
})

it('工位分开记忆，换肤、收桌和重载保留上次玩法，分享码只含穿搭', () => {
  const store = memory()
  chooseStation('pointer', 'office')
  chooseStation('typing', 'rose')
  chooseStation('rhythm', 'bongo')
  chooseStation('typing')
  expect(loadout()).toMatchObject({ desk: 'rose', stationMode: 'typing' })
  chooseStation('companion')
  save('skin', 'peach')
  migratePreferences(store)
  const { mode, look, resume } = readStation()
  expect(mode).toBe('companion')
  expect(look).toMatchObject({ desk: 'rose', skin: 'peach' })
  expect(resume).toBe('typing')
  chooseStation(resume!, look.desk)
  const item = saveCustomPreset('专属工位', look)
  expect(exportPreset(item)).not.toMatch(/stationMode|resumeMode|lastDesks/)
  const changed = vi.fn()
  equipComputer(changed)!()
  expect(changed).toHaveBeenCalledOnce()
  expect(loadout()).toMatchObject({ stationMode: 'pointer', desk: 'office', skin: 'peach' })
  expect(equipComputer(changed)).toBeUndefined()
  restoreDefaults()
  expect(readStation().last).toEqual({ [loadout().stationMode!]: defaultLook.desk })
})

it('同一张桌面切换玩法也能撤销，重复刷新不入栈', () => {
  memory()
  const history = new LookHistory()
  chooseStation('pointer', 'rose')
  const look = readStation().look
  history.observe(look, 'pointer')
  chooseStation('typing', 'rose')
  history.observe(look, 'typing')
  history.observe(look, 'typing')
  expect(history.canUndo).toBe(true)
  restoreStation(history.undo()!, history.mode)
  expect(loadout()).toMatchObject({ stationMode: 'pointer', desk: 'rose' })
  expect(history.canUndo).toBe(false)
})
