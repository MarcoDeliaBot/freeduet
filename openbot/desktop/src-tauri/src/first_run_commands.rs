//! The Tauri side of the first-run screen (D288). The decisions are in `openbot_desktop_lib::first_run`
//! and have tests without a window; this file only finds the folders, starts the run on a worker
//! thread, tells the window after every line, and opens the page when the install is done.

use openbot_desktop_lib::first_run::{self, Mode, PowerShell, Snapshot};
use serde::Serialize;
use std::path::PathBuf;
use tauri::{Emitter, Manager};

/// A file the app writes when the install is done, or when the person says FreeDuet is already
/// here. Without it, the first-run screen is the first thing a Windows start shows.
const MARKER: &str = "first-run-done";
const EVENT: &str = "first-run";

#[derive(Serialize)]
pub struct Status {
    /// The guided install is for Windows; elsewhere the existing screens run unchanged.
    windows: bool,
    /// The install finished here before (or the person said FreeDuet is already here).
    installed: bool,
    folder: String,
    /// The folder was unpacked by an older installer: this one carries a newer FreeDuet.
    update_available: bool,
}

fn data_dir(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    app.path()
        .app_local_data_dir()
        .map_err(|e| format!("Could not find the app's folder: {e}"))
}

#[tauri::command]
pub fn first_run_status(app: tauri::AppHandle) -> Status {
    let dir = data_dir(&app).unwrap_or_default();
    let update_available = app
        .path()
        .resolve(
            first_run::SOURCE_ARCHIVE,
            tauri::path::BaseDirectory::Resource,
        )
        .ok()
        .and_then(|archive| first_run::source_state(&archive, &dir).ok())
        == Some(first_run::SourceState::Stale);
    Status {
        windows: cfg!(windows),
        installed: dir.join(MARKER).exists(),
        folder: dir.display().to_string(),
        update_available,
    }
}

/// "FreeDuet is already installed on this computer": the screen steps aside and never comes back.
#[tauri::command]
pub fn first_run_skip(app: tauri::AppHandle) -> Result<(), String> {
    let dir = data_dir(&app)?;
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    std::fs::write(dir.join(MARKER), "skipped by the person\n").map_err(|e| e.to_string())
}

fn run_blocking(app: tauri::AppHandle, mode: Mode, service: bool) -> Result<Snapshot, String> {
    let dir = data_dir(&app)?;
    std::fs::create_dir_all(dir.join("logs")).map_err(|e| e.to_string())?;
    first_run::check_folder(&dir.display().to_string(), service)?;
    let archive = app
        .path()
        .resolve(
            first_run::SOURCE_ARCHIVE,
            tauri::path::BaseDirectory::Resource,
        )
        .map_err(|e| format!("The bundle has no {}: {e}", first_run::SOURCE_ARCHIVE))?;
    let stamp = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0);
    let log_path = dir.join("logs").join(format!("install-{stamp}.log"));
    let mut log = std::fs::File::create(&log_path).map_err(|e| e.to_string())?;
    let log_text = log_path.display().to_string();
    let checkout = match first_run::ensure_source(&archive, &dir, mode == Mode::Install) {
        Ok(path) => path,
        Err(reason) => {
            let mut session = first_run::Session::new(mode, service);
            session.source_failed(&reason);
            session.snapshot.log_path = Some(log_text);
            let _ = app.emit(EVENT, &session.snapshot);
            return Ok(session.snapshot);
        }
    };
    let emitter = app.clone();
    let for_events = log_text.clone();
    let mut snapshot =
        first_run::drive(&PowerShell, &checkout, mode, service, &mut log, &mut |s| {
            let mut with_log = s.clone();
            with_log.log_path = Some(for_events.clone());
            let _ = emitter.emit(EVENT, &with_log);
        });
    snapshot.log_path = Some(log_text);
    if mode == Mode::Install && snapshot.exit_code == Some(0) {
        let _ = std::fs::write(dir.join(MARKER), "installed by the guided install\n");
        // The page is opened by the person's own browser, as the app's other links are.
        let opened = tauri_plugin_opener::OpenerExt::opener(&app)
            .open_url(first_run::CONNECT_URL, None::<&str>)
            .is_ok();
        if opened {
            let mut session = first_run::Session::new(mode, service);
            session.snapshot = snapshot.clone();
            session.opened();
            snapshot = session.snapshot;
        }
    }
    let _ = app.emit(EVENT, &snapshot);
    Ok(snapshot)
}

#[tauri::command]
pub async fn first_run_check(app: tauri::AppHandle, service: bool) -> Result<Snapshot, String> {
    tauri::async_runtime::spawn_blocking(move || run_blocking(app, Mode::Check, service))
        .await
        .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn first_run_install(app: tauri::AppHandle, service: bool) -> Result<Snapshot, String> {
    tauri::async_runtime::spawn_blocking(move || run_blocking(app, Mode::Install, service))
        .await
        .map_err(|e| e.to_string())?
}

/// Opens Ubuntu's own window so the person can choose a user name and a password there. This app
/// never sees what is typed in it.
#[tauri::command]
pub fn first_run_open_ubuntu(distro: String) -> Result<(), String> {
    if distro.is_empty()
        || !distro
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || "._-".contains(c))
    {
        return Err("That is not the name of an Ubuntu.".to_string());
    }
    #[cfg(windows)]
    {
        std::process::Command::new("cmd")
            .args(["/c", "start", "", "wsl.exe", "-d", &distro])
            .spawn()
            .map(|_| ())
            .map_err(|e| format!("Could not open Ubuntu: {e}"))
    }
    #[cfg(not(windows))]
    {
        Err("Ubuntu opens on Windows only.".to_string())
    }
}

/// Shows the log in the file manager, so the person can send it.
#[tauri::command]
pub fn first_run_show_log(app: tauri::AppHandle, path: String) -> Result<(), String> {
    let dir = data_dir(&app)?.join("logs");
    let wanted = PathBuf::from(&path);
    if wanted.parent() != Some(dir.as_path()) {
        return Err("That is not one of the install logs.".to_string());
    }
    tauri_plugin_opener::OpenerExt::opener(&app)
        .reveal_item_in_dir(wanted)
        .map_err(|e| e.to_string())
}
