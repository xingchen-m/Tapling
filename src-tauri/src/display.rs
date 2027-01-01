#[cfg(windows)]
#[path = "foreground.rs"]
pub mod foreground;
use std::sync::{
    atomic::{AtomicBool, Ordering},
    Mutex,
};
use tauri::{
    ipc::Channel,
    menu::{Menu, MenuItem, PredefinedMenuItem},
    AppHandle, LogicalSize, Manager, PhysicalPosition, WebviewWindow,
};

// 桌宠的透明区域也会截获点击。设置窗口在前台时，让系统按普通窗口顺序处理重叠。
pub struct PetTop(AtomicBool);

impl Default for PetTop {
    fn default() -> Self {
        Self(AtomicBool::new(true))
    }
}

impl PetTop {
    fn effective(&self, editing: bool) -> bool {
        self.0.load(Ordering::Relaxed) && !editing
    }
}

#[cfg(not(windows))]
pub fn settings_focus(app: &AppHandle, focused: bool) {
    if let Some(pet) = app.get_webview_window("main") {
        let _ = pet.set_always_on_top(app.state::<PetTop>().effective(focused));
    }
}

#[derive(Default)]
pub struct Desktop(pub Mutex<Option<Channel<String>>>);

pub fn send(app: &AppHandle, action: &str) {
    if let Ok(events) = app.state::<Desktop>().0.lock() {
        if let Some(channel) = events.as_ref() {
            let _ = channel.send(action.to_string());
        }
    }
}

#[tauri::command]
pub fn connect_display(
    window: WebviewWindow,
    events: Channel<String>,
    state: tauri::State<Desktop>,
) {
    if window.label() == "main" {
        if let Ok(mut target) = state.0.lock() {
            *target = Some(events);
        }
    }
}

#[tauri::command]
pub async fn configure_display(
    window: WebviewWindow,
    mode: Option<String>,
    top: Option<bool>,
    exceptions: Option<Vec<String>>,
    size: Option<u32>,
) -> tauri::Result<()> {
    if window.label() != "main" {
        return Ok(());
    }
    if let Some(size) = size {
        let ratio = f64::from(size.clamp(50, 200)) / 100.;
        window.set_size(LogicalSize::new(260. * ratio, 220. * ratio))?;
    }
    #[cfg(windows)]
    if let Some(names) = exceptions {
        *window.state::<foreground::Rules>().0.lock().unwrap() = names;
    }
    #[cfg(not(windows))]
    let _ = exceptions;
    if let Some(top) = top {
        let preference = window.state::<PetTop>();
        preference.0.store(top, Ordering::Relaxed);
        #[cfg(not(windows))]
        let editing = window
            .get_webview_window("settings")
            .is_some_and(|panel| panel.is_focused().unwrap_or(false));
        #[cfg(not(windows))]
        window.set_always_on_top(preference.effective(editing))?;
    }
    if let Some(mode) = mode {
        window.set_ignore_cursor_events(mode == "work")?;
        if mode == "hidden" {
            window.hide()?;
        } else if !window.is_visible()? {
            window.show()?;
        }
    }
    Ok(())
}

fn trailing_edge(start: i32, span: u32, length: u32, gap: i32) -> i32 {
    start.saturating_add((span.saturating_sub(length) as i32 - gap).max(0))
}

pub fn bottom_right(window: &WebviewWindow, snap: bool) -> tauri::Result<[i32; 2]> {
    let Some(screen) = window.primary_monitor()? else {
        let current = window.outer_position()?;
        return Ok([current.x, current.y]);
    };
    let area = screen.work_area();
    let size = window.outer_size()?;
    let gap = if snap {
        0
    } else {
        (12. * screen.scale_factor()) as i32
    };
    let x = trailing_edge(area.position.x, area.size.width, size.width, gap);
    let y = trailing_edge(area.position.y, area.size.height, size.height, gap);
    window.set_position(PhysicalPosition::new(x, y))?;
    Ok([x, y])
}

// 保存物理位置。拖动结束、显示器变更或恢复时重新约束到所在屏幕的可用区。
#[tauri::command]
pub async fn settle(
    window: WebviewWindow,
    xy: Option<[i32; 2]>,
    snap: bool,
    reset: bool,
) -> tauri::Result<[i32; 2]> {
    if reset {
        return bottom_right(&window, snap);
    }
    let current = window.outer_position()?;
    let size = window.outer_size()?;
    let [x, y] = xy.unwrap_or([current.x, current.y]);
    let monitor = window.monitor_from_point(
        f64::from(x) + f64::from(size.width) / 2.,
        f64::from(y) + f64::from(size.height) / 2.,
    )?;
    let Some(screen) = monitor
        .or(window.current_monitor()?)
        .or(window.primary_monitor()?)
    else {
        return Ok([current.x, current.y]);
    };
    let area = screen.work_area();
    let anchor = |p: i32, start: i32, span: u32, length: u32| {
        let end = start.saturating_add(span.saturating_sub(length) as i32);
        let value = p.clamp(start, end);
        let threshold = (18. * screen.scale_factor()) as i32;
        if snap && value - start <= threshold {
            start
        } else if snap && end - value <= threshold {
            end
        } else {
            value
        }
    };
    let target = PhysicalPosition::new(
        anchor(x, area.position.x, area.size.width, size.width),
        anchor(y, area.position.y, area.size.height, size.height),
    );
    if target != current {
        window.set_position(target)?;
    }
    Ok([target.x, target.y])
}

// 工作模式只返回离窗口边缘的距离，无需开启全局输入监听。
#[tauri::command]
pub async fn cursor_distance(window: WebviewWindow) -> tauri::Result<f64> {
    let cursor = window.cursor_position()?;
    let point = window.outer_position()?;
    let size = window.outer_size()?;
    let dx = cursor.x - f64::from(point.x);
    let dy = cursor.y - f64::from(point.y);
    Ok(
        (dx - dx.clamp(0., f64::from(size.width))).hypot(dy - dy.clamp(0., f64::from(size.height)))
            / window.scale_factor()?,
    )
}

pub fn menu(app: &AppHandle) -> tauri::Result<Menu<tauri::Wry>> {
    let menu = Menu::new(app)?;
    for (id, label) in [
        ("settings", "打开设置"),
        ("interactive", "显示并互动"),
        ("work", "工作模式 · 鼠标穿透"),
        ("pause", "勿扰 / 恢复"),
        ("favorite", "下一套收藏"),
        ("random", "随机换装"),
        ("reset", "回到右下角"),
        ("quit", "退出 Tapling"),
    ] {
        if id == "favorite" {
            let modes = tauri::menu::Submenu::new(app, "键帽显示模式", true)?;
            for (key, name) in [
                ("dots", "隐私模式"),
                ("game", "游戏模式"),
                ("letters", "打字模式"),
            ] {
                if key != "letters" || cfg!(windows) {
                    modes.append(&MenuItem::with_id(app, key, name, true, None::<&str>)?)?;
                }
            }
            menu.append(&modes)?;
        }
        if matches!(id, "interactive" | "favorite" | "quit") {
            menu.append(&PredefinedMenuItem::separator(app)?)?;
        }
        menu.append(&MenuItem::with_id(app, id, label, true, None::<&str>)?)?;
    }
    Ok(menu)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reset_uses_physical_size_and_monitor_origin() {
        for scale in [1, 2] {
            for width in [130, 260, 520] {
                let x = trailing_edge(-1920, 1920, width * scale, 12 * scale as i32);
                assert_eq!(x, -(((width + 12) * scale) as i32));
                assert_eq!(
                    trailing_edge(40, 1920, width * scale, 0),
                    1960 - (width * scale) as i32
                );
            }
        }
        assert_eq!(trailing_edge(40, 100, 200, 12), 40);
    }

    #[test]
    fn settings_temporarily_override_topmost_and_preserve_changes() {
        let top = PetTop::default();
        assert!(top.effective(false));
        assert!(!top.effective(true));
        assert!(top.effective(false));
        top.0.store(false, Ordering::Relaxed);
        assert!(!top.effective(true));
        assert!(!top.effective(false));
        top.0.store(true, Ordering::Relaxed);
        assert!(!top.effective(true));
        assert!(top.effective(false));
    }
}
