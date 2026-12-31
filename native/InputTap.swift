import AppKit
import Carbon
import CoreGraphics
import Foundation

// 管道没有终端的行缓冲保证，直接写入，避免低频事件滞留在 stdout。
func emit(_ line: String) {
    do {
        try FileHandle.standardOutput.write(contentsOf: Data((line + "\n").utf8))
    } catch {
        exit(0)
    }
}

// 只按物理位置分区，不查询键盘布局。未识别的键直接忽略。
func zone(_ code: CGKeyCode) -> String? {
    switch Int(code) {
    case kVK_Space: "space"
    case kVK_Return, kVK_ANSI_KeypadEnter: "enter"
    case kVK_Delete, kVK_ForwardDelete: "backspace"
    case kVK_ANSI_A, kVK_ANSI_S, kVK_ANSI_D, kVK_ANSI_F, kVK_ANSI_G: "leftMid"
    case kVK_ANSI_Z, kVK_ANSI_X, kVK_ANSI_C, kVK_ANSI_V, kVK_ANSI_B: "leftBot"
    case kVK_ANSI_H, kVK_ANSI_J, kVK_ANSI_K, kVK_ANSI_L, kVK_ANSI_Semicolon, kVK_ANSI_Quote: "rightMid"
    case kVK_ANSI_N, kVK_ANSI_M, kVK_ANSI_Comma, kVK_ANSI_Period, kVK_ANSI_Slash,
         kVK_LeftArrow, kVK_RightArrow, kVK_UpArrow, kVK_DownArrow: "rightBot"
    case kVK_ANSI_Q, kVK_ANSI_W, kVK_ANSI_E, kVK_ANSI_R, kVK_ANSI_T,
         kVK_ANSI_1, kVK_ANSI_2, kVK_ANSI_3, kVK_ANSI_4, kVK_ANSI_5,
         kVK_ANSI_Grave, kVK_Tab, kVK_Escape: "leftTop"
    case kVK_ANSI_Y, kVK_ANSI_U, kVK_ANSI_I, kVK_ANSI_O, kVK_ANSI_P,
         kVK_ANSI_6, kVK_ANSI_7, kVK_ANSI_8, kVK_ANSI_9, kVK_ANSI_0,
         kVK_ANSI_Minus, kVK_ANSI_Equal, kVK_ANSI_LeftBracket, kVK_ANSI_RightBracket,
         kVK_ANSI_Backslash: "rightTop"
    default: nil
    }
}

final class Monitor {
    var tap: CFMachPort?
    // 只有用户选择游戏模式时，才额外传递下列操作键。
    private let game: [CGKeyCode: String] = CommandLine.arguments.contains("--game") ? [
        CGKeyCode(kVK_ANSI_W): "KeyW", CGKeyCode(kVK_ANSI_A): "KeyA",
        CGKeyCode(kVK_ANSI_S): "KeyS", CGKeyCode(kVK_ANSI_D): "KeyD",
        CGKeyCode(kVK_LeftArrow): "ArrowLeft", CGKeyCode(kVK_RightArrow): "ArrowRight",
        CGKeyCode(kVK_UpArrow): "ArrowUp", CGKeyCode(kVK_DownArrow): "ArrowDown",
        CGKeyCode(kVK_Space): "Space", CGKeyCode(kVK_Escape): "Escape",
    ] : [:]
    private var copiedAt: CGEventTimestamp = 0
    private var pairedAt: CGEventTimestamp = 0
    private func copier(_ code: CGKeyCode, _ event: CGEvent) -> Bool {
        guard event.flags.contains(.maskCommand) else { return false }
        let now = event.timestamp
        if Int(code) == kVK_ANSI_C { copiedAt = now }
        guard Int(code) == kVK_ANSI_V, copiedAt > 0, now &- copiedAt < 4_000_000_000 else { return false }
        copiedAt = 0
        let play = pairedAt > 0 && now &- pairedAt < 4_000_000_000
        pairedAt = play ? 0 : now
        return play
    }
    // 助手由桌宠直接启动。只配对已向外发送的按下和松开，跨窗口抬键仍能释放。
    private let host = getppid()
    private var held = Set<CGKeyCode>()
    private func targetsHost(_ event: CGEvent) -> Bool {
        let pid = event.getIntegerValueField(.eventTargetUnixProcessID)
        if pid > 0 { return pid == Int64(host) }
        return NSWorkspace.shared.frontmostApplication?.processIdentifier == host
    }

    private var lastMove: CGEventTimestamp = 0
    private var dx: Int64 = 0
    private var dy: Int64 = 0

    func receive(_ type: CGEventType, _ event: CGEvent) {
        switch type {
        case .tapDisabledByTimeout, .tapDisabledByUserInput:
            if let tap { CGEvent.tapEnable(tap: tap, enable: true) }
        case .keyDown, .keyUp, .flagsChanged:
            // 安全输入期间连修饰键状态和按键时序也不能传出。
            guard !IsSecureEventInputEnabled() else { return }
            let combo = !event.flags.intersection([.maskCommand, .maskControl, .maskAlternate]).isEmpty
            if type == .flagsChanged {
                let active = combo || event.flags.contains(.maskShift)
                if active && targetsHost(event) { return }
                emit(#"{"type":"mod","active":\#(active)}"#)
                return
            }
            let code = CGKeyCode(truncatingIfNeeded: event.getIntegerValueField(.keyboardEventKeycode))
            guard let key = zone(code) else { return }
            let label = game[code].map { #","gameKey":"\#($0)""# } ?? ""
            if type == .keyUp {
                guard held.remove(code) != nil else { return }
                emit(#"{"type":"keyUp","zone":"\#(key)"\#(label)}"#)
            } else {
                let repeating = event.getIntegerValueField(.keyboardEventAutorepeat) != 0
                guard !targetsHost(event), !repeating || held.contains(code) else { return }
                held.insert(code)
                let cue = !repeating && copier(code, event) ? #","copier":true"# : ""
                emit(#"{"type":"keyDown","zone":"\#(key)","repeat":\#(repeating),"combo":\#(combo)\#(cue)\#(label)}"#)
            }
        case .mouseMoved, .leftMouseDragged, .rightMouseDragged, .otherMouseDragged:
            dx += event.getIntegerValueField(.mouseEventDeltaX)
            dy += event.getIntegerValueField(.mouseEventDeltaY)
            guard event.timestamp >= lastMove + 16_000_000 else { return }
            lastMove = event.timestamp
            emit(#"{"type":"mouseMove","nx":\#(tanh(Double(dx) / 22)),"ny":\#(tanh(Double(dy) / 22))}"#)
            dx = 0
            dy = 0
        case .leftMouseDown, .leftMouseUp, .rightMouseDown, .rightMouseUp, .otherMouseDown, .otherMouseUp:
            let down = type == .leftMouseDown || type == .rightMouseDown || type == .otherMouseDown
            let button = switch type {
            case .leftMouseDown, .leftMouseUp: "left"
            case .rightMouseDown, .rightMouseUp: "right"
            default: "middle"
            }
            emit(#"{"type":"\#(down ? "mouseDown" : "mouseUp")","button":"\#(button)"}"#)
        case .scrollWheel:
            emit(#"{"type":"wheel","dy":\#(event.getIntegerValueField(.scrollWheelEventDeltaAxis1))}"#)
        default: break
        }
    }
}

let option = CommandLine.arguments.dropFirst().first { !["--game", "--movement", "--no-keys", "--no-mouse", "--no-scroll"].contains($0) }
if option == "--check" {
    let granted = CGPreflightListenEventAccess()
    emit(#"{"permission":"\#(granted ? "granted" : "denied")"}"#)
    exit(0)
}

// 父进程异常退出不会发送信号，管道 EOF 仍能结束监听。
Thread.detachNewThread {
    while !FileHandle.standardInput.availableData.isEmpty {}
    exit(0)
}
signal(SIGTERM) { _ in _exit(0) }
signal(SIGINT) { _ in _exit(0) }

guard option == nil || option == "--listen-request" else { exit(2) }
guard CGPreflightListenEventAccess() || (option == "--listen-request" && CGRequestListenEventAccess()) else {
    emit(#"{"permission":"denied"}"#)
    exit(0)
}

var types: [CGEventType] = []
if !CommandLine.arguments.contains("--no-keys") {
    types += [.keyDown, .keyUp, .flagsChanged]
}
if !CommandLine.arguments.contains("--no-mouse") {
    types += [.leftMouseDown, .leftMouseUp, .rightMouseDown, .rightMouseUp, .otherMouseDown, .otherMouseUp]
    if !CommandLine.arguments.contains("--no-scroll") { types.append(.scrollWheel) }
    if CommandLine.arguments.contains("--movement") {
        types += [.mouseMoved, .leftMouseDragged, .rightMouseDragged, .otherMouseDragged]
    }
}
let monitor = Monitor()
guard let tap = CGEvent.tapCreate(
    tap: .cgSessionEventTap, place: .headInsertEventTap, options: .listenOnly,
    eventsOfInterest: types.reduce(CGEventMask(0)) { $0 | (1 << $1.rawValue) },
    callback: { _, type, event, context in
        if let context { Unmanaged<Monitor>.fromOpaque(context).takeUnretainedValue().receive(type, event) }
        return Unmanaged.passUnretained(event)
    },
    userInfo: Unmanaged.passUnretained(monitor).toOpaque()
), let source = CFMachPortCreateRunLoopSource(nil, tap, 0) else { exit(1) }
monitor.tap = tap
CFRunLoopAddSource(CFRunLoopGetCurrent(), source, .commonModes)
CGEvent.tapEnable(tap: tap, enable: true)
// 只有监听已启用才通知设置面板保存开关状态。
guard CGEvent.tapIsEnabled(tap: tap) else { exit(1) }
emit(#"{"permission":"granted"}"#)
withExtendedLifetime(monitor) { CFRunLoopRun() }
