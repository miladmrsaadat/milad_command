use crate::{bounds::clamp, database};
use rusqlite::{params, OptionalExtension};
use tauri::{
    Manager, PhysicalPosition, PhysicalSize, WebviewUrl, WebviewWindow, WebviewWindowBuilder,
};
fn storage(w: &WebviewWindow) -> Result<rusqlite::Connection, ()> {
    let db = database(w.app_handle())?;
    db.execute_batch("CREATE TABLE IF NOT EXISTS geometry(label TEXT PRIMARY KEY,x INTEGER,y INTEGER,w INTEGER,h INTEGER,pin INTEGER)").map_err(|_|())?;
    Ok(db)
}
#[tauri::command]
pub async fn float_panel(
    window: WebviewWindow,
    module: String,
    profile: String,
    create: bool,
    anchor: Option<[f64; 2]>,
) -> Result<bool, String> {
    if window.label() != "main"
        || !["Compact", "Full"].contains(&profile.as_str())
        || ![
            "Music archive",
            "Dashboard",
            "Usage",
            "Agents",
            "Folders",
            "Markets",
            "Installed apps",
            "Approvals",
            "Calendar",
            "Windows tools",
            "Sara",
        ]
        .contains(&module.as_str())
    {
        return Err("Unsupported panel".into());
    }
    let app = window.app_handle();
    let label = format!("module-{}-{}", profile, module.replace(" ", "-"));
    if let Some(w) = app.get_webview_window(&label) {
        if let Some([x, y]) = anchor.filter(|_| !create) {
            let origin = window.inner_position().map_err(|_| "anchor")?;
            let scale = window.scale_factor().unwrap_or(1.);
            let area = window.inner_size().map_err(|_| "size")?;
            let x = origin.x + (x * scale).clamp(0., area.width as f64) as i32;
            let y = origin.y + (y * scale).clamp(0., area.height as f64) as i32;
            let shown = w.is_visible().unwrap_or(true);
            w.eval(format!(
                "window.dispatchEvent(new CustomEvent('milad-flight',{{detail:[{x},{y},{shown}]}}))"
            ))
            .map_err(|_| "toggle")?;
        } else if w.is_visible().unwrap_or(false) && !create {
            w.hide().map_err(|_| "hide")?;
        } else {
            w.show().map_err(|_| "show")?;
        }
        return Ok(true);
    }
    if !create {
        return Ok(false);
    }
    let anchor = window.outer_position().map_err(|_| "monitor")?;
    let size = window.outer_size().map_err(|_| "size")?;
    let saved = storage(&window)
        .map_err(|_| "database")?
        .query_row(
            "SELECT x,y,w,h,pin FROM geometry WHERE label=?1",
            [&label],
            |r| {
                Ok((
                    r.get::<_, i32>(0)?,
                    r.get::<_, i32>(1)?,
                    r.get::<_, u32>(2)?,
                    r.get::<_, u32>(3)?,
                    r.get::<_, bool>(4)?,
                ))
            },
        )
        .optional()
        .map_err(|_| "bounds")?;
    let scale = window.scale_factor().unwrap_or(1.);
    let width = (418. * scale) as u32;
    let left = module == "Music archive" || module == "Agents";
    let (x, y, w, h, pin) = saved.unwrap_or((
        if left {
            anchor.x - width as i32 - 8
        } else {
            anchor.x + size.width as i32 + 8
        },
        anchor.y,
        width,
        (690. * scale) as u32,
        false,
    ));
    let monitors = window.available_monitors().map_err(|_| "monitors")?;
    let monitor = monitors
        .into_iter()
        .find(|m| {
            let a = m.work_area();
            x >= a.position.x
                && y >= a.position.y
                && x < a.position.x + a.size.width as i32
                && y < a.position.y + a.size.height as i32
        })
        .or(window.current_monitor().ok().flatten())
        .or(window.primary_monitor().ok().flatten())
        .ok_or("monitor")?;
    let a = monitor.work_area();
    let (x, w) = clamp(a.position.x, a.size.width, x, w);
    let (y, h) = clamp(a.position.y, a.size.height, y, h);
    let url = format!(
        "index.html?module={}&pin={}",
        module.replace(" ", "%20"),
        pin
    );
    let child = WebviewWindowBuilder::new(app, &label, WebviewUrl::App(url.into()))
        .title(format!("Milad · {module}"))
        .decorations(false)
        .transparent(true)
        .resizable(true)
        .min_inner_size(315., 340.)
        .always_on_top(pin)
        .focused(false)
        .visible(false)
        .build()
        .map_err(|_| "window")?;
    child
        .set_position(PhysicalPosition::new(x, y))
        .map_err(|_| "position")?;
    child
        .set_size(PhysicalSize::new(w, h))
        .map_err(|_| "resize")?;
    child.show().map_err(|_| "show")?;
    Ok(true)
}
#[tauri::command]
pub fn remember_panel(window: WebviewWindow, pin: bool) -> Result<(), ()> {
    if crate::flight::active(&window) {
        return Ok(());
    }
    if !window.label().starts_with("module-") {
        return Err(());
    }
    let m = window
        .current_monitor()
        .ok()
        .flatten()
        .or(window.primary_monitor().ok().flatten())
        .ok_or(())?;
    let a = m.work_area();
    let pos = window.outer_position().map_err(|_| ())?;
    let size = window.outer_size().map_err(|_| ())?;
    let edge = (16. * m.scale_factor()) as i32;
    let snap = |v: i32, base: i32, room: u32, len: u32| {
        let high = base + room.saturating_sub(len) as i32;
        if v <= base + edge {
            base
        } else if v >= high - edge {
            high
        } else {
            v
        }
    };
    let x = snap(pos.x, a.position.x, a.size.width, size.width);
    let y = snap(pos.y, a.position.y, a.size.height, size.height);
    if (x, y) != (pos.x, pos.y) {
        window
            .set_position(PhysicalPosition::new(x, y))
            .map_err(|_| ())?;
    }
    window.set_always_on_top(pin).map_err(|_| ())?;
    let size = window.inner_size().map_err(|_| ())?;
    storage(&window)?
        .execute(
            "INSERT OR REPLACE INTO geometry VALUES(?,?,?,?,?,?)",
            params![window.label(), x, y, size.width, size.height, pin],
        )
        .map_err(|_| ())?;
    Ok(())
}
