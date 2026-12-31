import { actor } from '../characters/registry'
import { matches, searchPresets, type Look, type Preset } from '../shared/look'
import { getFavorites, getRecent, toggleFavorite } from '../storage/preferences'
import { closetDialog } from './closet'
import { lookCard } from './thumbnail'
import { action, element, icon, t } from './ui'

const categoryEn: Record<string, string> = {
  经典本命: 'Classics',
  热梗二创: 'Memes',
  潮流赛博: 'Cyber',
  奇幻萌趣: 'Fantasy',
  国风节庆: 'Festive',
}

const SPECIAL_VIEWS = new Set(['favorites', 'recent', 'custom'])

// 搜索和分类跨页面保留，切换角色时重置。卡片缓存只属于本轮渲染。
export function kitPage(
  header: HTMLElement,
  content: HTMLElement,
  apply: (look: Look, id: string) => void,
  show: () => void,
) {
  let query = ''
  let category = ''

  function reset() {
    query = category = ''
  }

  function manage(look: Look, item?: Preset) {
    closetDialog(look, () => {
      category = 'custom'
      query = ''
      show()
    }, item)
  }

  function render(look: Look, custom: Preset[]) {
    const closetOnly = !actor.presets.length
    if (closetOnly && !category) category = 'custom'
    const toolbarActions = element(header, 'div', 'toolbar-actions')
    const saveBtn = action(toolbarActions, t('保存搭配', 'Save look'), () => manage(look), 'btn-pill accent')
    saveBtn.innerHTML = icon('save') + `<span>${t('保存搭配', 'Save look')}</span>`

    const searchWrap = element(toolbarActions, 'div', 'search-wrap')
    searchWrap.hidden = closetOnly && custom.length < 7 && !query
    searchWrap.innerHTML = icon('search')
    const search = element(searchWrap, 'input', 'search')
    search.type = 'search'
    search.value = query
    search.placeholder = t('搜索套装或编号', 'Search name or #')
    search.ariaLabel = search.placeholder

    const recent = getRecent(custom)
    const library = { favorites: getFavorites(custom), recent, custom }
    const themeCategories = [...new Set(actor.presets.map((k) => k.category))]

    // 固定单行筛选栏：左侧 4 项个人主视图，右侧可扩展主题下拉筛选器
    const filterBar = element(content, 'div', 'filter-bar')

    const viewTabs = element(filterBar, 'div', 'view-tabs')
    viewTabs.setAttribute('role', 'tablist')
    viewTabs.ariaLabel = t('视图筛选', 'Filter views')

    const fixedViews: [string, string][] = [
      ['favorites', t('收藏', 'Favorites')],
      ['recent', t('最近', 'Recent')],
    ]
    const mine: [string, string] = ['custom', t('我的衣橱', 'Closet')]
    if (closetOnly) fixedViews.unshift(mine)
    else {
      fixedViews.unshift(['', t('全部', 'All')])
      fixedViews.push(mine)
    }
    const viewButtons = new Map<string, HTMLButtonElement>()
    for (const [id, label] of fixedViews) {
      const count = searchPresets(actor.presets, '', id, library).length
      const btn = element(viewTabs, 'button', 'view-tab')
      btn.setAttribute('role', 'tab')
      btn.ariaLabel = label
      element(btn, 'span', '', label)
      if (count > 0 || id === '') element(btn, 'em', 'tab-count', String(count))
      btn.onclick = () => filterBy(id)
      viewButtons.set(id, btn)
    }

    const themeFilter = element(filterBar, 'div', 'theme-filter')
    themeFilter.hidden = closetOnly
    const themeBtn = element(themeFilter, 'button', 'theme-trigger')
    themeBtn.ariaLabel = t('主题筛选', 'Filter by theme')
    themeBtn.setAttribute('aria-haspopup', 'listbox')
    themeBtn.setAttribute('aria-expanded', 'false')

    const themeClear = action(
      themeFilter,
      t('清除主题筛选', 'Clear theme filter'),
      () => filterBy(''),
      'theme-clear',
    )
    themeClear.innerHTML = icon('close')
    themeClear.title = themeClear.ariaLabel!

    const themeMenu = element(themeFilter, 'div', 'theme-menu')
    themeMenu.setAttribute('role', 'listbox')
    themeMenu.hidden = true

    function closeThemeMenu() {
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
      opt.onclick = () => filterBy(cat)
      themeOptions.set(cat, opt)
    }

    function filterBy(next: string) {
      category = next
      closeThemeMenu()
      syncFilterUI()
      results()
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
        const button = lookCard(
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
          const edit = action(tile, t('管理', 'Manage ') + label, () => manage(look, item), 'manage')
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
    return closeThemeMenu
  }

  return { render, manage, reset }
}
