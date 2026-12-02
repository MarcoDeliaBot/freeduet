//! First run on Windows: the guided install that runs `install.ps1` step by step (D288).
//!
//! FreeDuet's own addition to the desktop app; the rest of this crate is upstream's. The screen
//! (`src/FirstRun.tsx`) asks this module to Check, then to Install; each call runs `install.ps1`
//! from the checkout the app unpacks from its own bundle, reads what the script prints, and turns
//! it into a list of steps with a state each.
//!
//! What this module never does: read, copy or forward a login or a password; type one; change a
//! Windows setting; answer the administrator prompt (the script asks Windows for it, in its own
//! window, and the person answers it); restart Windows; download anything. The only thing it starts
//! is `powershell.exe -File <the checkout's install.ps1>` with a fixed list of switches. The
//! script's text is read as it is printed, so nothing here depends on the script's internals except
//! its documented exit codes (0 done, 1 stopped, 2 gap, 3 one step is the person's, 4 restart, 5 already installed only when the output says so: 5 is also Windows' "access denied") and
//! four printed lines that the tests pin.
//!
//! The pure parts (`Session`, `ensure_source`, `check_folder`) run in the Linux tests. Starting
//! PowerShell is the one part that needs Windows, and `ScriptRunner` is the seam the tests use.

use serde::Serialize;
use std::io::Write;
use std::path::{Path, PathBuf};

/// The source of FreeDuet that the bundle carries (`git archive --prefix=freeduet/`, made by the
/// workflow `desktop-windows-bundle.yml`). The same file as the tagged tree: nothing is fetched.
pub const SOURCE_ARCHIVE: &str = "freeduet-source.tar.gz";
/// Where FreeDuet's app answers once started (`APP_PORT` 3010 in `scripts/start.sh`) and the page
/// the first run ends on: "Connect your AI" (D285).
pub const CONNECT_URL: &str = "http://localhost:3010/settings/connect";
/// The Ubuntu that `install.ps1` installs, until its own text names another.
pub const DEFAULT_DISTRO: &str = "Ubuntu-24.04";

/// The documented exit codes of `install.ps1`, which are `install.sh`'s plus 4.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "kebab-case")]
pub enum Outcome {
    Done,
    Stopped,
    Gap,
    PersonStep,
    Restart,
    /// FreeDuet is already installed in that Ubuntu (D289): nothing was changed, and the screen offers "Open FreeDuet".
    AlreadyInstalled,
    Other,
}

impl Outcome {
    /// `AlreadyInstalled` is never read from the number alone: 5 is also Windows' ACCESS_DENIED, which a failing
    /// `wsl.exe` or `powershell.exe` can return. `Session::finish` reads 5 as installed only when the output said so.
    pub fn from_exit(code: i32) -> Outcome {
        match code {
            0 => Outcome::Done,
            1 => Outcome::Stopped,
            2 => Outcome::Gap,
            3 => Outcome::PersonStep,
            4 => Outcome::Restart,
            _ => Outcome::Other,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "kebab-case")]
pub enum StepId {
    Check,
    Source,
    Wsl,
    Restart,
    UbuntuUser,
    Freeduet,
    Service,
    Open,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "kebab-case")]
pub enum StepState {
    /// Not reached yet.
    Pending,
    Running,
    Done,
    /// Nothing to do on this computer (already in place).
    Skipped,
    /// Only the person can go on: restart Windows, create the Ubuntu user, open the page.
    Waiting,
    Failed,
}

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
pub struct Step {
    pub id: StepId,
    pub title: &'static str,
    pub state: StepState,
    /// One plain line: what was found, what is waiting, or why it failed.
    pub detail: String,
}

/// One line of "This computer" in the script's text: area, state, detail.
#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
pub struct Finding {
    pub area: String,
    pub state: String,
    pub detail: String,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Mode {
    /// `install.ps1 -Check`: reads, changes nothing.
    Check,
    /// `install.ps1 -Yes`: does what is missing. The person's yes is the button that started it.
    Install,
}

/// What the screen draws. Rebuilt and sent after every line the script prints.
#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
pub struct Snapshot {
    pub steps: Vec<Step>,
    pub findings: Vec<Finding>,
    /// True when the script's plan says a step needs administrator rights, so the screen says in
    /// plain words, before the button, that Windows will ask once.
    pub admin_prompt: bool,
    pub outcome: Option<Outcome>,
    pub exit_code: Option<i32>,
    /// The step that failed and why, for the retry button.
    pub failed_step: Option<StepId>,
    pub reason: Option<String>,
    pub distro: String,
    pub log_path: Option<String>,
}

fn step(id: StepId, title: &'static str) -> Step {
    Step {
        id,
        title,
        state: StepState::Pending,
        detail: String::new(),
    }
}

/// The steps of the screen, in order. `Service` is there only when the person ticked it.
pub fn initial_steps(service: bool) -> Vec<Step> {
    let mut steps = vec![
        step(StepId::Check, "Look at this computer"),
        step(StepId::Source, "Unpack FreeDuet"),
        step(
            StepId::Wsl,
            "Turn on Windows' Linux part (WSL 2) and Ubuntu",
        ),
        step(StepId::Restart, "Restart Windows, if it asks"),
        step(StepId::UbuntuUser, "Create your Ubuntu user"),
        step(StepId::Freeduet, "Install FreeDuet inside Ubuntu"),
    ];
    if service {
        steps.push(step(
            StepId::Service,
            "Start FreeDuet by itself with Ubuntu",
        ));
    }
    steps.push(step(StepId::Open, "Open FreeDuet at \"Connect your AI\""));
    steps
}

/// A line of the script's text, understood.
#[derive(Debug, PartialEq, Eq)]
pub enum Line {
    Finding(Finding),
    /// `Step: <title>`: a step of the plan is starting.
    StepStarts(String),
    /// `Handing over to install.sh inside <distro>.`
    HandOver(String),
    /// `Administrator rights: yes (Windows asks you first)`
    AdminYes,
    /// `  - <reason>` after "Stopped before changing anything:".
    Reason(String),
    /// `  1. Open <distro> from the Start menu.`
    OpenDistro(String),
    Plain(String),
}

/// The states `install.ps1` prints in the findings (`State =` in `Get-InstallerPlan`, plus `LOW`).
const FINDING_STATES: [&str; 11] = [
    "ok", "MISSING", "STOP", "FIX", "YOU", "none", "note", "pending", "unknown", "LOW", "FOUND",
];

/// Reads one printed line. Findings are printed as two spaces, the area (14 wide), the state (9
/// wide) and the detail (`Format-InstallerPlan`); the states are a fixed set, so a sentence that
/// merely starts with two spaces is not taken for one. An area longer than 14 characters shifts the
/// columns and its line is read as plain text: the finding is then missing from the list, never wrong.
pub fn parse_line(raw: &str) -> Line {
    let text: String = raw.chars().filter(|c| *c != '\0' && *c != '\r').collect();
    let trimmed = text.trim();
    if let Some(title) = trimmed.strip_prefix("Step: ") {
        return Line::StepStarts(title.to_string());
    }
    if let Some(rest) = trimmed.strip_prefix("Handing over to install.sh inside ") {
        let distro = rest
            .split(". ")
            .next()
            .unwrap_or(rest)
            .trim_end_matches('.');
        return Line::HandOver(distro.to_string());
    }
    if trimmed.starts_with("Administrator rights: yes") {
        return Line::AdminYes;
    }
    if let Some(reason) = text.strip_prefix("  - ") {
        return Line::Reason(reason.trim().to_string());
    }
    if let Some(rest) = trimmed.strip_prefix("1. Open ") {
        if let Some(distro) = rest.strip_suffix(" from the Start menu.") {
            return Line::OpenDistro(distro.to_string());
        }
    }
    // Fixed columns: two spaces, the area padded to 14, a space, the state padded to 9, a space.
    if text.starts_with("  ") && !text.starts_with("   ") && text.is_ascii() && text.len() > 26 {
        let area = text[2..16].trim();
        let state = text[17..26].trim();
        if !area.is_empty() && FINDING_STATES.contains(&state) {
            return Line::Finding(Finding {
                area: area.to_string(),
                state: state.to_string(),
                detail: text[26..].trim().to_string(),
            });
        }
    }
    Line::Plain(trimmed.to_string())
}

/// The state of one run, built line by line and closed by the exit code.
pub struct Session {
    pub snapshot: Snapshot,
    mode: Mode,
    service: bool,
    handed_over: bool,
    in_stop_block: bool,
    /// The output carried a FOUND row or the fixed start of the "already installed" sentences (D289).
    said_installed: bool,
    tail: Vec<String>,
}

impl Session {
    pub fn new(mode: Mode, service: bool) -> Session {
        Session {
            snapshot: Snapshot {
                steps: initial_steps(service),
                findings: Vec::new(),
                admin_prompt: false,
                outcome: None,
                exit_code: None,
                failed_step: None,
                reason: None,
                distro: DEFAULT_DISTRO.to_string(),
                log_path: None,
            },
            mode,
            service,
            handed_over: false,
            in_stop_block: false,
            said_installed: false,
            tail: Vec::new(),
        }
    }

    fn set(&mut self, id: StepId, state: StepState, detail: &str) {
        if let Some(step) = self.snapshot.steps.iter_mut().find(|s| s.id == id) {
            step.state = state;
            if !detail.is_empty() {
                step.detail = detail.to_string();
            }
        }
    }

    /// The unpack step is the app's own, outside the script.
    pub fn source_done(&mut self, detail: &str) {
        self.set(StepId::Source, StepState::Done, detail);
    }

    pub fn source_failed(&mut self, reason: &str) {
        self.set(StepId::Source, StepState::Failed, reason);
        self.snapshot.failed_step = Some(StepId::Source);
        self.snapshot.reason = Some(reason.to_string());
        self.snapshot.outcome = Some(Outcome::Stopped);
    }

    pub fn opened(&mut self) {
        self.set(StepId::Open, StepState::Done, "");
    }

    pub fn feed(&mut self, raw: &str) {
        let line = parse_line(raw);
        if let Line::Plain(text) = &line {
            if !text.is_empty() {
                self.tail.push(text.clone());
                if self.tail.len() > 6 {
                    self.tail.remove(0);
                }
            }
            if text == "Stopped before changing anything:" {
                self.in_stop_block = true;
            }
            // The sentence of install.ps1 and of install.sh (D289): it is the reason the screen shows.
            if text.starts_with("FreeDuet is already installed")
                || text.starts_with("FreeDuet seems to have been installed")
                || text.starts_with("FreeDuet may already be installed")
            {
                self.said_installed = true;
                if self.snapshot.reason.is_none() {
                    self.snapshot.reason = Some(text.clone());
                }
            }
        }
        match line {
            Line::Finding(f) => {
                if f.state == "FOUND" {
                    self.said_installed = true;
                }
                self.snapshot.findings.push(f);
            }
            Line::AdminYes => self.snapshot.admin_prompt = true,
            Line::Reason(r) => {
                if self.in_stop_block {
                    let joined = match self.snapshot.reason.take() {
                        Some(prev) => format!("{prev} {r}"),
                        None => r,
                    };
                    self.snapshot.reason = Some(joined);
                }
            }
            Line::OpenDistro(d) => self.snapshot.distro = d,
            Line::StepStarts(title) => {
                self.set(StepId::Wsl, StepState::Running, &title);
            }
            Line::HandOver(distro) => {
                self.handed_over = true;
                if !distro.is_empty() {
                    self.snapshot.distro = distro;
                }
                self.set(StepId::Wsl, StepState::Done, "");
                self.set(StepId::Restart, StepState::Skipped, "");
                self.set(StepId::UbuntuUser, StepState::Done, "");
                self.set(
                    StepId::Freeduet,
                    StepState::Running,
                    "install.sh is running inside Ubuntu",
                );
            }
            Line::Plain(_) => {}
        }
    }

    /// Closes the run with the script's exit code and says what each step ended as.
    pub fn finish(&mut self, code: i32) {
        let outcome = if code == 5 && self.said_installed {
            Outcome::AlreadyInstalled
        } else {
            Outcome::from_exit(code)
        };
        self.snapshot.outcome = Some(outcome);
        self.snapshot.exit_code = Some(code);
        self.set(StepId::Check, StepState::Done, "");
        let missing: Vec<String> = self
            .snapshot
            .findings
            .iter()
            .filter(|f| f.state == "MISSING")
            .map(|f| f.area.clone())
            .collect();
        match (self.mode, outcome) {
            (_, Outcome::Done) if self.mode == Mode::Check => {
                self.set(
                    StepId::Wsl,
                    StepState::Skipped,
                    "WSL 2 and Ubuntu are in place",
                );
                self.set(StepId::Restart, StepState::Skipped, "");
                self.set(
                    StepId::UbuntuUser,
                    StepState::Skipped,
                    "Your Ubuntu user exists",
                );
            }
            (_, Outcome::AlreadyInstalled) => {
                // Not a failure and nothing to retry: the screen offers "Open FreeDuet" (D289).
                self.set(StepId::Wsl, StepState::Done, "");
                self.set(StepId::Restart, StepState::Skipped, "");
                self.set(StepId::UbuntuUser, StepState::Done, "");
                self.set(
                    StepId::Freeduet,
                    StepState::Skipped,
                    "FreeDuet is already installed in Ubuntu on this computer. Nothing was changed.",
                );
                if self.snapshot.reason.is_none() {
                    let found = self
                        .snapshot
                        .findings
                        .iter()
                        .find(|f| f.state == "FOUND")
                        .map(|f| f.detail.clone());
                    self.snapshot.reason = Some(found.unwrap_or_else(|| {
                        "FreeDuet is already installed in Ubuntu on this computer.".to_string()
                    }));
                }
            }
            (Mode::Check, Outcome::Gap) => {
                let what = if missing.is_empty() {
                    "Something is missing".to_string()
                } else {
                    format!("Missing: {}", missing.join(", "))
                };
                self.set(StepId::Wsl, StepState::Pending, &what);
            }
            (Mode::Check, Outcome::Restart) | (Mode::Install, Outcome::Restart) => {
                self.set(StepId::Wsl, StepState::Done, "");
                self.set(
                    StepId::Restart,
                    StepState::Waiting,
                    "Restart Windows, then open FreeDuet again. It carries on from here.",
                );
            }
            (_, Outcome::PersonStep) if !self.handed_over => {
                self.set(StepId::Wsl, StepState::Done, "");
                self.set(StepId::Restart, StepState::Skipped, "");
                self.set(
                    StepId::UbuntuUser,
                    StepState::Waiting,
                    "Open Ubuntu, choose a user name and a password there, close it, then press Continue.",
                );
            }
            (Mode::Install, Outcome::Done) => {
                self.set(StepId::Wsl, StepState::Done, "");
                self.set(StepId::Restart, StepState::Skipped, "");
                self.set(StepId::UbuntuUser, StepState::Done, "");
                self.set(StepId::Freeduet, StepState::Done, "");
                if self.service {
                    self.set(StepId::Service, StepState::Done, "");
                }
            }
            (Mode::Install, Outcome::PersonStep) => {
                // install.sh's own status 3: Ubuntu added you to the docker group, which counts at the next login.
                self.set(
                    StepId::Freeduet,
                    StepState::Waiting,
                    "Ubuntu needs a fresh login before it goes on. Press Continue.",
                );
            }
            _ => self.fail(code),
        }
    }

    fn fail(&mut self, code: i32) {
        let running = self
            .snapshot
            .steps
            .iter()
            .find(|s| s.state == StepState::Running)
            .map(|s| s.id);
        let id = running.unwrap_or(if self.handed_over {
            StepId::Freeduet
        } else {
            StepId::Check
        });
        let reason = match self.snapshot.reason.clone() {
            Some(r) => r,
            None if !self.tail.is_empty() => self.tail.join(" "),
            None => format!("The installer stopped with status {code} and printed nothing."),
        };
        self.set(id, StepState::Failed, &reason);
        self.snapshot.failed_step = Some(id);
        self.snapshot.reason = Some(reason);
    }
}

/// Runs a script and hands each printed line to the callback. The tests use a fake; the real one
/// starts PowerShell.
pub trait ScriptRunner {
    fn run(
        &self,
        script: &Path,
        switches: &[&str],
        on_line: &mut dyn FnMut(&str),
    ) -> std::io::Result<i32>;
}

/// The switches for a mode. Nothing else ever reaches the command line from here.
pub fn switches(mode: Mode, service: bool) -> Vec<&'static str> {
    let mut list = match mode {
        Mode::Check => vec!["-Check"],
        Mode::Install => vec!["-Yes"],
    };
    if service && mode == Mode::Install {
        list.push("-Service");
    }
    list
}

/// The folder FreeDuet is unpacked to must be one `install.ps1` and `install-service.sh` accept:
/// a drive path, with no space (the unit file cannot carry one) and not in a OneDrive folder.
pub fn check_folder(path: &str, service: bool) -> Result<(), String> {
    let bytes = path.as_bytes();
    let drive =
        bytes.len() > 3 && bytes[0].is_ascii_alphabetic() && bytes[1] == b':' && bytes[2] == b'\\';
    if !drive {
        return Err(format!(
            "FreeDuet needs a folder on a local drive, not {path}."
        ));
    }
    if path.to_ascii_lowercase().contains("onedrive") {
        return Err("FreeDuet cannot be unpacked into a OneDrive folder.".to_string());
    }
    if service && path.contains(' ') {
        return Err(format!(
            "The folder {path} has a space in it, and the start-by-itself step cannot use that. Untick it, or use a Windows account whose name has no space."
        ));
    }
    Ok(())
}

/// The file inside the unpacked folder that says which bundle it came from (the SHA-256 of the
/// bundled archive). It is written by this app only, last, once the files are in place.
pub const STAMP_FILE: &str = ".freeduet-bundle-stamp";

/// What the folder `<parent>\freeduet` is, compared with the bundle.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum SourceState {
    /// No folder at all: the bundle is unpacked into a new one.
    Missing,
    /// Unpacked by this app from this very bundle.
    Current,
    /// A folder with a stamp that is not this bundle's (an older or a newer installer, a
    /// stamp that is empty or not text, or `install.ps1` gone): an Install run lays the bundle over it.
    Stale,
    /// A folder with `install.ps1` and no stamp: the person's own checkout. Never touched.
    Own,
    /// A folder with neither a stamp nor `install.ps1`: nothing is changed and the person is told.
    Incomplete,
}

fn script_in(folder: &Path) -> PathBuf {
    folder.join("openbot").join("scripts").join("install.ps1")
}

/// The stamp of a bundle: the SHA-256 of the archive file, in hex.
pub fn bundle_stamp(archive: &Path) -> Result<String, String> {
    use sha2::{Digest, Sha256};
    let mut file = std::fs::File::open(archive).map_err(|e| {
        format!("The bundle has no {SOURCE_ARCHIVE} ({e}). Download the installer again.")
    })?;
    let mut hasher = Sha256::new();
    std::io::copy(&mut file, &mut hasher)
        .map_err(|e| format!("Could not read {SOURCE_ARCHIVE}: {e}"))?;
    Ok(hasher
        .finalize()
        .iter()
        .map(|b| format!("{b:02x}"))
        .collect())
}

pub fn source_state(archive: &Path, parent: &Path) -> Result<SourceState, String> {
    let target = parent.join("freeduet");
    if std::fs::symlink_metadata(&target).is_err() {
        return Ok(SourceState::Missing);
    }
    // Bytes, not text: a stamp with invalid UTF-8 is read lossily and so differs from the bundle's.
    match std::fs::read(target.join(STAMP_FILE)) {
        Err(_) if script_in(&target).is_file() => Ok(SourceState::Own),
        Err(_) => Ok(SourceState::Incomplete),
        Ok(found) => Ok(
            if String::from_utf8_lossy(&found).trim() == bundle_stamp(archive)?
                && script_in(&target).is_file()
            {
                SourceState::Current
            } else {
                SourceState::Stale
            },
        ),
    }
}

/// True for a symbolic link, and on Windows for any reparse point (a junction too).
fn is_link(path: &Path) -> bool {
    let Ok(meta) = std::fs::symlink_metadata(path) else {
        return false;
    };
    if meta.file_type().is_symlink() {
        return true;
    }
    #[cfg(windows)]
    {
        use std::os::windows::fs::MetadataExt;
        const REPARSE_POINT: u32 = 0x400;
        return meta.file_attributes() & REPARSE_POINT != 0;
    }
    #[cfg(not(windows))]
    false
}

/// A destination that is a link is never written through: it could lead out of the folder.
fn refuse_link(path: &Path) -> std::io::Result<()> {
    if is_link(path) {
        return Err(std::io::Error::other(format!(
            "{} is a link, and FreeDuet does not write through links",
            path.display()
        )));
    }
    Ok(())
}

/// Copies every file of `from` over `into`, creating folders as needed. It deletes nothing and
/// skips links, so what the install made in the folder and the archive does not hold (`openbot/.env`,
/// `node_modules`, data, logs) stays where it is.
fn overlay(from: &Path, into: &Path) -> std::io::Result<()> {
    refuse_link(into)?;
    std::fs::create_dir_all(into)?;
    for entry in std::fs::read_dir(from)? {
        let entry = entry?;
        let kind = entry.file_type()?;
        let dest = into.join(entry.file_name());
        if kind.is_dir() {
            overlay(&entry.path(), &dest)?;
        } else if kind.is_file() {
            refuse_link(&dest)?;
            std::fs::copy(entry.path(), &dest)?;
        }
    }
    Ok(())
}

/// Unpacks the bundled source to `<parent>\freeduet`. A folder with `install.ps1` and no stamp is
/// the person's own checkout and is not touched. A folder with a stamp is this app's: when
/// `update` is true and the stamp differs from this bundle (or is unreadable, or `install.ps1` is
/// gone), the new files are laid over it, and no file or folder is deleted. A folder with neither
/// stamp nor `install.ps1` is an error and is not changed. Only a folder that does not exist gets
/// the first unpack. Returns the checkout folder.
pub fn ensure_source(archive: &Path, parent: &Path, update: bool) -> Result<PathBuf, String> {
    let target = parent.join("freeduet");
    let state = source_state(archive, parent)?;
    if state == SourceState::Incomplete {
        return Err(format!(
            "The FreeDuet folder {} exists but is incomplete. Move it elsewhere and start again.",
            target.display()
        ));
    }
    match state {
        SourceState::Current | SourceState::Own => return Ok(target),
        SourceState::Stale if !update => return Ok(target),
        _ => {}
    }
    let stamp = bundle_stamp(archive)?;
    let partial = parent.join("freeduet.partial");
    if partial.exists() {
        std::fs::remove_dir_all(&partial)
            .map_err(|e| format!("Could not clear {}: {e}", partial.display()))?;
    }
    std::fs::create_dir_all(&partial)
        .map_err(|e| format!("Could not create {}: {e}", partial.display()))?;
    let file = std::fs::File::open(archive).map_err(|e| {
        format!("The bundle has no {SOURCE_ARCHIVE} ({e}). Download the installer again.")
    })?;
    let mut tar = tar::Archive::new(flate2::read::GzDecoder::new(file));
    // `unpack` skips entries with `..` and strips a leading `/`: nothing lands outside `partial`.
    tar.unpack(&partial)
        .map_err(|e| format!("Could not unpack FreeDuet: {e}"))?;
    let inner = partial.join("freeduet");
    if !script_in(&inner).is_file() {
        let _ = std::fs::remove_dir_all(&partial);
        return Err("The bundled FreeDuet has no install.ps1.".to_string());
    }
    if state == SourceState::Stale {
        overlay(&inner, &target)
            .map_err(|e| format!("Could not update FreeDuet in {}: {e}", target.display()))?;
        // The stamp last: a stop in the middle leaves the old one, and the next run tries again.
        refuse_link(&target.join(STAMP_FILE))
            .and_then(|()| std::fs::write(target.join(STAMP_FILE), &stamp))
            .map_err(|e| format!("Could not write the update stamp: {e}"))?;
    } else {
        std::fs::write(inner.join(STAMP_FILE), &stamp)
            .map_err(|e| format!("Could not write the stamp: {e}"))?;
        std::fs::rename(&inner, &target)
            .map_err(|e| format!("Could not move FreeDuet into place: {e}"))?;
    }
    let _ = std::fs::remove_dir_all(&partial);
    Ok(target)
}

/// PowerShell by its absolute path under the Windows folder, never by name through PATH (a folder
/// earlier in PATH could hold another `powershell.exe`). `system_root` is `%SystemRoot%`.
pub fn powershell_path(system_root: Option<&str>) -> String {
    let root = system_root
        .map(|r| r.trim().trim_end_matches(['\\', '/']))
        .filter(|r| !r.is_empty())
        .unwrap_or("C:\\Windows");
    format!("{root}\\System32\\WindowsPowerShell\\v1.0\\powershell.exe")
}

/// One run: the script, line by line, into the log and into `emit`. `unpacked` is the checkout.
pub fn drive(
    runner: &dyn ScriptRunner,
    checkout: &Path,
    mode: Mode,
    service: bool,
    log: &mut dyn Write,
    emit: &mut dyn FnMut(&Snapshot),
) -> Snapshot {
    let mut session = Session::new(mode, service);
    session.source_done("");
    emit(&session.snapshot);
    let script = checkout.join("openbot").join("scripts").join("install.ps1");
    let list = switches(mode, service);
    let _ = writeln!(log, "$ install.ps1 {}", list.join(" "));
    let result = runner.run(&script, &list, &mut |line| {
        let clean: String = line.chars().filter(|c| *c != '\0').collect();
        let _ = writeln!(log, "{}", clean.trim_end());
        session.feed(&clean);
        emit(&session.snapshot);
    });
    match result {
        Ok(code) => {
            let _ = writeln!(log, "[exit status {code}]");
            session.finish(code);
        }
        Err(e) => {
            let _ = writeln!(log, "[could not start: {e}]");
            session.snapshot.outcome = Some(Outcome::Stopped);
            session.snapshot.reason = Some(format!("Could not start the installer: {e}"));
            session.snapshot.failed_step = Some(StepId::Check);
            session.set(
                StepId::Check,
                StepState::Failed,
                &format!("Could not start: {e}"),
            );
        }
    }
    emit(&session.snapshot);
    session.snapshot
}

/// Real PowerShell, Windows only. No window of its own: its console would flash behind the app.
pub struct PowerShell;

impl ScriptRunner for PowerShell {
    #[cfg(windows)]
    fn run(
        &self,
        script: &Path,
        switches: &[&str],
        on_line: &mut dyn FnMut(&str),
    ) -> std::io::Result<i32> {
        use std::io::{BufRead, BufReader};
        use std::os::windows::process::CommandExt;
        use std::process::{Command, Stdio};
        const CREATE_NO_WINDOW: u32 = 0x0800_0000;
        let mut child = Command::new(powershell_path(std::env::var("SystemRoot").ok().as_deref()))
            .args(["-NoProfile", "-ExecutionPolicy", "Bypass", "-File"])
            .arg(script)
            .args(switches)
            .stdin(Stdio::null())
            .stdout(Stdio::piped())
            .stderr(Stdio::piped())
            .creation_flags(CREATE_NO_WINDOW)
            .spawn()?;
        let stderr = child.stderr.take();
        let reader = std::thread::spawn(move || {
            let mut collected = Vec::new();
            if let Some(err) = stderr {
                for line in BufReader::new(err).split(b'\n').map_while(Result::ok) {
                    collected.push(String::from_utf8_lossy(&line).to_string());
                }
            }
            collected
        });
        if let Some(out) = child.stdout.take() {
            for line in BufReader::new(out).split(b'\n').map_while(Result::ok) {
                on_line(&String::from_utf8_lossy(&line));
            }
        }
        let status = child.wait()?;
        for line in reader.join().unwrap_or_default() {
            on_line(&line);
        }
        Ok(status.code().unwrap_or(1))
    }

    #[cfg(not(windows))]
    fn run(&self, _: &Path, _: &[&str], _: &mut dyn FnMut(&str)) -> std::io::Result<i32> {
        Err(std::io::Error::new(
            std::io::ErrorKind::Unsupported,
            "The guided install runs on Windows only.",
        ))
    }
}

#[cfg(test)]
mod tests;
