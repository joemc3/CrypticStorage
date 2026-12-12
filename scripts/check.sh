#!/usr/bin/env bash
# What the four CI jobs run, locally, in order, stopping at the first failure.
#
#   make check        # needs Node 22, Docker running, and setsid (Homebrew util-linux on macOS)
#
# 1. Server: npm ci, typecheck, integration tests (embedded Postgres), build.
# 2. Client: npm ci, typecheck, unit tests, production build, browser smoke (Playwright).
# 3. End to end: real API + real client crypto (scripts/e2e.sh, embedded Postgres).
# 4. Docker: build the stack and smoke /api/health through nginx.
#
# CI=1 throughout, as on GitHub, so a stray .only fails here too.
# Step 4 runs as its own Compose project (crypticstorage-check) on port 3190, with
# .env.example plus throwaway secrets, and removes its containers, volumes and
# images when it ends. The everyday stack (`make up`), its .env and its data are
# never touched. A run killed outright can leave that project up; `make tidy`
# removes it.
set -euo pipefail
export CI=1

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
START=$(date +%s)
step() { printf '\n▶ %s  (%ss)\n' "$1" "$(( $(date +%s) - START ))"; }

command -v setsid >/dev/null || { echo "check: setsid is missing (macOS: brew install util-linux)"; exit 1; }

# --- 1. Server ---------------------------------------------------------------
step "server: npm ci"
(cd "$ROOT/server" && npm ci --prefer-offline --no-audit --no-fund --loglevel=error && npx prisma generate >/dev/null)
step "server: typecheck"
(cd "$ROOT/server" && npm run --silent typecheck)
step "server: tests (embedded Postgres)"
(cd "$ROOT/server" && JWT_SECRET="check-only-secret-check-only-secret-check" npm test --silent)
step "server: build"
(cd "$ROOT/server" && npm run --silent build)

# --- 2. Client ---------------------------------------------------------------
step "client: npm ci"
(cd "$ROOT/client" && npm ci --prefer-offline --no-audit --no-fund --loglevel=error)
step "client: typecheck"
(cd "$ROOT/client" && npm run --silent type-check)
step "client: unit tests"
(cd "$ROOT/client" && npm test --silent)
step "client: production build"
(cd "$ROOT/client" && npx vite build --logLevel warn)
step "client: browser smoke (Playwright)"
(cd "$ROOT/client" && npx playwright install chromium >/dev/null && npx playwright test -c e2e-browser/playwright.config.ts --reporter=dot)

# --- 3. End to end -------------------------------------------------------------
step "end to end: real API + real client crypto"
"$ROOT/scripts/e2e.sh"

# --- 4. Docker -----------------------------------------------------------------
step "docker: build the stack and smoke /api/health"
docker info >/dev/null 2>&1 || { echo "check: Docker is not running"; exit 1; }
PROJECT=crypticstorage-check
PORT=3190
ENVDIR="$(mktemp -d)"
ENVFILE="$ENVDIR/check.env"
# As CI does: .env.example with the two secrets filled in; plus this run's port.
cp "$ROOT/.env.example" "$ENVFILE"
perl -pi -e "s|^JWT_SECRET=.*|JWT_SECRET=$(openssl rand -base64 48)|; s|^POSTGRES_PASSWORD=.*|POSTGRES_PASSWORD=$(openssl rand -hex 24)|; s|^WEB_PORT=.*|WEB_PORT=$PORT|; s|^APP_URL=.*|APP_URL=http://localhost:$PORT|" "$ENVFILE"
# Compose prefers shell variables over the env file; these two must come from the file.
unset WEB_PORT APP_URL
compose() { docker compose -p "$PROJECT" --env-file "$ENVFILE" -f "$ROOT/docker-compose.yml" "$@"; }
docker_down() { compose down -v --remove-orphans --rmi local >/dev/null 2>&1 || true; rm -rf "$ENVDIR"; }
trap docker_down EXIT
compose down -v --remove-orphans >/dev/null 2>&1 || true   # leftovers from a run that was killed

compose up -d --build --wait --wait-timeout 180 >/dev/null 2>&1 || {
  echo "check: the stack did not come up healthy"; compose logs --no-color --tail 100; exit 1; }
body="$(curl -fsS "http://localhost:$PORT/api/health")"
echo "$body"
echo "$body" | grep -q '"status":"ok"'
echo "$body" | grep -q '"storage":"local"'

step "check passed"
