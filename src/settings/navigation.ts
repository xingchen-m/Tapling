import { actor, characters, currentCharacter } from '../characters/registry'
import { selectCharacter } from '../storage/preferences'
import { characterThumbnail } from './thumbnail'
import { element, icon, t } from './ui'

export const pages = {
  roles: t('切换角色', 'Switch character'),
  kits: t('热门套装', 'Collections'),
  skin: t('皮肤', 'Skins'),
  outfit: t('装扮', 'Wardrobe'),
  stations: t('工位与玩法', 'Workstation'),
  traits: t('性格与动作', 'Personality & actions'),
  paw: t('互动', 'Interactions'),
  effects: t('视觉特效', 'Visual effects'),
  input: t('键鼠响应', 'Input'),
  display: t('桌面显示', 'Display'),
  tools: t('辅助工具', 'Tools'),
  settings: t('通用设置', 'General'),
}

export type Page = keyof typeof pages

const subLabels: Partial<Record<Page, string>> = {
  kits: t('热门套装', 'Looks'),
  skin: t('皮肤', 'Skins'),
  outfit: t('装扮', 'Wardrobe'),
  effects: t('视觉特效', 'Effects'),
  traits: t('性格与动作', 'Actions'),
  paw: t('互动', 'Play'),
  display: t('桌面显示', 'Display'),
  tools: t('辅助工具', 'Tools'),
  settings: t('通用设置', 'General'),
}

type Section = {
  id: 'appearance' | 'stations' | 'behavior' | 'input' | 'app'
  label: string
  icon: Parameters<typeof icon>[0]
  pages: readonly Page[]
}

const sections: readonly Section[] = [
  { id: 'appearance', label: t('外观', 'Look'), icon: 'outfit', pages: ['kits', 'skin', 'outfit', 'effects'] },
  { id: 'stations', label: t('工位', 'Desk'), icon: 'stations', pages: ['stations'] },
  { id: 'behavior', label: t('动作', 'Actions'), icon: 'traits', pages: ['traits', 'paw'] },
  { id: 'input', label: t('键鼠', 'Input'), icon: 'input', pages: ['input'] },
  { id: 'app', label: t('设置', 'Settings'), icon: 'settings', pages: ['display', 'tools', 'settings'] },
]

function availablePages(): Set<Page> {
  const available = new Set<Page>(['skin', 'input', 'display', 'tools', 'settings'])
  if (Object.keys(characters).length > 1) available.add('roles')
  if (actor.presets.length || actor.slots.length) available.add('kits')
  if (actor.slots.length) available.add('outfit')
  if (actor.stations) available.add('stations')
  if (actor.personalities.length > 1 || actor.moves.length || 'autonomous' in actor.options)
    available.add('traits')
  if (actor.interactions.some((item) => Object.hasOwn(actor.options, item.field))) available.add('paw')
  if (actor.effects) available.add('effects')
  return available
}

export function navigation(root: HTMLElement, show: (page: Page) => void) {
  const bar = element(root, 'header', 'topbar')
  const multiRole = Object.keys(characters).length > 1

  const rolePill = multiRole
    ? element(bar, 'button', 'role-pill role-trigger')
    : element(bar, 'div', 'role-pill is-single')
  if (multiRole) {
    rolePill.ariaLabel = rolePill.dataset.tip = pages.roles
    rolePill.onclick = () => show('roles')
  }
  const avatar = element(rolePill, 'span', 'role-avatar')
  const roleName = element(rolePill, 'strong', '')
  if (multiRole) rolePill.insertAdjacentHTML('beforeend', icon('chevron'))

  const nav = element(bar, 'nav', 'top-nav')
  nav.ariaLabel = t('桌宠设置', 'Tapling settings')

  const tabs = new Map<Section['id'], HTMLButtonElement>()
  const lastPage = new Map<Section['id'], Page>()
  let renderedRole = ''

  function syncRole() {
    if (renderedRole === currentCharacter) return
    renderedRole = currentCharacter
    lastPage.clear()
    avatar.replaceChildren(characterThumbnail(currentCharacter))
    roleName.textContent = t(actor.name, actor.english)
  }

  for (const section of sections) {
    const btn = element(nav, 'button', 'top-tab')
    btn.dataset.section = section.id
    btn.ariaLabel = section.label
    btn.innerHTML = icon(section.icon) + `<span>${section.label}</span>`
    btn.onclick = () => {
      const available = availablePages()
      const visible = section.pages.filter((page) => available.has(page))
      if (!visible.length) return
      const remembered = lastPage.get(section.id)
      show(remembered && visible.includes(remembered) ? remembered : visible[0])
    }
    tabs.set(section.id, btn)
  }

  syncRole()

  function sync(current: Page) {
    syncRole()
    const available = availablePages()
    const first: Page = available.has('kits') ? 'kits' : 'skin'
    const active: Page = available.has(current) ? current : first
    const activeSection = sections.find((section) => section.pages.includes(active))
    if (activeSection) lastPage.set(activeSection.id, active)

    for (const section of sections) {
      const btn = tabs.get(section.id)!
      const visible = section.pages.filter((page) => available.has(page))
      btn.hidden = visible.length === 0
      btn.setAttribute('aria-current', String(section.id === activeSection?.id))
    }
    if (multiRole) rolePill.setAttribute('aria-current', String(active === 'roles'))

    const subpages = activeSection
      ? activeSection.pages.filter((page) => available.has(page))
      : []
    return { active, subpages }
  }

  function renderSubnav(header: HTMLElement, active: Page, subpages: Page[]) {
    if (subpages.length <= 1) return
    const list = element(header, 'div', 'subnav')
    list.setAttribute('role', 'tablist')
    for (const page of subpages) {
      const btn = element(list, 'button', 'subtab', subLabels[page] ?? pages[page])
      btn.setAttribute('role', 'tab')
      btn.dataset.page = page
      btn.dataset.tip = pages[page]
      btn.ariaLabel = pages[page]
      const selected = page === active
      btn.setAttribute('aria-current', String(selected))
      btn.setAttribute('aria-selected', String(selected))
      btn.onclick = () => {
        if (page !== active) show(page)
      }
    }
  }

  return { sync, renderSubnav }
}

export function characterPage(content: HTMLElement, changed: () => void) {
  const grid = element(content, 'div', 'grid')
  for (const [id, def] of Object.entries(characters)) {
    const card = element(grid, 'button', 'card')
    const selected = currentCharacter === id
    card.setAttribute('aria-pressed', String(selected))
    card.style.setProperty('--backdrop', def.skins[def.defaultLook.skin].backdrop)
    card.append(characterThumbnail(id))
    card.ariaLabel = t(def.name, def.english)
    element(card, 'strong', 'caption', card.ariaLabel)
    if (def.tagline) element(card, 'span', 'role-tagline', t(def.tagline.name, def.tagline.english))
    if (selected) element(card, 'span', 'tick').innerHTML = icon('check')
    card.onclick = () => {
      if (!selected && selectCharacter(id)) changed()
    }
  }
}
