#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
use rusqlite::Connection;
use tauri::{AppHandle, Manager};
use tauri_plugin_opener::OpenerExt;

fn database(app: &AppHandle) -> Result<Connection, ()> {
    let dir = if qa::enabled() {
        std::env::temp_dir().join(format!("milad-qa-{}", std::process::id()))
    } else {
        app.path().app_local_data_dir().map_err(|_| ())?
    };
    std::fs::create_dir_all(&dir).map_err(|_| ())?;
    store::open(&dir)
}
mod qa;
mod store;
#[tauri::command]
fn load(app: AppHandle) -> Result<(Vec<String>, Option<String>), ()> {
    store::load(database(&app)?)
}
#[tauri::command]
fn save(app: AppHandle, payload: String, preferences: bool) -> Result<(), ()> {
    store::save(database(&app)?, payload, preferences)
}
#[tauri::command]
fn launch(app: AppHandle, url: String) -> Result<(), ()> {
    let sites: serde_json::Value =
        serde_json::from_str(include_str!("../../src/links.json")).map_err(|_| ())?;
    let base = "http://127.0.0.1:8765/#/";
    if sites.as_object().unwrap().values().any(|u| u == &url)
        || ["", "music", "agents", "dashboard", "inbox"]
            .iter()
            .any(|s| url == format!("{base}{s}"))
        || url
            .strip_prefix("https://suno.com/song/")
            .is_some_and(|id| {
                id.len() == 36
                    && id.bytes().enumerate().all(|(i, b)| {
                        if [8, 13, 18, 23].contains(&i) {
                            b == b'-'
                        } else {
                            b.is_ascii_hexdigit()
                        }
                    })
            })
        || url
            .strip_prefix(&format!("{base}agent/"))
            .is_some_and(|id| {
                (1..=48).contains(&id.len()) && id.bytes().all(|b| b.is_ascii_lowercase())
            })
    {
        return app.opener().open_url(url, None::<&str>).map_err(|_| ());
    }
    let exe = match url.as_str() {
        "Explorer" => "explorer.exe",
        "Task Manager" => "System32/Taskmgr.exe",
        "Control Panel" => "System32/control.exe",
        "Calculator" => "System32/calc.exe",
        _ => return Err(()),
    };
    let root = std::env::var_os("SystemRoot").ok_or(())?;
    std::process::Command::new(std::path::PathBuf::from(root).join(exe))
        .spawn()
        .map_err(|_| ())?;
    Ok(())
}
mod apps;
mod dock;
mod flight;
mod windows;
fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .setup(dock::setup)
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            qa::qa_event,
            dock::bind_shortcut,
            flight::flight_capture,
            flight::flight_begin,
            flight::flight_finish,
            custom_url,
            windows::float_panel,
            windows::remember_panel,
            apps::installed,
            apps::registered_apps,
            load,
            save,
            launch,
            fit,
            folders,
            choose_folder,
            update_entry,
            reveal
        ])
        .run(tauri::generate_context!())
        .expect("Widget could not start");
}
mod bounds;
#[tauri::command]
fn fit(window: tauri::WebviewWindow, expanded: bool, paired: bool) -> Result<(), ()> {
    let monitor = window
        .current_monitor()
        .map_err(|_| ())?
        .or(window.primary_monitor().map_err(|_| ())?)
        .ok_or(())?;
    let area = monitor.work_area();
    let pos = window.outer_position().map_err(|_| ())?;
    let scale = monitor.scale_factor();
    let w = if !expanded {
        88.
    } else if paired {
        1080.
    } else {
        690.
    };
    let h = if expanded { 760. } else { 652. };
    let (x, width) = bounds::clamp(area.position.x, area.size.width, pos.x, (w * scale) as u32);
    let (y, height) = bounds::clamp(area.position.y, area.size.height, pos.y, (h * scale) as u32);
    let x = if !expanded
        && area.size.width < (1480. * scale) as u32
        && window.app_handle().webview_windows().len() > 1
    {
        area.position.x + (area.size.width.saturating_sub(width) / 2) as i32
    } else {
        x
    };
    window
        .set_size(tauri::PhysicalSize::new(width, height))
        .map_err(|_| ())?;
    window
        .set_position(tauri::PhysicalPosition::new(x, y))
        .map_err(|_| ())
}
fn folders_db(app: &AppHandle) -> Result<Connection, ()> {
    let db = database(app)?;
    db.execute_batch(
        "CREATE TABLE IF NOT EXISTS folders(id INTEGER PRIMARY KEY, path TEXT UNIQUE NOT NULL); CREATE TABLE IF NOT EXISTS covers(id INTEGER PRIMARY KEY,image TEXT NOT NULL)",
    )
    .map_err(|_| ())?;
    Ok(db)
}
#[tauri::command]
fn folders(app: AppHandle) -> Result<Vec<(i64, String, String, bool)>, ()> {
    let db = folders_db(&app)?;
    let mut stmt = db
        .prepare("SELECT folders.id,path,coalesce(image,'') FROM folders LEFT JOIN covers USING(id) ORDER BY folders.id")
        .map_err(|_| ())?;
    let rows = stmt
        .query_map([], |r| {
            let p: String = r.get(1)?;
            let file = std::path::Path::new(&p).is_file();
            Ok((r.get(0)?, p, r.get(2)?, file))
        })
        .map_err(|_| ())?;
    rows.collect::<Result<Vec<_>, _>>().map_err(|_| ())
}
#[tauri::command]
async fn choose_folder(app: AppHandle, file: bool) -> Result<(), ()> {
    let dialog = rfd::AsyncFileDialog::new();
    if let Some(selected) = if file {
        dialog.pick_file().await
    } else {
        dialog.pick_folder().await
    } {
        let path = selected.path();
        if !(if file { path.is_file() } else { path.is_dir() })
            || !matches!(path.components().next(),Some(std::path::Component::Prefix(prefix)) if matches!(prefix.kind(),std::path::Prefix::Disk(_)))
        {
            return Err(());
        }
        folders_db(&app)?
            .execute(
                "INSERT OR IGNORE INTO folders(path) VALUES(?1)",
                [path.to_str().ok_or(())?],
            )
            .map_err(|_| ())?;
    }
    Ok(())
}
#[tauri::command]
fn reveal(app: AppHandle, id: i64) -> Result<(), ()> {
    let path: String = folders_db(&app)?
        .query_row("SELECT path FROM folders WHERE id=?1", [id], |r| r.get(0))
        .map_err(|_| ())?;
    if !std::path::Path::new(&path).exists() {
        return Err(());
    }
    let root = std::env::var_os("SystemRoot").ok_or(())?;
    std::process::Command::new(std::path::PathBuf::from(root).join("explorer.exe"))
        .arg(if std::path::Path::new(&path).is_file() {
            format!("/select,{path}")
        } else {
            path
        })
        .spawn()
        .map_err(|_| ())?;
    Ok(())
}
#[tauri::command]
fn update_entry(app: AppHandle, id: i64, image: String, remove: bool) -> Result<(), ()> {
    let mut db = folders_db(&app)?;
    let tx = db.transaction().map_err(|_| ())?;
    if remove {
        tx.execute("DELETE FROM covers WHERE id=?1", [id])
            .map_err(|_| ())?;
        tx.execute("DELETE FROM folders WHERE id=?1", [id])
            .map_err(|_| ())?;
    } else {
        if image.len() > 12_000_000
            || !["jpeg", "gif", "png", "webp", "avif"]
                .iter()
                .any(|mime| image.starts_with(&format!("data:image/{mime};base64,")))
        {
            return Err(());
        }
        tx.execute(
            "INSERT OR REPLACE INTO covers SELECT id,?2 FROM folders WHERE id=?1",
            rusqlite::params![id, image],
        )
        .map_err(|_| ())?;
    }
    tx.commit().map_err(|_| ())
}
#[tauri::command]
fn custom_url(app: AppHandle, url: String) -> Result<(), ()> {
    let u = tauri::Url::parse(&url).map_err(|_| ())?;
    if u.scheme() != "https"
        || !u.username().is_empty()
        || u.password().is_some()
        || u.query().is_some()
        || u.fragment().is_some()
        || u.port().is_some()
        || !u
            .domain()
            .is_some_and(|s| s.contains('.') && !s.ends_with(".local"))
    {
        return Err(());
    }
    app.opener()
        .open_url(u.as_str(), None::<&str>)
        .map_err(|_| ())
}
