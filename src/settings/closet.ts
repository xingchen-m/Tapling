import { deleteCustomPreset, exportPreset, importPreset, saveCustomPreset } from '../storage/preferences'
import type { Look, Preset } from '../shared/look'
import { element, t } from './ui'

export function closetDialog(look: Look, done: () => void, item?: Preset) {
  const dialog = element(document.body, 'dialog', 'closet')
  dialog.onclose = () => dialog.remove()
  const title = element(dialog, 'h2', '', item ? t('管理搭配', 'Manage look') : t('我的衣橱', 'My closet'))
  dialog.ariaLabel = title.textContent!
  const close = element(dialog, 'button', 'close', '×')
  close.ariaLabel = t('关闭', 'Close')
  close.onclick = () => dialog.close()
  const name = element(dialog, 'input', '')
  name.placeholder = t('给这套穿搭取个名字', 'Name this look')
  name.ariaLabel = t('套装名称', 'Look name')
  name.maxLength = 32
  if (item) name.value = t(item.name, item.english)
  const error = element(dialog, 'p', 'error')
  error.setAttribute('role', 'alert')
  const actions = element(dialog, 'div', 'closet-actions')
  function run(fn: () => void) {
    try {
      fn()
      dialog.close()
      done()
    } catch {
      error.textContent = t(
        '请检查名称、分享码和可用存储空间。',
        'Check the name, code and available storage.',
      )
    }
  }
  function button(parent: HTMLElement, label: string, fn: () => void, style = '') {
    const b = element(parent, 'button', style, label)
    b.onclick = fn
    return b
  }
  const custom = item?.category === 'custom'
  const save = button(
    actions,
    custom ? t('重命名', 'Rename') : t('保存套装', 'Save look'),
    () =>
      run(() => {
        saveCustomPreset(name.value, item?.look ?? look, custom ? item?.id : undefined)
      }),
    'primary',
  )
  name.onkeydown = (e) => {
    if (e.key === 'Enter' && !e.isComposing) save.click()
  }
  if (item && custom) {
    function confirm(label: string, fn: () => void, danger = false) {
      const b = button(
        actions,
        label,
        () => {
          if (b.dataset.confirm) run(fn)
          else {
            b.dataset.confirm = 'yes'
            b.textContent = t('确认', 'Confirm') + label
          }
        },
        danger ? 'quit' : '',
      )
    }
    confirm(t('用当前穿搭覆盖', 'Replace with current look'), () =>
      saveCustomPreset(name.value, look, item.id),
    )
    confirm(t('删除', 'Delete'), () => deleteCustomPreset(item.id), true)
  }
  const share = element(dialog, 'details', '')
  element(share, 'summary', '', t('分享与导入', 'Share & import'))
  const code = element(share, 'textarea', '')
  code.ariaLabel = t('JSON 分享码', 'JSON code')
  code.value = exportPreset(item ?? { name: t('我的穿搭', 'My look'), look })
  code.spellcheck = false
  code.maxLength = 8192

  name.oninput = () => {
    if (code.readOnly)
      code.value = exportPreset({
        look: item?.look ?? look,
        name: name.value.trim() || item?.name || t('我的穿搭', 'My look'),
      })
  }
  const tools = element(share, 'div', 'closet-actions')
  const copy = button(tools, t('复制分享码', 'Copy code'), async () => {
    code.select()
    try {
      await navigator.clipboard.writeText(code.value)
      copy.textContent = t('已复制', 'Copied')
    } catch {
      copy.textContent = t('已选中，请手动复制', 'Selected, copy manually')
    }
  })
  const paste = button(tools, t('粘贴导入', 'Import code'), () => {
    code.readOnly = false
    code.value = ''
    code.placeholder = t('在此粘贴分享码', 'Paste code here')
    code.focus()
    submit.hidden = false
    copy.hidden = paste.hidden = true
  })
  const submit = button(tools, t('导入衣橱', 'Import'), () => run(() => importPreset(code.value)), 'primary')
  submit.hidden = true
  code.readOnly = true
  dialog.showModal()
  name.select()
}
