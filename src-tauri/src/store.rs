use rusqlite::{params, Connection};
pub fn open(dir: &std::path::Path) -> Result<Connection, ()> {
    let db = Connection::open(dir.join("command-v1.sqlite")).map_err(|_| ())?;
    db.execute_batch(
        "CREATE TABLE IF NOT EXISTS outbox(id TEXT PRIMARY KEY, payload TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS preferences(id INTEGER PRIMARY KEY, payload TEXT NOT NULL);",
    )
    .map_err(|_| ())?;
    Ok(db)
}
pub fn load(db: Connection) -> Result<(Vec<String>, Option<String>), ()> {
    let mut stmt = db
        .prepare("SELECT payload FROM outbox ORDER BY rowid DESC")
        .map_err(|_| ())?;
    let items = stmt
        .query_map([], |r| r.get(0))
        .map_err(|_| ())?
        .collect::<Result<Vec<String>, _>>()
        .map_err(|_| ())?;
    let prefs = db
        .query_row("SELECT max(payload) FROM preferences", [], |r| r.get(0))
        .map_err(|_| ())?;
    Ok((items, prefs))
}
pub fn save(db: Connection, payload: String, preferences: bool) -> Result<(), ()> {
    if payload.len() > 65536 {
        return Err(());
    }

    if preferences {
        db.execute("INSERT OR REPLACE INTO preferences VALUES(1,?1)", [payload])
            .map_err(|_| ())?;
    } else {
        let data: serde_json::Value = serde_json::from_str(&payload).map_err(|_| ())?;
        let id = data["operationId"]
            .as_str()
            .filter(|v| v.len() == 36)
            .ok_or(())?;
        db.execute(
            "INSERT OR IGNORE INTO outbox VALUES(?1,?2)",
            params![id, payload],
        )
        .map_err(|_| ())?;
        let old: String = db
            .query_row("SELECT payload FROM outbox WHERE id=?1", [id], |r| r.get(0))
            .map_err(|_| ())?;
        if old != payload {
            return Err(());
        }
    }
    Ok(())
}
#[test]
fn durable_outbox() {
    let dir = std::env::temp_dir().join(format!(
        "milad-store-{}-{}",
        std::process::id(),
        std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_nanos()
    ));
    std::fs::create_dir(&dir).unwrap();
    let db = || open(&dir).unwrap();
    let draft = r#"{"operationId":"3e405a4f-e03a-4201-94a2-cab337367aab","title":"TEST"}"#;
    for _ in 0..2 {
        save(db(), draft.into(), false).unwrap();
    }
    assert!(save(db(), draft.replace("TEST", "changed"), false).is_err());
    assert!(save(db(), "bad".into(), false).is_err());
    save(db(), "{}".into(), true).unwrap();
    assert_eq!(
        load(db()).unwrap(),
        (vec![draft.to_owned()], Some("{}".to_owned()))
    );
    std::fs::remove_file(dir.join("command-v1.sqlite")).unwrap();
    std::fs::remove_dir(dir).unwrap();
}
