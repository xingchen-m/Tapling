import { actor } from '../characters/registry'
import type { Look } from '../shared/look'
import type { MascotDesk } from '../shared/model'
import type { StationGroup, StationMode } from '../shared/stations'
import { characterKey, normalizeLook } from './look'

type Desks = Partial<Record<StationMode, MascotDesk>>

interface StationMemory {
  last: Desks
  resume?: StationMode
}

function supports(group: StationGroup, desk: MascotDesk) {
  return group.id === 'companion' || group.desks.includes(desk)
}

// 穿搭仍是原来的六个字段。当前玩法和每种玩法的上次桌面只保存在这个角色的本机记录中。
export function readStation(storage: Storage = localStorage) {
  let raw: Record<string, unknown> = {}
  try {
    const data = JSON.parse(storage.getItem(characterKey('look')) ?? '{}')
    if (data && typeof data === 'object') raw = data
  } catch { /* 损坏或旧版穿搭使用默认玩法。 */ }
  const look = normalizeLook(raw)
  const catalog = actor.stations
  const group = catalog?.groups.find(item => item.id === raw.stationMode && supports(item, look.desk))
  const mode = group?.id ?? catalog?.defaultMode(look.desk)
  const last: Desks = {}
  if (catalog && raw.lastDesks && typeof raw.lastDesks === 'object') {
    for (const item of catalog.groups) {
      const desk = (raw.lastDesks as Desks)[item.id]
      if (desk && item.desks.includes(desk)) last[item.id] = desk
    }
  }
  if (mode && mode !== 'companion') last[mode] = look.desk
  const resume = mode === 'companion'
    ? catalog?.groups.find(item => item.id === raw.resumeMode && item.desks.includes(look.desk))?.id
      ?? catalog?.defaultMode(look.desk)
    : mode
  return { look, mode, last, resume }
}

// 一次写入，同步到另一窗口时不会先换桌再切玩法。套装和分享码只包含 Look。
export function restoreStation(look: Look, mode?: StationMode, prior: StationMemory = readStation()) {
  const valid = normalizeLook(look)
  const catalog = actor.stations
  const group = catalog?.groups.find(item => item.id === mode && supports(item, valid.desk))
  const selected = group?.id ?? catalog?.defaultMode(valid.desk)
  const last = { ...prior.last }
  const resumeMode = selected === 'companion' ? prior.resume : undefined
  if (selected && selected !== 'companion') last[selected] = valid.desk
  const record = catalog ? { ...valid, stationMode: selected, lastDesks: last, resumeMode } : valid
  localStorage.setItem(characterKey('look'), JSON.stringify(record))
}

export function chooseStation(id: StationMode, desk?: MascotDesk) {
  const group = actor.stations?.groups.find(item => item.id === id)
  if (!group || (desk && !group.desks.includes(desk))) return false
  const current = readStation()
  const { look, last } = current
  const next = desk ?? last[id] ?? (supports(group, look.desk) ? look.desk : group.desks[0])
  if (!next) return false
  restoreStation({ ...look, desk: next }, id, current)
  return true
}

export function equipComputer(changed: () => void) {
  const pc = actor.computer
  const { look, mode } = readStation()
  if (!pc || (pc.includes(look.desk) && (!mode || mode === 'pointer'))) return
  return () => {
    if (!chooseStation('pointer')) restoreStation({ ...readStation().look, desk: pc.defaultDesk })
    changed()
  }
}
