import { invoke } from '@tauri-apps/api/core'
import { companionOptions, shortcutOptions } from './companion'
import { dayCount } from '../runtime/rhythm'
import { controlsKey } from '../storage/controls'
import { closetDialog } from './closet'
import { LookHistory, randomLook } from '../storage/wardrobe'
import { actor, currentCharacter, characters, skins } from '../characters/registry'
import { effectColors, hearts } from '../engine/effects/colors'
import { MASCOT_PERSONALITIES } from '../engine/behavior/personalities'
import type { MascotLoadout, PreviewMove, InteractionOptions } from '../shared/types'
import {
  activityLevels,
  clearOutfit,
  clearSlot,
  recordRecent,
  getCustomPresets,
  getFavorites,
  getRecent,
  toggleFavorite,
  characterKey,
  themes,
  getTheme,
  getPerformanceProfile,
  setPerformanceProfile,
  setTheme,
  selectCharacter,
  effects,
  loadout,
  save,
  wardrobe,
  watchPreferences,
  wear,
  restoreDefaults,
} from '../storage/preferences'
import { icon, skinName, t, element } from './ui'
import { profiles } from '../engine/performance'
import { thumbnail, syncThumbnailLimit } from './thumbnail'
import { displaySettings } from './displaySettings'
import { devices, dailySettings, feedbackSettings, type Trial } from './devices'
import { inputSettings } from './inputSettings'
import { startupSettings } from './startupSettings'
import { version } from '../../src-tauri/tauri.conf.json'
import { lookOf, matches, searchPresets, type Look, type Slot } from '../shared/look'

const zh: Record<string, string> = {
  // 帽子
  crown: '皇冠',
  headphones: '猫耳耳机',
  frog: '青蛙头套',
  box: '瓦楞纸箱',
  hood: '暗夜兜帽',
  straw: '航海草帽',
  wizard: '星月巫师帽',
  halo: '圣光环',
  horns: '恶魔角',
  caishen: '财神官帽',
  chef: '大厨高帽',
  astro: '宇航头盔',
  beret: '草莓贝雷帽',
  sleepcap: '长尾睡帽',
  cap: '红白鸭舌帽',
  pirate: '海盗帽',
  pumpkin: '南瓜帽',
  twintail: '歌姬双马尾',
  bamboo: '青竹斗笠',
  santa: '圣诞帽',
  // 脸饰
  shades: '像素墨镜',
  round: '圆框眼镜',
  vr: 'VR 护目镜',
  patch: '海盗眼罩',
  blush: '元气腮红',
  bandage: '创可贴',
  monocle: '单片眼镜',
  star: '星星贴',
  // 颈饰
  bell: '金铃铛项圈',
  chain: '暴富大金链',
  tie: '斜纹领带',
  bowtie: '红蝴蝶结',
  crimson: '侠客红围巾',
  plaid: '格纹围巾',
  knot: '中国结',
  choker: '赛博颈环',
  // 披风
  royal: '皇家红绒',
  rainbow: '彩虹拖尾',
  wings: '天使羽翼',
  bat: '恶魔蝙蝠翼',
  jetpack: '宇航背包',
  brocade: '祥云锦缎',
  moon: '星穹月纱',
  teal: '青黛侠客',
  // 桌面
  bongo: '邦戈鼓',
  wood: '原木桌',
  computer: '经典电脑桌',
  rose: '桃桃电脑桌',
  office: '极简办公桌',
  gaming: '电竞电脑桌',
  terminal: '黑客电脑桌',
  rgb: 'RGB 键盘',
  piano: '钢琴',
  dj: 'DJ 打碟台',
  arcade: '复古街机',
  hacker: '终端键盘',
  mahjong: '红木茶案',
  // 性格
  playful: '顽皮',
  curious: '好奇',
  laidBack: '慵懒',
  lively: '活泼',
  shy: '腼腆',
  aloof: '高冷',
  // 通用与特效色
  none: '无',
  classic: '经典',
  gold: '金色',
  cinnabar: '朱砂',
  moonlight: '月光',
  frost: '冰青',
}

const categoryEn: Record<string, string> = {
  经典本命: 'Classics',
  热梗二创: 'Memes',
  潮流赛博: 'Cyber',
  奇幻萌趣: 'Fantasy',
  国风节庆: 'Festive',
}

const pages = {
  kits: t('热门套装', 'Collections'),
  skin: t('皮肤', 'Skins'),
  outfit: t('装扮', 'Wardrobe'),
  traits: t('性格与动作', 'Personality & actions'),
  paw: t('互动', 'Interactions'),
  effects: t('视觉特效', 'Visual effects'),
  input: t('键鼠响应', 'Input'),
  display: t('桌面显示', 'Display'),
  tools: t('辅助工具', 'Tools'),
  settings: t('通用设置', 'General'),
}

type Page = keyof typeof pages

const labels = {
  hat: t('帽子', 'Hats'),
  face: t('脸饰', 'Face'),
  scarf: t('颈饰', 'Neck'),
  cape: t('披风', 'Capes'),
  desk: t('桌面', 'Desk'),
}

const intensity = { full: t('完整', 'Full'), subtle: t('轻微', 'Subtle'), off: t('关闭', 'Off') }
const SPECIAL_VIEWS = new Set(['favorites', 'recent', 'custom'])

function action(parent: HTMLElement, label: string, handler: () => void, className = 'action') {
  const button = element(parent, 'button', className, label)
  button.ariaLabel = label
  button.onclick = handler
  return button
}

export function settingsPanel(
  canvas: HTMLCanvasElement,
  refresh: () => void,
  preview: (move: PreviewMove) => void,
  syncProfile: () => void,
  trial: Trial,
) {
  let history = new LookHistory()
  let character = currentCharacter
  const root = document.body
  root.className = 'panel'

  // 左侧实时预览舞台
  const stage = element(root, 'aside', 'stage')
  canvas.ariaLabel = t('桌宠预览', 'Tapling preview')
  stage.append(canvas)

  const bar = element(stage, 'div', 'capsule')
  const rankBadge = element(bar, 'span', 'capsule-rank')
  rankBadge.hidden = true
  const title = element(bar, 'strong', '')

  function apply(look: Look, id?: string) {
    wear(look)
    if (id) recordRecent(id)
    changed()
  }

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
    },
    'split-caret',
  )
  choose.innerHTML = icon('chevron')
  choose.title = choose.ariaLabel!
  for (const id of ['popular', 'mix'] as const) {
    const b = action(
      modes,
      id === 'popular' ? t('随机热门套装', 'Popular looks') : t('盲盒自由混搭', 'Mix & match'),
      () => {
        localStorage.setItem(characterKey('shuffle'), id)
        modes.hidden = true
        render()
      },
    )
    b.dataset.mode = id
  }

  const undo = action(
    bar,
    t('撤销', 'Undo'),
    () => {
      const previous = history.undo()
      if (previous) apply(previous)
    },
    'tool',
  )
  undo.innerHTML = icon('undo')
  undo.title = undo.ariaLabel!

  // 中间极简图标导航轨（60px，悬停显示右侧提示）
  const nav = element(root, 'nav', 'rail')
  nav.ariaLabel = t('桌宠设置', 'Tapling settings')

  const roleWrap = element(nav, 'div', 'role-wrap')
  const roleButton = action(
    roleWrap,
    t('切换角色', 'Switch character'),
    () => {
      const open = rolePopover.hidden
      rolePopover.hidden = !open
      roleWrap.classList.toggle('is-open', open)
    },
    'role-trigger',
  )
  roleButton.innerHTML = icon('skin')

  const rolePopover = element(roleWrap, 'div', 'role-popover')
  rolePopover.hidden = true
  const roleEntries = Object.entries(characters)
  if (roleEntries.length > 1) {
    for (const [id, def] of roleEntries) {
      action(rolePopover, t(def.name, def.english), () => {
        closeRolePopover()
        if (selectCharacter(id)) changed()
      })
    }
  } else {
    element(rolePopover, 'strong', 'role-popover-title', t(actor.name, actor.english))
    element(rolePopover, 'p', 'role-popover-note', t('更多角色敬请期待', 'More characters coming soon'))
  }

  function closeRolePopover() {
    rolePopover.hidden = true
    roleWrap.classList.remove('is-open')
  }

  // 右侧内容区
  const pane = element(root, 'main', 'pane')
  const header = element(pane, 'header', 'toolbar')
  const heading = element(header, 'h1', '')
  const content = element(pane, 'section', 'content')
  const tabs = new Map<Page, HTMLButtonElement>()

  let current: Page = 'kits'
  let slot: Slot = actor.slots[0]
  let query = ''
  let category = ''
  let closeThemeMenu: (() => void) | undefined

  element(nav, 'div', 'rail-divider')
  for (const id of Object.keys(pages) as Page[]) {
    if (id === 'effects') element(nav, 'div', 'rail-divider')
    const button = action(nav, pages[id], () => show(id), 'tab')
    button.innerHTML = icon(id)
    button.dataset.tip = pages[id]
    tabs.set(id, button)
  }

  document.addEventListener('pointerdown', (e) => {
    const target = e.target
    if (!(target instanceof Node)) return
    if (!modes.contains(target) && !choose.contains(target)) modes.hidden = true
    if (!roleWrap.contains(target)) closeRolePopover()
    const filterEl = pane.querySelector('.theme-filter')
    if (filterEl && !filterEl.contains(target)) closeThemeMenu?.()
  })

  root.onmousedown = (e) => {
    if (
      e.button === 0 &&
      e.target instanceof Element &&
      e.target.closest('.toolbar,.rail,.stage') &&
      !e.target.closest('button,input,canvas,select,.role-popover,.theme-menu')
    )
      void invoke('drag')
  }
  root.oncontextmenu = (e) => e.preventDefault()
  window.addEventListener('keydown', (e) => {
    if (document.querySelector('dialog[open]')) return
    if (e.key === 'Escape') {
      if (!modes.hidden) {
        modes.hidden = true
        return
      }
      if (!rolePopover.hidden) {
        closeRolePopover()
        return
      }
      const themeMenu = pane.querySelector<HTMLElement>('.theme-menu')
      if (themeMenu && !themeMenu.hidden) {
        closeThemeMenu?.()
        return
      }
    }
    if (e.key === 'Escape' || (e.metaKey && e.key === 'w')) {
      if (
        e.target instanceof HTMLInputElement &&
        e.target.type === 'search' &&
        e.target.value &&
        e.key === 'Escape'
      )
        return
      e.preventDefault()
      void invoke('close_settings')
    }
  })

  const input = element(pane, 'section', 'input-page')
  inputSettings(input)
  const devicesPanel = element(input, 'div', '')
  let stopTrial: (() => void) | undefined
  function configureDevices() {
    devicesPanel.replaceChildren()
    stopTrial = devices(devicesPanel, refresh, trial, () => apply({ ...lookOf(loadout()), desk: 'computer' }))
  }
  const showStartup = startupSettings()

  function changed() {
    refresh()
    render()
  }

  function select<K extends Exclude<keyof MascotLoadout, 'character' | 'vfxTheme'>>(
    key: K,
    value: MascotLoadout[K],
  ) {
    save(key, value)
    changed()
  }

  function show(id: Page) {
    stopTrial?.()
    stopTrial = undefined
    if (id === 'input') configureDevices()
    current = id
    closeRolePopover()
    closeThemeMenu?.()
    for (const [key, button] of tabs) button.setAttribute('aria-current', String(key === id))
    heading.textContent = pages[id]
    content.scrollTop = 0
    render()
  }

  function render() {
    syncThumbnailLimit()
    const focus = document.activeElement?.getAttribute('aria-label')
    const y = content.scrollTop
    const value = loadout()
    const look = lookOf(value)
    closeThemeMenu = undefined

    if (character !== currentCharacter) {
      character = currentCharacter
      history = new LookHistory()
      slot = actor.slots[0]
      query = category = ''
      document.querySelector('dialog')?.close()
    }

    const activeRoleLabel = t(actor.name, actor.english)
    roleButton.dataset.tip = activeRoleLabel
    roleButton.ariaLabel = activeRoleLabel
    if (roleEntries.length <= 1) {
      const titleNode = rolePopover.querySelector('.role-popover-title')
      if (titleNode) titleNode.textContent = activeRoleLabel
    }

    tabs.get('outfit')!.hidden = !actor.slots.length
    tabs.get('paw')!.hidden = !actor.interactions.some((item) => Object.hasOwn(actor.options, item.field))
    if (current === 'paw' && tabs.get('paw')!.hidden) {
      show('kits')
      return
    }
    if (current === 'outfit' && !actor.slots.length) {
      show('kits')
      return
    }

    for (const b of modes.querySelectorAll('button'))
      b.setAttribute('aria-pressed', String(b.dataset.mode === shuffleMode()))
    shuffle.title =
      shuffleMode() === 'mix' ? t('盲盒自由混搭', 'Mix & match') : t('随机热门套装', 'Popular looks')

    history.observe(look)
    const custom = getCustomPresets()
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

    header.replaceChildren(heading)
    content.replaceChildren()
    content.className = 'content ' + current
    input.hidden = current !== 'input'
    content.hidden = !input.hidden

    function card(
      grid: HTMLElement,
      label: string,
      previewLook: Look,
      selected: boolean,
      onClick: () => void,
      framing: Parameters<typeof thumbnail>[1] = 'full',
      defer = false,
      isNone = false,
    ) {
      const button = action(grid, label, onClick, isNone ? 'card is-none' : 'card')
      button.replaceChildren(thumbnail(previewLook, framing, defer))
      button.style.setProperty('--backdrop', actor.skins[previewLook.skin].backdrop)
      element(button, 'span', 'caption', label)
      button.setAttribute('aria-pressed', String(selected))
      if (selected) element(button, 'span', 'tick').innerHTML = icon('check')
      return button
    }

    function skinGrid(items = skins) {
      const grid = element(content, 'div', 'grid')
      items.forEach((skin, idx) =>
        card(
          grid,
          skinName(skin),
          { ...actor.defaultLook, skin },
          look.skin === skin,
          () => select('skin', skin),
          'full',
          idx >= 9,
        ),
      )
    }

    function group(label: string) {
      element(content, 'h2', '', label)
      return element(content, 'div', 'group')
    }

    function toggle(parent: HTMLElement, name: string, description: string, field: keyof InteractionOptions) {
      if (!Object.hasOwn(actor.options, field)) return
      const label = element(parent, 'label', 'row')
      const copy = element(label, 'div', '')
      element(copy, 'strong', '', name)
      element(copy, 'p', 'hint', description)
      const check = element(label, 'input', 'switch')
      check.type = 'checkbox'
      check.checked = value[field]
      check.ariaLabel = name
      check.setAttribute('role', 'switch')
      check.onchange = () => select(field, check.checked)
    }

    switch (current) {
      case 'kits': {
        const manage = (item?: (typeof custom)[number]) =>
          closetDialog(
            look,
            () => {
              category = 'custom'
              query = ''
              show('kits')
            },
            item,
          )

        const toolbarActions = element(header, 'div', 'toolbar-actions')
        const saveBtn = action(toolbarActions, t('保存搭配', 'Save look'), () => manage(), 'btn-pill accent')
        saveBtn.innerHTML = icon('save') + `<span>${t('保存搭配', 'Save look')}</span>`

        const searchWrap = element(toolbarActions, 'div', 'search-wrap')
        searchWrap.innerHTML = icon('search')
        const search = element(searchWrap, 'input', 'search')
        search.type = 'search'
        search.value = query
        search.placeholder = t('搜索套装或编号', 'Search name or #')
        search.ariaLabel = search.placeholder

        const recent = getRecent(custom)
        const library = { favorites: getFavorites(custom), recent, custom }
        const themeCategories = [...new Set(actor.presets.map((k) => k.category))]
        const isThemeActive = Boolean(category && !SPECIAL_VIEWS.has(category))

        // 固定单行筛选栏：左侧 4 项个人主视图，右侧可扩展主题下拉筛选器
        const filterBar = element(content, 'div', 'filter-bar')

        const viewTabs = element(filterBar, 'div', 'view-tabs')
        viewTabs.setAttribute('role', 'tablist')
        viewTabs.ariaLabel = t('视图筛选', 'Filter views')

        const fixedViews: readonly [string, string][] = [
          ['', t('全部', 'All')],
          ['favorites', t('收藏', 'Favorites')],
          ['recent', t('最近', 'Recent')],
          ['custom', t('我的衣橱', 'Closet')],
        ]
        const viewButtons = new Map<string, HTMLButtonElement>()
        for (const [id, label] of fixedViews) {
          const count = searchPresets(actor.presets, '', id, library).length
          const btn = element(viewTabs, 'button', 'view-tab')
          btn.setAttribute('role', 'tab')
          const active = id === '' ? category === '' || isThemeActive : category === id
          btn.setAttribute('aria-selected', String(active))
          btn.setAttribute('aria-pressed', String(active))
          btn.ariaLabel = label
          element(btn, 'span', '', label)
          if (count > 0 || id === '') element(btn, 'em', 'tab-count', String(count))
          btn.onclick = () => {
            category = id
            closeThemeMenu?.()
            syncFilterUI()
            results()
          }
          viewButtons.set(id, btn)
        }

        const themeFilter = element(filterBar, 'div', 'theme-filter')
        const themeBtn = element(themeFilter, 'button', 'theme-trigger')
        themeBtn.ariaLabel = t('主题筛选', 'Filter by theme')
        themeBtn.setAttribute('aria-haspopup', 'listbox')
        themeBtn.setAttribute('aria-expanded', 'false')

        const themeClear = action(
          themeFilter,
          t('清除主题筛选', 'Clear theme filter'),
          () => {
            category = ''
            closeThemeMenu?.()
            syncFilterUI()
            results()
          },
          'theme-clear',
        )
        themeClear.innerHTML = icon('close')
        themeClear.title = themeClear.ariaLabel!

        const themeMenu = element(themeFilter, 'div', 'theme-menu')
        themeMenu.setAttribute('role', 'listbox')
        themeMenu.hidden = true

        closeThemeMenu = () => {
          themeMenu.hidden = true
          themeBtn.setAttribute('aria-expanded', 'false')
        }

        themeBtn.onclick = () => {
          const open = themeMenu.hidden
          themeMenu.hidden = !open
          themeBtn.setAttribute('aria-expanded', String(open))
        }

        const themeOptions = new Map<string, HTMLButtonElement>()
        for (const cat of ['', ...themeCategories]) {
          const label = cat ? t(cat, categoryEn[cat] ?? cat) : t('全部主题', 'All themes')
          const count = searchPresets(actor.presets, '', cat, library).length
          const opt = element(themeMenu, 'button', 'theme-option')
          opt.setAttribute('role', 'option')
          opt.ariaLabel = label
          element(opt, 'span', '', label)
          element(opt, 'em', 'tab-count', String(count))
          opt.onclick = () => {
            category = cat
            closeThemeMenu?.()
            syncFilterUI()
            results()
          }
          themeOptions.set(cat, opt)
        }

        function syncFilterUI() {
          const themeOn = Boolean(category && !SPECIAL_VIEWS.has(category))
          for (const [id, btn] of viewButtons) {
            const active = id === '' ? category === '' || themeOn : category === id
            btn.setAttribute('aria-selected', String(active))
            btn.setAttribute('aria-pressed', String(active))
          }
          const currentThemeLabel = themeOn
            ? t(category, categoryEn[category] ?? category)
            : t('主题', 'Themes')
          themeBtn.innerHTML =
            icon('filter') + `<span>${currentThemeLabel}</span>` + (themeOn ? '' : icon('chevron'))
          themeBtn.setAttribute('aria-pressed', String(themeOn))
          themeFilter.classList.toggle('has-theme', themeOn)
          themeClear.hidden = !themeOn
          for (const [cat, opt] of themeOptions) {
            const selected = themeOn ? cat === category : cat === ''
            opt.setAttribute('aria-selected', String(selected))
            opt.setAttribute('aria-pressed', String(selected))
          }
        }
        syncFilterUI()

        const grid = element(content, 'div', 'grid')
        // 仅在这次面板渲染内复用，穿搭或存储变化时自动失效。
        const tiles = new Map<string, HTMLElement>()
        function results() {
          grid.replaceChildren()
          const items = searchPresets(actor.presets, query, category, library)
          items.forEach((item, idx) => {
            const existing = tiles.get(item.id)
            // 离屏后队列会跳过未绘制的画布，重新进入结果时按新位置调度。
            if (existing && !existing.querySelector('canvas.pending')) {
              grid.append(existing)
              return
            }
            const label = t(item.name, item.english)
            const tile = element(grid, 'div', 'kit-tile')
            tiles.set(item.id, tile)
            const button = card(
              tile,
              label,
              item.look,
              matches(item.look, look),
              () => apply(item.look, item.id),
              'full',
              idx >= 9,
            )
            if (item.rank) {
              const badge = element(button, 'span', 'rank', '#' + item.rank)
              if (item.rank <= 3) badge.classList.add('top-' + item.rank)
            }
            const heart = action(tile, '', () => {
              toggleFavorite(item.id)
              library.favorites = getFavorites(custom)
              const tab = viewButtons.get('favorites')!
              tab.querySelector('.tab-count')?.remove()
              if (library.favorites.length) element(tab, 'em', 'tab-count', String(library.favorites.length))
              syncHeart()
              if (category === 'favorites') results()
            }, 'favorite')
            function syncHeart() {
              const liked = library.favorites.includes(item.id)
              heart.ariaLabel = (liked ? t('取消收藏', 'Unfavorite ') : t('收藏', 'Favorite ')) + label
              heart.setAttribute('aria-pressed', String(liked))
              heart.title = heart.ariaLabel
            }
            heart.innerHTML = icon('heart')
            syncHeart()
            if (!item.rank) {
              const edit = action(tile, t('管理', 'Manage ') + label, () => manage(item), 'manage')
              edit.textContent = '•••'
              edit.title = edit.ariaLabel!
            }
          })
          if (!grid.childElementCount) {
            const empty = element(grid, 'div', 'empty-search')
            const hint =
              category === 'custom'
                ? t('保存当前穿搭，或从分享码导入。', 'Save a look or import a code.')
                : category === 'favorites'
                  ? t('点击套装卡片上的爱心即可收藏。', 'Use the heart on a look to add it here.')
                  : t('穿戴过的最近 8 套会出现在这里。', 'Your last eight looks appear here.')
            element(empty, 'p', 'hint', query || !SPECIAL_VIEWS.has(category) ? t('未找到匹配的套装', 'No matches') : hint)
          }
        }
        search.oninput = () => {
          query = search.value
          results()
        }
        results()
        break
      }
      case 'skin':
        skinGrid()
        break
      case 'outfit': {
        const segments = element(content, 'div', 'segmented')
        const tools = element(header, 'div', 'toolbar-actions')
        action(
          tools,
          t('清空', 'Reset ') + labels[slot],
          () => {
            clearSlot(slot)
            changed()
          },
          'btn-pill',
        ).disabled = look[slot] === actor.defaultLook[slot]
        action(
          tools,
          t('清空全部', 'Reset all'),
          () => {
            clearOutfit()
            changed()
          },
          'btn-pill',
        ).disabled = actor.slots.every((k) => look[k] === actor.defaultLook[k])
        const saveOutfitBtn = action(
          tools,
          t('保存搭配', 'Save look'),
          () =>
            closetDialog(look, () => {
              category = 'custom'
              query = ''
              show('kits')
            }),
          'btn-pill accent',
        )
        saveOutfitBtn.innerHTML = icon('save') + `<span>${t('保存搭配', 'Save look')}</span>`

        for (const key of actor.slots) {
          const btn = action(segments, labels[key], () => {
            slot = key
            show('outfit')
          })
          btn.setAttribute('aria-pressed', String(slot === key))
          const active = look[key] !== actor.defaultLook[key]
          if (active) element(btn, 'span', 'slot-dot')
        }
        const grid = element(content, 'div', 'grid')
        wardrobe[slot].forEach((item, idx) => {
          const option = { ...look, [slot]: item.id }
          const label = t(zh[item.id] ?? item.name, item.name)
          card(
            grid,
            label,
            option,
            item.id === look[slot],
            () => apply(option),
            slot,
            idx >= 9,
            item.id === 'none',
          )
        })
        break
      }
      case 'traits': {
        const level = group(t('陪伴节奏', 'Activity'))
        level.className = 'segmented'
        const levels = {
          quiet: t('安静陪伴', 'Quiet'),
          natural: t('自然陪伴', 'Natural'),
          active: t('活跃陪伴', 'Active'),
        }
        for (const id of activityLevels) {
          action(level, levels[id], () => select('activityLevel', id))
            .setAttribute('aria-pressed', String(value.activityLevel === id))
        }
        element(content, 'p', 'hint', value.activityLevel === 'quiet'
          ? t('保留键鼠、直接互动和打盹，暂停模仿、自主表演和各类彩蛋。', 'Keep input, touch and naps. Pause mimicry, solo moves and special moments.')
          : value.activityLevel === 'active'
            ? t('空闲时更常玩耍，仍遵守下方开关。', 'Play more often when idle, respecting the switches below.')
            : t('跟随你的工作节奏，空闲时偶尔活动。', 'Follow your rhythm and occasionally play when idle.'))
        const traits = group(t('性格气质', 'Temperament'))
        traits.classList.add('choices')
        for (const id of actor.personalities) {
          const name = t(zh[id] ?? id, MASCOT_PERSONALITIES[id].name)
          const button = action(traits, name, () => {
            select('personality', id)
            if (actor.moves.some((move) => move.id === 'manner')) preview('manner')
          })
          button.innerHTML = icon(id, true) + name
          button.setAttribute('aria-pressed', String(value.personality === id))
        }
        toggle(
          content,
          t('闲置自主动作', 'Idle actions'),
          t('空闲时自主张望、玩耍或打盹。', 'Look around, play or nap when idle.'),
          'autonomous',
        )
        toggle(
          content,
          t('偷偷模仿主人', 'Mimic my rhythm'),
          t('跟着打字节奏忙碌，停手后悄悄摸鱼。', 'Work along and sneak a break when you stop.'),
          'mimic',
        )
        toggle(
          content,
          t('装扮彩蛋', 'Outfit surprises'),
          t(
            '闲置时偶尔触发，试试戴上耳机或巫师帽。',
            'Occasional idle tricks. Try headphones or a wizard hat.',
          ),
          'surprises',
        )
        dailySettings(content, refresh)
        if (actor.moves.length) {
          const moves = group(t('招牌动作预览', 'Preview moves'))
          moves.classList.add('choices')
          for (const move of actor.moves) action(moves, t(move.name, move.english), () => preview(move.id))
        }
        break
      }
      case 'paw': {
        const interactions = group(t('与' + actor.name + '玩耍', 'Play with ' + actor.english))
        for (const item of actor.interactions)
          toggle(interactions, t(item.name, item.english), t(item.description, item.hint), item.field)
        break
      }
      case 'effects': {
        const colors = group(t('特效颜色', 'Effect color'))
        colors.classList.add('swatches')
        for (const ink of effectColors) {
          const spec = hearts[ink]
          const button = action(colors, t(zh[ink] ?? spec.name, spec.name), () => select('ink', ink))
          button.style.setProperty('--color', spec.color)
          button.setAttribute('aria-pressed', String(value.ink === ink))
        }
        const modes = group(t('特效强度', 'Intensity'))
        modes.classList.add('choices')
        for (const mode of effects)
          action(modes, intensity[mode], () => select('effects', mode)).setAttribute(
            'aria-pressed',
            String(value.effects === mode),
          )
        element(content, 'p', 'hint', t('关闭后保留按键亮起和落爪，隐藏粒子、浮动键帽和所有彩蛋。', 'Off keeps key lighting and paw presses, hiding particles, floating keys and special moments.'))
        feedbackSettings(content, refresh)
        break
      }
      case 'tools':
        companionOptions(content)
        break
      case 'display':
        displaySettings(content, changed)
        break
      case 'settings': {
        const appearance = group(t('外观', 'Appearance'))
        appearance.className = 'segmented'
        const themeNames = {
          system: t('跟随系统', 'System'),
          light: t('浅色', 'Light'),
          dark: t('深色', 'Dark'),
        }
        for (const id of themes)
          action(appearance, themeNames[id], () => {
            setTheme(id)
            changed()
          }).setAttribute('aria-pressed', String(getTheme() === id))
        const performanceGroup = group(t('性能模式', 'Performance'))
        performanceGroup.className = 'segmented'
        const names = {
          auto: t('智能', 'Auto'),
          performance: t('高性能', 'Performance'),
          balanced: t('均衡', 'Balanced'),
          eco: t('节能', 'Eco'),
        }
        const selected = getPerformanceProfile()
        for (const id of profiles) {
          action(performanceGroup, names[id], () => {
            if (id === selected) return
            setPerformanceProfile(id)
            syncProfile()
            render()
          }).setAttribute('aria-pressed', String(selected === id))
        }
        const hints = {
          auto: t('根据设备和当前负载调整缓存与交互预计算。', 'Adapt caching and pointer preparation to the device and load.'),
          performance: t('保留更多缩略图，悬停时提前准备点击区域。', 'Keep more previews and prepare hit areas on hover.'),
          balanced: t('使用中等缓存，按需计算点击区域。', 'Use a medium cache and calculate hit areas on demand.'),
          eco: t('减少缩略图缓存，按需计算点击区域。', 'Keep fewer previews and calculate hit areas on demand.'),
        }
        element(content, 'p', 'hint', hints[selected])
        element(content, 'h2', '', t('启动', 'Startup'))
        showStartup(content)
        shortcutOptions(content)
        const actions = group(t('桌宠', 'Companion'))
        action(actions, t('回到右下角', 'Move to bottom right'), () => void invoke('position')).prepend(
          svg('reset'),
        )
        const reset = action(actions, t('恢复默认设置', 'Restore defaults'), () => {
          if (reset.dataset.confirm) {
            restoreDefaults()
            changed()
          } else {
            reset.dataset.confirm = 'yes'
            reset.textContent = t(
              '再次点击确认恢复默认并关闭全局输入',
              'Click again to reset and disable global input',
            )
          }
        })
        reset.prepend(svg('undo'))
        action(actions, t('退出 Tapling', 'Quit Tapling'), () => void invoke('quit'), 'quit').prepend(
          svg('power'),
        )
        element(content, 'h2', '', t('关于 Tapling', 'About Tapling') + ' · ' + version)
        element(
          content,
          'p',
          'hint',
          t(
            '快打时猫咪会前倾、亮眼、脸红，停手后闭眼擦汗。优化了抬爪和放松时的过渡。所有设置保存在本机。项目采用 MIT 许可证。',
            'Rapid typing now brings bright eyes, rosy cheeks and a forward lean, followed by a gentle wipe. Preferences stay on your device. Licensed under MIT.',
          ),
        )
        break
      }
    }

    content.scrollTop = y
    if (focus)
      Array.from(content.querySelectorAll<HTMLElement>('[aria-label]'))
        .find((el) => el.ariaLabel === focus)
        ?.focus({ preventScroll: true })
  }

  show(current)
  window.addEventListener('storage', event => {
    if (event.key === controlsKey && current === 'input') {
      stopTrial?.()
      configureDevices()
    }
    if (event.key === 'app.dayCount') {
      const total = content.querySelector('[data-daily]')
      if (total) total.textContent = t('今日敲击 ', 'Today · ') + dayCount().toLocaleString() + t(' 次 · 仅在本机记录次数', ' keys · Local count only')
    }
  })
  watchPreferences(render)
}

function svg(id: Parameters<typeof icon>[0]) {
  const span = document.createElement('span')
  span.innerHTML = icon(id)
  return span.firstElementChild!
}
