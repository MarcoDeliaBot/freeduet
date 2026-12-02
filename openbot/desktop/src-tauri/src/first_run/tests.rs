//! The first-run flow with a fake `install.ps1`: the lines are the ones `Format-InstallerPlan` and
//! `Invoke-Installer` print, and the last test pins each of them to the script's own text so that a
//! reworded script fails here rather than on a person's computer.

use super::*;
use std::cell::RefCell;

struct Fake {
    lines: Vec<&'static str>,
    code: i32,
    seen: RefCell<Vec<Vec<String>>>,
}

impl Fake {
    fn new(lines: Vec<&'static str>, code: i32) -> Fake {
        Fake {
            lines,
            code,
            seen: RefCell::new(Vec::new()),
        }
    }
}

impl ScriptRunner for Fake {
    fn run(
        &self,
        script: &Path,
        sw: &[&str],
        on_line: &mut dyn FnMut(&str),
    ) -> std::io::Result<i32> {
        let mut argv = vec![script.display().to_string()];
        argv.extend(sw.iter().map(|s| s.to_string()));
        self.seen.borrow_mut().push(argv);
        for line in &self.lines {
            on_line(line);
        }
        Ok(self.code)
    }
}

struct Broken;
impl ScriptRunner for Broken {
    fn run(&self, _: &Path, _: &[&str], _: &mut dyn FnMut(&str)) -> std::io::Result<i32> {
        Err(std::io::Error::new(
            std::io::ErrorKind::NotFound,
            "powershell.exe was not found",
        ))
    }
}

const THIS_COMPUTER: [&str; 6] = [
    "",
    "This computer",
    "  Windows        ok        Windows 11 (build 26100)",
    "  Rights         ok        standard user",
    "  WSL            ok        installed; default version 2",
    "  Ubuntu         MISSING   no Ubuntu is installed",
];

fn run(fake: &dyn ScriptRunner, mode: Mode, service: bool) -> (Snapshot, String, usize) {
    let mut log: Vec<u8> = Vec::new();
    let mut emitted = 0usize;
    let snap = drive(
        fake,
        Path::new("C:\\fd\\freeduet"),
        mode,
        service,
        &mut log,
        &mut |_| emitted += 1,
    );
    (snap, String::from_utf8(log).unwrap(), emitted)
}

fn state(s: &Snapshot, id: StepId) -> StepState {
    s.steps.iter().find(|x| x.id == id).unwrap().state
}

fn detail(s: &Snapshot, id: StepId) -> String {
    s.steps.iter().find(|x| x.id == id).unwrap().detail.clone()
}

#[test]
fn a_finding_a_step_and_the_hand_over_are_read() {
    assert_eq!(
        parse_line("  Ubuntu         MISSING   no Ubuntu is installed"),
        Line::Finding(Finding {
            area: "Ubuntu".into(),
            state: "MISSING".into(),
            detail: "no Ubuntu is installed".into()
        })
    );
    assert_eq!(
        parse_line("Step: Install WSL and Ubuntu"),
        Line::StepStarts("Install WSL and Ubuntu".into())
    );
    assert_eq!(
        parse_line("Handing over to install.sh inside Ubuntu-24.04. Its output follows."),
        Line::HandOver("Ubuntu-24.04".into())
    );
    assert_eq!(
        parse_line("   Administrator rights: yes (Windows asks you first)"),
        Line::AdminYes
    );
    assert_eq!(
        parse_line("  - Do not run this script as administrator."),
        Line::Reason("Do not run this script as administrator.".into())
    );
    assert_eq!(
        parse_line("  1. Open Ubuntu-24.04 from the Start menu."),
        Line::OpenDistro("Ubuntu-24.04".into())
    );
    assert_eq!(
        parse_line("Nothing was changed.\r"),
        Line::Plain("Nothing was changed.".into())
    );
    // A sentence that merely starts with two spaces is not a finding.
    assert!(matches!(
        parse_line("  This is a sentence that is long enough to pass the length"),
        Line::Plain(_)
    ));
}

#[test]
fn check_with_a_gap_names_what_is_missing_and_warns_about_the_prompt_in_advance() {
    let mut lines = THIS_COMPUTER.to_vec();
    lines.extend([
        "",
        "What I would do (-Check changes nothing):",
        "1. Install WSL and Ubuntu-24.04",
        "   Administrator rights: yes (Windows asks you first)",
        "Not ready yet. This was only a check: nothing was changed.",
    ]);
    let fake = Fake::new(lines, 2);
    let (snap, log, emitted) = run(&fake, Mode::Check, false);
    assert_eq!(snap.outcome, Some(Outcome::Gap));
    assert!(
        snap.admin_prompt,
        "the screen must be able to say it before the button"
    );
    assert_eq!(snap.findings.len(), 4);
    assert_eq!(state(&snap, StepId::Check), StepState::Done);
    assert_eq!(state(&snap, StepId::Wsl), StepState::Pending);
    assert_eq!(detail(&snap, StepId::Wsl), "Missing: Ubuntu");
    assert_eq!(fake.seen.borrow()[0][1..], ["-Check".to_string()]);
    assert!(log.contains("$ install.ps1 -Check") && log.contains("[exit status 2]"));
    assert!(emitted > 5, "the screen is told after every line");
}

#[test]
fn check_with_nothing_missing_skips_the_windows_steps() {
    let fake = Fake::new(vec!["Nothing is missing on Windows."], 0);
    let (snap, _, _) = run(&fake, Mode::Check, false);
    assert_eq!(snap.outcome, Some(Outcome::Done));
    for id in [StepId::Wsl, StepId::Restart, StepId::UbuntuUser] {
        assert_eq!(state(&snap, id), StepState::Skipped);
    }
    assert_eq!(state(&snap, StepId::Freeduet), StepState::Pending);
}

#[test]
fn a_blocked_check_shows_the_reason_and_names_the_failed_step() {
    let fake = Fake::new(
        vec![
            "Stopped before changing anything:",
            "  - Do not run this script as administrator.",
            "  - Virtualisation is off in the firmware.",
            "Nothing was changed.",
        ],
        1,
    );
    let (snap, _, _) = run(&fake, Mode::Check, false);
    assert_eq!(snap.outcome, Some(Outcome::Stopped));
    assert_eq!(snap.failed_step, Some(StepId::Check));
    assert_eq!(
        snap.reason.as_deref(),
        Some("Do not run this script as administrator. Virtualisation is off in the firmware.")
    );
    assert_eq!(state(&snap, StepId::Check), StepState::Failed);
}

#[test]
fn install_that_needs_a_restart_waits_on_the_restart_step_and_carries_on_after() {
    let fake = Fake::new(
        vec![
            "-Yes given: going ahead without asking.",
            "Step: Install WSL and Ubuntu-24.04",
            "Windows is asking for administrator permission. The step runs in its own window; wait until that window closes.",
            "Restart Windows now. WSL needs one restart after its first install.",
        ],
        4,
    );
    let (snap, _, _) = run(&fake, Mode::Install, false);
    assert_eq!(snap.outcome, Some(Outcome::Restart));
    assert_eq!(state(&snap, StepId::Wsl), StepState::Done);
    assert_eq!(state(&snap, StepId::Restart), StepState::Waiting);
    assert!(detail(&snap, StepId::Restart).contains("open FreeDuet again"));
    assert_eq!(snap.failed_step, None);
    assert_eq!(fake.seen.borrow()[0][1..], ["-Yes".to_string()]);
}

#[test]
fn the_ubuntu_user_step_is_the_persons_and_names_the_distribution() {
    let fake = Fake::new(
        vec![
            "One step is left, and only you can do it:",
            "  1. Open Ubuntu-24.04 from the Start menu.",
            "  2. In the window that opens, create your Ubuntu user name and password. You choose them; this script never sees them.",
        ],
        3,
    );
    let (snap, _, _) = run(&fake, Mode::Install, false);
    assert_eq!(snap.outcome, Some(Outcome::PersonStep));
    assert_eq!(state(&snap, StepId::UbuntuUser), StepState::Waiting);
    assert_eq!(state(&snap, StepId::Restart), StepState::Skipped);
    assert_eq!(snap.distro, "Ubuntu-24.04");
}

#[test]
fn a_full_install_with_the_service_ticked_ends_with_every_step_done_but_the_page() {
    let fake = Fake::new(
        vec![
            "Handing over to install.sh inside Ubuntu-24.04. Its output follows.",
            "Step 1 of 4: Start Docker",
        ],
        0,
    );
    let (snap, _, _) = run(&fake, Mode::Install, true);
    assert_eq!(
        fake.seen.borrow()[0][1..],
        ["-Yes".to_string(), "-Service".to_string()]
    );
    for id in [
        StepId::Check,
        StepId::Source,
        StepId::Wsl,
        StepId::Freeduet,
        StepId::Service,
    ] {
        assert_eq!(state(&snap, id), StepState::Done, "{id:?}");
    }
    assert_eq!(
        state(&snap, StepId::Open),
        StepState::Pending,
        "the page opens when the app does it"
    );
}

#[test]
fn the_service_row_exists_only_when_ticked() {
    assert!(!initial_steps(false).iter().any(|s| s.id == StepId::Service));
    assert!(initial_steps(true).iter().any(|s| s.id == StepId::Service));
    assert_eq!(
        switches(Mode::Check, true),
        vec!["-Check"],
        "a check never carries the service switch"
    );
    assert_eq!(switches(Mode::Install, false), vec!["-Yes"]);
}

#[test]
fn install_sh_status_three_after_the_hand_over_asks_for_one_more_run() {
    let fake = Fake::new(
        vec!["Handing over to install.sh inside Ubuntu-24.04. Its output follows."],
        3,
    );
    let (snap, _, _) = run(&fake, Mode::Install, false);
    assert_eq!(state(&snap, StepId::Freeduet), StepState::Waiting);
    assert_eq!(state(&snap, StepId::UbuntuUser), StepState::Done);
}

#[test]
fn a_failure_in_install_sh_names_the_step_the_reason_and_keeps_the_log() {
    let fake = Fake::new(
        vec![
            "Handing over to install.sh inside Ubuntu-24.04. Its output follows.",
            "Step 3 of 4: Start Docker",
            "Docker is not running and systemd is off. Turn systemd on, then run this again.",
        ],
        1,
    );
    let (snap, log, _) = run(&fake, Mode::Install, false);
    assert_eq!(snap.outcome, Some(Outcome::Stopped));
    assert_eq!(snap.failed_step, Some(StepId::Freeduet));
    assert!(snap.reason.as_deref().unwrap().contains("systemd is off"));
    assert_eq!(state(&snap, StepId::Freeduet), StepState::Failed);
    assert!(log.contains("systemd is off") && log.contains("[exit status 1]"));
}

#[test]
fn a_refused_administrator_prompt_is_a_failure_of_the_windows_step_with_the_scripts_words() {
    let fake = Fake::new(
        vec![
            "Step: Install WSL and Ubuntu-24.04",
            "Could not run wsl --install: The operation was canceled by the user. Nothing was installed. If you refused Windows' permission prompt, run this again and accept it.",
        ],
        1,
    );
    let (snap, _, _) = run(&fake, Mode::Install, false);
    assert_eq!(snap.failed_step, Some(StepId::Wsl));
    assert!(snap.reason.unwrap().contains("accept it"));
}

#[test]
fn powershell_that_cannot_start_is_a_failed_check_not_a_panic() {
    let (snap, log, _) = run(&Broken, Mode::Check, false);
    assert_eq!(state(&snap, StepId::Check), StepState::Failed);
    assert!(snap
        .reason
        .unwrap()
        .contains("powershell.exe was not found"));
    assert!(log.contains("[could not start"));
}

#[test]
fn an_unknown_exit_status_is_a_failure_with_its_number() {
    let fake = Fake::new(vec![], 9);
    let (snap, _, _) = run(&fake, Mode::Install, false);
    assert_eq!(snap.outcome, Some(Outcome::Other));
    assert!(snap.reason.unwrap().contains("status 9"));
}

#[test]
fn the_folder_must_be_one_the_scripts_accept() {
    assert!(check_folder("C:\\Users\\jane\\AppData\\Local\\FreeDuet", true).is_ok());
    assert!(check_folder("\\\\server\\share\\FreeDuet", false).is_err());
    assert!(check_folder("C:\\Users\\jane\\OneDrive\\FreeDuet", false).is_err());
    assert!(check_folder("C:\\Users\\Jane Doe\\AppData\\Local\\FreeDuet", false).is_ok());
    let err = check_folder("C:\\Users\\Jane Doe\\AppData\\Local\\FreeDuet", true).unwrap_err();
    assert!(err.contains("space"));
}

fn scratch(name: &str) -> PathBuf {
    let dir = std::env::temp_dir().join(format!("fd-first-run-{name}-{}", std::process::id()));
    let _ = std::fs::remove_dir_all(&dir);
    std::fs::create_dir_all(&dir).unwrap();
    dir
}

fn archive(path: &Path, files: &[(&str, &str)]) {
    let gz = flate2::write::GzEncoder::new(
        std::fs::File::create(path).unwrap(),
        flate2::Compression::fast(),
    );
    let mut builder = tar::Builder::new(gz);
    for (name, body) in files {
        let mut header = tar::Header::new_gnu();
        header.set_size(body.len() as u64);
        header.set_mode(0o644);
        header.set_cksum();
        builder
            .append_data(&mut header, name, body.as_bytes())
            .unwrap();
    }
    builder.into_inner().unwrap().finish().unwrap();
}

#[test]
fn the_bundled_source_is_unpacked_once_and_a_folder_that_is_there_is_never_overwritten() {
    let dir = scratch("unpack");
    let tgz = dir.join(SOURCE_ARCHIVE);
    archive(
        &tgz,
        &[
            ("freeduet/openbot/scripts/install.ps1", "# v1"),
            ("freeduet/README.md", "x"),
        ],
    );
    let parent = dir.join("FreeDuet");
    std::fs::create_dir_all(&parent).unwrap();
    let root = ensure_source(&tgz, &parent, true).unwrap();
    assert_eq!(
        std::fs::read_to_string(root.join("openbot/scripts/install.ps1")).unwrap(),
        "# v1"
    );
    assert!(!parent.join("freeduet.partial").exists());
    // The person takes the folder over (no stamp, as a checkout of his own); a second start must not touch it.
    std::fs::remove_file(root.join(STAMP_FILE)).unwrap();
    std::fs::write(root.join("openbot/scripts/install.ps1"), "# mine").unwrap();
    archive(&tgz, &[("freeduet/openbot/scripts/install.ps1", "# v2")]);
    let again = ensure_source(&tgz, &parent, true).unwrap();
    assert_eq!(
        std::fs::read_to_string(again.join("openbot/scripts/install.ps1")).unwrap(),
        "# mine"
    );
    let _ = std::fs::remove_dir_all(&dir);
}

#[test]
fn a_bundle_without_the_script_or_the_archive_fails_with_a_sentence() {
    let dir = scratch("broken");
    let parent = dir.join("FreeDuet");
    std::fs::create_dir_all(&parent).unwrap();
    assert!(ensure_source(&dir.join("missing.tar.gz"), &parent, true)
        .unwrap_err()
        .contains("Download the installer again"));
    let tgz = dir.join(SOURCE_ARCHIVE);
    archive(&tgz, &[("freeduet/README.md", "x")]);
    assert!(ensure_source(&tgz, &parent, true)
        .unwrap_err()
        .contains("no install.ps1"));
    let _ = std::fs::remove_dir_all(&dir);
}

#[test]
fn every_line_the_parser_waits_for_is_still_in_the_script() {
    let script = include_str!("../../../../scripts/install.ps1");
    for needle in [
        "'  {0,-14} {1,-9} {2}'",
        "\"Step: $($step.Title)\"",
        "Handing over to install.sh inside $($plan.Handover.Distro).",
        "Administrator rights: $adminText",
        "'yes (Windows asks you first)'",
        "'Stopped before changing anything:'",
        "\"  - $block\"",
        "\"  1. Open $Distro from the Start menu.\"",
    ] {
        assert!(
            script.contains(needle),
            "install.ps1 no longer prints: {needle}"
        );
    }
    for state in FINDING_STATES {
        if state != "LOW" {
            assert!(
                script.contains(&format!("State = '{state}'")),
                "no finding state {state}"
            );
        }
    }
    assert!(script.contains("return 4") && script.contains("'Restart'    { return 4 }"));
    assert!(script.contains("'AlreadyInstalled' { return 5 }"));
    assert!(script.contains("FreeDuet is already installed in Ubuntu on this computer ("));
}

#[test]
fn an_installed_freeduet_is_found_in_a_check_and_offers_open_not_a_retry() {
    let fake = Fake::new(
        vec![
            "This computer",
            "  WSL            ok        installed; default version 2",
            "  FreeDuet       FOUND     already installed in Ubuntu: a container named freeduet-server-1",
            "",
            "FreeDuet is already installed in Ubuntu on this computer (a container named freeduet-server-1). Open it at http://localhost:3010, or use 'FreeDuet is already installed on this computer'. Nothing was changed.",
        ],
        5,
    );
    let (snap, _, _) = run(&fake, Mode::Check, false);
    assert_eq!(snap.outcome, Some(Outcome::AlreadyInstalled));
    assert_eq!(snap.exit_code, Some(5));
    // Not a failure: no failed step, so no "Try this step again".
    assert_eq!(snap.failed_step, None);
    assert!(snap.steps.iter().all(|s| s.state != StepState::Failed));
    assert_eq!(state(&snap, StepId::Freeduet), StepState::Skipped);
    assert!(snap
        .findings
        .iter()
        .any(|f| f.state == "FOUND" && f.area == "FreeDuet"));
    assert!(snap.reason.unwrap().contains("freeduet-server-1"));
}

#[test]
fn install_sh_status_five_after_the_hand_over_is_the_same_stop() {
    let fake = Fake::new(
        vec![
            "Handing over to install.sh inside Ubuntu. Its output follows.",
            "FreeDuet is already installed in Ubuntu on this computer (a FreeDuet folder at /srv/fd/freeduet). Open it at http://localhost:3010, or use 'FreeDuet is already installed on this computer'. Nothing was changed.",
        ],
        5,
    );
    let (snap, _, _) = run(&fake, Mode::Install, true);
    assert_eq!(snap.outcome, Some(Outcome::AlreadyInstalled));
    assert_eq!(snap.failed_step, None);
    assert!(snap.reason.unwrap().contains("/srv/fd/freeduet"));
    assert_eq!(Outcome::from_exit(6), Outcome::Other);
}

#[test]
fn the_first_run_never_touches_a_login_a_password_or_a_windows_setting() {
    let source = include_str!("../first_run.rs");
    let code = source.split("#[cfg(test)]").next().unwrap();
    for word in [
        "credential",
        ".claude",
        "SendKeys",
        "Read-Host",
        "ConvertTo-SecureString",
        "Set-ExecutionPolicy",
        "reg add",
        "shutdown",
        "Restart-Computer",
        "Start-Process",
        "RunAs",
    ] {
        // The doc comment says what it never does; only the code below the header counts.
        let body = code.split("use serde::Serialize;").nth(1).unwrap();
        let outside_comments: String = body
            .lines()
            .filter(|l| !l.trim_start().starts_with("//"))
            .collect::<Vec<_>>()
            .join("\n");
        assert!(
            !outside_comments.contains(word),
            "first_run.rs code mentions {word}"
        );
    }
}

const SCRIPT: &str = "freeduet/openbot/scripts/install.ps1";

fn unpacked(name: &str, files: &[(&str, &str)]) -> (PathBuf, PathBuf, PathBuf) {
    let dir = scratch(name);
    let tgz = dir.join(SOURCE_ARCHIVE);
    archive(&tgz, files);
    let parent = dir.join("FreeDuet");
    std::fs::create_dir_all(&parent).unwrap();
    (dir, tgz, parent)
}

#[test]
fn a_different_stamp_updates_the_source_and_keeps_what_the_install_made() {
    let (dir, tgz, parent) = unpacked("update", &[(SCRIPT, "# v1"), ("freeduet/README.md", "one")]);
    let root = ensure_source(&tgz, &parent, true).unwrap();
    // What install.sh and the stack leave in the folder: not in the archive.
    std::fs::write(root.join("openbot/.env"), "SECRET=kept").unwrap();
    std::fs::create_dir_all(root.join("openbot/node_modules/x")).unwrap();
    std::fs::write(root.join("openbot/node_modules/x/i.js"), "kept").unwrap();
    std::fs::create_dir_all(root.join("logs")).unwrap();
    std::fs::write(root.join("logs/a.log"), "kept").unwrap();
    let old_stamp = std::fs::read_to_string(root.join(STAMP_FILE)).unwrap();
    archive(
        &tgz,
        &[
            (SCRIPT, "# v2"),
            ("freeduet/README.md", "two"),
            ("freeduet/docs/new.md", "new"),
        ],
    );
    assert_eq!(source_state(&tgz, &parent).unwrap(), SourceState::Stale);
    // A check never changes the source.
    ensure_source(&tgz, &parent, false).unwrap();
    assert_eq!(
        std::fs::read_to_string(root.join("README.md")).unwrap(),
        "one"
    );
    let root = ensure_source(&tgz, &parent, true).unwrap();
    assert_eq!(
        std::fs::read_to_string(root.join("openbot/scripts/install.ps1")).unwrap(),
        "# v2"
    );
    assert_eq!(
        std::fs::read_to_string(root.join("README.md")).unwrap(),
        "two"
    );
    assert_eq!(
        std::fs::read_to_string(root.join("docs/new.md")).unwrap(),
        "new"
    );
    assert_eq!(
        std::fs::read_to_string(root.join("openbot/.env")).unwrap(),
        "SECRET=kept"
    );
    assert_eq!(
        std::fs::read_to_string(root.join("openbot/node_modules/x/i.js")).unwrap(),
        "kept"
    );
    assert_eq!(
        std::fs::read_to_string(root.join("logs/a.log")).unwrap(),
        "kept"
    );
    assert_ne!(
        std::fs::read_to_string(root.join(STAMP_FILE)).unwrap(),
        old_stamp
    );
    assert_eq!(source_state(&tgz, &parent).unwrap(), SourceState::Current);
    assert!(!parent.join("freeduet.partial").exists());
    let _ = std::fs::remove_dir_all(&dir);
}

#[test]
fn a_folder_with_no_stamp_is_never_touched_even_when_asked_to_update() {
    let (dir, tgz, parent) = unpacked("nostamp", &[(SCRIPT, "# bundle")]);
    let own = parent.join("freeduet/openbot/scripts");
    std::fs::create_dir_all(&own).unwrap();
    std::fs::write(own.join("install.ps1"), "# my checkout").unwrap();
    assert_eq!(source_state(&tgz, &parent).unwrap(), SourceState::Own);
    ensure_source(&tgz, &parent, true).unwrap();
    assert_eq!(
        std::fs::read_to_string(own.join("install.ps1")).unwrap(),
        "# my checkout"
    );
    assert!(!parent.join("freeduet").join(STAMP_FILE).exists());
    let _ = std::fs::remove_dir_all(&dir);
}

#[test]
fn the_same_stamp_unpacks_nothing() {
    let (dir, tgz, parent) = unpacked("same", &[(SCRIPT, "# v1")]);
    let root = ensure_source(&tgz, &parent, true).unwrap();
    std::fs::write(root.join("openbot/scripts/install.ps1"), "# edited").unwrap();
    assert_eq!(source_state(&tgz, &parent).unwrap(), SourceState::Current);
    ensure_source(&tgz, &parent, true).unwrap();
    assert_eq!(
        std::fs::read_to_string(root.join("openbot/scripts/install.ps1")).unwrap(),
        "# edited"
    );
    let _ = std::fs::remove_dir_all(&dir);
}

/// An archive whose entry names are written byte for byte, as a hostile one would be.
fn raw_archive(path: &Path, files: &[(&[u8], &str)]) {
    let gz = flate2::write::GzEncoder::new(
        std::fs::File::create(path).unwrap(),
        flate2::Compression::fast(),
    );
    let mut builder = tar::Builder::new(gz);
    for (name, body) in files {
        let mut header = tar::Header::new_gnu();
        header.as_old_mut().name[..name.len()].copy_from_slice(name);
        header.set_size(body.len() as u64);
        header.set_mode(0o644);
        header.set_entry_type(tar::EntryType::Regular);
        header.set_cksum();
        builder.append(&header, body.as_bytes()).unwrap();
    }
    builder.into_inner().unwrap().finish().unwrap();
}

#[test]
fn a_hostile_archive_writes_nothing_outside_the_target() {
    let dir = scratch("hostile");
    let tgz = dir.join(SOURCE_ARCHIVE);
    let parent = dir.join("FreeDuet");
    std::fs::create_dir_all(&parent).unwrap();
    let absolute = dir.join("absolute-escape.txt");
    let absolute_name = absolute.to_str().unwrap().as_bytes().to_vec();
    raw_archive(
        &tgz,
        &[
            (SCRIPT.as_bytes(), "# v1"),
            (b"freeduet/../../escape.txt", "x"),
            (b"../escape2.txt", "x"),
            (&absolute_name, "x"),
        ],
    );
    let _ = ensure_source(&tgz, &parent, true);
    assert!(!dir.join("escape.txt").exists());
    assert!(!dir.join("escape2.txt").exists());
    assert!(!parent.join("escape.txt").exists());
    assert!(!parent.join("escape2.txt").exists());
    assert!(
        !absolute.exists(),
        "an absolute entry wrote to its own path"
    );
    // Everything that exists under the scratch folder is inside the folders the app made.
    for entry in std::fs::read_dir(&dir).unwrap() {
        let name = entry.unwrap().file_name().to_string_lossy().to_string();
        assert!(name == "FreeDuet" || name == SOURCE_ARCHIVE, "stray {name}");
    }
    let _ = std::fs::remove_dir_all(&dir);
}

#[test]
fn a_partial_folder_left_by_a_crash_is_cleared_and_the_unpack_retried() {
    let (dir, tgz, parent) = unpacked("partial", &[(SCRIPT, "# v1")]);
    let partial = parent.join("freeduet.partial");
    std::fs::create_dir_all(partial.join("freeduet/junk")).unwrap();
    std::fs::write(partial.join("freeduet/junk/half.txt"), "half").unwrap();
    let root = ensure_source(&tgz, &parent, true).unwrap();
    assert!(root.join("openbot/scripts/install.ps1").is_file());
    assert!(!root.join("junk").exists());
    assert!(!partial.exists());
    let _ = std::fs::remove_dir_all(&dir);
}

#[test]
fn powershell_is_started_by_its_absolute_path() {
    assert_eq!(
        powershell_path(Some("D:\\Win")),
        "D:\\Win\\System32\\WindowsPowerShell\\v1.0\\powershell.exe"
    );
    assert_eq!(
        powershell_path(Some("C:\\Windows\\")),
        "C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe"
    );
    for missing in [None, Some(""), Some("  ")] {
        assert_eq!(
            powershell_path(missing),
            "C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe"
        );
    }
}

#[test]
fn a_stamped_folder_whose_script_is_gone_is_restored_by_an_install_and_never_deleted() {
    let (dir, tgz, parent) = unpacked("gone", &[(SCRIPT, "# v1"), ("freeduet/README.md", "one")]);
    let root = ensure_source(&tgz, &parent, true).unwrap();
    std::fs::write(root.join("openbot/.env"), "SECRET=kept").unwrap();
    std::fs::create_dir_all(root.join("openbot/node_modules")).unwrap();
    std::fs::write(root.join("openbot/node_modules/i.js"), "kept").unwrap();
    std::fs::remove_file(root.join("openbot/scripts/install.ps1")).unwrap();
    assert_eq!(source_state(&tgz, &parent).unwrap(), SourceState::Stale);
    // A check changes nothing.
    ensure_source(&tgz, &parent, false).unwrap();
    assert!(!root.join("openbot/scripts/install.ps1").exists());
    assert_eq!(
        std::fs::read_to_string(root.join("openbot/.env")).unwrap(),
        "SECRET=kept"
    );
    // An install restores the script and keeps everything else.
    ensure_source(&tgz, &parent, true).unwrap();
    assert_eq!(
        std::fs::read_to_string(root.join("openbot/scripts/install.ps1")).unwrap(),
        "# v1"
    );
    assert_eq!(
        std::fs::read_to_string(root.join("openbot/.env")).unwrap(),
        "SECRET=kept"
    );
    assert_eq!(
        std::fs::read_to_string(root.join("openbot/node_modules/i.js")).unwrap(),
        "kept"
    );
    let _ = std::fs::remove_dir_all(&dir);
}

#[test]
fn a_folder_with_no_stamp_and_no_script_is_an_error_and_nothing_changes() {
    let (dir, tgz, parent) = unpacked("incomplete", &[(SCRIPT, "# v1")]);
    let root = parent.join("freeduet");
    std::fs::create_dir_all(root.join("openbot")).unwrap();
    std::fs::write(root.join("openbot/.env"), "SECRET=kept").unwrap();
    assert_eq!(
        source_state(&tgz, &parent).unwrap(),
        SourceState::Incomplete
    );
    for update in [false, true] {
        let err = ensure_source(&tgz, &parent, update).unwrap_err();
        assert!(err.contains("exists but is incomplete. Move it elsewhere and start again."));
        assert_eq!(
            std::fs::read_to_string(root.join("openbot/.env")).unwrap(),
            "SECRET=kept"
        );
        assert!(!root.join("openbot/scripts").exists());
        assert!(!root.join(STAMP_FILE).exists());
    }
    let _ = std::fs::remove_dir_all(&dir);
}

#[test]
fn a_garbage_stamp_counts_as_old_an_install_overlays_and_a_check_changes_nothing() {
    for (n, garbage) in ["", "abc", "not a hash \u{1F600}\n\n"].iter().enumerate() {
        let (dir, tgz, parent) = unpacked(&format!("garbage{n}"), &[(SCRIPT, "# v1")]);
        let root = ensure_source(&tgz, &parent, true).unwrap();
        let good = std::fs::read_to_string(root.join(STAMP_FILE)).unwrap();
        std::fs::write(root.join("openbot/.env"), "SECRET=kept").unwrap();
        std::fs::write(root.join("openbot/scripts/install.ps1"), "# edited").unwrap();
        std::fs::write(root.join(STAMP_FILE), garbage).unwrap();
        assert_eq!(source_state(&tgz, &parent).unwrap(), SourceState::Stale);
        ensure_source(&tgz, &parent, false).unwrap();
        assert_eq!(
            &std::fs::read_to_string(root.join(STAMP_FILE)).unwrap(),
            garbage
        );
        assert_eq!(
            std::fs::read_to_string(root.join("openbot/scripts/install.ps1")).unwrap(),
            "# edited"
        );
        ensure_source(&tgz, &parent, true).unwrap();
        assert_eq!(
            std::fs::read_to_string(root.join(STAMP_FILE)).unwrap(),
            good
        );
        assert_eq!(
            std::fs::read_to_string(root.join("openbot/scripts/install.ps1")).unwrap(),
            "# v1"
        );
        assert_eq!(
            std::fs::read_to_string(root.join("openbot/.env")).unwrap(),
            "SECRET=kept"
        );
        let _ = std::fs::remove_dir_all(&dir);
    }
}

#[cfg(unix)]
#[test]
fn an_update_never_writes_through_a_link_in_the_target() {
    let (dir, tgz, parent) = unpacked("link", &[(SCRIPT, "# v1"), ("freeduet/README.md", "one")]);
    let root = ensure_source(&tgz, &parent, true).unwrap();
    archive(&tgz, &[(SCRIPT, "# v2"), ("freeduet/README.md", "two")]);
    // README.md in the target becomes a link to a file outside the folder.
    let outside = dir.join("outside.txt");
    std::fs::write(&outside, "outside").unwrap();
    std::fs::remove_file(root.join("README.md")).unwrap();
    std::os::unix::fs::symlink(&outside, root.join("README.md")).unwrap();
    let err = ensure_source(&tgz, &parent, true).unwrap_err();
    assert!(err.contains("link"), "{err}");
    assert_eq!(std::fs::read_to_string(&outside).unwrap(), "outside");
    // A folder in the target that is a link is refused too.
    std::fs::remove_file(root.join("README.md")).unwrap();
    let elsewhere = dir.join("elsewhere");
    std::fs::create_dir_all(&elsewhere).unwrap();
    std::fs::remove_dir_all(root.join("openbot")).unwrap();
    std::os::unix::fs::symlink(&elsewhere, root.join("openbot")).unwrap();
    assert!(ensure_source(&tgz, &parent, true).is_err());
    assert_eq!(std::fs::read_dir(&elsewhere).unwrap().count(), 0);
    let _ = std::fs::remove_dir_all(&dir);
}

#[test]
fn a_stamp_with_invalid_utf8_counts_as_old_an_install_overlays_and_keeps_env() {
    let (dir, tgz, parent) = unpacked("badutf8", &[(SCRIPT, "# v1")]);
    let root = ensure_source(&tgz, &parent, true).unwrap();
    let good = std::fs::read_to_string(root.join(STAMP_FILE)).unwrap();
    std::fs::write(root.join("openbot/.env"), "SECRET=kept").unwrap();
    std::fs::write(root.join("openbot/scripts/install.ps1"), "# edited").unwrap();
    let junk: &[u8] = &[0xff, 0xfe, 0x00, 0xc3, 0x28, 0x80];
    std::fs::write(root.join(STAMP_FILE), junk).unwrap();
    assert_eq!(source_state(&tgz, &parent).unwrap(), SourceState::Stale);
    ensure_source(&tgz, &parent, false).unwrap();
    assert_eq!(std::fs::read(root.join(STAMP_FILE)).unwrap(), junk);
    assert_eq!(
        std::fs::read_to_string(root.join("openbot/scripts/install.ps1")).unwrap(),
        "# edited"
    );
    ensure_source(&tgz, &parent, true).unwrap();
    assert_eq!(
        std::fs::read_to_string(root.join(STAMP_FILE)).unwrap(),
        good
    );
    assert_eq!(
        std::fs::read_to_string(root.join("openbot/scripts/install.ps1")).unwrap(),
        "# v1"
    );
    assert_eq!(
        std::fs::read_to_string(root.join("openbot/.env")).unwrap(),
        "SECRET=kept"
    );
    let _ = std::fs::remove_dir_all(&dir);
}

#[test]
fn status_five_with_no_installed_text_is_a_failure_not_an_installed_freeduet() {
    // Windows' ACCESS_DENIED: a failing wsl.exe or powershell.exe.
    let fake = Fake::new(vec!["Access is denied."], 5);
    let (snap, _, _) = run(&fake, Mode::Install, false);
    assert_eq!(snap.outcome, Some(Outcome::Other));
    assert!(snap.failed_step.is_some());
    assert!(snap.steps.iter().any(|s| s.state == StepState::Failed));
    assert_eq!(Outcome::from_exit(5), Outcome::Other);
}

#[test]
fn a_leftover_that_is_not_running_is_the_same_stop_with_its_own_words() {
    let fake = Fake::new(
        vec![
            "Handing over to install.sh inside Ubuntu. Its output follows.",
            "FreeDuet seems to have been installed here before (a FreeDuet folder at /srv/fd/old), but it is not running. Start it from that folder, or remove the leftover, then run this again. Nothing was changed.",
        ],
        5,
    );
    let (snap, _, _) = run(&fake, Mode::Install, false);
    assert_eq!(snap.outcome, Some(Outcome::AlreadyInstalled));
    assert_eq!(snap.failed_step, None);
    assert!(snap.reason.unwrap().contains("but it is not running"));
}

#[test]
fn a_found_row_with_status_five_counts_and_a_found_row_with_another_status_does_not() {
    let rows = vec!["  FreeDuet       FOUND     already installed in Ubuntu: a container named freeduet-app-1"];
    let (snap, _, _) = run(&Fake::new(rows.clone(), 5), Mode::Check, false);
    assert_eq!(snap.outcome, Some(Outcome::AlreadyInstalled));
    let (snap, _, _) = run(&Fake::new(rows, 1), Mode::Check, false);
    assert_eq!(snap.outcome, Some(Outcome::Stopped));
}

#[test]
fn the_app_and_the_windows_script_never_pass_the_flag_that_skips_a_leftover() {
    let app = include_str!("../first_run.rs");
    let script = include_str!("../../../../scripts/install.ps1");
    let flag = ["--ignore", "-existing"].concat();
    assert!(!app.contains(&flag) && !script.contains("ignore-existing"));
    assert!(!switches(Mode::Install, true).iter().any(|s| s.contains("ignore-existing")));
}

#[test]
fn a_freeduet_that_may_be_installed_is_the_same_stop_with_its_own_words() {
    let fake = Fake::new(
        vec![
            "Handing over to install.sh inside Ubuntu. Its output follows.",
            "FreeDuet may already be installed in Ubuntu on this computer (a FreeDuet folder at /srv/fd/old). This check could not tell whether it is running, because it could not list Docker's containers. Make sure that copy is stopped and removed, then run this again. Nothing was changed.",
        ],
        5,
    );
    let (snap, _, _) = run(&fake, Mode::Install, false);
    assert_eq!(snap.outcome, Some(Outcome::AlreadyInstalled));
    assert_eq!(snap.failed_step, None);
    assert!(snap.reason.unwrap().contains("could not tell whether it is running"));
}
