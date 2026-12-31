import { Moments } from '../characters/cat/actions/moments'
import { ActionDirector } from '../characters/cat/actions/director'
import { restNote, tally } from './rhythm'
import { display } from '../storage/display'
import { mountDisplay } from './display'
import { isComputer } from '../characters/cat/desktop/computer'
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
} from '../storage/preferences'
import { quickActions } from './quickActions'
import { openSettings, english } from '../settings/ui'
import { settingsPanel } from '../settings/settingsPanel'
import { actor } from '../characters/registry'
import { type DeskHitTest, type MascotHit } from '../engine/geometry'
import { PettingGesture } from '../engine/input/petting'
import { createBlinkState, stepBlink, FrameClock } from '../engine/animation/frameLoop'
import type { MascotInputEvent, MascotLoadout } from '../shared/types'

async function mount() {
  migratePreferences(localStorage)
  const preview = (() => {
    try {
      return getCurrentWindow().label === 'settings'
    } catch {
      return new URLSearchParams(location.search).has('settings')
    }
  })()
  const checking = !preview && await invoke<boolean>('motion_check').catch(() => false)
  document.documentElement.lang = english ? 'en' : 'zh-CN'
  const canvas = document.createElement('canvas')
  if (!preview) document.body.append(canvas)
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  let greeted = ''
  const moments = new Moments(checking ? {
    now: () => new Date(2026, 0, 1, 23, 30),
    lastGreeting: () => greeted,
    greet: day => { greeted = day },
  } : undefined)
  let checkTime = 0
  const clockNow = checking ? () => checkTime : () => performance.now()
  const brainTime = checking ? () => checkTime / 1000 : () => performance.now() / 1000
  let testClock = 0
  let testIdle = 0
  const director = new ActionDirector(moments)
  let restUntil = 0
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  let brain = new actor.Brain({ now: brainTime, autonomous: !preview && !checking })
  let vfx = new actor.Effects()
  let dark = false
  let profile = getPerformanceProfile()
  let trialActive = false
  if (preview)
    settingsPanel(canvas, refresh, (move) => {
        brain.preview(move)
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
        director.reset()
        trialActive = false
        brain.releaseInput()
        vfx.clear()
        refresh()
      },
    })

  function syncTheme() {
    const choice = getTheme()
    dark = choice === 'system' ? theme.matches : choice === 'dark'
    document.documentElement.dataset.theme = choice
    document.documentElement.dataset.appearance = dark ? 'dark' : 'light'
  }
  const theme = matchMedia('(prefers-color-scheme: dark)')
  let loadout: MascotLoadout | undefined
  let lookX = 0
  let lookY = 0
  let interactive = false
  let width = 0
  let height = 0
  const clock = new FrameClock()
  let raf = 0
  let timer = 0
  let boostUntil = 0
  let lastDraw = 0
  const blinkState = createBlinkState()
  let disposed = false
  let hidden = false

  // 指针与拖拽反馈
  let dragging = false
  let pressed: { pointer: number; x: number; y: number; hit: MascotHit } | null = null
  let hovered: { x: number; y: number; screenX: number; screenY: number } | null = null
  let hitTest: DeskHitTest | undefined
  const petting = new PettingGesture()

  let reduced = motion.matches
  function syncMotion() {
    reduced = motion.matches
    if (reduced || (!checking && document.hidden)) director.reset()
    if (reduced) vfx.clear()
    brain.setMotionEnabled(!reduced && (checking || !document.hidden) && !pressed)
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
    lastDraw = 0
    draw(clockNow())
  }

  function updateInteractive(next: boolean) {
    if (interactive === next) return
    interactive = next
    canvas.style.cursor = dragging ? 'grabbing' : next ? (preview ? 'pointer' : 'grab') : 'default'
  }

  function frameInterval(now: number) {
    if (reduced) return now < boostUntil ? 1000 / 60 : 1000 / 8
    // 睡眠气泡随呼吸更新，避免单个粒子让整个工位切到 60 帧。
    const active =
      dragging ||
      !!pressed ||
      brain.active ||
      director.moving ||
      (brain.idleSeconds < 90 && loadout?.effects !== 'off' && vfx.hasActive())
    return 1000 / (active || now < boostUntil ? 60 : idleFps(profile, brain.idleSeconds))
  }

  function draw(now: number, snap = brain.update(0, moments.moving)) {
    // 首帧使用本机保存的搭配。
    if (disposed || hidden || (!checking && document.hidden) || !ctx || !loadout || !width || !height) return
    const maxStep = snap.idleSeconds >= 90 ? 0.2 : 0.06
    const dt = lastDraw ? Math.min(maxStep, Math.max(0, now - lastDraw) / 1000) : 1 / 60
    lastDraw = now
    const blink = stepBlink(blinkState, dt)

    const emitted = brain.drainVfx()
    const effectsEnabled = !reduced && loadout.effects !== 'off'
    if (effectsEnabled && emitted.length) vfx.ingest(emitted, loadout.effects)
    if (vfx.hasActive()) vfx.update(dt)
    vfx.react(snap, loadout, reduced)
    const controls = loadout.controls
    const scene = testIdle ? { ...snap, idleSeconds: testIdle,
      expression: testIdle > 115 ? 'sleep' as const : snap.expression } : snap
    director.resolve(scene, now, loadout, dragging || !!pressed, reduced, preview || (checking && !testClock), testClock)
    hitTest = actor.render(ctx, width, height, scene, vfx, {
      dark,
      transition: director.transition,
      head: director.head,
      moment: director.moment,
      effort: director.effort,
      prepareHits: !pressed && !!hovered && prepareHits(profile, performance.now() - now),
      outfit: loadout,
      follow: loadout.follow,
      reducedMotion: reduced,
      time: blinkState.time,
      blink,
      dragActive: dragging,
      dragVx: snap.dragVx,
      dragVy: snap.dragVy,
      lookX: hovered ? lookX : undefined,
      lookY: hovered ? lookY : undefined,
    })
    if (controls?.burst) director.paint(ctx, width, height, now + testClock, controls.combo)
    if (!preview && loadout.controls?.hourly && now < restUntil)
      restNote(ctx, width, height, english ? 'Stretch & hydrate' : '伸个懒腰，喝口水吧')
    // 光标静止时，呼吸、歪头或键鼠动作仍可能移走身体。
    if (!pressed && hovered && interactive && hitTest(hovered.x, hovered.y).zone === 'none') onPointerLeave()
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
  function dispatchInput(event: MascotInputEvent) {
    if (hidden || (!checking && document.hidden) || disposed) return
    if (event.type === 'mouseMove' && (interactive || pressed)) return
    // 媒体查询可能已变化但 change 事件尚未到达，不能为这一次按键生成浮字。
    if (motion.matches !== reduced) syncMotion()
    const sleeping = brain.idleSeconds >= 90
    if (!brain.onInput(event)) return
    if (loadout && !reduced && loadout.effects !== 'off')
      director.input(event, clockNow(), loadout, testClock)
    if (event.type === 'keyDown' && event.zone !== 'mod' && !event.repeat &&
      !preview && !checking && loadout?.controls?.countKeys) tally()
    if (sleeping) vfx.clear()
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
    // 事件到达时 brain 已推进到发生时间；高刷屏跳过不需要绘制的中间帧。
    const interval = frameInterval(now)
    if (clock.due(now, interval)) draw(now)
    const delay = interval >= 40 ? clock.wait(performance.now()) : 0
    if (delay >= 8) timer = window.setTimeout(queueFrame, delay)
    else queueFrame()
  }

  function applyLoadout(next: MascotLoadout) {
    if (loadout && loadout.character !== next.character) {
      brain.dispose()
      director.reset()
      vfx.clear()
      brain = new actor.Brain({ now: brainTime, autonomous: !preview })
      vfx = new actor.Effects()
      hitTest = undefined
      pressed = null
      dragging = false
      hovered = null
      petting.reset()
      syncMotion()
    }
    if (loadout?.effects !== next.effects || loadout?.vfxTheme !== next.vfxTheme) vfx.clear()
    loadout = next
    brain.setEffectsEnabled(next.effects !== 'off')
    brain.configure(next)
    brain.setPersonality(next.personality)
  }

  function onPointerMove(e: PointerEvent) {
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
        brain.setDragging(true, (e.screenX - pressed.x) / 24, (e.screenY - pressed.y) / 24)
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
    const hit = hitTest?.(e.offsetX, e.offsetY)
    updateInteractive(!!hit && hit.zone !== 'none')
    lookX = Math.tanh((x - width / 2) / (width * 0.25))
    lookY = Math.tanh((y - height / 2) / (height * 0.25))
    brain.setPointer(lookX, lookY, true)
    if (hit?.zone !== 'head') petting.reset()
    else if (petting.move(e.clientX, e.timeStamp)) brain.pet(0.85, 'forehead', hit.nx)
  }

  function onPointerDown(e: PointerEvent) {
    if (e.button !== 0 || pressed) return
    const hit = hitTest?.(e.offsetX, e.offsetY)
    if (!hit || hit.zone === 'none') return
    moments.reset()
    pressed = { pointer: e.pointerId, x: e.screenX, y: e.screenY, hit }
    syncMotion()
    wakeFrame()
    hovered = null
    petting.reset()
    canvas.setPointerCapture(e.pointerId)
  }

  function release(e?: PointerEvent) {
    if (!pressed || (e && e.pointerId !== pressed.pointer)) return
    const { pointer, hit, x, y } = pressed
    pressed = null
    syncMotion()
    if (canvas.hasPointerCapture(pointer)) canvas.releasePointerCapture(pointer)
    const tapped = !dragging && e?.type === 'pointerup' && Math.hypot(e.screenX - x, e.screenY - y) <= 4
    if (dragging) {
      dragging = false
      brain.setDragging(false)

      draw(clockNow())
    }
    // 先按松手位置更新命中，再处理点击，避免补发的指针移动抹掉刚落键的停笔计时。
    if (e?.type === 'pointerup') onPointerMove(e)
    else onPointerLeave()
    if (tapped) {
      actor.tap(brain, hit)
      wakeFrame()
    }
    canvas.style.cursor = interactive ? (preview ? 'pointer' : 'grab') : 'default'
  }

  function onDoubleClick(e: MouseEvent) {
    if (!preview && hitTest && hitTest(e.offsetX, e.offsetY).zone !== 'none') openSettings()
  }

  function onPointerLeave() {
    hovered = null
    brain.setPointer(0, 0, false)
    petting.reset()
    if (!pressed) updateInteractive(false)
  }

  function onWindowBlur() {
    // 失焦会中断拖拽，但浮窗在后台时仍可响应停在身上的下一次按压。
    release()
    petting.reset()
  }

  function onVisibilityChange() {
    syncMotion()
    if (document.hidden) {
      stopFrame()
      brain.releaseInput()
      onWindowBlur()
      onPointerLeave()
      vfx.clear()
    } else {
      // 原生窗口 show() 返回时 WebKit 可能仍处于隐藏状态。等到页面可见再恢复监听。
      if (!hidden) stopInput?.pause(false)
      brain.drainVfx()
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
    onPointerLeave()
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
    brain.dispose()
    vfx.clear()
    canvas.width = 0
    canvas.height = 0
    canvas.remove()
  }

  syncMotion()
  function syncProfile() {
    profile = getPerformanceProfile()
  }
  function refresh() {
    syncProfile()
    syncTheme()
    const next = readLoadout()
    if (checking) {
      next.desk = 'computer'
      next.effects = 'full'
      next.autonomous = true
      next.activityLevel = 'natural'
      if (next.controls) Object.assign(next.controls, { keyboard: true, burst: true, moments: true, typing: true })
    }
    if (trialActive && !isComputer(next.desk)) next.desk = 'computer'
    // 电脑桌镜像只交换左右爪与设备，保留键帽文字和键位顺序。
    const flip = display().flip
    const computer = isComputer(next.desk)
    canvas.style.transform = flip && !computer ? 'scaleX(-1)' : ''
    if (flip && computer && next.controls) next.controls.right = !next.controls.right
    if (
      next.activityLevel !== loadout?.activityLevel ||
      next.autonomous !== loadout?.autonomous ||
      next.controls?.typing !== loadout?.controls?.typing ||
      next.controls?.moments !== loadout?.controls?.moments ||
      next.controls?.burst !== loadout?.controls?.burst ||
      next.controls?.keyboard !== loadout?.controls?.keyboard ||
      next.effects === 'off'
    ) director.reset()
    applyLoadout(next)
    draw(clockNow())
  }
  // --motion-check 使用初始隐藏的窗口。不要挂接显示、权限、全局输入或聚焦逻辑。
  if (checking) {
    try {
      refresh()
      resize()
      const { motionCheck } = await import('./motionCheck')
      await motionCheck(canvas, dispatchInput, idle => {
        testClock += 300000
        testIdle = idle
        director.reset()
      }, ms => {
        checkTime = ms
        draw(ms)
      })
    } finally {
      await invoke('quit')
    }
    return
  }
  const bubble = preview ? undefined : quickActions(refresh)
  const stopInput = preview ? undefined : monitor(dispatchInput)
  const stopDisplay = preview
    ? undefined
    : mountDisplay(
        canvas,
        (paused) => {
          hidden = paused
          stopInput?.pause(paused || document.hidden)
          if (paused) {
            director.reset()
            restUntil = 0
            stopFrame()
            brain.releaseInput()
            vfx.clear()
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
  const stopWatching = watchPreferences(refresh, syncProfile)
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
  if (preview) {
    // 新设置窗由 Rust 隐藏创建，首屏就绪后才显示。热更新只重绘，不能把后台窗口提到前台。
    // 主动再次打开已存在的窗口由原生 settings 命令负责。
    const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
    if (navigation?.type !== 'reload' && !sessionStorage.getItem('tapling.panelShown')) {
      sessionStorage.setItem('tapling.panelShown', '1')
      void invoke('focus_window').catch(() => sessionStorage.removeItem('tapling.panelShown'))
    }
  }
  queueFrame()
}

mount()
