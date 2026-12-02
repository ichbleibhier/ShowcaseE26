#!/usr/bin/env bash
# Rebuild the whole kit from the app. Everything written lands under ad-kit/.
#
#   ./ad-kit/build.sh                 pages, recordings, MP4s, extras
#   ./ad-kit/build.sh --pages         just the HTML, for iterating
#   ./ad-kit/build.sh --only 03-body  one screen
#   ./ad-kit/build.sh --no-video      skip the MP4 encode
#
# A thin wrapper over build.mjs, which is where the work is; this exists so the kit can
# be rebuilt without knowing that.
set -euo pipefail
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

command -v node >/dev/null || { echo "build.sh: node is not on PATH" >&2; exit 1; }
if [[ " $* " != *" --pages "* && " $* " != *" --no-video "* ]]; then
  command -v ffmpeg >/dev/null || {
    echo "build.sh: ffmpeg is not on PATH - pass --no-video to skip the encode" >&2; exit 1; }
fi

exec node "$here/build.mjs" "$@"
