use tauri::{
    menu::{Menu, MenuItem},
    tray::TrayIconBuilder,
    AppHandle, Manager,
};
use tauri_plugin_global_shortcut::{GlobalShortcutExt, ShortcutState};

fn toggle(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        if window.is_visible().unwrap_or(false) && !window.is_minimized().unwrap_or(false) {
            let _ = window.hide();
        } else {
            let _ = window.unminimize();
            let _ = window.show();
        }
    }
}
pub fn setup(app: &mut tauri::App) -> Result<(), Box<dyn std::error::Error>> {
    let label = "نمایش / پنهان کردن";
    let show = MenuItem::with_id(app, "toggle", label, true, None::<&str>)?;
    let quit = MenuItem::with_id(app, "quit", "خروج", true, None::<&str>)?;
    let menu = Menu::with_items(app, &[&show, &quit])?;
    TrayIconBuilder::new()
        .icon(app.default_window_icon().unwrap().clone())
        .tooltip("Milad Command")
        .menu(&menu)
        .on_menu_event(|app, event| match event.id.as_ref() {
            "toggle" => toggle(app),
            "quit" => app.exit(0),
            _ => {}
        })
        .build(app)?;
    Ok(())
}

#[tauri::command]
pub async fn bind_shortcut(window: tauri::WebviewWindow, key: String) -> Result<(), ()> {
    if window.label() != "main"
        || !["ctrl+alt+m", "ctrl+alt+k", "ctrl+shift+m", "off"].contains(&key.as_str())
    {
        return Err(());
    }
    let keys = window.app_handle().global_shortcut();
    if key != "off" && !keys.is_registered(key.as_str()) {
        keys.on_shortcut(key.as_str(), |app, _, event| {
            if event.state() == ShortcutState::Pressed {
                toggle(app)
            }
        })
        .map_err(|_| ())?;
    }
    for old in ["ctrl+alt+m", "ctrl+alt+k", "ctrl+shift+m"] {
        if old != key && keys.is_registered(old) {
            keys.unregister(old).map_err(|_| ())?
        }
    }
    Ok(())
}
