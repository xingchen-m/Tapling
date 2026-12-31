import { invoke } from '@tauri-apps/api/core'
import { loadout, save } from '../storage/preferences'
import { actor, currentCharacter, skins } from '../characters/registry'
import { icon, skinName, openSettings, t } from '../settings/ui'

export function quickActions(refresh: () => void) {
  const bubble = document.createElement('nav')
  bubble.className = 'bubble'
  bubble.hidden = true
  bubble.ariaLabel = t('快捷操作', 'Quick actions')
  document.body.append(bubble)
  function close() {
    bubble.hidden = true
  }
  function outside(event: PointerEvent) {
    if (!bubble.hidden && !bubble.contains(event.target as Node)) {
      close()
      event.stopPropagation()
    }
  }
  function key(event: KeyboardEvent) {
    if (event.key === 'Escape') close()
  }
  function show() {
    const { character, skin, effects } = loadout()
    const other = skins[(skins.indexOf(skin) + 1) % skins.length]
    bubble.replaceChildren()
    const actions = [
      ['swap', t('换肤', 'Skin'), t('切换到', 'Switch to ') + skinName(other), () => save('skin', other)],
      [
        'effects',
        t('特效', 'Effects'),
        effects === 'off' ? t('打开特效', 'Turn on effects') : t('关闭特效', 'Turn off effects'),
        () => {
          const key = character + '.lastEffects'
          if (effects !== 'off') localStorage.setItem(key, effects)
          save(
            'effects',
            effects === 'off' ? (localStorage.getItem(key) === 'subtle' ? 'subtle' : 'full') : 'off',
          )
        },
      ],
      ['reset', t('归位', 'Reset'), t('回到右下角', 'Move to bottom right'), () => invoke('position')],
      ['settings', t('设置', 'Settings'), t('桌宠设置', 'Tapling settings'), openSettings],
    ] as const
    for (const [id, label, title, action] of actions) {
      if ((id === 'effects' && !actor.effects) || (id === 'swap' && skins.length < 2)) continue
      const button = document.createElement('button')
      button.innerHTML = icon(id) + label
      button.title = title
      button.ariaLabel = title
      if (id === 'effects') button.setAttribute('aria-pressed', String(effects !== 'off'))
      button.onclick = () => {
        close()
        if (character !== currentCharacter) return
        action()
        refresh()
      }
      bubble.append(button)
    }
    bubble.hidden = false
  }
  bubble.oncontextmenu = (e) => {
    e.preventDefault()
    close()
  }
  window.addEventListener('blur', close)
  window.addEventListener('keydown', key)
  window.addEventListener('pointerdown', outside, true)
  return {
    show, close,
    dispose() {
      window.removeEventListener('blur', close)
      window.removeEventListener('keydown', key)
      window.removeEventListener('pointerdown', outside, true)
      bubble.remove()
    },
  }
}
