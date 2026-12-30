use tauri::WebviewWindow;

// 只允许设置页管理当前应用，前端不能提供待执行的路径或参数。
#[tauri::command]
pub async fn startup(window: WebviewWindow, enabled: Option<bool>) -> Result<&'static str, String> {
    if window.label() != "settings" {
        return Err("settings only".into());
    }
    if cfg!(debug_assertions) {
        return Ok("development");
    }
    platform::configure(enabled)
}

#[cfg(target_os = "macos")]
mod platform {
    use objc2_service_management::{SMAppService, SMAppServiceStatus as Status};

    pub fn configure(enabled: Option<bool>) -> Result<&'static str, String> {
        // SAFETY: macOS 最低版本为 15。只操作当前签名应用，实例不跨线程。
        unsafe {
            let service = SMAppService::mainAppService();
            let before = service.status();
            // 首次安装时主应用可能没有登录项记录。允许用户主动注册，
            // 但注册后仍找不到记录时必须报告失败。
            let inactive = |s| s == Status::NotRegistered || s == Status::NotFound;
            let result = match enabled {
                Some(true) if inactive(before) => service.registerAndReturnError(),
                Some(false) if before == Status::Enabled || before == Status::RequiresApproval => {
                    service.unregisterAndReturnError()
                }
                _ => Ok(()),
            };
            let after = if enabled.is_none() {
                before
            } else {
                service.status()
            };
            match after {
                Status::RequiresApproval => Ok("approval"),
                Status::Enabled if enabled != Some(false) => Ok("enabled"),
                s if inactive(s) && enabled != Some(true) && result.is_ok() => Ok("disabled"),
                _ => {
                    let reason = result.err().map(|e| e.to_string()).unwrap_or_default();
                    let error = format!("SMAppService {} -> {}: {reason}", before.0, after.0);
                    eprintln!("{error}");
                    Err(error)
                }
            }
        }
    }
}

#[cfg(windows)]
mod platform {
    use std::io::{self, ErrorKind};
    use winreg::{enums::HKEY_CURRENT_USER, RegKey};

    const RUN: &str = r"Software\Microsoft\Windows\CurrentVersion\Run";
    const NAME: &str = "Tapling";

    fn read(user: &RegKey) -> io::Result<Option<String>> {
        match user.open_subkey(RUN).and_then(|key| key.get_value(NAME)) {
            Ok(value) => Ok(Some(value)),
            Err(e) if e.kind() == ErrorKind::NotFound => Ok(None),
            Err(e) => Err(e),
        }
    }

    fn update(enabled: Option<bool>) -> io::Result<bool> {
        let user = RegKey::predef(HKEY_CURRENT_USER);
        let exe = std::env::current_exe()?;
        let path = exe
            .to_str()
            .ok_or_else(|| io::Error::other("invalid app path"))?;
        let command = format!("\"{path}\"");
        match enabled {
            Some(true) => {
                if command.encode_utf16().count() > 260 {
                    return Err(io::Error::other("startup path too long"));
                }
                user.create_subkey(RUN)?.0.set_value(NAME, &command)?;
            }
            Some(false) if read(&user)?.is_some() => {
                user.create_subkey(RUN)?.0.delete_value(NAME)?
            }
            _ => {}
        }
        Ok(read(&user)?.as_ref() == Some(&command))
    }

    pub fn configure(enabled: Option<bool>) -> Result<&'static str, String> {
        update(enabled)
            .map(|registered| if registered { "enabled" } else { "disabled" })
            .map_err(|e| e.to_string())
    }
}

#[tauri::command]
pub fn open_system_settings(window: WebviewWindow, page: &str) -> Result<(), String> {
    if window.label() != "settings" {
        return Err("settings only".into());
    }
    match page {
        #[cfg(target_os = "macos")]
        "login" => {
            // SAFETY: 在主线程响应用户点击，打开固定的登录项页面。
            unsafe { objc2_service_management::SMAppService::openSystemSettingsLoginItems() };
            Ok(())
        }
        #[cfg(target_os = "macos")]
        "input" => std::process::Command::new("/usr/bin/open")
            .arg("x-apple.systempreferences:com.apple.preference.security?Privacy_ListenEvent")
            .status()
            .map_err(|e| e.to_string())?
            .success()
            .then_some(())
            .ok_or_else(|| "settings unavailable".into()),
        #[cfg(windows)]
        "login" => std::process::Command::new("explorer.exe")
            .arg("ms-settings:startupapps")
            .spawn()
            .map(|_| ())
            .map_err(|e| e.to_string()),
        _ => Err("unknown page".into()),
    }
}
