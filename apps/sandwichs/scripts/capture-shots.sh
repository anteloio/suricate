#!/usr/bin/env bash
# Plays the whole customer + admin flow on a fresh empty database, in a phone viewport, and saves
# full-page PNG screenshots of every key screen in .data/shots/.
set -euo pipefail
cd "$(dirname "$0")/.."

OUT="$PWD/.data/shots"
PORT="${DEMO_PORT:-3100}"
DB_DIR="$PWD/.data/shots-db"
LOG="$PWD/.data/shots-server.log"

rm -rf "$OUT" "$DB_DIR"
mkdir -p "$OUT"

PGLITE_DATA_DIR="$DB_DIR" PORT="$PORT" npm run dev >"$LOG" 2>&1 &
SERVER=$!
trap 'kill $SERVER 2>/dev/null; lsof -ti tcp:$PORT | xargs kill 2>/dev/null || true' EXIT

for _ in $(seq 1 60); do
  curl -sf -o /dev/null "http://localhost:$PORT/" && break
  sleep 1
done

BASE_URL="http://localhost:$PORT" SCREENSHOTS_DIR="$OUT" node e2e/smoke.mjs
echo "📸 Screenshots saved in $OUT"
