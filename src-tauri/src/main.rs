#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
mod display;
mod startup;
use serde_json::Value;
use std::{
    io::{BufRead, BufReader},
    process::{Child, Command, Stdio},
    sync::Mutex,
};
use tauri::{
    ipc::Channel, tray::TrayIconBuilder, Manager, PhysicalPosition, WebviewUrl, WebviewWindow,
    WebviewWindowBuilder,
};

#[derive(Default)]
struct Monitor(Mutex<Option<Child>>);

#[tauri::command]
fn position(app: tauri::AppHandle) -> tauri::Result<()> {
    let Some(window) = app.get_webview_window("main") else {
        return Ok(());
    };
    if let Some(screen) = window.primary_monitor()? {
        let area = screen.work_area();
        let size = window.outer_size()?;
        let gap = (12. * screen.scale_factor()) as i32;
        window.set_position(PhysicalPosition::new(
            area.position.x + (area.size.width.saturating_sub(size.width) as i32 - gap).max(0),
            area.position.y + (area.size.height.saturating_sub(size.height) as i32 - gap).max(0),
        ))?;
    }
    // 首次定位时通道尚未连接，显示状态由前端读取保存的模式后统一应用。
    display::send(&app, "interactive");
    Ok(())
}
#[tauri::command]
fn drag(window: WebviewWindow) -> tauri::Result<()> {
    window.start_dragging()
}
#[tauri::command]
fn quit(app: tauri::AppHandle) {
    app.exit(0)
}

// 设置窗口按需创建，关闭后释放 WebView。Windows 上避免在同步 IPC 内创建第二个窗口。
#[tauri::command]
async fn settings(app: tauri::AppHandle) -> tauri::Result<()> {
    if let Some(panel) = app.get_webview_window("settings") {
        panel.unminimize()?;
        panel.show()?;
        return panel.set_focus();
    }
    let builder = WebviewWindowBuilder::new(&app, "settings", WebviewUrl::default())
        .title(&app.package_info().name)
        .inner_size(920., 600.)
        .center()
        .accept_first_mouse(true)
        .resizable(false)
        .maximizable(false)
        .visible(false);
    #[cfg(target_os = "macos")]
    let builder = builder
        .title_bar_style(tauri::TitleBarStyle::Overlay)
        .hidden_title(true)
        .traffic_light_position(tauri::LogicalPosition::new(17., 20.));
    builder.build()?;
    Ok(())
}

#[tauri::command]
fn focus_window(window: WebviewWindow) -> tauri::Result<()> {
    // 右击不会自动激活 macOS 后台窗口，取得焦点后才能用失焦事件收起气泡。
    if window.label() == "settings" {
        window.show()?;
    }
    window.set_focus()
}

#[tauri::command]
fn close_settings(window: WebviewWindow) -> tauri::Result<()> {
    if window.label() == "settings" {
        window.close()?;
    }
    Ok(())
}

fn helper() -> std::io::Result<Command> {
    let path = std::env::current_exe()?
        .with_file_name(format!("tapling-input{}", std::env::consts::EXE_SUFFIX));
    let command = Command::new(path);
    #[cfg(windows)]
    let mut command = command;
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        command
            .creation_flags(0x08000000)
            .arg(std::process::id().to_string());
    }
    Ok(command)
}

// 仅在用户从系统设置返回时检查，不触发授权窗口，也不创建事件监听。
#[tauri::command]
async fn input_access(window: WebviewWindow) -> Result<bool, String> {
    if window.label() != "settings" {
        return Err("settings only".into());
    }
    if !cfg!(target_os = "macos") {
        return Ok(true);
    }
    let output = helper()
        .and_then(|mut cmd| cmd.arg("--check").output())
        .map_err(|e| e.to_string())?;
    match serde_json::from_slice::<Value>(&output.stdout)
        .ok()
        .as_ref()
        .and_then(|v| v["permission"].as_str())
    {
        Some("granted") if output.status.success() => Ok(true),
        Some("denied") if output.status.success() => Ok(false),
        _ => Err("input helper unavailable".into()),
    }
}

#[tauri::command]
async fn monitor(
    window: WebviewWindow,
    app: tauri::AppHandle,
    state: tauri::State<'_, Monitor>,
    enabled: bool,
    request: bool,
    game: bool,
    letters: bool,
    keyboard: bool,
    mouse: bool,
    scroll: bool,
    movement: bool,
    events: Channel<Value>,
) -> Result<(), String> {
    if window.label() != "main" {
        return Err("main only".into());
    }
    let mut current = state.0.lock().map_err(|e| e.to_string())?;
    if let Some(mut old) = current.take() {
        let _ = old.kill();
        let _ = old.wait();
    }
    if !enabled {
        return Ok(());
    }
    // 授权和监听共用一个可取消的进程。等待用户操作时不持有锁。
    let mut command = helper().map_err(|e| e.to_string())?;
    if cfg!(target_os = "macos") && request {
        command.arg("--listen-request");
    }
    if !keyboard {
        command.arg("--no-keys");
    }
    if !mouse {
        command.arg("--no-mouse");
    }
    if !scroll {
        command.arg("--no-scroll");
    }
    if game {
        command.arg("--game");
        if cfg!(windows) && keyboard && letters {
            command.arg("--letters");
        }
    }
    if movement {
        command.arg("--movement");
    }
    let mut child = command
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .spawn()
        .map_err(|e| e.to_string())?;
    let stdout = child.stdout.take().unwrap();
    let id = child.id();
    *current = Some(child);
    std::thread::spawn(move || {
        for line in BufReader::new(stdout).lines().map_while(Result::ok) {
            if let Ok(value) = serde_json::from_str(&line) {
                if events.send(value).is_err() {
                    break;
                }
            }
        }
        // 辅助程序可能因权限不足提前退出。仅回收本次启动的进程，避免关闭刚重启的监听。
        let monitor = app.state::<Monitor>();
        let Ok(mut current) = monitor.0.lock() else {
            return;
        };
        if current.as_ref().map(Child::id) != Some(id) {
            return;
        }
        if let Some(mut child) = current.take() {
            let _ = child.kill();
            let _ = child.wait();
        }
        drop(current);
        let _ = events.send(serde_json::json!({"permission":"stopped"}));
    });
    Ok(())
}
fn open_panel(app: tauri::AppHandle) {
    tauri::async_runtime::spawn(async move {
        if let Err(error) = settings(app).await {
            eprintln!("Unable to open settings: {error}");
        }
    });
}
#[tauri::command]
async fn set_hide_key(app: tauri::AppHandle, key: String) -> Result<(), String> {
    use tauri_plugin_global_shortcut::{GlobalShortcutExt, ShortcutState};
    let shortcuts = app.global_shortcut();
    if !matches!(
        key.as_str(),
        "" | "Ctrl+Alt+H" | "Ctrl+Alt+J" | "Ctrl+Alt+P"
    ) {
        return Err("Unsupported shortcut".into());
    }
    shortcuts.unregister_all().map_err(|e| e.to_string())?;
    if !key.is_empty() {
        shortcuts
            .on_shortcut(key.as_str(), |app, _, event| {
                if event.state == ShortcutState::Pressed {
                    display::send(app, "pause");
                }
            })
            .map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
fn motion_check() -> bool {
    std::env::args_os().any(|arg| arg == "--motion-check")
}

#[tauri::command]
fn save_motion_check(
    app: tauri::AppHandle,
    request: tauri::ipc::Request<'_>,
) -> Result<(), String> {
    if !motion_check() {
        return Err("Motion check is not running".into());
    }
    let tauri::ipc::InvokeBody::Raw(bytes) = request.body() else {
        return Err("Expected PNG".into());
    };
    if !bytes.starts_with(b"\x89PNG\r\n\x1a\n") || bytes.len() > 5_000_000 {
        return Err("Invalid frame sheet".into());
    }
    let dir = app.path().app_cache_dir().map_err(|e| e.to_string())?;
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    std::fs::write(dir.join("motion-check.png"), bytes).map_err(|e| e.to_string())
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .manage(Monitor::default())
        .manage(display::Desktop::default())
        .manage(display::PetTop::default())
        .on_window_event(|window, event| {
            if window.label() == "settings" {
                match event {
                    tauri::WindowEvent::Focused(focused) => {
                        display::settings_focus(window.app_handle(), *focused)
                    }
                    tauri::WindowEvent::Destroyed => {
                        display::settings_focus(window.app_handle(), false)
                    }
                    _ => {}
                }
            }
            if window.label() == "main"
                && matches!(
                    event,
                    tauri::WindowEvent::Moved(_) | tauri::WindowEvent::ScaleFactorChanged { .. }
                )
            {
                display::send(window.app_handle(), "moved");
            }
        })
        .invoke_handler(tauri::generate_handler![
            position,
            set_hide_key,
            motion_check,
            save_motion_check,
            display::connect_display,
            display::configure_display,
            display::settle,
            display::cursor_distance,
            drag,
            monitor,
            input_access,
            startup::startup,
            startup::open_system_settings,
            quit,
            settings,
            focus_window,
            close_settings
        ])
        .setup(|app| {
            #[cfg(target_os = "macos")]
            app.set_activation_policy(tauri::ActivationPolicy::Accessory);
            position(app.handle().clone())?;
            let tray = TrayIconBuilder::new().tooltip(&app.package_info().name);
            #[cfg(target_os = "macos")]
            let tray = tray.icon_templated(tauri::include_image!("icons/menu.png"));
            #[cfg(not(target_os = "macos"))]
            let tray = tray.icon(app.default_window_icon().unwrap().clone());
            let menu = display::menu(app.handle())?;
            tray.menu(&menu)
                .show_menu_on_left_click(false)
                .on_menu_event(|app, event| match event.id.as_ref() {
                    "settings" => open_panel(app.clone()),
                    "quit" => app.exit(0),
                    "reset" => {
                        let _ = position(app.clone());
                    }
                    action => display::send(app, action),
                })
                .on_tray_icon_event(|tray, event| {
                    if let tauri::tray::TrayIconEvent::Click {
                        button: tauri::tray::MouseButton::Left,
                        button_state: tauri::tray::MouseButtonState::Up,
                        ..
                    } = event
                    {
                        open_panel(tray.app_handle().clone());
                    }
                })
                .build(app)?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("Failed to start Tapling");
}
