#!/usr/bin/env bash
#
# Turn the daily backup on or off (docs/design/backups.md, D490): a systemd timer that runs
# backup.sh once a day, as you. Nothing else turns it on: not the installers, start.sh or update.sh.
#
#   bash openbot/scripts/install-backup.sh [--also <folder>]   write the two unit files and start the timer
#   bash openbot/scripts/install-backup.sh --print             print them; change nothing, no sudo
#   bash openbot/scripts/install-backup.sh --remove            turn it off and delete them; backups stay
#   bash openbot/scripts/install-backup.sh --yes               do not ask before the sudo commands
#
# The same style and scope as install-service.sh: files in /etc/systemd/system, the job run as you
# (User=), sudo only for the commands it prints first. `systemctl list-timers` shows the timer.
# It needs systemd (on WSL 2: [boot] systemd=true in /etc/wsl.conf). Exit status: 0 done, 1 stopped.
#
# FREEDUET_INSTALL_ROOT exists for the tests, as in install.sh. Leave it unset.

# shellcheck source=./require-bash.sh
. "$(dirname "$0")/require-bash.sh"

set -euo pipefail

INVOKED_FROM="$PWD"
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd -P)"
OPENBOT_DIR="$(dirname "$SCRIPT_DIR")"
REPO_ROOT="$(dirname "$OPENBOT_DIR")"
ROOTFS="${FREEDUET_INSTALL_ROOT:-}"
UNITS="$ROOTFS/etc/systemd/system"
SERVICE=freeduet-backup.service
TIMER=freeduet-backup.timer

MODE=install
ASSUME_YES=false
ALSO=""

usage() {
  cat <<'USAGE'
Usage: bash openbot/scripts/install-backup.sh [--also <folder>] [--print | --remove] [--yes]

Turns on a daily backup of FreeDuet (a systemd timer; see it with: systemctl list-timers).

  --also <folder>  Also put a copy in "FreeDuet backups" inside this folder, such as a second disk.
  --print          Print the unit files and stop.
  --remove         Turn the daily backup off. The backups stay.
  --yes, -y        Do not ask before the sudo commands. They are printed first.
  -h, --help       This text.
USAGE
}

say() { printf '%s\n' "$*"; }
die() {
  local line
  for line in "$@"; do printf '%s\n' "$line" >&2; done
  exit 1
}

while [ $# -gt 0 ]; do
  case "$1" in
    --print) MODE=print; shift ;;
    --remove) MODE=remove; shift ;;
    --yes|-y) ASSUME_YES=true; shift ;;
    -h|--help) usage; exit 0 ;;
    --also)
      [ $# -ge 2 ] && [ -n "$2" ] || die "--also needs a folder."
      case "$2" in --*) die "--also needs a folder." ;; /*) ALSO="$2" ;; *) ALSO="$INVOKED_FROM/$2" ;; esac
      shift 2 ;;
    *) printf 'Unknown option: %s\n\n' "$1" >&2; usage >&2; exit 1 ;;
  esac
done

USER_NAME="$(id -un)"
if [ "$(id -u)" = 0 ]; then
  die "Run this as your own user, not as root: the backup must run as you."
fi
[ -z "${OPENBOT_ENV_FILE:-}" ] || [ "$OPENBOT_ENV_FILE" = .env ] \
  || die "The daily backup is for the installation's own .env. Unset OPENBOT_ENV_FILE."

# A unit file cannot carry every path safely (install-service.sh, the same rule).
case "$REPO_ROOT$USER_NAME${HOME:-}$ALSO" in
  *[!A-Za-z0-9._/+@-]*)
    die "A folder or user name has a character that a service file cannot carry safely (a space, %, \$ or similar):" \
      "$REPO_ROOT ($USER_NAME) ${HOME:-} $ALSO" ;;
esac
HOME_DIR="${HOME:-/home/$USER_NAME}"

service_text() {
  cat <<UNIT
# Written by openbot/scripts/install-backup.sh. Remove with: bash openbot/scripts/install-backup.sh --remove
[Unit]
Description=FreeDuet backup (the installation in $REPO_ROOT)
After=docker.service freeduet.service

[Service]
Type=oneshot
User=$USER_NAME
WorkingDirectory=$REPO_ROOT
Environment=HOME=$HOME_DIR
Environment=PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
UMask=0077
TimeoutStartSec=7200
ExecStart=/bin/bash $REPO_ROOT/openbot/scripts/backup.sh --wait 900${ALSO:+ --also $ALSO}
UNIT
}

timer_text() {
  cat <<UNIT
# Written by openbot/scripts/install-backup.sh. Remove with: bash openbot/scripts/install-backup.sh --remove
[Unit]
Description=FreeDuet backup, once a day

[Timer]
OnCalendar=daily
Persistent=true
RandomizedDelaySec=1h

[Install]
WantedBy=timers.target
UNIT
}

if [ "$MODE" = print ]; then
  say "# $SERVICE"
  service_text
  say ""
  say "# $TIMER"
  timer_text
  exit 0
fi

[ -d "$ROOTFS/run/systemd/system" ] || die "This computer does not run systemd, so a timer cannot be installed. Nothing was changed." \
  "On WSL 2: put [boot] systemd=true in /etc/wsl.conf, run wsl --shutdown in Windows, open Ubuntu again, then run this again."
type -P sudo >/dev/null 2>&1 || die "sudo is not installed, and writing a unit file needs it."

TMP_DIR=""
cleanup() { if [ -n "$TMP_DIR" ]; then rm -rf "$TMP_DIR"; fi; }
trap cleanup EXIT

run_sudo() {
  say "  \$ sudo $*"
  sudo "$@" || die "That command failed: sudo $*" "Run this again to pick up where it stopped."
}

ask_once() {
  local reply=""
  if $ASSUME_YES; then say "--yes given: going ahead without asking."; return 0; fi
  printf '\nGo ahead? [y/N] '
  IFS= read -r reply || reply=""
  case "$reply" in y|Y|yes|YES|Yes) return 0 ;; esac
  printf '\n'
  die "Nothing was changed."
}

if [ "$MODE" = remove ]; then
  if [ ! -e "$UNITS/$TIMER" ] && [ ! -e "$UNITS/$SERVICE" ]; then
    say "The daily backup is not installed. Nothing to do."
    exit 0
  fi
  say "I will turn the daily backup off and delete its two unit files. Your backups stay."
  ask_once
  if [ -e "$UNITS/$TIMER" ]; then run_sudo systemctl disable --now "$TIMER"; fi
  run_sudo rm -f "$UNITS/$TIMER" "$UNITS/$SERVICE"
  run_sudo systemctl daemon-reload
  say "Removed. Your backups are still in $HOME_DIR/.freeduet/backups."
  exit 0
fi

# The same checks the daily run makes, so that a place that cannot work is not found every night.
if [ -n "$ALSO" ]; then
  bash "$SCRIPT_DIR/backup.sh" --check-also "$ALSO" || die "Nothing was changed."
fi

TMP_DIR="$(mktemp -d)"
service_text >"$TMP_DIR/$SERVICE"
timer_text >"$TMP_DIR/$TIMER"

if cmp -s "$TMP_DIR/$SERVICE" "$UNITS/$SERVICE" && cmp -s "$TMP_DIR/$TIMER" "$UNITS/$TIMER" \
  && systemctl is-enabled "$TIMER" >/dev/null 2>&1 && systemctl is-active "$TIMER" >/dev/null 2>&1; then
  say "The daily backup is already on. Nothing to do."
  exit 0
fi

say "I will make a backup of FreeDuet run once a day, as $USER_NAME, into $HOME_DIR/.freeduet/backups${ALSO:+ and into $ALSO}:"
say "  \$ sudo install -m 0644 <the two files, see --print> $UNITS/"
say "  \$ sudo systemctl daemon-reload"
say "  \$ sudo systemctl enable $TIMER"
say "  \$ sudo systemctl restart $TIMER"
ask_once
run_sudo install -m 0644 "$TMP_DIR/$SERVICE" "$UNITS/$SERVICE"
run_sudo install -m 0644 "$TMP_DIR/$TIMER" "$UNITS/$TIMER"
run_sudo systemctl daemon-reload
run_sudo systemctl enable "$TIMER"
run_sudo systemctl restart "$TIMER"
say "Done. See it with: systemctl list-timers $TIMER"
say "Make the first backup now with: bash openbot/scripts/backup.sh${ALSO:+ --also $ALSO}"
