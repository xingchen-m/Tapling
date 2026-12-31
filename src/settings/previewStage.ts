import { actor, currentCharacter } from '../characters/registry'
import { lookOf, matches, type Look } from '../shared/look'
import { characterKey, loadout, getCustomPresets } from '../storage/preferences'
import { readStation, restoreStation } from '../storage/stations'
import { LookHistory, randomLook } from '../storage/wardrobe'
import { action, element, icon, skinName, t } from './ui'

export function previewStage(
  root: HTMLElement,
  canvas: HTMLCanvasElement,
  apply: (look: Look, id?: string) => void,
  changed: () => void,
  openStations: () => void,
) {
  let history = new LookHistory()
  let character = currentCharacter
  const stage = element(root, 'aside', 'stage')
  const shortcut = action(stage, '', openStations, 'stage-shortcut')
  shortcut.innerHTML = icon('input')
  const shortcutLabel = element(shortcut, 'span', '')
  canvas.ariaLabel = t('桌宠预览', 'Tapling preview')
  stage.append(canvas)

  const bar = element(stage, 'div', 'capsule')
  const rankBadge = element(bar, 'span', 'capsule-rank')
  rankBadge.hidden = true
  const title = element(bar, 'strong', '')

  const shuffleMode = () => (localStorage.getItem(characterKey('shuffle')) === 'mix' ? 'mix' : 'popular')
  const splitShuffle = element(bar, 'div', 'split-tool')
  const shuffle = action(
    splitShuffle,
    t('随机一套', 'Shuffle'),
    () => {
      const outfit = randomLook(lookOf(loadout()), shuffleMode())
      apply(outfit, actor.presets.find((p) => matches(p.look, outfit))?.id)
    },
    'split-main',
  )
  shuffle.innerHTML = icon('shuffle')

  const modes = element(stage, 'div', 'shuffle-menu')
  modes.hidden = true
  const choose = action(
    splitShuffle,
    t('随机模式', 'Shuffle mode'),
    () => {
      modes.hidden = !modes.hidden
      choose.setAttribute('aria-expanded', String(!modes.hidden))
      if (!modes.hidden) modes.querySelector('button')?.focus()
    },
    'split-caret',
  )
  choose.setAttribute('aria-expanded', 'false')
  choose.innerHTML = icon('chevron')
  choose.title = choose.ariaLabel!
  for (const id of ['popular', 'mix'] as const) {
    const b = action(
      modes,
      id === 'popular' ? t('随机热门套装', 'Popular looks') : t('盲盒自由混搭', 'Mix & match'),
      () => {
        localStorage.setItem(characterKey('shuffle'), id)
        dismiss()
        choose.focus()
        syncMode()
      },
    )
    b.dataset.mode = id
  }

  const undo = action(
    bar,
    t('撤销', 'Undo'),
    () => {
      const previous = history.undo()
      if (previous) {
        restoreStation(previous, history.mode, { ...readStation(), resume: history.resume })
        changed()
      }
    },
    'tool',
  )
  undo.innerHTML = icon('undo')
  undo.title = undo.ariaLabel!

  function syncMode() {
    for (const b of modes.querySelectorAll('button'))
      b.setAttribute('aria-pressed', String(b.dataset.mode === shuffleMode()))
    shuffle.title =
      !actor.presets.length || shuffleMode() === 'mix' ? t('盲盒自由混搭', 'Mix & match') : t('随机热门套装', 'Popular looks')
  }

  function dismiss() {
    if (modes.hidden) return false
    if (modes.contains(document.activeElement)) choose.focus()
    modes.hidden = true
    choose.setAttribute('aria-expanded', 'false')
    return true
  }

  document.addEventListener('pointerdown', (e) => {
    if (e.target instanceof Node && !modes.contains(e.target) && !choose.contains(e.target)) dismiss()
  })

  function update(value: ReturnType<typeof loadout>, custom: ReturnType<typeof getCustomPresets>, kits: boolean) {
    if (character !== currentCharacter) {
      character = currentCharacter
      history = new LookHistory()
      dismiss()
    }
    const look = lookOf(value)
    stage.style.setProperty('--stage-tint', actor.skins[look.skin].backdrop)
    choose.hidden = actor.presets.length === 0
    splitShuffle.hidden = !actor.slots.length && Object.keys(actor.skins).length < 2
    shortcut.hidden = !kits || !actor.stations
    const hasPointer = actor.stations?.groups.some(group => group.id === 'pointer')
    const isKeyboard = value.stationMode === 'pointer' || value.stationMode === 'typing'
    shortcut.ariaLabel = shortcutLabel.textContent = !hasPointer || actor.stations?.groups.some(group => group.scene)
      ? t('工位与玩法', 'Workstation')
      : isKeyboard ? t('体验键鼠工位', 'Try a workstation') : t('换上键鼠工位', 'Equip mouse & keys')

    syncMode()
    history.observe(look, value.stationMode, value.stationMode === 'companion' ? readStation().resume : undefined)
    const kit = actor.presets.find((p) => matches(p.look, look)) ?? custom.find((p) => matches(p.look, look))

    if (kit) {
      rankBadge.hidden = !kit.rank
      rankBadge.textContent = '#' + kit.rank
      rankBadge.className = 'capsule-rank' + (kit.rank <= 3 ? ` top-${kit.rank}` : '')
      title.textContent = t(kit.name, kit.english)
    } else {
      rankBadge.hidden = true
      title.textContent = matches(look, { ...actor.defaultLook, skin: look.skin })
        ? skinName(look.skin)
        : skinName(look.skin) + t(' · 自定义', ' · Custom')
    }
    title.title = title.textContent
    undo.disabled = !history.canUndo
  }

  return { update, dismiss }
}
