use std::{sync::Mutex, time::Duration};
use tauri::{Manager, WebviewWindow};
use windows_sys::Win32::{
    Foundation::CloseHandle,
    System::Threading::{
        OpenProcess, QueryFullProcessImageNameW, PROCESS_QUERY_LIMITED_INFORMATION,
    },
    UI::WindowsAndMessaging::*,
};

#[derive(Default)]
pub struct Rules(pub Mutex<Vec<String>>);

fn executable(pid: u32) -> Option<String> {
    let mut path = vec![0u16; 32768];
    let mut len = path.len() as u32;
    unsafe {
        let process = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, 0, pid);
        if process.is_null() {
            return None;
        }
        let ok = QueryFullProcessImageNameW(process, 0, path.as_mut_ptr(), &mut len);
        CloseHandle(process);
        if ok == 0 {
            return None;
        }
    }
    let path = String::from_utf16_lossy(&path[..len as usize]);
    Some(path.rsplit('\\').next()?.to_lowercase())
}

fn exempt(names: &[String], name: Option<&str>) -> bool {
    name.is_some_and(|exe| names.iter().any(|item| item.to_lowercase() == exe))
}

// Only inspect the foreground process when rules exist. Never activate the pet.
pub fn watch(window: WebviewWindow) {
    std::thread::spawn(move || {
        let Ok(handle) = window.hwnd() else { return };
        let pet = handle.0;
        let mut last = None;
        let mut cached = None;
        loop {
            std::thread::sleep(Duration::from_millis(250));
            unsafe {
                if IsWindow(pet) == 0 {
                    break;
                }
                if IsWindowVisible(pet) == 0 {
                    last = None;
                    continue;
                }
                let fg = GetForegroundWindow();
                if fg.is_null() {
                    continue;
                }
                let mut pid = 0;
                GetWindowThreadProcessId(fg, &mut pid);
                let enabled = window.state::<super::PetTop>().effective(false);
                let editing = pid == std::process::id() && fg != pet;
                let rules = window.state::<Rules>();
                let Ok(names) = rules.0.lock() else { continue };
                let exception = if enabled && !editing && !names.is_empty() {
                    let (key, name) = cached.get_or_insert_with(|| ((fg, pid), executable(pid)));
                    if *key != (fg, pid) {
                        *key = (fg, pid);
                        *name = executable(pid);
                    }
                    exempt(&names, name.as_deref())
                } else {
                    cached = None;
                    false
                };
                drop(names);
                let top = enabled && !editing && !exception;
                let state = (fg, top, exception);
                let actual = GetWindowLongW(pet, GWL_EXSTYLE) as u32 & WS_EX_TOPMOST != 0;
                if actual == top && (last == Some(state) || (!enabled && !top)) {
                    last = Some(state);
                    continue;
                }
                let after = if top {
                    HWND_TOPMOST
                } else if (exception || editing)
                    && GetWindowLongW(fg, GWL_EXSTYLE) as u32 & WS_EX_TOPMOST == 0
                {
                    // Keep the pet immediately behind a normal foreground window.
                    fg
                } else {
                    HWND_NOTOPMOST
                };
                if GetForegroundWindow() == fg
                    && SetWindowPos(
                        pet,
                        after,
                        0,
                        0,
                        0,
                        0,
                        SWP_NOMOVE
                            | SWP_NOSIZE
                            | SWP_NOACTIVATE
                            | SWP_NOOWNERZORDER
                            | SWP_ASYNCWINDOWPOS,
                    ) != 0
                {
                    last = Some(state);
                }
            }
        }
    });
}

#[test]
fn exact_executable_only() {
    let names = vec!["Game.EXE".to_string()];
    assert!(exempt(&names, Some("game.exe")));
    assert!(!exempt(&names, Some("othergame.exe")));
    assert!(!exempt(&names, None));
}
