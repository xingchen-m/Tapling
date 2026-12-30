#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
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
    window.show()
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
        .title("Pet")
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
        .with_file_name(format!("pet-input{}", std::env::consts::EXE_SUFFIX));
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

#[tauri::command]
async fn monitor(
    app: tauri::AppHandle,
    state: tauri::State<'_, Monitor>,
    enabled: bool,
    request: bool,
    events: Channel<Value>,
) -> Result<(), String> {
    let mut current = state.0.lock().map_err(|e| e.to_string())?;
    if let Some(mut old) = current.take() {
        let _ = old.kill();
        let _ = old.wait();
    }
    if !enabled {
        return Ok(());
    }
    if cfg!(target_os = "macos") && request {
        helper()
            .and_then(|mut c| c.arg("--request").output())
            .map_err(|e| e.to_string())?;
    }
    // 仅接收本机辅助程序产生的分区与按钮事件。宿主退出时关闭管道，监听随之终止。
    let mut child = helper()
        .and_then(|mut c| c.stdin(Stdio::piped()).stdout(Stdio::piped()).spawn())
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
        if let Ok(mut current) = monitor.0.lock() {
            if current.as_ref().map(Child::id) == Some(id) {
                if let Some(mut child) = current.take() {
                    let _ = child.kill();
                    let _ = child.wait();
                }
            }
        }
        let _ = events.send(serde_json::json!({"permission":"denied"}));
    });
    Ok(())
}
fn main() {
    tauri::Builder::default()
        .manage(Monitor::default())
        .invoke_handler(tauri::generate_handler![
            position,
            drag,
            monitor,
            quit,
            settings,
            focus_window,
            close_settings
        ])
        .setup(|app| {
            #[cfg(target_os = "macos")]
            app.set_activation_policy(tauri::ActivationPolicy::Accessory);
            position(app.handle().clone())?;
            let tray = TrayIconBuilder::new().tooltip("Pet");
            #[cfg(target_os = "macos")]
            let tray = tray.icon_templated(tauri::include_image!("icons/menu.png"));
            #[cfg(not(target_os = "macos"))]
            let tray = tray.icon(app.default_window_icon().unwrap().clone());
            tray.on_tray_icon_event(move |tray, event| {
                if let tauri::tray::TrayIconEvent::Click {
                    button_state: tauri::tray::MouseButtonState::Up,
                    ..
                } = event
                {
                    let app = tray.app_handle().clone();
                    tauri::async_runtime::spawn(async move {
                        if let Err(error) = settings(app).await {
                            eprintln!("Unable to open settings: {error}");
                        }
                    });
                }
            })
            .build(app)?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("Failed to start Pet");
}
