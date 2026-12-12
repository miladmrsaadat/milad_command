#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
use rusqlite::Connection;
use tauri::{AppHandle, Manager};
use tauri_plugin_opener::OpenerExt;

fn database(app: &AppHandle) -> Result<Connection, ()> {
    let dir = app.path().app_local_data_dir().map_err(|_| ())?;
    std::fs::create_dir_all(&dir).map_err(|_| ())?;
    store::open(&dir)
}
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
    let agents: serde_json::Value =
        serde_json::from_str(include_str!("../../src/agents.json")).map_err(|_| ())?;
    let base = "http://127.0.0.1:8765/#/";
    if sites.as_object().unwrap().values().any(|u| u == &url)
        || ["", "music", "agents", "dashboard"]
            .iter()
            .any(|s| url == format!("{base}{s}"))
        || agents
            .as_array()
            .unwrap()
            .iter()
            .any(|a| url == format!("{}agent/{}", base, a["id"].as_str().unwrap()))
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
fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            load,
            save,
            launch,
            fit,
            folders,
            choose_folder,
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
        "CREATE TABLE IF NOT EXISTS folders(id INTEGER PRIMARY KEY, path TEXT UNIQUE NOT NULL)",
    )
    .map_err(|_| ())?;
    Ok(db)
}
#[tauri::command]
fn folders(app: AppHandle) -> Result<Vec<(i64, String)>, ()> {
    let db = folders_db(&app)?;
    let mut stmt = db
        .prepare("SELECT id,path FROM folders ORDER BY id")
        .map_err(|_| ())?;
    let rows = stmt
        .query_map([], |r| Ok((r.get(0)?, r.get(1)?)))
        .map_err(|_| ())?;
    rows.collect::<Result<Vec<_>, _>>().map_err(|_| ())
}
#[tauri::command]
async fn choose_folder(app: AppHandle) -> Result<(), ()> {
    if let Some(selected) = rfd::AsyncFileDialog::new().pick_folder().await {
        let path = selected.path();
        if !path.is_dir()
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
    if !std::path::Path::new(&path).is_dir() {
        return Err(());
    }
    let root = std::env::var_os("SystemRoot").ok_or(())?;
    std::process::Command::new(std::path::PathBuf::from(root).join("explorer.exe"))
        .arg(path)
        .spawn()
        .map_err(|_| ())?;
    Ok(())
}
