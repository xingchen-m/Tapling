import { invoke } from '@tauri-apps/api/core'
import { companionOptions, dailyCountText, shortcutSettings } from './companion'
import { kitPage } from './kits'
import { navigation, characterPage, compactWardrobe, pages, type Page } from './navigation'
import { previewStage } from './previewStage'
import { stationPage } from './stations'
import { controlsKey, onlyKeycapModeChanged } from '../storage/controls'
import { displayKey } from '../storage/display'
import { chooseStation, equipComputer } from '../storage/stations'
import { actor, currentCharacter, skins } from '../characters/registry'
import { effectColors, hearts } from '../engine/effects/colors'
import { MASCOT_PERSONALITIES } from '../engine/behavior/personalities'
import type { MascotLoadout, InteractionOptions } from '../shared/types'
import {
  activityLevels,
  clearOutfit,
  clearSlot,
  recordRecent,
  getCustomPresets,
  themes,
  getTheme,
  getPerformanceProfile,
  setPerformanceProfile,
  setTheme,
  effects,
  loadout,
  save,
  wardrobe,
  watchPreferences,
  wear,
  restoreDefaults,
} from '../storage/preferences'
import { action, icon, skinName, t, element, toggleRow } from './ui'
import { profiles } from '../engine/performance'
import { lookCard, syncThumbnailLimit } from './thumbnail'
import { displaySettings } from './displaySettings'
import { devices, dailySettings, feedbackSettings, type Trial } from './devices'
import { inputSettings } from './inputSettings'
import { startupSettings } from './startupSettings'
import { version } from '../../src-tauri/tauri.conf.json'
import { lookOf, type Look, type Slot } from '../shared/look'

const zh: Record<string, string> = {
  none: '无',
  classic: '经典',
  gold: '金色',
  cinnabar: '朱砂',
  moonlight: '月光',
  frost: '冰青',
}

const labels = {
  hat: t('帽子', 'Hats'),
  face: t('脸饰', 'Face'),
  scarf: t('颈饰', 'Neck'),
  cape: t('披风', 'Capes'),
  desk: t('桌面', 'Desk'),
}

const intensity = { full: t('完整', 'Full'), subtle: t('轻微', 'Subtle'), off: t('关闭', 'Off') }

export function settingsPanel(
  canvas: HTMLCanvasElement,
  refresh: () => void,
  preview: (move: string) => void,
  syncProfile: () => void,
  trial: Trial,
) {
  let character = currentCharacter
  const root = document.body
  root.className = navigator.userAgent.includes('Mac') ? 'panel is-mac' : 'panel'

  const nav = navigation(root, show, changed)
  const workspace = element(root, 'div', 'workspace')
  const stage = previewStage(workspace, canvas, apply, changed, () => {
    const { stationMode } = loadout()
    if (!compactWardrobe() && stationMode !== 'typing' && stationMode !== 'pointer' && chooseStation('pointer')) refresh()
    show('stations')
    heading.focus()
  })

  function apply(look: Look, id?: string) {
    wear(look)
    if (id) recordRecent(id)
    changed()
  }

  // 右侧内容区
  const pane = element(workspace, 'main', 'pane')
  const header = element(pane, 'header', 'toolbar')
  const heading = element(header, 'h1', '')
  const content = element(pane, 'section', 'content')
  heading.tabIndex = -1

  let current: Page = 'kits'
  let slot: Slot = actor.slots[0]
  const kits = kitPage(header, content, apply, () => show(actor.presets.length ? 'kits' : 'closet'))
  let closeThemeMenu: (() => void) | undefined

  document.addEventListener('pointerdown', (e) => {
    const target = e.target
    if (!(target instanceof Node)) return
    const filterEl = pane.querySelector('.theme-filter')
    if (filterEl && !filterEl.contains(target)) closeThemeMenu?.()
  })

  root.onmousedown = (e) => {
    if (
      e.button === 0 &&
      e.target instanceof Element &&
      e.target.closest('.topbar,.toolbar,.stage') &&
      !e.target.closest('button,input,canvas,select,.theme-menu')
    )
      void invoke('drag')
  }
  root.oncontextmenu = (e) => e.preventDefault()
  window.addEventListener('keydown', (e) => {
    if (document.querySelector('dialog[open]')) return
    if (e.key === 'Escape') {
      if (stage.dismiss()) return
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
  const showStartup = startupSettings()
  const shortcuts = shortcutSettings()

  function changed() {
    refresh()
    render()
  }

  function select<K extends Exclude<keyof MascotLoadout, 'character' | 'vfxTheme' | 'stationMode'>>(
    key: K,
    value: MascotLoadout[K],
  ) {
    save(key, value)
    changed()
  }

  function show(id: Page) {
    current = id
    stage.dismiss()
    closeThemeMenu?.()
    content.scrollTop = 0
    render()
  }

  function render() {
    stopTrial?.()
    stopTrial = undefined
    syncThumbnailLimit()
    const focus = content.contains(document.activeElement)
      ? document.activeElement?.getAttribute('aria-label')
      : null
    const y = character === currentCharacter ? content.scrollTop : 0
    const value = loadout()
    const look = lookOf(value)
    closeThemeMenu = undefined

    if (character !== currentCharacter) {
      character = currentCharacter
      slot = actor.slots[0]
      kits.reset()
      document.querySelector('dialog')?.close()
    }

    const { active, subpages } = nav.sync(current)
    current = active
    heading.textContent = pages[current]
    const custom = getCustomPresets()
    stage.update(value, custom, current === 'kits' || (compactWardrobe() && current === 'skin'))

    header.replaceChildren()
    if (subpages.length > 1) nav.renderSubnav(header, current, subpages)
    else header.append(heading)
    content.replaceChildren()
    content.className = 'content ' + (current === 'closet' ? 'kits' : current)
    input.hidden = current !== 'input'
    content.hidden = !input.hidden

    function skinGrid(items = skins) {
      const grid = element(content, 'div', 'grid')
      items.forEach((skin, idx) =>
        lookCard(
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

    function saveButton() {
      const tools = header.querySelector<HTMLElement>('.toolbar-actions') ?? element(header, 'div', 'toolbar-actions')
      const button = action(tools, t('保存搭配', 'Save look'), () => kits.manage(look), 'btn-pill accent')
      button.innerHTML = icon('save') + `<span>${t('保存搭配', 'Save look')}</span>`
    }

    function slotGrid(key: Slot) {
      const grid = element(content, 'div', 'grid')
      wardrobe[key].forEach((item, idx) => {
        const option = { ...look, [key]: item.id }
        const label = t(actor.labels?.[item.id] ?? zh[item.id] ?? item.name, item.name)
        lookCard(grid, label, option, item.id === look[key], () => select(key, item.id), key, idx >= 9, item.id === 'none')
      })
    }

    function toggle(parent: HTMLElement, name: string, description: string, field: keyof InteractionOptions) {
      if (!Object.hasOwn(actor.options, field)) return
      toggleRow(parent, name, value[field], checked => select(field, checked), description)
    }

    switch (current) {
      case 'roles':
        characterPage(content, changed)
        break
      case 'input':
        devicesPanel.replaceChildren()
        stopTrial = devices(devicesPanel, value.controls, refresh, trial, equipComputer(changed))
        break
      case 'stations':
        stopTrial = stationPage(content, {
          refresh: changed,
          trial,
          preview,
          openInput: () => {
            show('input')
            heading.focus()
          },
        })
        break
      case 'kits':
      case 'closet':
        closeThemeMenu = kits.render(look, custom)
        break
      case 'skin': {
        const compact = compactWardrobe()
        if (compact) {
          saveButton()
          element(content, 'h2', '', t('毛色', 'Coat'))
        }
        skinGrid()
        if (compact) for (const key of actor.slots) {
          if (wardrobe[key].length < 2) continue
          element(content, 'h2', '', key === 'hat' ? t('头饰', 'Headwear') : labels[key])
          slotGrid(key)
        }
        break
      }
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
        saveButton()

        for (const key of actor.slots) {
          const btn = action(segments, labels[key], () => {
            slot = key
            show('outfit')
          })
          btn.setAttribute('aria-pressed', String(slot === key))
          const active = look[key] !== actor.defaultLook[key]
          if (active) element(btn, 'span', 'slot-dot')
        }
        slotGrid(slot)
        break
      }
      case 'traits': {
        if (Object.hasOwn(actor.options, 'autonomous')) {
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
            ? t('保留键鼠、直接互动和打盹，暂停自主表演和彩蛋。', 'Keep input, touch and naps. Pause solo moves and special moments.')
            : value.activityLevel === 'active'
              ? t('空闲时更常玩耍，仍遵守下方开关。', 'Play more often when idle, respecting the switches below.')
              : t('跟随你的工作节奏，空闲时偶尔活动。', 'Follow your rhythm and occasionally play when idle.'))
        }
        if (actor.personalities.length > 1) {
          const traits = group(t('性格气质', 'Temperament'))
          traits.classList.add('choices')
          if (actor.manners) traits.classList.add('manners')
          for (const id of actor.personalities) {
            const spec = MASCOT_PERSONALITIES[id]
            const name = t(spec.name, spec.english)
            const button = action(traits, name, () => {
              select('personality', id)
              if (actor.moves.some((move) => move.id === 'manner')) preview('manner')
            })
            button.innerHTML = icon(id, true) + name
            const manner = actor.manners?.[id]
            if (manner) element(button, 'span', '', t(manner.name, manner.english))
            button.setAttribute('aria-pressed', String(value.personality === id))
          }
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
        if (actor.dailyMoments) dailySettings(content, value.controls, refresh)
        const previews = actor.moves.filter(move => move.id !== 'manner' || !actor.manners)
        if (previews.length) {
          const moves = group(t('招牌动作预览', 'Preview moves'))
          moves.classList.add('choices')
          for (const move of previews) action(moves, t(move.name, move.english), () => preview(move.id))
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
        element(content, 'p', 'hint', actor.computer
          ? t('关闭后保留按键亮起和落爪，隐藏粒子、浮动键帽和所有彩蛋。', 'Off keeps key lighting and paw presses, hiding particles, floating keys and special moments.')
          : t('关闭后隐藏粒子和特效彩蛋。', 'Off hides particles and special effects.'))
        if (actor.computer) feedbackSettings(content, value.controls, refresh)
        break
      }
      case 'tools':
        companionOptions(content, value.controls)
        break
      case 'display':
        displaySettings(content, refresh, changed)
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
        shortcuts.show(content)
        const actions = group(t('桌宠', 'Companion'))
        action(actions, t('回到右下角', 'Move to bottom right'), () => void invoke('position')).prepend(
          svg('reset'),
        )
        const reset = action(actions, t('恢复默认设置', 'Restore defaults'), () => {
          if (reset.dataset.confirm) {
            shortcuts.reset()
            restoreDefaults()
            changed()
          } else {
            reset.dataset.confirm = 'yes'
            reset.ariaLabel = reset.textContent = t(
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
            'Tapling 是一款开源桌面伙伴。穿搭与设置保存在本机，项目采用 MIT 许可证。',
            'Tapling is an open-source desktop companion. Looks and settings stay on this device. Licensed under MIT.',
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
    if (event.key === 'app.dayCount') {
      const total = content.querySelector('[data-daily]')
      if (total) total.textContent = dailyCountText()
    }
  })
  watchPreferences(event => {
    if (event.key === displayKey && current !== 'display') return
    // 键帽模式由 devices 局部同步，保留试玩区、搜索框和当前焦点。
    if (event.key === controlsKey && onlyKeycapModeChanged(event)) return
    render()
  })
}

function svg(id: Parameters<typeof icon>[0]) {
  const span = document.createElement('span')
  span.innerHTML = icon(id)
  return span.firstElementChild!
}
