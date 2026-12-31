import { restNote, tally } from './rhythm'
import { display, displayKey } from '../storage/display'
import { mountDisplay } from './display'
import { idleFps, prepareHits } from '../engine/performance'
import { invoke } from '@tauri-apps/api/core'
import { getCurrentWindow } from '@tauri-apps/api/window'
import { monitor } from '../engine/input/monitor'
import {
  getTheme,
  getPerformanceProfile,
  migratePreferences,
  loadout as readLoadout,
  watchPreferences,
  selectCharacter,
} from '../storage/preferences'
import { quickActions } from './quickActions'
import { openSettings, english } from '../settings/ui'
import { settingsPanel } from '../settings/settingsPanel'
import { actor, currentCharacter, defaultCharacter, prepareCharacter } from '../characters/registry'
import type { CharacterSession } from '../characters/contract'
import { FrameClock } from '../engine/animation/frameLoop'
import type { MascotInputEvent, MascotLoadout } from '../shared/types'

async function mount() {
  const preview = (() => {
    try {
      return getCurrentWindow().label === 'settings'
    } catch {
      return new URLSearchParams(location.search).has('settings')
    }
  })()
  const checking = !preview && await invoke<boolean>('motion_check').catch(() => false)
  migratePreferences(localStorage)
  document.documentElement.lang = english ? 'en' : 'zh-CN'
  const canvas = document.createElement('canvas')
  if (!preview) document.body.append(canvas)
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  let checkTime = 0
  const clockNow = checking ? () => checkTime : () => performance.now()
  let session: CharacterSession | undefined
  let revision = 0
  let restUntil = 0
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  let dark = false
  let profile = getPerformanceProfile()
  let trialActive = false
  let flip = false
  let panelReady = false
  let retry: HTMLButtonElement | undefined
  function syncTheme() {
    const choice = getTheme()
    dark = choice === 'system' ? theme.matches : choice === 'dark'
    document.documentElement.dataset.theme = choice
    document.documentElement.dataset.appearance = dark ? 'dark' : 'light'
  }
  const theme = matchMedia('(prefers-color-scheme: dark)')
  let loadout: MascotLoadout | undefined
  let interactive = false
  let width = 0
  let height = 0
  const clock = new FrameClock()
  let raf = 0
  let timer = 0
  let boostUntil = 0
  let disposed = false
  let hidden = false

  // 指针与拖拽反馈
  let dragging = false
  let pressed: { pointer: number; x: number; y: number; tap: (() => void) | void } | null = null
  let hovered: { x: number; y: number; screenX: number; screenY: number } | null = null
  function hit(x: number, y: number) {
    return !!session && (session.hit?.(x, y) ?? true)
  }

  let reduced = motion.matches
  function syncMotion() {
    reduced = motion.matches
    session?.motion?.(!reduced && (checking || !document.hidden), !!pressed)
  }

  function resize() {
    width = checking ? 260 : Math.max(1, canvas.clientWidth)
    height = checking ? 220 : Math.max(1, canvas.clientHeight)
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const pw = Math.ceil(width * dpr)
    const ph = Math.ceil(height * dpr)
    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw
      canvas.height = ph
    }
    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0)
    draw(clockNow())
  }

  function updateInteractive(next: boolean) {
    if (interactive === next) return
    interactive = next
    canvas.style.cursor = dragging ? 'grabbing' : next ? (preview ? 'pointer' : 'grab') : 'default'
  }

  function frameInterval(now: number) {
    if (reduced) return now < boostUntil ? 1000 / 60 : 1000 / 8
    const active = dragging || pressed || session?.active
    return 1000 / (active || now < boostUntil ? 60 : idleFps(profile, session?.idleSeconds ?? 0))
  }

  function draw(now: number) {
    if (disposed || hidden || (!checking && document.hidden) || !ctx || !session || !loadout || !width || !height) return
    session.draw({
      ctx, width, height, now, dark, reduced, dragging, pressed: !!pressed, hovered: !!hovered,
      prepareHits: !pressed && !!hovered && prepareHits(profile, performance.now() - now),
    })
    if (!preview && loadout.controls?.hourly && now < restUntil)
      restNote(ctx, width, height, english ? 'Stretch & hydrate' : '伸个懒腰，喝口水吧')
    // 光标静止时，呼吸、歪头或键鼠动作仍可能移走身体。
    if (!pressed && hovered && interactive && !hit(hovered.x, hovered.y)) onPointerLeave()
  }

  function stopFrame() {
    cancelAnimationFrame(raf)
    clearTimeout(timer)
    timer = raf = 0
  }
  function queueFrame() {
    timer = 0
    if (!disposed && !hidden && !document.hidden && !raf) raf = requestAnimationFrame(tick)
  }
  function wakeFrame() {
    if (checking || disposed || hidden || document.hidden) return
    boostUntil = performance.now() + 160
    if (timer) clearTimeout(timer)
    queueFrame()
  }
  function releaseInput() {
    session?.releaseInput?.()
    wakeFrame()
  }
  function dispatchInput(event: MascotInputEvent) {
    if (hidden || (!checking && document.hidden) || disposed) return
    if (event.type === 'mouseMove' && (interactive || pressed)) return
    // 媒体查询可能已变化但 change 事件尚未到达，不能为这一次按键生成浮字。
    if (motion.matches !== reduced) syncMotion()
    if (!session?.input?.(event)) return
    if (event.type === 'keyDown' && event.zone !== 'mod' && !event.repeat &&
      !preview && !checking && loadout?.controls?.countKeys) tally()
    wakeFrame()
  }
  function tick(now: number) {
    raf = 0
    if (disposed || hidden || document.hidden) return
    if (motion.matches !== reduced) syncMotion()
    // 窗口平移不会触发 resize，及时清除旧位置的悬停状态。
    if (!pressed && hovered && (hovered.screenX !== window.screenX || hovered.screenY !== window.screenY)) {
      onPointerLeave()
    }
    // 高刷屏跳过不需要绘制的中间帧。
    const interval = frameInterval(now)
    if (clock.due(now, interval)) draw(now)
    const delay = interval >= 40 ? clock.wait(performance.now()) : 0
    if (delay >= 8) timer = window.setTimeout(queueFrame, delay)
    else queueFrame()
  }

  function resetPointer() {
    const pointer = pressed?.pointer
    pressed = null
    dragging = false
    hovered = null
    interactive = false
    canvas.style.cursor = 'default'
    if (pointer !== undefined && canvas.hasPointerCapture(pointer)) canvas.releasePointerCapture(pointer)
  }

  function onPointerMove(e: PointerEvent) {
    if (!session) return
    if (pressed) {
      if (e.pointerId !== pressed.pointer) return
      // 跨窗口松手时可能丢失 pointerup，下一次移动不能继续拖着工位。
      if (!(e.buttons & 1)) {
        release()
        return
      }
      if (!preview && !dragging) {
        if (Math.hypot(e.screenX - pressed.x, e.screenY - pressed.y) <= 4) return
        dragging = true
        session?.drag?.(true, (e.screenX - pressed.x) / 24, (e.screenY - pressed.y) / 24)
        canvas.style.cursor = 'grabbing'
        draw(clockNow())
        const start = pressed
        // 原生拖动可能先派发松手事件，异步返回时不能释放下一次按压。
        void invoke('drag')
          .catch(console.error)
          .finally(() => {
            if (pressed === start) release()
          })
      }

      return
    }
    wakeFrame()
    const x = e.offsetX
    const y = e.offsetY
    hovered = { x, y, screenX: window.screenX, screenY: window.screenY }
    updateInteractive(hit(x, y))
    session?.hover?.(e)
  }

  function onPointerDown(e: PointerEvent) {
    if (e.button !== 0 || pressed || !hit(e.offsetX, e.offsetY)) return
    const tap = session?.press?.(e.offsetX, e.offsetY)
    pressed = { pointer: e.pointerId, x: e.screenX, y: e.screenY, tap }
    syncMotion()
    wakeFrame()
    hovered = null
    canvas.setPointerCapture(e.pointerId)
  }

  function release(e?: PointerEvent) {
    if (!pressed || (e && e.pointerId !== pressed.pointer)) return
    const { pointer, tap, x, y } = pressed
    pressed = null
    syncMotion()
    if (canvas.hasPointerCapture(pointer)) canvas.releasePointerCapture(pointer)
    const tapped = !dragging && e?.type === 'pointerup' && Math.hypot(e.screenX - x, e.screenY - y) <= 4
    if (dragging) {
      dragging = false
      session?.drag?.(false)
      draw(clockNow())
    }
    // 先按松手位置更新命中，再处理点击，避免补发的指针移动抹掉刚落键的停笔计时。
    if (e?.type === 'pointerup') onPointerMove(e)
    else onPointerLeave()
    if (tapped) {
      tap?.()
      wakeFrame()
    }
    canvas.style.cursor = interactive ? (preview ? 'pointer' : 'grab') : 'default'
  }

  function onDoubleClick(e: MouseEvent) {
    if (!preview && hit(e.offsetX, e.offsetY)) openSettings()
  }

  function onPointerLeave() {
    hovered = null
    session?.hover?.(null)
    if (!pressed) updateInteractive(false)
  }

  function onWindowBlur() {
    // 失焦会中断拖拽，但浮窗在后台时仍可响应停在身上的下一次按压。
    release()
    onPointerLeave()
  }

  function onVisibilityChange() {
    syncMotion()
    if (document.hidden) {
      stopFrame()
      releaseInput()
      onWindowBlur()
    } else {
      // 原生窗口 show() 返回时 WebKit 可能仍处于隐藏状态。等到页面可见再恢复监听。
      if (!hidden) stopInput?.pause(false)
      resize()
      queueFrame()
    }
  }

  function onContextMenu(e: MouseEvent) {
    e.preventDefault()
    if (!bubble) return
    void invoke('focus_window')
    bubble.show()
  }

  function dispose() {
    if (disposed) return
    disposed = true
    clearInterval(hourTimer)
    onWindowBlur()
    stopFrame()
    bubble?.dispose()
    stopWatching()
    stopInput?.dispose()
    stopDisplay?.()
    window.removeEventListener('resize', resize)
    canvas.removeEventListener('pointermove', onPointerMove)
    canvas.removeEventListener('pointerup', release)
    canvas.removeEventListener('pointercancel', release)
    canvas.removeEventListener('lostpointercapture', release)
    canvas.removeEventListener('pointerleave', onPointerLeave)
    window.removeEventListener('blur', onWindowBlur)
    theme.removeEventListener('change', refresh)
    motion.removeEventListener('change', syncMotion)
    document.removeEventListener('visibilitychange', onVisibilityChange)
    window.removeEventListener('beforeunload', dispose)
    canvas.removeEventListener('pointerdown', onPointerDown)
    canvas.removeEventListener('dblclick', onDoubleClick)
    canvas.removeEventListener('contextmenu', onContextMenu)
    session?.dispose()
    canvas.width = 0
    canvas.height = 0
    canvas.remove()
  }

  syncMotion()
  function syncProfile() {
    profile = getPerformanceProfile()
  }
  function applyLoadout(next: MascotLoadout) {
    if (!session) {
      session = actor.createSession({ now: clockNow, preview, checking })
      syncMotion()
    } else if (loadout?.stationMode !== next.stationMode || loadout?.desk !== next.desk) {
      release()
      onPointerLeave()
    }
    loadout = next
    session.configure(next)
  }

  function refresh() {
    if (disposed) return
    syncProfile()
    syncTheme()
    const id = currentCharacter
    const request = ++revision
    if (loadout && loadout.character !== id) {
      resetPointer()
      bubble?.close()
      session?.dispose()
      session = loadout = undefined
      restUntil = 0
      // 清空绘图状态和旧画面，加载期间不向上一角色投递任何输入。
      canvas.width = canvas.width
      resize()
    }
    const pending = prepareCharacter(actor)
    if (pending) {
      const current = () => !disposed && request === revision && currentCharacter === id
      return pending.then(() => {
        // 加载期间可能更换了搭配，重新读取当前角色配置。
        if (current()) refresh()
      }, error => {
        if (!current()) return
        if (checking) throw error
        console.error('角色资源加载失败', id, error)
        if (id === defaultCharacter) {
          if (preview && !retry) {
            retry = document.createElement('button')
            retry.className = 'btn-pill retry-actor'
            retry.textContent = english ? 'Could not load character. Retry' : '角色加载失败，点此重试'
            retry.onclick = () => {
              retry?.remove()
              retry = undefined
              // 舞台与缩略图共用加载结果，也一起重试。
              window.dispatchEvent(new StorageEvent('storage', { key: 'app.character' }))
            }
            canvas.after(retry)
          }
          return showPanel()
        }
        if (localStorage.getItem('app.character') !== id) return
        selectCharacter(defaultCharacter)
        // 本窗口不会收到自身的 storage 通知，同步刷新舞台和设置卡片。
        window.dispatchEvent(new StorageEvent('storage', { key: 'app.character', newValue: defaultCharacter }))
      })
    }
    retry?.remove()
    retry = undefined
    const next = readLoadout()
    // 试玩只覆盖本次预览的副本，退出后重新读取真实的设备开关。
    if (preview && trialActive && next.controls) {
      next.controls.keyboard = true
      next.controls.mouse = true
    }
    if (checking) {
      next.desk = actor.computer?.defaultDesk ?? actor.defaultLook.desk
      next.stationMode = actor.stations?.defaultMode(next.desk)
      next.effects = 'full'
      next.autonomous = true
      next.activityLevel = 'natural'
      if (next.controls) Object.assign(next.controls, { keyboard: true, burst: true, moments: true, typing: true })
    }
    flip = display().flip
    const handled = actor.applyMirror?.(next, flip)
    canvas.style.transform = flip && !handled ? 'scaleX(-1)' : ''
    applyLoadout(next)
    draw(clockNow())
    showPanel()
  }
  // --motion-check 使用初始隐藏的窗口。不要挂接显示、权限、全局输入或聚焦逻辑。
  if (checking) {
    try {
      await refresh()
      resize()
      const { motionCheck } = await import('./motionCheck')
      await motionCheck(canvas, dispatchInput, idle => session?.advanceCheck?.(idle), ms => {
        checkTime = ms
        draw(ms)
      }, () => {
        const look = actor.checkLook
        if (look) applyLoadout({ ...loadout!, ...look, stationMode: actor.stations?.defaultMode(look.desk) })
      })
    } finally {
      session?.dispose()
      await invoke('quit')
    }
    return
  }
  if (preview)
    settingsPanel(canvas, refresh, (move) => {
      session?.preview?.(move)
      wakeFrame()
    }, syncProfile, {
      start() {
        trialActive = true
        refresh()
      },
      input(event) {
        if (trialActive) dispatchInput(event)
      },
      stop() {
        trialActive = false
        releaseInput()
        refresh()
      },
    })
  const bubble = preview ? undefined : quickActions(refresh)
  const stopInput = preview ? undefined : monitor(dispatchInput, () => {
    releaseInput()
    // 在确认新模式前擦掉上一帧的键帽，不等下一次低帧率动画。
    draw(clockNow())
  })
  const stopDisplay = preview
    ? undefined
    : mountDisplay(
        canvas,
        (paused) => {
          hidden = paused
          stopInput?.pause(paused || document.hidden)
          if (paused) {
            restUntil = 0
            stopFrame()
            releaseInput()
          } else queueFrame()
        },
        refresh,
      )
  let lastHour = new Date().getHours()
  const hourTimer = preview ? undefined : window.setInterval(() => {
    const date = new Date()
    const changed = lastHour !== date.getHours()
    lastHour = date.getHours()
    if (changed && date.getMinutes() === 0 && loadout?.controls?.hourly && !hidden && !document.hidden) {
      restUntil = performance.now() + 4500
      wakeFrame()
    }
  }, 15000)
  const stopWatching = watchPreferences(event => {
    // 窗口大小由 resize 驱动，其余显示选项中只有镜像会改变绘制和命中。
    if (event.key !== displayKey || display().flip !== flip) refresh()
  }, syncProfile)
  refresh()
  window.addEventListener('resize', resize)
  canvas.addEventListener('pointermove', onPointerMove)
  canvas.addEventListener('pointerup', release)
  canvas.addEventListener('pointercancel', release)
  canvas.addEventListener('lostpointercapture', release)
  canvas.addEventListener('pointerleave', onPointerLeave)
  window.addEventListener('blur', onWindowBlur)
  theme.addEventListener('change', refresh)
  motion.addEventListener('change', syncMotion)
  document.addEventListener('visibilitychange', onVisibilityChange)
  window.addEventListener('beforeunload', dispose)
  canvas.addEventListener('pointerdown', onPointerDown)
  canvas.addEventListener('dblclick', onDoubleClick)
  canvas.addEventListener('contextmenu', onContextMenu)

  resize()
  queueFrame()
  if (session) showPanel()

  function showPanel() {
    if (!preview || panelReady || disposed || !width) return
    panelReady = true
    // 新设置窗由 Rust 隐藏创建，首屏就绪后才显示。热更新只重绘，不能把后台窗口提到前台。
    // 主动再次打开已存在的窗口由原生 settings 命令负责。
    const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
    if (navigation?.type !== 'reload' && !sessionStorage.getItem('tapling.panelShown')) {
      sessionStorage.setItem('tapling.panelShown', '1')
      void invoke('focus_window').catch(() => sessionStorage.removeItem('tapling.panelShown'))
    }
  }
}

mount()
