#!/usr/bin/env bash
#
# Make one backup of this FreeDuet installation while it runs (docs/design/backups.md, D490). It copies
# the database, `.env` and the engine settings into a private folder outside the checkout, checks the
# copy, and only then deletes older backups. Linux and WSL 2 only.
#
#   bash openbot/scripts/backup.sh [--keep <n>] [--also <folder>] [--wait <seconds>]
#   bash openbot/scripts/backup.sh --status
#
# Exit codes
#    0  a backup was made and checked (with --status: there is at least one backup)
#    1  no backup was made; no older backup was deleted
#    3  a backup was made, but the engine settings could not all be read
#    4  a backup was made, but the second place (--also) did not get it
#    5  --status: there is no backup yet
#
# SIGN-INS. No CLI's login folder and no store of sign-ins is opened. The engine settings are read by file
# name, one file at a time, from the list below: no folder is listed and no volume is copied. A link in the
# place of one of those files is not followed. A line of `.env` that holds a Claude plan token is left out
# of the copy.
#
# NO `set -e`, as in update.sh: every step is checked where it is made.
#
# restore.sh reads this file for the functions it shares with it; `main` runs only when it is executed.

. "$(dirname "${BASH_SOURCE[0]}")/require-bash.sh"

set -uo pipefail

INVOKED_FROM="$PWD"
cd "$(dirname "${BASH_SOURCE[0]}")/.." || exit 1
ROOT="$(pwd -P)"
REPO_ROOT="$(dirname "$ROOT")"
ENV_NAME="${OPENBOT_ENV_FILE:-.env}"
ENV_FILE="$ROOT/$ENV_NAME"
# The settings file Docker Compose is given. It is this installation's, except while restore.sh looks at
# a folder that has none yet.
SETTINGS_FILE="$ENV_FILE"

PG_USER=openbot
PG_DB=openbot
# The image docker-compose.yml starts postgres from (a test holds the two together).
PG_IMAGE="pgvector/pgvector:pg17"

# The engine settings, by name. /data is agent-freeduet's data volume. The keys are the ones the Engines
# page saves, one file per provider (engine_panel.py, PROVIDERS; a test holds the two lists together).
DATA_DIR=/data
PROVIDER_IDS="ollama llamacpp lmstudio freellmapi groq cerebras google kilo anonrouter zai mistral openrouter cloudflare anthropic-api kimi-api mistral-api xai openai-api zai-paid google-paid"
ENGINE_FILES="engines.yaml engine-ledger.json"
for id in $PROVIDER_IDS; do ENGINE_FILES="$ENGINE_FILES keys/$id"; done
unset id

MARKER=".freeduet-backup"

green() { printf '\033[32m%s\033[0m\n' "$1"; }
red()   { printf '\033[31m%s\033[0m\n' "$1"; }
info()  { printf '\033[2m%s\033[0m\n' "$1"; }
say()   { printf '%s\n' "$1"; }

# What the person asked for, and where the run has got to.
KEEP=7
ALSO=""
WAIT=0
STATUS_ONLY=false
LOCK=""
PARTIAL=""
BACKUP_DIR=""
ENGINES_STATE=""
COMPOSE_PROJECT=""
SHA_TOOL=""

compose() {
  if [ "$SETTINGS_FILE" = "$ROOT/.env" ]; then
    docker compose "$@"
  else
    docker compose --env-file "$SETTINGS_FILE" "$@"
  fi
}

file_setting() {
  [ -f "$SETTINGS_FILE" ] || return 0
  grep -E "^$1=" "$SETTINGS_FILE" | tail -1 | cut -d= -f2- | sed -e 's/^"\(.*\)"$/\1/' -e "s/^'\(.*\)'$/\1/" || true
}

setting() {
  local name="$1" fallback="$2" value="${!1:-}"
  if [ -z "$value" ]; then
    value="$(file_setting "$name")"
  fi
  printf '%s' "${value:-$fallback}"
}

shq() { printf "'%s'" "$(printf '%s' "$1" | sed "s/'/'\\\\''/g")"; }

file_mode() { stat -c '%a' "$1" 2>/dev/null; }

human_size() {
  awk -v b="$1" 'BEGIN {
    if (b >= 1073741824) printf "%.1f GB", b / 1073741824
    else if (b >= 1048576) printf "%.1f MB", b / 1048576
    else printf "%.0f KB", b / 1024 }'
}

find_sha_tool() {
  if type -P sha256sum >/dev/null 2>&1; then
    SHA_TOOL="sha256sum"
  elif type -P shasum >/dev/null 2>&1; then
    SHA_TOOL="shasum -a 256"
  else
    return 1
  fi
}

sha256_of() {
  case "$SHA_TOOL" in
    sha256sum) sha256sum "$1" 2>/dev/null | cut -d' ' -f1 ;;
    *) shasum -a 256 "$1" 2>/dev/null | cut -d' ' -f1 ;;
  esac
}

size_of() { wc -c < "$1" | tr -d ' '; }

identifies_as_openbot() {
  local port="$1" name="$2"
  case "$name" in
    server)
      curl -fsS --max-time 3 "http://localhost:$port/api/capabilities" 2>/dev/null \
        | grep '"durableHistory"' >/dev/null
      ;;
    app)
      curl -fsS --max-time 3 "http://localhost:$port/" 2>/dev/null \
        | grep -iE '<meta name="openbot" content="app"|<title>[^<]*OpenBot' >/dev/null
      ;;
  esac
}

# Asked inside the postgres container, whose socket trusts the local user: no password anywhere.
sql_value() {
  compose exec -T postgres psql -U "$PG_USER" -d "$1" -tA -v ON_ERROR_STOP=1 -c "$2" </dev/null 2>/dev/null \
    | tr -d '\r' | sed -n '1p'
}

# The same two facts update.sh records, to tell that a restored database is the one that was copied.
database_fingerprint() {
  local tables journal
  tables="$(sql_value "$PG_DB" "select count(*) from information_schema.tables where table_schema not in ('pg_catalog','information_schema')")" || return 1
  [[ "$tables" =~ ^[0-9]+$ ]] || return 1
  journal="$(sql_value "$PG_DB" "select count(*) from drizzle.__drizzle_migrations" || true)"
  [ -n "$journal" ] || journal=none
  printf 'tables=%s journal=%s' "$tables" "$journal"
}

refuse() {
  local line
  for line in "$@"; do red "$line"; done
  red "No backup was made, and no older backup was deleted."
  exit 1
}

# ---------------------------------------------------------------------------------------------------
# Whose postgres, and the lock: the rules of update.sh, kept the same on purpose
# ---------------------------------------------------------------------------------------------------

container_label() {
  local value
  value="$(docker inspect --format "{{ index .Config.Labels \"$2\" }}" "$1" 2>/dev/null | tr -d '\r' | sed -n '1p')"
  [ "$value" = "<no value>" ] && value=""
  printf '%s' "$value"
}

is_this_folder() {
  [ -n "$1" ] || return 1
  [ "$1" = "$ROOT" ] && return 0
  [ -d "$1" ] && [ "$(cd "$1" 2>/dev/null && pwd -P)" = "$ROOT" ]
}

lower() { printf '%s' "$1" | tr '[:upper:]' '[:lower:]'; }

# The one postgres container Compose resolves here must be this checkout's and this settings file's.
# $1 is the container. Sets COMPOSE_PROJECT. See "WHOSE POSTGRES" in update.sh.
check_container_is_ours() {
  local id="$1" project working_dir config_files first belongs from_shell from_file named
  project="$(container_label "$id" com.docker.compose.project)"
  working_dir="$(container_label "$id" com.docker.compose.project.working_dir)"
  config_files="$(container_label "$id" com.docker.compose.project.config_files)"
  if [ -z "$project" ] || { [ -z "$working_dir" ] && [ -z "$config_files" ]; }; then
    refuse "Docker would not say which folder and which Docker project the database container belongs to, so this cannot be sure it is this installation's."
  fi
  belongs=false
  first="${config_files%%,*}"
  is_this_folder "$working_dir" && belongs=true
  if [ "$belongs" = false ] && [ -n "$first" ] && is_this_folder "$(dirname "$first")"; then
    belongs=true
  fi
  if [ "$belongs" = false ]; then
    refuse "The database container that Docker finds for this folder belongs to another folder: ${working_dir:-$config_files} (Docker project $project)." \
      "Give each folder its own COMPOSE_PROJECT_NAME (openbot/docs/configuration.md, two deployments on one Docker host)."
  fi
  from_shell="${COMPOSE_PROJECT_NAME:-}"
  from_file="$(file_setting COMPOSE_PROJECT_NAME)"
  if [ -n "$from_shell" ] && [ -n "$from_file" ] && [ "$(lower "$from_shell")" != "$(lower "$from_file")" ]; then
    refuse "COMPOSE_PROJECT_NAME is set in this shell ($from_shell) and is different in $ENV_NAME ($from_file)."
  fi
  named="${from_shell:-$from_file}"
  if [ -n "$named" ] && [ "$(lower "$named")" != "$(lower "$project")" ]; then
    refuse "$ENV_NAME names the Docker project $named, but the database container that Docker found is in the project $project."
  fi
  COMPOSE_PROJECT="$project"
}

# The containers Compose finds for postgres, one per line. $1 may be --all, for stopped ones too.
postgres_containers() {
  compose ps ${1:+"$1"} --quiet postgres 2>/dev/null | tr -d '\r' | sed '/^$/d' || true
}

check_compose_project() {
  local ids count
  ids="$(postgres_containers)"
  count="$(printf '%s' "$ids" | sed -n '$=')"
  if [ "${count:-0}" != 1 ]; then
    refuse "Docker does not show exactly one running database container for this folder (it shows ${count:-0}). Is FreeDuet running?"
  fi
  check_container_is_ours "$ids"
}

# Is the database in the settings file the one Docker Compose starts here? It is the only one copied.
database_is_compose_one() {
  local url user host port database
  local shape='^postgres(ql)?://([^:@/]*)(:[^@]*)?@(\[[^]]+\]|[^:/@?#]+)(:([0-9]+))?/([^?#]*)'
  url="$(setting DATABASE_URL "")"
  [ -z "$url" ] && return 0
  [[ "$url" =~ $shape ]] || return 1
  user="${BASH_REMATCH[2]}"
  host="${BASH_REMATCH[4]}"
  port="${BASH_REMATCH[6]:-5432}"
  database="${BASH_REMATCH[7]}"
  case "$host" in localhost|127.0.0.1|'[::1]') ;; *) return 1 ;; esac
  [ "$user" = "$PG_USER" ] && [ "$database" = "$PG_DB" ] && [ "$port" = "$(setting POSTGRES_PORT 5432)" ]
}

# update.sh's lock, the same folder: an update, a restore or a backup refuses while another holds it.
take_lock() {
  local other i lock="$ROOT/.logs/update.lock"
  ( umask 077; mkdir -p "$ROOT/.logs" ) 2>/dev/null
  if ! mkdir "$lock" 2>/dev/null; then
    other="$(cat "$lock/pid" 2>/dev/null || true)"
    i=0
    while [ -z "$other" ] && [ "$i" -lt 5 ]; do
      sleep 1
      other="$(cat "$lock/pid" 2>/dev/null || true)"
      i=$((i + 1))
    done
    if [ -n "$other" ] && kill -0 "$other" 2>/dev/null; then
      refuse "An update, a restore or another backup is running (process $other)." \
        "If you are sure none is, delete the folder $lock and run this again."
    fi
    rm -rf "$lock"
    mkdir "$lock" 2>/dev/null || refuse "Could not take the lock in $ROOT/.logs."
  fi
  printf '%s\n' "$$" > "$lock/pid"
  LOCK="$lock"
}

# ---------------------------------------------------------------------------------------------------
# Folders
# ---------------------------------------------------------------------------------------------------

# Where a path really is, links resolved, also when its end does not exist yet.
real_place() {
  local path="$1" tail="" head base where
  while [ ! -d "$path" ] && [ "$path" != / ] && [ -n "$path" ]; do
    base="${path##*/}"
    [ "$base" = .. ] && return 1
    tail="/$base$tail"
    head="${path%/*}"
    [ "$head" = "$path" ] && break
    path="${head:-/}"
  done
  where="$(cd "$path" 2>/dev/null && pwd -P)" || return 1
  printf '%s%s' "$where" "$tail"
}

# A backup holds the installation's secrets, and a git command run in the repository could publish or delete it.
outside_repository() {
  local where
  where="$(real_place "$1")" || return 1
  case "$where/" in "$REPO_ROOT"/*) return 1 ;; esac
}

backups_folder() {
  [ -n "${HOME:-}" ] && [ -d "$HOME" ] || return 1
  printf '%s' "$HOME/.freeduet/backups"
}

# A folder this script made for this installation: a real folder with the script's own marker file.
is_our_folder() {
  [ -d "$1" ] && [ ! -L "$1" ] || return 1
  [ -f "$1/$MARKER" ] && [ ! -L "$1/$MARKER" ] || return 1
  grep -Fx "repository=$REPO_ROOT" "$1/$MARKER" >/dev/null || return 1
  grep -Fx "env_file=$ENV_NAME" "$1/$MARKER" >/dev/null || return 1
  # Two computers with the same paths can share a second disk or a network folder.
  grep -Fx "computer=$(uname -n)" "$1/$MARKER" >/dev/null
}

# The complete backups of this installation in $1, oldest first (their names are UTC times).
list_backups() {
  local dir name
  shopt -s nullglob
  for dir in "$1"/backup-*; do
    name="${dir##*/}"
    [[ "$name" =~ ^backup-[0-9]{8}-[0-9]{6}Z(-[0-9])?$ ]] || continue
    is_our_folder "$dir" && printf '%s\n' "$dir"
  done
  shopt -u nullglob
}

record_value() {
  grep -E "^$2=" "$1/record.txt" 2>/dev/null | tail -1 | cut -d= -f2-
}

# Keep the newest $2 backups in $1; $3 (this run's) is never deleted. When the newest ones have no
# engine settings because they could not be read, the newest one that has them is kept too.
prune_backups() {
  local parent="$1" keep="$2" current="$3" dir kept=1 removed=0 has_engines=false i
  local all=()
  while IFS= read -r dir; do [ -n "$dir" ] && all+=("$dir"); done < <(list_backups "$parent")
  [ "$(record_value "$current" engines)" != not-read ] && has_engines=true
  i=${#all[@]}
  while [ "$i" -gt 0 ]; do
    i=$((i - 1))
    dir="${all[$i]}"
    [ "$dir" = "$current" ] && continue
    if [ "$kept" -lt "$keep" ]; then
      kept=$((kept + 1))
      [ "$(record_value "$dir" engines)" = copied ] && has_engines=true
      continue
    fi
    if [ "$has_engines" = false ] && [ "$(record_value "$dir" engines)" = copied ]; then
      has_engines=true
      info "  kept ${dir##*/} as well: it is the newest one with your engine settings"
      continue
    fi
    rm -rf -- "$dir"
    removed=$((removed + 1))
    info "  removed the older backup ${dir##*/}"
  done
  info "  kept: $kept (--keep $keep), removed: $removed"
}

# What a crashed or stopped run of this installation left half made. Only under the lock.
remove_leftovers() {
  local dir
  shopt -s nullglob
  for dir in "$1"/.partial-*; do
    is_our_folder "$dir" && rm -rf -- "$dir"
  done
  shopt -u nullglob
}

# Make $1 (and nothing above it that exists) private, and say whether this disk keeps that.
private_folder() {
  # Never through a link: the mode of whatever it points at is not this script's to change.
  [ ! -L "$1" ] || { red "$1 is a link, so nothing was changed through it."; return 1; }
  ( umask 077; mkdir -p "$1" ) 2>/dev/null || return 1
  chmod 700 "$1" 2>/dev/null
  [ "$(file_mode "$1")" = 700 ]
}

# A new, empty, marked folder in $1 to fill. Sets PARTIAL.
new_partial() {
  local parent="$1" name="$2"
  PARTIAL="$parent/.partial-$name"
  if ! ( umask 077; mkdir "$PARTIAL" ) 2>/dev/null; then
    PARTIAL=""
    return 1
  fi
  chmod 700 "$PARTIAL" 2>/dev/null
  ( umask 077; printf 'repository=%s\nenv_file=%s\ncomputer=%s\n' "$REPO_ROOT" "$ENV_NAME" "$(uname -n)" > "$PARTIAL/$MARKER" )
}

drop_partial() {
  [ -n "$PARTIAL" ] && [ -d "$PARTIAL" ] && [ ! -L "$PARTIAL" ] && rm -rf -- "$PARTIAL"
  PARTIAL=""
}

# ---------------------------------------------------------------------------------------------------
# The engine settings
# ---------------------------------------------------------------------------------------------------

# Run a small shell script in agent-freeduet. $1 is "exec" (in the running service) or "run" (in a
# container made for this and removed, for when the service is not running).
in_agent() {
  local how="$1" script="$2"
  shift 2
  if [ "$how" = exec ]; then
    compose exec -T agent-freeduet sh -c "$script" sh "$@"
  else
    # `missing`: docker-compose.yml builds the image at every run by default. It is built when there is none.
    IMAGE_PULL_POLICY=missing COMPOSE_PROGRESS=quiet compose run --rm --no-deps -T --entrypoint sh agent-freeduet -c "$script" sh "$@"
  fi
}

# Answers, for each name asked, whether it is a plain file, a plain file that holds a Claude plan token (told
# inside the container, so that such a file is never read out), or something else in its place.
PROBE='for f in "$@"; do d=${f%/*}; if [ -L "$d" ] || [ -L "$f" ]; then echo "other $f"; elif [ -f "$f" ]; then s=0; LC_ALL=C grep -a -q -E "sk-ant-o(at|rt)" "$f" || s=$?; case $s in 0) echo "token $f";; 1) echo "file $f";; *) echo "other $f";; esac; elif [ -e "$f" ]; then echo "other $f"; fi; done; echo end'

# `compose run` can print the image build on standard output before the container starts, so what is read
# from the file is only what follows this line.
FROM_HERE="--freeduet-backup-reads-from-here--"
READ_FILE='printf "%s\n" "$1"; exec cat -- "$2"'

# $1 as for in_agent, $2 the path in the container, $3 the file to write here.
read_from_agent() {
  local raw="$3.raw" status=0
  ( umask 077; in_agent "$1" "$READ_FILE" "$FROM_HERE" "$2" </dev/null > "$raw" 2>/dev/null ) || status=$?
  if [ "$status" = 0 ] && grep -a -Fx -e "$FROM_HERE" "$raw" >/dev/null; then
    ( umask 077; sed "0,/^$FROM_HERE\$/d" "$raw" > "$3" ) || status=1
  else
    status=1
  fi
  rm -f "$raw"
  return "$status"
}

holds_plan_token() { grep -E 'sk-ant-o(at|rt)' "$1" >/dev/null 2>&1; }

# Copy the engine settings into $1/engines. $2 is as for in_agent, or "none". Sets ENGINES_STATE to
# copied, none (there are none) or not-read.
copy_engines() {
  local into="$1/engines" how="$2" name answer paths=() copied=0 bad=0
  ENGINES_STATE=not-read
  case "$how" in
    exec|run) ;;
    none) ENGINES_STATE=none; return 0 ;;
    *) red "  engine settings: the agent-freeduet service is not running"; return 0 ;;
  esac
  for name in $ENGINE_FILES; do paths+=("$DATA_DIR/$name"); done
  answer="$(in_agent "$how" "$PROBE" "${paths[@]}" </dev/null 2>/dev/null | tr -d '\r')" || answer=""
  if [ "$(printf '%s\n' "$answer" | tail -1)" != end ]; then
    red "  engine settings: the agent-freeduet service did not answer"
    return 0
  fi
  for name in $ENGINE_FILES; do
    if printf '%s\n' "$answer" | grep -Fx "other $DATA_DIR/$name" >/dev/null; then
      red "  engine settings: $name is not a plain file, so it was not read"
      bad=$((bad + 1))
      continue
    fi
    if printf '%s\n' "$answer" | grep -Fx "token $DATA_DIR/$name" >/dev/null; then
      red "  engine settings: $name holds a Claude plan token, which is not copied"
      continue
    fi
    printf '%s\n' "$answer" | grep -Fx "file $DATA_DIR/$name" >/dev/null || continue
    ( umask 077; mkdir -p "$into/keys" ) || return 0
    if ! read_from_agent "$how" "$DATA_DIR/$name" "$into/$name"; then
      rm -f "$into/$name"
      red "  engine settings: $name could not be read"
      bad=$((bad + 1))
      continue
    fi
    if holds_plan_token "$into/$name"; then
      rm -f "$into/$name"
      red "  engine settings: $name holds a Claude plan token, which is not copied"
      continue
    fi
    copied=$((copied + 1))
  done
  [ "$bad" = 0 ] || return 0
  ENGINES_STATE=none
  [ "$copied" = 0 ] || ENGINES_STATE=copied
}

# How to read the engine settings while FreeDuet runs: the running service, or nothing to read when
# the router is off. A service that should be there and is not is "not read".
engines_how_now() {
  local router
  if [ -n "$(compose ps --quiet agent-freeduet 2>/dev/null)" ]; then
    printf exec
    return
  fi
  router="$(setting FREEDUET_ROUTER on | tr -d '[:space:]' | tr '[:upper:]' '[:lower:]')"
  [ "$router" = off ] && { printf none; return; }
  printf 'no-service'
}

# ---------------------------------------------------------------------------------------------------
# One backup, and checking one
# ---------------------------------------------------------------------------------------------------

# A copy of a settings file: byte for byte, except a line that holds a Claude plan token (the variable
# CLAUDE_CODE_OAUTH_TOKEN with a value, or a value of the sk-ant-oat / sk-ant-ort shape). $1 from, $2 to.
# Sets ENV_LEFT_OUT. LC_ALL=C and -a: a byte that is not UTF-8 must not drop a line. A grep that fails
# (status above 1) fails the copy, so a cut-off file does not pass.
ENV_LEFT_OUT=false
copy_without_plan_token() {
  local pattern='^[[:space:]]*(export[[:space:]]+)?CLAUDE_CODE_OAUTH_TOKEN=.|sk-ant-o(at|rt)' found=0 status=0
  ENV_LEFT_OUT=false
  LC_ALL=C grep -a -E "$pattern" "$1" >/dev/null 2>&1 || found=$?
  case "$found" in
    0)
      ( umask 077; LC_ALL=C grep -a -v -E "$pattern" "$1" > "$2" ) || status=$?
      [ "$status" -le 1 ] && [ -f "$2" ] || return 1
      ENV_LEFT_OUT=true
      ;;
    1) ( umask 077; cp "$1" "$2" ) && cmp -s "$1" "$2" ;;
    *) return 1 ;;
  esac
}

# The `.env` of the backup. It copies SETTINGS_FILE, which is `.env` except when restore.sh saves what is
# there in a folder that has no `.env` yet.
copy_env() {
  copy_without_plan_token "$SETTINGS_FILE" "$1" || return 1
  if [ "$ENV_LEFT_OUT" = true ]; then
    say "  settings: a line of $ENV_NAME holds a Claude plan token; it was left out of the copy"
  fi
}

# The database role's password as the stored hash, as update.sh keeps it.
copy_role_password() {
  local verifier
  local scram='^SCRAM-SHA-256\$[0-9]+:[A-Za-z0-9+/=]+\$[A-Za-z0-9+/=]+:[A-Za-z0-9+/=]+$' md5='^md5[0-9a-f]{32}$'
  verifier="$(sql_value postgres "select coalesce(rolpassword, '') from pg_authid where rolname = '$PG_USER'")" || return 0
  if [[ "$verifier" =~ $scram ]] || [[ "$verifier" =~ $md5 ]]; then
    ( umask 077; printf "ALTER ROLE %s WITH PASSWORD '%s';\n" "$PG_USER" "$verifier" > "$1" )
  fi
}

# The files a backup may hold. Nothing else is ever restored from one.
backup_file_names() {
  local name
  printf '%s\n' database.dump env.copy role-password.sql
  for name in $ENGINE_FILES; do printf 'engines/%s\n' "$name"; done
}

# Of the names a backup may hold: each the record lists is there, is a plain file and has the recorded
# sha256, and none is there without a line in the record. Says what is wrong.
check_files() {
  local dir="$1" name line sha
  [ -f "$dir/record.txt" ] && [ ! -L "$dir/record.txt" ] || { red "  there is no record.txt in $dir"; return 1; }
  [ ! -L "$dir/engines" ] && [ ! -L "$dir/engines/keys" ] || { red "  $dir/engines is a link"; return 1; }
  while IFS= read -r name; do
    line="$(grep -E "^file=$name " "$dir/record.txt" | tail -1)"
    if [ -L "$dir/$name" ]; then red "  $name is a link"; return 1; fi
    if [ -z "$line" ]; then
      [ -e "$dir/$name" ] && { red "  $name is not in the record"; return 1; }
      continue
    fi
    [ -f "$dir/$name" ] || { red "  $name is missing"; return 1; }
    sha="$(sha256_of "$dir/$name")"
    [[ "$sha" =~ ^[0-9a-f]{64}$ ]] && [ "${line##* }" = "$sha" ] || { red "  $name has changed since the backup was made (its checksum differs)"; return 1; }
  done < <(backup_file_names)
  grep -E '^file=database.dump ' "$dir/record.txt" >/dev/null && grep -E '^file=env.copy ' "$dir/record.txt" >/dev/null \
    || { red "  the record does not list the database and the settings"; return 1; }
}

# Make one checked backup in $1, named $2-<UTC time>. $3 says how to read the engine settings. Sets
# BACKUP_DIR and ENGINES_STATE; says what failed and returns 1, leaving nothing behind.
make_backup() {
  local parent="$1" prefix="$2" how="$3" stamp name final n=1 size fingerprint file
  BACKUP_DIR=""
  stamp="$(date -u +%Y%m%d-%H%M%SZ)"
  name="$prefix-$stamp"
  while [ -e "$parent/$name" ] && [ "$n" -lt 9 ]; do n=$((n + 1)); name="$prefix-$stamp-$n"; done
  final="$parent/$name"
  [ -e "$final" ] && { red "  $final is already there"; return 1; }
  new_partial "$parent" "$name" || { red "  could not make a folder in $parent"; return 1; }

  if ! fingerprint="$(database_fingerprint)"; then
    red "  could not read the state of the database"; drop_partial; return 1
  fi
  # -C puts "create the database" into the copy, so a restore can drop it and make it again.
  if ! ( umask 077; compose exec -T postgres pg_dump -U "$PG_USER" -Fc -C "$PG_DB" > "$PARTIAL/database.dump" </dev/null ); then
    red "  pg_dump failed"; drop_partial; return 1
  fi
  size="$(size_of "$PARTIAL/database.dump")"
  if ! [[ "$size" =~ ^[0-9]+$ ]] || [ "$size" -lt 512 ] || [ "$(head -c 5 "$PARTIAL/database.dump")" != PGDMP ]; then
    red "  the copy of the database is too small, or is not a database copy"; drop_partial; return 1
  fi
  if ! copy_env "$PARTIAL/env.copy"; then
    red "  could not copy $ENV_NAME"; drop_partial; return 1
  fi
  copy_role_password "$PARTIAL/role-password.sql"
  copy_engines "$PARTIAL" "$how"

  if ! (
    umask 077
    {
      printf 'made=%s\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)"
      printf 'repository=%s\n' "$REPO_ROOT"
      printf 'env_file=%s\n' "$ENV_NAME"
      printf 'compose_project=%s\n' "$COMPOSE_PROJECT"
      printf 'commit=%s\n' "$(git -C "$REPO_ROOT" rev-parse HEAD 2>/dev/null || true)"
      printf 'version=%s\n' "$(git -C "$REPO_ROOT" describe --tags --always 2>/dev/null || true)"
      printf 'fingerprint=%s\n' "$fingerprint"
      printf 'engines=%s\n' "$ENGINES_STATE"
      while IFS= read -r file; do
        if [ -f "$PARTIAL/$file" ]; then printf 'file=%s %s %s\n' "$file" "$(size_of "$PARTIAL/$file")" "$(sha256_of "$PARTIAL/$file")"; fi
      done < <(backup_file_names)
    } > "$PARTIAL/record.txt"
  ); then
    red "  could not write the record"; drop_partial; return 1
  fi

  # The new copy is checked before it counts.
  if ! check_files "$PARTIAL"; then drop_partial; return 1; fi
  if ! compose exec -T postgres pg_restore --list < "$PARTIAL/database.dump" >/dev/null 2>&1; then
    red "  the copy of the database cannot be read back"; drop_partial; return 1
  fi
  for file in database.dump env.copy record.txt; do
    if [ "$(file_mode "$PARTIAL/$file")" != 600 ]; then
      red "  the copy is not private (the mode of its files)"; drop_partial; return 1
    fi
  done
  if ! mv "$PARTIAL" "$final"; then
    red "  could not put the backup in its place"; drop_partial; return 1
  fi
  PARTIAL=""
  BACKUP_DIR="$final"
}

# Bytes of every file in a backup, from its record.
backup_bytes() {
  awk '/^file=/ { total += $2 } END { print total + 0 }' "$1/record.txt" 2>/dev/null
}

# ---------------------------------------------------------------------------------------------------
# The second place (--also)
# ---------------------------------------------------------------------------------------------------

# Whether "<$1>/FreeDuet backups" can hold a backup. The run asks before it copies, and install-backup.sh
# asks before it installs (--check-also). Leaves nothing behind.
check_second_place() {
  local place="$1" parent="$1/FreeDuet backups" first probe mode
  [ -d "$place" ] || { red "The second place is not there: $place"; return 1; }
  outside_repository "$parent" || { red "The second place is inside the repository: $place"; return 1; }
  [ ! -L "$parent" ] || { red "$parent is a link, so nothing was written through it."; return 1; }
  if [ -e "$parent" ]; then
    probe="$parent"
    private_folder "$probe" && mode=700 || mode=""
  else
    probe="$(mktemp -d "$place/.freeduet-check-XXXXXX" 2>/dev/null)" || { red "Could not write in $place."; return 1; }
    chmod 700 "$probe" 2>/dev/null
    mode="$(file_mode "$probe")"
    rmdir "$probe" 2>/dev/null
  fi
  [ "$mode" = 700 ] || { red "Could not make a private folder in $place (full, not writable, or a disk that keeps no file permissions)."; return 1; }
  first="$(backups_folder)" || return 0
  [ "$(real_place "$parent")" != "$(real_place "$first")" ] || { red "The second place is the first one: $place"; return 1; }
}

# Copy the checked backup $1 into "<$2>/FreeDuet backups". The named folder must exist already: a disk
# that is not there must not become a new folder on this one.
copy_to_second_place() {
  local from="$1" place="$2" parent name file
  parent="$place/FreeDuet backups"
  name="${from##*/}"
  check_second_place "$place" || return 1
  private_folder "$parent" || { red "Could not make a private folder in $place."; return 1; }
  remove_leftovers "$parent"
  [ ! -e "$parent/$name" ] || { red "$parent/$name is already there"; return 1; }
  new_partial "$parent" "$name" || { red "Could not write in $parent."; return 1; }
  while IFS= read -r file; do
    [ -f "$from/$file" ] || continue
    if ! ( umask 077; mkdir -p "$(dirname "$PARTIAL/$file")" && cp "$from/$file" "$PARTIAL/$file" ) 2>/dev/null; then
      red "Could not copy the backup to $place (is it full?)."; drop_partial; return 1
    fi
  done < <(backup_file_names; printf 'record.txt\n')
  if ! check_files "$PARTIAL" || ! mv "$PARTIAL" "$parent/$name"; then
    red "The copy in $place did not check out."; drop_partial; return 1
  fi
  PARTIAL=""
  say "  second copy: $parent/$name"
  say "  Its permissions bind Linux accounts. On a Windows drive under WSL 2, Windows accounts read it by the drive's own permissions."
  prune_backups "$parent" "$KEEP" "$parent/$name"
}

# ---------------------------------------------------------------------------------------------------
# --status
# ---------------------------------------------------------------------------------------------------

show_status() {
  local parent dir all=()
  parent="$(backups_folder)" || { red "HOME is not set."; exit 1; }
  while IFS= read -r dir; do [ -n "$dir" ] && all+=("$dir"); done < <(list_backups "$parent")
  if [ "${#all[@]}" = 0 ]; then
    say "There is no backup of this installation yet in $parent."
    say "Make one with: bash openbot/scripts/backup.sh"
    exit 5
  fi
  dir="${all[$((${#all[@]} - 1))]}"
  say "Last good backup: $(record_value "$dir" made) (UTC)"
  say "Size:             $(human_size "$(backup_bytes "$dir")")"
  say "Engine settings:  $(record_value "$dir" engines)"
  say "Backups kept:     ${#all[@]}"
  say "Where:            $parent"
  exit 0
}

# ---------------------------------------------------------------------------------------------------
# The run
# ---------------------------------------------------------------------------------------------------

usage() {
  cat <<'EOF'
Usage: bash openbot/scripts/backup.sh [--keep <n>] [--also <folder>] [--wait <seconds>]
       bash openbot/scripts/backup.sh --status

Makes one backup of your database, your settings (.env) and your engine settings, while FreeDuet runs,
into a private folder in ~/.freeduet/backups. The backup holds your secrets.

  --keep <n>        Keep the newest n backups (default 7).
  --also <folder>   Put a second copy in "FreeDuet backups" inside this folder, such as a second disk.
  --wait <seconds>  Wait this long for the database to answer first (the daily run uses it).
  --status          Say when the last good backup was made and where. Changes nothing.

Exit codes: 0 done, 1 no backup was made, 3 made without all the engine settings,
4 made but the second place did not get it, 5 --status found no backup.
EOF
}

parse_args() {
  local number='^[0-9]+$'
  while [ $# -gt 0 ]; do
    case "$1" in
      -h|--help) usage; exit 0 ;;
      --status) STATUS_ONLY=true; shift ;;
      --check-also)
        [ $# -ge 2 ] && [ -n "$2" ] || refuse "--check-also needs a folder."
        check_second_place "$2" || exit 1
        exit 0 ;;
      --keep)
        [ $# -ge 2 ] && [[ "$2" =~ $number ]] && [ "${#2}" -le 4 ] && [ "$2" -ge 1 ] || refuse "--keep needs a number of 1 or more, such as --keep 7."
        KEEP="$((10#$2))"; shift 2 ;;
      --wait)
        [ $# -ge 2 ] && [[ "$2" =~ $number ]] && [ "${#2}" -le 4 ] || refuse "--wait needs a number of seconds."
        WAIT="$((10#$2))"; shift 2 ;;
      --also)
        [ $# -ge 2 ] && [ -n "$2" ] && case "$2" in --*) false ;; esac || refuse "--also needs a folder."
        case "$2" in /*) ALSO="$2" ;; *) ALSO="$INVOKED_FROM/$2" ;; esac
        shift 2 ;;
      *) refuse "Unknown argument: $1. Try --help." ;;
    esac
  done
}

check_env_name() {
  [[ "$ENV_NAME" =~ ^\.env(\.[A-Za-z0-9_-]+)?$ ]] || refuse "OPENBOT_ENV_FILE must name a file beside docker-compose.yml, such as .env.eval."
}

# Wait until the database answers and agent-freeduet runs (unless the router is off), for the daily run of
# a computer that has just been switched on. After the wait the run goes on as things are.
wait_for_database() {
  local i=0
  while [ "$i" -lt "$WAIT" ]; do
    [ -n "$(postgres_containers)" ] && [ "$(sql_value "$PG_DB" "select 1" || true)" = 1 ] \
      && [ "$(engines_how_now)" != no-service ] && return 0
    sleep 5
    i=$((i + 5))
  done
}

check_room() {
  local parent="$1" size_bytes available_kb needed_kb
  size_bytes="$(sql_value "$PG_DB" "select pg_database_size(current_database())" || true)"
  [[ "$size_bytes" =~ ^[0-9]+$ ]] || return 0
  available_kb="$(df -Pk "$parent" 2>/dev/null | awk 'NR == 2 { print $4 }')"
  [[ "$available_kb" =~ ^[0-9]+$ ]] || return 0
  needed_kb=$(( size_bytes / 1024 + size_bytes / 10240 + 1024 ))
  if [ "$available_kb" -lt "$needed_kb" ]; then
    refuse "Not enough room: the database is $(human_size "$size_bytes") and $parent has $(human_size $(( available_kb * 1024 ))) free."
  fi
}

on_exit() {
  drop_partial
  [ -n "$LOCK" ] && rm -rf "$LOCK" 2>/dev/null
  LOCK=""
}

main() {
  local parent how status=0 tool
  trap on_exit EXIT
  trap 'exit 1' INT TERM HUP

  parse_args "$@"
  check_env_name
  [ "$STATUS_ONLY" = true ] && show_status

  [ -f "$ENV_FILE" ] || refuse "$ENV_NAME is missing, so this does not look like a FreeDuet that has been started."
  for tool in docker stat df awk; do
    type -P "$tool" >/dev/null 2>&1 || refuse "$tool is not installed, or is not on the PATH of this shell."
  done
  find_sha_tool || refuse "Neither sha256sum nor shasum is installed."
  parent="$(backups_folder)" || refuse "HOME is not set, so there is no place for the backup."
  outside_repository "$parent" || refuse "The backup folder is inside the repository: $parent"

  wait_for_database
  take_lock
  database_is_compose_one || refuse "$ENV_NAME points FreeDuet at a database that is not the one Docker starts here. This backs up only that one."
  check_compose_project
  [ "$(sql_value "$PG_DB" "select 1" || true)" = 1 ] || refuse "The database does not answer. Is FreeDuet running?"
  private_folder "$HOME/.freeduet" && private_folder "$parent" \
    || refuse "Could not make a private folder at $parent (a disk that keeps no file permissions cannot hold a backup)."
  remove_leftovers "$parent"
  check_room "$parent"

  info "Backing up your database, your settings and your engine settings"
  how="$(engines_how_now)"
  make_backup "$parent" backup "$how" || refuse "The backup did not work."
  green "Backup made and checked: $BACKUP_DIR ($(human_size "$(backup_bytes "$BACKUP_DIR")"))"
  say "It holds all your secrets. Keep it private."
  if [ "$ENGINES_STATE" = not-read ]; then
    red "Your engine settings could not all be read, so this backup is without some of them."
    status=3
  fi
  prune_backups "$parent" "$KEEP" "$BACKUP_DIR"

  if [ -n "$ALSO" ]; then
    if ! copy_to_second_place "$BACKUP_DIR" "$ALSO"; then
      red "The second copy was not made. The backup in $parent is good."
      status=4
    fi
  fi
  exit "$status"
}

if [ "${BASH_SOURCE[0]}" = "$0" ]; then
  main "$@"
  exit $?
fi
