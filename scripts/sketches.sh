#!/usr/bin/env bash
# The concept sketches (client/sketches): proposals for the owner, not the product.
#
#   scripts/sketches.sh start    # serve them on http://127.0.0.1:3200 and open the browser
#   scripts/sketches.sh stop     # stop the server this script started (make tidy calls this)
#   scripts/sketches.sh frames   # save key frames as PNGs under docs/design/sketches/frames
#
# Nothing else has to be running: no API, no database, made-up data only.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CLIENT="$ROOT/client"
PIDFILE="$CLIENT/.sketches.pid"
LOG="$CLIENT/.sketches.log"
URL="http://127.0.0.1:3200/"

running() { [[ -f "$PIDFILE" ]] && kill -0 "$(cat "$PIDFILE")" 2>/dev/null; }

start_server() {
  if running; then return 0; fi
  [[ -d "$CLIENT/node_modules" ]] || { echo "sketches: client/node_modules is missing; run make install"; exit 1; }
  command -v setsid >/dev/null || { echo "sketches: setsid is missing (macOS: brew install util-linux)"; exit 1; }
  # Its own process group, so stop can end vite and everything it started.
  setsid bash -c "cd '$CLIENT' && exec npx vite --config vite.sketches.config.ts" >"$LOG" 2>&1 &
  echo $! >"$PIDFILE"
  for _ in $(seq 1 60); do
    curl -fsS "$URL" >/dev/null 2>&1 && return 0
    running || break
    sleep 0.5
  done
  echo "sketches: the server did not start; log:"; cat "$LOG"; stop_server; exit 1
}

stop_server() {
  if running; then
    local pid; pid="$(cat "$PIDFILE")"
    kill -TERM -- "-$pid" 2>/dev/null || kill -TERM "$pid" 2>/dev/null || true
    for _ in $(seq 1 20); do kill -0 "$pid" 2>/dev/null || break; sleep 0.2; done
    kill -KILL -- "-$pid" 2>/dev/null || true
    echo "sketches: stopped"
  fi
  rm -f "$PIDFILE"
}

case "${1:-start}" in
  start)
    start_server
    echo "sketches: $URL  (make tidy stops it)"
    if [[ -n "${SKETCHES_NO_OPEN:-}" ]]; then :; elif command -v open >/dev/null; then open "$URL"; elif command -v xdg-open >/dev/null; then xdg-open "$URL" >/dev/null 2>&1 & fi
    ;;
  stop) stop_server ;;
  frames)
    was_running=0; running && was_running=1
    start_server
    (cd "$CLIENT" && SKETCHES_URL="$URL" SKETCHES_OUT="$ROOT/docs/design/sketches/frames" node sketches/capture.mjs) || { [[ $was_running == 1 ]] || stop_server; exit 1; }
    [[ $was_running == 1 ]] || stop_server
    ;;
  *) echo "usage: scripts/sketches.sh start|stop|frames" >&2; exit 2 ;;
esac
