import { invoke } from '@tauri-apps/api/core'
import { closetDialog } from './closet'
import { LookHistory, randomLook } from '../storage/wardrobe'
import { actor, currentCharacter, characters, skins } from '../characters/registry'
import { effectColors, hearts } from '../engine/effects/colors'
import { MASCOT_PERSONALITIES } from '../engine/behavior/personalities'
import type { MascotLoadout } from '../shared/types'
import {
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
import { thumbnail } from './thumbnail'
import { inputSettings } from './inputSettings'
import { startupSettings } from './startupSettings'
import { version } from '../../src-tauri/tauri.conf.json'
import { lookOf, matches, searchPresets, type Look, type Slot } from '../shared/look'
import type { PreviewMove, InteractionOptions } from '../shared/types'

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
  traits: t('动作', 'Actions'),
  paw: t('专属互动', 'Interactions'),
  effects: t('特效系统', 'Effects'),
  input: t('输入系统', 'Input'),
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
) {
  let history = new LookHistory()
  let character = currentCharacter
  const root = document.body
  root.className = 'panel'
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
  const shuffle = action(
    bar,
    t('随机一套', 'Shuffle'),
    () => {
      const outfit = randomLook(lookOf(loadout()), shuffleMode())
      apply(outfit, actor.presets.find((p) => matches(p.look, outfit))?.id)
    },
    'tool',
  )
  const modes = element(stage, 'div', 'shuffle-menu')
  modes.hidden = true
  const choose = action(
    bar,
    t('随机模式', 'Shuffle mode'),
    () => {
      modes.hidden = !modes.hidden
    },
    'choose-mode',
  )
  choose.textContent = '⌄'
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
  document.addEventListener('pointerdown', (e) => {
    if (e.target instanceof Node && !modes.contains(e.target) && !choose.contains(e.target))
      modes.hidden = true
  })
  const undo = action(
    bar,
    t('撤销', 'Undo'),
    () => {
      const previous = history.undo()
      if (previous) apply(previous)
    },
    'tool',
  )
  shuffle.innerHTML = icon('shuffle')
  undo.innerHTML = icon('undo')
  for (const button of [shuffle, undo]) button.title = button.ariaLabel!

  const nav = element(root, 'nav', 'rail')
  nav.ariaLabel = t('桌宠设置', 'Tapling settings')
  const profile = element(nav, 'div', 'profile')
  profile.innerHTML = icon('skin')
  const display = element(profile, 'span', 'role-name')
  const roleMenu = element(nav, 'div', 'role-menu')
  roleMenu.hidden = true
  for (const [id, def] of Object.entries(characters)) {
    action(roleMenu, t(def.name, def.english), () => {
      roleMenu.hidden = true
      if (selectCharacter(id)) changed()
    })
  }
  const more = action(
    profile,
    t('更多角色', 'More characters'),
    () => {
      if (roleMenu.childElementCount > 1) roleMenu.hidden = !roleMenu.hidden
      else notice.hidden = !notice.hidden
    },
    'more',
  )
  more.textContent = '+'
  more.title = more.ariaLabel!
  const notice = element(nav, 'span', 'notice', t('目前只有猫咪', 'Only Cat is available'))
  notice.hidden = true

  const pane = element(root, 'main', 'pane')
  const header = element(pane, 'header', 'toolbar')
  const heading = element(header, 'h1', '')
  const content = element(pane, 'section', 'content')
  const tabs = new Map<Page, HTMLButtonElement>()

  let current: Page = 'kits'
  let slot: Slot = actor.slots[0]
  let query = ''
  let category = ''

  for (const id of Object.keys(pages) as Page[]) {
    if (id === 'kits' || id === 'effects')
      element(nav, 'h2', '', id === 'kits' ? t('猫咪', 'Cat') : t('系统', 'System'))
    const button = action(nav, pages[id], () => show(id), 'tab')
    button.innerHTML = icon(id) + pages[id]
    tabs.set(id, button)
  }

  root.onmousedown = (e) => {
    if (
      e.button === 0 &&
      e.target instanceof Element &&
      e.target.closest('.toolbar,.rail,.stage') &&
      !e.target.closest('button,input,canvas,select')
    )
      void invoke('drag')
  }
  root.oncontextmenu = (e) => e.preventDefault()
  window.addEventListener('keydown', (e) => {
    if (document.querySelector('dialog[open]')) return
    if (e.key === 'Escape' && !roleMenu.hidden) {
      roleMenu.hidden = true
      return
    }
    if (e.key === 'Escape' && !modes.hidden) {
      modes.hidden = true
      return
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
    current = id
    notice.hidden = true
    for (const [key, button] of tabs) button.setAttribute('aria-current', String(key === id))
    heading.textContent = pages[id]
    content.scrollTop = 0
    render()
  }

  function render() {
    const focus = document.activeElement?.getAttribute('aria-label')
    const y = content.scrollTop
    const value = loadout()
    const look = lookOf(value)
    if (character !== currentCharacter) {
      character = currentCharacter
      history = new LookHistory()
      slot = actor.slots[0]
      query = category = ''
      document.querySelector('dialog')?.close()
    }
    display.textContent = t(actor.name, actor.english)
    nav.querySelector('h2')!.textContent = display.textContent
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
      button.title = label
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
        action(header, t('保存搭配', 'Save look'), () => manage(), 'mini primary-link')
        const searchWrap = element(header, 'div', 'search-wrap')
        searchWrap.innerHTML = icon('search')
        const search = element(searchWrap, 'input', 'search')
        search.type = 'search'
        search.value = query
        search.placeholder = t('搜索套装或编号', 'Search name or #')
        search.ariaLabel = search.placeholder

        const favorites = getFavorites(custom)
        const recent = getRecent(custom)
        const library = { favorites, recent, custom }
        const special: Record<string, string> = {
          favorites: t('收藏', 'Favorites'),
          recent: t('最近', 'Recent'),
          custom: t('我的衣橱', 'My closet'),
        }
        const categories = [
          '',
          'favorites',
          'recent',
          'custom',
          ...new Set(actor.presets.map((k) => k.category)),
        ]
        const pillBar = element(content, 'div', 'pills')
        pillBar.setAttribute('role', 'tablist')
        pillBar.ariaLabel = t('分类筛选', 'Filter by category')
        const pillButtons = new Map<string, HTMLButtonElement>()
        for (const cat of categories) {
          const count =
            cat === 'favorites'
              ? favorites.length
              : cat === 'recent'
                ? recent.length
                : cat === 'custom'
                  ? custom.length
                  : cat
                    ? actor.presets.filter((p) => p.category === cat).length
                    : actor.presets.length
          const label = special[cat] ?? (cat ? t(cat, categoryEn[cat] ?? cat) : t('全部', 'All'))
          const pill = element(pillBar, 'button', 'pill')
          pill.setAttribute('role', 'tab')
          pill.setAttribute('aria-selected', String(category === cat))
          pill.setAttribute('aria-pressed', String(category === cat))
          pill.ariaLabel = label
          element(pill, 'span', '', label)
          element(pill, 'em', 'pill-count', String(count))
          pill.onclick = () => {
            category = cat
            for (const [k, btn] of pillButtons) {
              btn.setAttribute('aria-pressed', String(k === cat))
              btn.setAttribute('aria-selected', String(k === cat))
            }
            results()
          }
          pillButtons.set(cat, pill)
        }

        const grid = element(content, 'div', 'grid')
        function results() {
          grid.replaceChildren()
          const items = searchPresets(actor.presets, query, category, library)
          items.forEach((item, idx) => {
            const label = t(item.name, item.english)
            const tile = element(grid, 'div', 'kit-tile')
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
            // 收藏不改变穿搭。只更新当前按钮和计数，避免重建 30 张画布。
            const heart = element(tile, 'button', 'favorite')
            heart.innerHTML = icon('heart')
            function paintHeart(liked: boolean) {
              heart.ariaLabel = (liked ? t('取消收藏', 'Unfavorite ') : t('收藏', 'Favorite ')) + label
              heart.setAttribute('aria-pressed', String(liked))
              heart.title = heart.ariaLabel
            }
            paintHeart(favorites.includes(item.id))
            heart.onclick = () => {
              const liked = toggleFavorite(item.id)
              if (liked) favorites.unshift(item.id)
              else favorites.splice(favorites.indexOf(item.id), 1)
              paintHeart(liked)
              pillButtons.get('favorites')!.querySelector('em')!.textContent = String(favorites.length)
              if (category === 'favorites') {
                tile.remove()
                if (!grid.childElementCount) results()
              }
            }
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
            element(
              empty,
              'p',
              'hint',
              query || !special[category] ? t('未找到匹配的套装', 'No matches') : hint,
            )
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
        const tools = element(header, 'div', 'outfit-tools')
        action(
          tools,
          t('清空', 'Reset ') + labels[slot],
          () => {
            clearSlot(slot)
            changed()
          },
          'mini',
        ).disabled = look[slot] === actor.defaultLook[slot]
        action(
          tools,
          t('清空全部', 'Reset all'),
          () => {
            clearOutfit()
            changed()
          },
          'mini',
        ).disabled = actor.slots.every((k) => look[k] === actor.defaultLook[k])
        action(
          tools,
          t('保存搭配', 'Save look'),
          () =>
            closetDialog(look, () => {
              category = 'custom'
              query = ''
              show('kits')
            }),
          'mini primary-link',
        )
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
        const traits = group(t('性格气质', 'Temperament'))
        traits.classList.add('choices')
        for (const id of actor.personalities) {
          const name = t(zh[id] ?? id, MASCOT_PERSONALITIES[id].name)
          const button = action(traits, name, () => select('personality', id))
          button.innerHTML = icon(id, true) + name
          button.setAttribute('aria-pressed', String(value.personality === id))
        }
        toggle(
          content,
          t('闲置自主动作', 'Idle actions'),
          t('空闲时自主张望、玩耍或打盹。', 'Look around, play or nap when idle.'),
          'autonomous',
        )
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
        break
      }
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
        element(content, 'h2', '', t('启动', 'Startup'))
        showStartup(content)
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
            '一只会陪你敲键盘的桌面猫咪。所有设置保存在本机。项目采用 MIT 许可证。',
            'A desktop cat that types along with you. Preferences stay on your device. Licensed under MIT.',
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
  watchPreferences(render)
}

function svg(id: Parameters<typeof icon>[0]) {
  const span = document.createElement('span')
  span.innerHTML = icon(id)
  return span.firstElementChild!
}
