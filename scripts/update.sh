#!/usr/bin/env bash
#
# Update OpenDuet to a newer version, and go back to where it was if the update does not work. The
# command is in openbot/scripts/update.sh; this runs it from the repository root, with its arguments
# (for example --check). Nothing is updated unless you run this. Design: docs/design/update-and-go-back.md.
set -euo pipefail
cd "$(dirname "$0")/.."
exec bash openbot/scripts/update.sh "$@"
