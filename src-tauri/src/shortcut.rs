use std::sync::Mutex;
use tauri_plugin_global_shortcut::{GlobalShortcutExt, ShortcutState};

// 设置页和主窗口启动时的注册共用一把锁。只记录已经注册成功的组合。
#[derive(Default)]
pub struct HideKey(Mutex<String>);

fn replace(
    current: &mut String,
    key: String,
    register: impl Fn(&str) -> Result<(), String>,
    unregister: impl Fn(&str) -> Result<(), String>,
) -> Result<(), String> {
    if !matches!(
        key.as_str(),
        "" | "Ctrl+Alt+H" | "Ctrl+Alt+J" | "Ctrl+Alt+P"
    ) {
        return Err("Unsupported shortcut".into());
    }
    if *current == key {
        return Ok(());
    }
    if !key.is_empty() {
        register(&key)?;
    }
    if !current.is_empty() {
        if let Err(error) = unregister(current) {
            if !key.is_empty() {
                unregister(&key).map_err(|rollback| format!("{error}; rollback: {rollback}"))?;
            }
            return Err(error);
        }
    }
    *current = key;
    Ok(())
}

#[tauri::command]
pub async fn set_hide_key(
    app: tauri::AppHandle,
    state: tauri::State<'_, HideKey>,
    key: String,
) -> Result<(), String> {
    let shortcuts = app.global_shortcut();
    let mut current = state.0.lock().map_err(|e| e.to_string())?;
    replace(
        &mut current,
        key,
        |combo| {
            shortcuts
                .on_shortcut(combo, |app, _, event| {
                    if event.state == ShortcutState::Pressed {
                        crate::display::send(app, "pause");
                    }
                })
                .map_err(|e| e.to_string())
        },
        |combo| shortcuts.unregister(combo).map_err(|e| e.to_string()),
    )
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::cell::RefCell;

    const OLD: &str = "Ctrl+Alt+H";
    const NEW: &str = "Ctrl+Alt+J";

    #[test]
    fn conflict_keeps_previous_binding() {
        let mut current = OLD.to_string();
        let result = replace(
            &mut current,
            NEW.into(),
            |_| Err("busy".into()),
            |_| panic!(),
        );
        assert!(result.is_err());
        assert_eq!(current, OLD);
    }

    #[test]
    fn replace_then_disable_only_touches_active_keys() {
        let mut current = OLD.to_string();
        let calls = RefCell::new(Vec::new());
        for key in [OLD, NEW, "", ""] {
            replace(
                &mut current,
                key.into(),
                |k| {
                    calls.borrow_mut().push(format!("+{k}"));
                    Ok(())
                },
                |k| {
                    calls.borrow_mut().push(format!("-{k}"));
                    Ok(())
                },
            )
            .unwrap();
        }
        assert!(current.is_empty());
        assert_eq!(
            *calls.borrow(),
            ["+Ctrl+Alt+J", "-Ctrl+Alt+H", "-Ctrl+Alt+J"]
        );
    }

    #[test]
    fn rollback_new_binding_if_old_cannot_be_removed() {
        let mut current = OLD.to_string();
        let removed = RefCell::new(Vec::new());
        let result = replace(
            &mut current,
            NEW.into(),
            |_| Ok(()),
            |key| {
                if key == OLD {
                    return Err("cannot remove".into());
                }
                removed.borrow_mut().push(key.to_string());
                Ok(())
            },
        );
        assert!(result.is_err());
        assert_eq!(current, OLD);
        assert_eq!(*removed.borrow(), [NEW]);
    }
}
