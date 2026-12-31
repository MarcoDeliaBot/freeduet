#!/usr/bin/env bash
#
# Bring a backup made by backup.sh back into this FreeDuet folder (docs/design/backups.md, D490). It is
# the person's own command: no script, service or timer of FreeDuet runs it. Linux and WSL 2 only.
#
#   bash openbot/scripts/restore.sh <backup folder>              into an installation with no data
#   bash openbot/scripts/restore.sh --replace <backup folder>    over data: asks you to type a word, and
#                                                                backs up what is there first
#   --from-newer-version                                         restore a backup of a newer version
#
# The backup is checked first (sha256 of each file, and `pg_restore --list`); when the check fails,
# neither the database nor the settings are touched. FreeDuet has to be stopped.
#
# Exit codes
#    0  restored
#    1  it refused, and the database and the settings are as they were
#   20  the restore stopped part of the way; what to do is printed

. "$(dirname "${BASH_SOURCE[0]}")/require-bash.sh"

RESTORE_FROM_PWD="$PWD"
# shellcheck source=./backup.sh
. "$(dirname "${BASH_SOURCE[0]}")/backup.sh"

FROM=""
REPLACE=false
FROM_NEWER=false
STARTED_POSTGRES=false
CHANGING=false
# The settings file to show in messages and to write.
HAD_ENV=false

# Replaces the one in backup.sh, so that every check shared with it says the right thing here.
refuse() {
  local line
  for line in "$@"; do red "$line"; done
  red "Your database and your settings were not changed."
  exit 1
}

stopped_halfway() {
  red ""
  red "The restore did not finish: $1"
  red "The database may be only part restored. Do not start FreeDuet on it."
  say "Your backup is untouched: $FROM"
  if [ -n "$BACKUP_DIR" ]; then
    say "What was there before is in: $BACKUP_DIR"
  fi
  say "Run the same command again, with --replace."
  CHANGING=false
  exit 20
}

restore_usage() {
  cat <<'EOF'
Usage: bash openbot/scripts/restore.sh [--replace] [--from-newer-version] <backup folder>

Brings a backup made by backup.sh back: the database, .env and the engine settings. Stop FreeDuet
first (bash scripts/stop.sh). Over data that is there it needs --replace and a typed word, and it
backs up what is there first. A backup made by a newer version than this folder is refused unless you
add --from-newer-version.
EOF
}

parse_restore_args() {
  while [ $# -gt 0 ]; do
    case "$1" in
      -h|--help) restore_usage; exit 0 ;;
      --replace) REPLACE=true; shift ;;
      --from-newer-version) FROM_NEWER=true; shift ;;
      -*) refuse "Unknown argument: $1. Try --help." ;;
      *)
        [ -z "$FROM" ] || refuse "Name one backup folder."
        case "$1" in /*) FROM="${1%/}" ;; *) FROM="$RESTORE_FROM_PWD/${1%/}" ;; esac
        shift ;;
    esac
  done
  [ -n "$FROM" ] || refuse "Name the backup folder. Try --help."
}

# Everything that can be told about the backup without touching this installation.
check_backup() {
  [ -d "$FROM" ] && [ ! -L "$FROM" ] || refuse "There is no backup folder at $FROM."
  check_files "$FROM" || refuse "The backup did not pass its check, so it was not used."
  if ! docker run --rm -i --network none --entrypoint pg_restore "$PG_IMAGE" --list < "$FROM/database.dump" >/dev/null 2>&1; then
    refuse "The copy of the database cannot be read (pg_restore --list), so it was not used." \
      "If Docker could not get the image $PG_IMAGE, try again when it can."
  fi
}

# Was the backup made by a newer version than this code? Told by the database migrations it had applied,
# and by its commit, which this checkout has to contain. A commit git cannot tell about counts as newer.
check_version() {
  local commit applied have journal="$ROOT/server/drizzle/meta/_journal.json" newer=false
  commit="$(record_value "$FROM" commit)"
  if [ -n "$commit" ] && ! git -C "$REPO_ROOT" merge-base --is-ancestor "$commit" HEAD 2>/dev/null; then
    newer=true
  fi
  applied="$(record_value "$FROM" fingerprint)"
  applied="${applied##*journal=}"
  if [[ "$applied" =~ ^[0-9]+$ ]] && [ -f "$journal" ]; then
    have="$(grep -c '"tag"' "$journal")"
    [ "$applied" -le "$have" ] || newer=true
  fi
  [ "$newer" = true ] || return 0
  if [ "$FROM_NEWER" != true ]; then
    refuse "This backup was made by a newer version than the code in this folder (commit ${commit:-unknown}), or git cannot tell that it is not." \
      "Update this folder to that version (git checkout ${commit:-<commit>}) and run this again, or add --from-newer-version."
  fi
  red "Warning: this backup was made by a newer version than the code in this folder. FreeDuet may not start"
  red "on it, or may work wrongly, until you update this folder to that version."
}

# What comes back, said before anything is written. $1 is "replace" or "empty".
say_what_comes_back() {
  local made
  made="$(record_value "$FROM" made)"
  say ""
  if [ "$1" = replace ]; then
    say "This replaces, with the backup made $made (UTC):"
    say "  - the database of the Docker project $COMPOSE_PROJECT"
    say "  - openbot/$ENV_NAME"
    say "  - your engine settings and keys: a paid engine you switched off since then, or a key you removed since, comes back"
  else
    say "The database here is empty. The backup made $made (UTC) brings back, as they were then:"
    say "  - the database and openbot/$ENV_NAME"
    say "  - engine settings and keys, where there are none now: a paid engine switched off since, or a key removed since, comes back"
  fi
  say "With the database, as it was then:"
  say "  - permissions: Full access for a member, a routine or trigger allowed to act with no card, a hand-off permission removed since"
  say "  - routines and queued or approved work, which can run again: a routine may send again what it already sent"
  if [ "$1" = replace ]; then
    say "The record of what paid engines cost is left as it is now; where there is none, the backup's older one is put back."
    say "What is there now is backed up first."
  else
    say "Where there is no record of what paid engines cost, the backup's older one is put back, so the spending limits"
    say "count less than was spent."
  fi
}

check_stopped() {
  local app server
  app="$(setting APP_PORT 3010)"
  server="$(setting SERVER_PORT 3001)"
  if identifies_as_openbot "$server" server || identifies_as_openbot "$app" app; then
    refuse "FreeDuet is running. Stop it first: bash scripts/stop.sh" \
      "If something starts it by itself (a service or a watchdog), pause that too."
  fi
}

# The settings of this folder and of the backup have to name the same Docker project, or the database
# would be restored into one stack and the settings would then point at another.
check_same_project() {
  local mine theirs
  [ "$HAD_ENV" = true ] || return 0
  mine="$(file_setting COMPOSE_PROJECT_NAME)"
  theirs="$(SETTINGS_FILE="$FROM/env.copy"; file_setting COMPOSE_PROJECT_NAME)"
  [ "$(lower "$mine")" = "$(lower "$theirs")" ] \
    || refuse "$ENV_NAME here and in the backup name different Docker projects (\"$mine\" and \"$theirs\")." \
      "Move $ENV_NAME aside and run this again to use the backup's."
}

# Only the database, and ready over TCP: while a new database is being set up, a temporary server
# answers on the local socket alone.
start_database() {
  local i ids count
  ids="$(postgres_containers --all)"
  count="$(printf '%s' "$ids" | sed -n '$=')"
  [ "${count:-0}" -le 1 ] || refuse "Docker shows more than one database container for this folder."
  # Before `up`, which would take over a container of another folder with the same project name.
  [ -z "$ids" ] || check_container_is_ours "$ids"
  [ -n "$(postgres_containers)" ] || STARTED_POSTGRES=true
  COMPOSE_PROGRESS=quiet compose up -d postgres >/dev/null 2>&1 || refuse "The database would not start."
  check_compose_project
  for i in $(seq 1 90); do
    if compose exec -T postgres pg_isready -h 127.0.0.1 -U "$PG_USER" </dev/null >/dev/null 2>&1 \
      && [ "$(sql_value postgres "select 1" || true)" = 1 ]; then
      return 0
    fi
    sleep 1
  done
  refuse "The database did not answer."
}

# 0 when the database holds anything, 1 when it is empty or not there.
database_holds_data() {
  local exists tables
  exists="$(sql_value postgres "select count(*) from pg_database where datname = '$PG_DB'" || true)"
  [ "$exists" = 0 ] && return 1
  [ "$exists" = 1 ] || refuse "Could not look into the database."
  tables="$(sql_value "$PG_DB" "select count(*) from information_schema.tables where table_schema not in ('pg_catalog','information_schema')" || true)"
  [[ "$tables" =~ ^[0-9]+$ ]] || refuse "Could not look into the database."
  [ "$tables" != 0 ]
}

check_quiet() {
  local count
  count="$(sql_value postgres "select count(*) from pg_stat_activity where datname = '$PG_DB' and pid <> pg_backend_pid() and backend_type = 'client backend'" || true)"
  [ "$count" = 0 ] || refuse "Something else is using the database (${count:-unknown} connections). Stop it and run this again."
}

confirm_replace() {
  local answer=""
  say_what_comes_back replace
  printf 'Type replace to go on: '
  IFS= read -r answer || answer=""
  say ""
  [ "$answer" = replace ] || refuse "You did not type replace."
}

restore_the_database() {
  local now expected
  # Checked again right before: the restore starts by dropping the database.
  check_files "$FROM" || refuse "The backup changed while this was running, so it was not used."
  CHANGING=true
  if ! compose exec -T postgres pg_restore --exit-on-error --clean --create --if-exists --no-owner -U "$PG_USER" -d postgres < "$FROM/database.dump"; then
    stopped_halfway "restoring the database failed"
  fi
  now="$(database_fingerprint)" || stopped_halfway "the restored database could not be read"
  expected="$(record_value "$FROM" fingerprint)"
  [ "$now" = "$expected" ] || stopped_halfway "the restored database is not the one that was copied ($now now, $expected then)"
  say "  database: restored ($now)"
}

restore_role_password() {
  local line shape="^ALTER ROLE $PG_USER WITH PASSWORD '(SCRAM-SHA-256\\\$[0-9]+:[A-Za-z0-9+/=]+\\\$[A-Za-z0-9+/=]+:[A-Za-z0-9+/=]+|md5[0-9a-f]{32})';$"
  [ -f "$FROM/role-password.sql" ] || return 0
  line="$(cat "$FROM/role-password.sql")"
  [[ "$line" =~ $shape ]] || stopped_halfway "the file of the database user's password is not what backup.sh writes"
  compose exec -T postgres psql -U "$PG_USER" -d postgres -v ON_ERROR_STOP=1 -q < "$FROM/role-password.sql" >/dev/null 2>&1 \
    || stopped_halfway "the database user's password could not be put back"
  say "  database user: password put back"
}

restore_settings() {
  local temp aside
  if [ "$HAD_ENV" = true ] && cmp -s "$FROM/env.copy" "$ENV_FILE"; then
    info "  $ENV_NAME: already as in the backup"
    return 0
  fi
  if [ "$HAD_ENV" = true ] && [ -z "$BACKUP_DIR" ]; then
    aside="$ENV_FILE.before-restore-$(date -u +%Y%m%d-%H%M%SZ)"
    copy_without_plan_token "$ENV_FILE" "$aside" || stopped_halfway "could not keep the $ENV_NAME that was there"
    say "  the $ENV_NAME that was here is kept as ${aside##*/}"
    if [ "$ENV_LEFT_OUT" = true ]; then
      say "  its line with a Claude plan token is not kept in that saved copy: you may have to sign in again"
    fi
  fi
  temp="$ENV_FILE.restore.$$"
  if ! ( umask 077; cp "$FROM/env.copy" "$temp" ) || ! mv -f "$temp" "$ENV_FILE"; then
    rm -f "$temp"
    stopped_halfway "could not write $ENV_NAME"
  fi
  chmod 600 "$ENV_FILE" 2>/dev/null
  SETTINGS_FILE="$ENV_FILE"
  say "  $ENV_NAME: put back"
}

# Writes one named file into the data volume. $1 is "replace" or "keep" (leave one that is there).
PUT='umask 077; f=$2; d=${f%/*}; [ ! -L "$d" ] && [ ! -L "$f" ] || exit 45; if [ -e "$f" ]; then [ -f "$f" ] || exit 45; [ "$1" = replace ] || exit 44; fi; mkdir -p "$d" || exit 1; t="$f.restore.$$"; cat > "$t" && mv -f "$t" "$f"'

restore_engines() {
  local name mode status failed=0 found=false
  for name in $ENGINE_FILES; do
    [ -f "$FROM/engines/$name" ] && found=true
  done
  [ "$found" = true ] || return 0
  # Builds the image first where there is none, with nothing on its standard input.
  info "  putting the engine settings back (on a new computer this builds agent-freeduet first)"
  in_agent run true </dev/null >/dev/null 2>&1 || true
  for name in $ENGINE_FILES; do
    [ -f "$FROM/engines/$name" ] || continue
    mode=keep
    [ -n "$BACKUP_DIR" ] && mode=replace
    # The record of what paid engines cost is never put back over one that is there: an older one would
    # forget money already spent, and the caps are counted from it.
    [ "$name" = engine-ledger.json ] && mode=keep
    status=0
    in_agent run "$PUT" "$mode" "$DATA_DIR/$name" < "$FROM/engines/$name" >/dev/null 2>&1 || status=$?
    case "$status" in
      0) say "  engine settings: $name put back" ;;
      44) say "  engine settings: $name is already there and was left as it is" ;;
      *) red "  engine settings: $name could not be put back"; failed=1 ;;
    esac
  done
  return "$failed"
}

what_is_not_back() {
  say ""
  say "NOT brought back, because a backup does not hold it:"
  say "  - your sign-ins to subscription accounts (Claude and others): sign in again"
  say "  - the files the members made on their computers, and their browser sessions"
  say "  - the members' lessons, mistake notes, work checkpoints and team log"
  say "  - the masking, weekly plan cap and learning switches: set them again"
  say "  - voice models, the autostart service and the daily backup (turn them on again)"
  say "Routines and queued work are as they were then, so something already done since may run again."
}

restore_on_exit() {
  local status=$?
  if [ "$CHANGING" = true ]; then
    CHANGING=false
    red ""
    red "The restore stopped before it finished (exit $status). Run it again with --replace."
    say "Your backup is untouched: $FROM"
    [ -n "$BACKUP_DIR" ] && say "What was there before is in: $BACKUP_DIR"
    on_exit
    exit 20
  fi
  # Left as it was found when nothing was restored.
  if [ "$status" = 1 ] && [ "$STARTED_POSTGRES" = true ]; then
    compose stop postgres >/dev/null 2>&1
  fi
  on_exit
}

restore_main() {
  local tool parent engines_failed=0
  trap restore_on_exit EXIT
  trap 'exit 1' INT TERM HUP

  parse_restore_args "$@"
  check_env_name
  for tool in docker curl stat awk; do
    type -P "$tool" >/dev/null 2>&1 || refuse "$tool is not installed, or is not on the PATH of this shell."
  done
  find_sha_tool || refuse "Neither sha256sum nor shasum is installed."

  info "Checking the backup"
  take_lock
  check_backup
  check_version

  if [ -f "$ENV_FILE" ]; then
    HAD_ENV=true
  else
    SETTINGS_FILE="$FROM/env.copy"
  fi
  check_stopped
  check_same_project
  database_is_compose_one || refuse "The settings point FreeDuet at a database that is not the one Docker starts here."
  start_database
  check_quiet

  if database_holds_data; then
    [ "$REPLACE" = true ] || refuse "The database here already holds data." \
      "To put the backup over it, run this again with --replace."
    confirm_replace
    parent="$(backups_folder)" || refuse "HOME is not set."
    outside_repository "$parent" || refuse "The backup folder is inside the repository: $parent"
    private_folder "$HOME/.freeduet" && private_folder "$parent" || refuse "Could not make a private folder at $parent."
    info "Backing up what is there now"
    # Named so that the keep rule never deletes it.
    make_backup "$parent" before-restore run || refuse "What is there now could not be backed up, so nothing is replaced."
    [ "$ENGINES_STATE" != not-read ] || refuse "The engine settings that are there could not be backed up, so nothing is replaced."
    say "  saved in $BACKUP_DIR"
    if [ "$ENV_LEFT_OUT" = true ]; then
      say "  the line of $ENV_NAME with a Claude plan token is not kept in that saved copy: you may have to sign in again"
    fi
    check_quiet
  else
    say_what_comes_back empty
  fi

  info "Restoring"
  restore_the_database
  restore_role_password
  restore_settings
  CHANGING=false
  restore_engines || engines_failed=1

  what_is_not_back
  if [ "$(record_value "$FROM" engines)" = not-read ]; then
    say "This backup was made without some engine settings: check the Engines page."
  fi
  say ""
  if [ "$engines_failed" = 1 ]; then
    red "The database and $ENV_NAME are restored, but some engine settings are not (see above)."
    say "They are in $FROM/engines. Run this again with --replace once Docker can build agent-freeduet."
    exit 20
  fi
  green "Restored. Now start FreeDuet: bash scripts/start.sh"
  say "Then sign in again to your subscription accounts."
  exit 0
}

restore_main "$@"
exit $?
