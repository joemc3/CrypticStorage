#!/usr/bin/env bash
# What the four CI jobs run, locally, in order, stopping at the first failure.
#
#   make check        # after `make install` once
#
# 1. Server: typecheck, integration tests (embedded Postgres), build.
# 2. Client: typecheck, unit tests, production build, browser smoke (Playwright).
# 3. End to end: real API + real client crypto (scripts/e2e.sh, embedded Postgres).
# 4. Docker: build the stack and smoke /api/health through nginx.
#
# Step 4 runs as its own Compose project (crypticstorage-check) on its own port
# with throwaway secrets, and removes its containers and volumes when it ends,
# so the everyday stack (`make up`), its .env and its data are never touched.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
START=$(date +%s)
step() { printf '\n▶ %s  (%ss)\n' "$1" "$(( $(date +%s) - START ))"; }

for half in server client; do
  [[ -d "$ROOT/$half/node_modules" ]] || { echo "check: $half/node_modules is missing; run make install"; exit 1; }
done

# --- 1. Server ---------------------------------------------------------------
step "server: typecheck"
(cd "$ROOT/server" && npx prisma generate >/dev/null && npm run --silent typecheck)
step "server: tests (embedded Postgres)"
(cd "$ROOT/server" && JWT_SECRET="check-only-secret-check-only-secret-check" npm test --silent)
step "server: build"
(cd "$ROOT/server" && npm run --silent build)

# --- 2. Client ---------------------------------------------------------------
step "client: typecheck"
(cd "$ROOT/client" && npm run --silent type-check)
step "client: unit tests"
(cd "$ROOT/client" && npm test --silent)
step "client: production build"
(cd "$ROOT/client" && npx vite build --logLevel warn)
step "client: browser smoke (Playwright)"
(cd "$ROOT/client" && npx playwright install chromium >/dev/null && CI=1 npx playwright test -c e2e-browser/playwright.config.ts --reporter=dot)

# --- 3. End to end -------------------------------------------------------------
step "end to end: real API + real client crypto"
"$ROOT/scripts/e2e.sh"

# --- 4. Docker -----------------------------------------------------------------
step "docker: build the stack and smoke /api/health"
docker info >/dev/null 2>&1 || { echo "check: Docker is not running"; exit 1; }
PROJECT=crypticstorage-check
PORT="${CHECK_WEB_PORT:-3190}"
ENVDIR="$(mktemp -d)"
ENVFILE="$ENVDIR/check.env"
{
  echo "JWT_SECRET=$(openssl rand -base64 48)"
  echo "POSTGRES_PASSWORD=$(openssl rand -hex 24)"
  echo "WEB_PORT=$PORT"
  echo "APP_URL=http://localhost:$PORT"
  echo "MAIL_DRIVER=log"
} > "$ENVFILE"
compose() { docker compose -p "$PROJECT" --env-file "$ENVFILE" -f "$ROOT/docker-compose.yml" "$@"; }
docker_down() { compose down -v --remove-orphans >/dev/null 2>&1 || true; rm -rf "$ENVDIR"; }
trap docker_down EXIT

compose up -d --build --wait --wait-timeout 180 >/dev/null 2>&1 || {
  echo "check: the stack did not come up healthy"; compose logs --no-color --tail 100; exit 1; }
body="$(curl -fsS "http://localhost:$PORT/api/health")"
echo "$body"
echo "$body" | grep -q '"status":"ok"'
echo "$body" | grep -q '"storage":"local"'

step "check passed"
