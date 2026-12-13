// Explicit, local acceptance mode. The log contains only counters and test names.
use std::io::Write;
use tauri::{Manager, WebviewWindow};
pub fn enabled() -> bool {
    std::env::args().any(|x| x == "--verify-windows")
}
#[tauri::command]
pub fn qa_event(window: WebviewWindow, name: String, value: u32) -> Result<bool, ()> {
    if !enabled() {
        return Ok(false);
    }
    if ![
        "registry", "received", "capture", "canvas", "fallback", "reduced", "ready", "scan",
        "panels", "open", "close", "reverse", "restored", "done", "failed",
    ]
    .contains(&name.as_str())
    {
        return Err(());
    }
    let count = window
        .app_handle()
        .webview_windows()
        .values()
        .filter(|w| w.label().starts_with("module-") && w.is_visible().unwrap_or(false))
        .count();
    let mut bounds = Vec::new();
    if name == "panels" || name == "restored" {
        for (key, w) in window.app_handle().webview_windows() {
            if key.starts_with("module-") {
                let size = w.inner_size().map_err(|_| ())?;
                let pos = w.inner_position().map_err(|_| ())?;
                bounds.push(format!(
                    "{key}@{},{}:{}x{}",
                    pos.x, pos.y, size.width, size.height
                ));
            }
        }
        bounds.sort();
    }
    let file = std::env::temp_dir().join(format!("milad-check-{}.txt", std::process::id()));
    let mut f = std::fs::OpenOptions::new()
        .create(true)
        .append(true)
        .open(file)
        .map_err(|_| ())?;
    writeln!(f, "{name} {value} visible={count} {}", bounds.join(" ")).map_err(|_| ())?;
    Ok(true)
}
