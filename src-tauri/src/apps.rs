use std::{os::windows::process::CommandExt, path::PathBuf, process::Command};
fn system() -> Result<PathBuf, ()> {
    Ok(PathBuf::from(std::env::var_os("SystemRoot").ok_or(())?))
}
fn discover() -> Result<Vec<(String, String)>, ()> {
    let out=Command::new(system()?.join("System32/WindowsPowerShell/v1.0/powershell.exe"))
 .creation_flags(0x08000000).args(["-NoProfile","-NonInteractive","-Command",r#"[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false);$ErrorActionPreference='Stop'; ConvertTo-Json -Compress -InputObject @(Get-StartApps | Sort-Object AppID -Unique | Select-Object Name,AppID)"#]).output().map_err(|_|())?;
    if !out.status.success() {
        return Err(());
    }
    let list: Vec<serde_json::Value> = serde_json::from_slice(&out.stdout).map_err(|_| ())?;
    let mut apps: Vec<_> = list
        .iter()
        .filter_map(|row| {
            let name = row["Name"].as_str()?;
            let id = row["AppID"].as_str()?;
            if [name, id].iter().any(|s| {
                s.is_empty()
                    || ["uninstall", "unins0", "remove ", "حذف"]
                        .iter()
                        .any(|bad| s.to_lowercase().contains(bad))
            }) || !id
                .chars()
                .all(|c| c.is_alphanumeric() || ".!_-{}\\ ".contains(c))
            {
                return None;
            }
            Some((name.to_owned(), id.to_owned()))
        })
        .collect();
    apps.sort();
    apps.dedup();
    Ok(apps)
}
#[tauri::command]
pub async fn installed(id: Option<String>) -> Result<Vec<(String, String)>, ()> {
    tauri::async_runtime::spawn_blocking(move || {
        let apps = discover()?;
        if let Some(target) = id {
            if !apps.iter().any(|(_, v)| v == &target) {
                return Err(());
            }
            Command::new(system()?.join("explorer.exe"))
                .arg(format!("shell:AppsFolder\\{target}"))
                .spawn()
                .map_err(|_| ())?;
        }
        Ok(apps)
    })
    .await
    .map_err(|_| ())?
}

// Metadata only. Never read or execute an UninstallString.
#[tauri::command]
pub async fn registered_apps() -> Result<Vec<String>, ()> {
    tauri::async_runtime::spawn_blocking(||{
 let out=Command::new(system()?.join("System32/WindowsPowerShell/v1.0/powershell.exe"))
 .creation_flags(0x08000000).args(["-NoProfile","-NonInteractive","-Command",r#"[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false)
 $keys=@('HKLM:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*','HKLM:\Software\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*','HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*')
 $items=Get-ItemProperty -Path $keys -Name DisplayName,SystemComponent -ErrorAction SilentlyContinue | Where-Object { $_.DisplayName -and !$_.SystemComponent } | ForEach-Object { [string]$_.DisplayName } | Sort-Object -Unique
 ConvertTo-Json -Compress -InputObject @($items)"#]).output().map_err(|_|())?;
 if !out.status.success(){return Err(())}
 let mut values:Vec<String>=serde_json::from_slice(&out.stdout).map_err(|_|())?;
 values.retain(|n|!n.is_empty()&&n.len()<300&&!n.to_lowercase().contains("uninstall"));
 Ok(values)
 }).await.map_err(|_|())?
}
