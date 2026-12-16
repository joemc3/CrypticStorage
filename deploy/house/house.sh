#!/usr/bin/env bash
# The house test deployment: the Docker stack on rootless Podman, for testers on the
# home network, test data only. How to use it: deploy/house/README.md
#
#   house.sh update [REF]   build and run REF (default: origin/main, fetched first); if it does
#                           not start, the version before it comes back
#   house.sh up | down      start it, and at every boot | stop it, and stay stopped; data kept
#   house.sh wipe           delete all its data: accounts, items, mail
#   house.sh status | logs [SERVICE]
#
# It runs from its own copy of the code, exported from git, so switching branches in
# the checkout never changes what is deployed. No root: everything belongs to the user.
set -euo pipefail

PROJECT=crypticstorage-house
UNIT=$PROJECT.service
BASE="$HOME/.local/share/$PROJECT"
VERSIONS="$BASE/versions" # one directory per deployed commit; its images carry the commit as their tag
APP="$BASE/app"           # link to the version that runs
GOOD="$BASE/good"         # link to the last version that started; never deleted
ENV_FILE="$HOME/.config/$PROJECT/env"
UNIT_DIR="$HOME/.config/systemd/user"
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
export DOCKER_HOST="unix://${XDG_RUNTIME_DIR:-/run/user/$(id -u)}/podman/podman.sock"

die() { echo "house: $*" >&2; exit 1; }

compose() {
  # Compose prefers shell variables over the env file; the deployment's must come from the file,
  # so it gets none of the shell's.
  env -i HOME="$HOME" PATH="$PATH" DOCKER_HOST="$DOCKER_HOST" HOUSE_VERSION="$(version "$APP")" \
    docker compose -p "$PROJECT" --project-directory "$APP" --env-file "$ENV_FILE" \
    -f "$APP/docker-compose.yml" -f "$APP/deploy/house/compose.yml" "$@"
}

need_deployed() { [[ -f "$APP/docker-compose.yml" && -f "$ENV_FILE" ]] || die "nothing deployed yet; run: house.sh update"; }

version() { basename "$(readlink "$1")"; }

setting() { sed -n "s/^$1=//p" "$ENV_FILE"; }

make_env() {
  [[ -f "$ENV_FILE" ]] && return
  local dev lan
  dev="$(ip -4 -o route show default | sed -n '1s/.* dev \([^ ]*\).*/\1/p')"
  lan="$(ip -4 -o addr show dev "$dev" scope global | sed -n '1s/.* inet \([0-9.]*\).*/\1/p')"
  [[ -n "$lan" ]] || die "cannot tell this machine's address on the home network"
  mkdir -p "$(dirname "$ENV_FILE")"
  (
    umask 077
    cat >"$ENV_FILE" <<EOF
# Secrets and settings of the house test deployment. Never in git.
JWT_SECRET=$(openssl rand -base64 48)
POSTGRES_PASSWORD=$(openssl rand -hex 24)
# This machine on the home network, and the ports of the app and of its mail inbox.
HOUSE_LAN_IP=$lan
HOUSE_WEB_PORT=3300
HOUSE_MAIL_PORT=3301
# The address people open. Links in emails and share links are built from it. After a change: house.sh up
APP_URL=http://localhost:3300
# The address of the inbox, linked from the app's test notice. After a change: house.sh update
HOUSE_MAIL_URL=http://localhost:3301
EOF
  )
  echo "house: wrote $ENV_FILE with new secrets; home network address $lan"
}

build() { # SERVICE COMMIT SOURCE_DIR [ARGS...]
  local name="$1" commit="$2" dir="$3"
  shift 3
  local log="$BASE/build-$name.log"
  # --format docker keeps the Dockerfiles' HEALTHCHECK, which the OCI format drops. --layers=false
  # leaves no build layers behind; they would pile up with every update.
  CONTAINERS_REGISTRIES_CONF="$VERSIONS/$commit/deploy/house/registries.conf" \
    podman build --format docker --layers=false "$@" -t "localhost/$PROJECT-$name:$commit" "$dir" >"$log" 2>&1 ||
    { tail -n 40 "$log" >&2; die "the $name image did not build (all of it: $log); what was running still runs"; }
}

update() {
  local ref="${1:-origin/main}" repo commit
  repo="$(git -C "$HERE" rev-parse --show-toplevel 2>/dev/null)" || die "run update from the git checkout"
  [[ "$ref" != origin/* ]] || git -C "$repo" fetch --quiet origin
  commit="$(git -C "$repo" rev-parse --verify --quiet "$ref^{commit}")" || die "no such commit: $ref"
  git -C "$repo" cat-file -e "$commit:deploy/house/compose.yml" 2>/dev/null || die "$ref has no deploy/house"

  local new="$VERSIONS/$commit"
  mkdir -p "$VERSIONS" "$UNIT_DIR"
  if [[ ! -d "$new" ]]; then # a commit never changes, and the one that runs must keep its files
    rm -rf "$BASE/export"
    mkdir "$BASE/export"
    git -C "$repo" archive "$commit" | tar -x -C "$BASE/export"
    mv "$BASE/export" "$new"
  fi
  make_env

  echo "house: building ${commit:0:7} ($ref)"
  build api "$commit" "$new/server"
  build web "$commit" "$new/client" --build-arg VITE_TEST_NOTICE=true --build-arg "VITE_TEST_MAIL_URL=$(setting HOUSE_MAIL_URL)"

  # Everything is built; only now touch what is running.
  if switch_to "$new"; then
    ln -sfn "$new" "$GOOD"
    remove_other_versions
    status
    return
  fi
  journalctl --user -u "$UNIT" -n 30 --no-pager -o cat >&2 || true
  [[ -L "$GOOD" && "$(version "$GOOD")" != "$commit" ]] || die "${commit:0:7} did not start, and there is no other version to go back to"
  echo "house: ${commit:0:7} did not start; going back to $(version "$GOOD")" >&2
  switch_to "$(readlink "$GOOD")" || die "that one did not start either"
  remove_other_versions
  status
  die "${commit:0:7} did not start. The version before it runs again; the database stays as the new one left it."
}

switch_to() { # VERSION_DIR; callers test it, and bash ignores `set -e` in there, so everything is chained
  { [[ ! -L "$APP" ]] || stop_and_remove; } && ln -sfn "$1" "$APP" && start
}

# Everything but the version that runs and the last good one.
remove_other_versions() {
  local dir commit name
  for dir in "$VERSIONS"/*; do
    commit="$(basename "$dir")"
    [[ "$commit" != "$(version "$APP")" && "$commit" != "$(version "$GOOD")" ]] || continue
    for name in api web; do podman rmi --ignore "localhost/$PROJECT-$name:$commit" >/dev/null; done
    rm -rf "$dir"
  done
}

# The containers go and the volumes stay: after a network change, reused containers lose their names.
stop_and_remove() {
  systemctl --user stop "$UNIT" 2>/dev/null || true
  compose down --remove-orphans
}

start() { # chained, as switch_to
  cp "$APP/deploy/house/$UNIT" "$UNIT_DIR/$UNIT" &&
    systemctl --user daemon-reload &&
    systemctl --user enable --quiet "$UNIT" &&
    systemctl --user restart "$UNIT"
}

up() {
  need_deployed
  start || { journalctl --user -u "$UNIT" -n 30 --no-pager -o cat >&2 || true; die "it did not start"; }
  status
}

down() {
  need_deployed
  systemctl --user disable --now --quiet "$UNIT"
  compose down --remove-orphans
  echo "house: stopped, and it stays stopped after a reboot. Data kept."
}

wipe() {
  need_deployed
  if [[ "${1:-}" != --yes ]]; then
    read -r -p "Delete every account, item and mail of the house test deployment? Type wipe: " answer
    [[ "$answer" == wipe ]] || die "nothing deleted"
  fi
  local was_up=no
  systemctl --user is-active --quiet "$UNIT" && was_up=yes
  systemctl --user stop "$UNIT"
  compose down -v --remove-orphans
  echo "house: data deleted"
  [[ "$was_up" == no ]] || up
}

status() {
  need_deployed
  echo "commit:  $(version "$APP")"
  echo "app:     $(setting APP_URL)  (here: http://localhost:$(setting HOUSE_WEB_PORT))"
  echo "inbox:   $(setting HOUSE_MAIL_URL)  (here: http://localhost:$(setting HOUSE_MAIL_PORT))"
  echo "at boot: $(systemctl --user is-enabled "$UNIT" 2>/dev/null || true)"
  compose ps --format 'table {{.Service}}\t{{.Status}}\t{{.Ports}}'
  curl -fsS "http://localhost:$(setting HOUSE_WEB_PORT)/api/health" && echo
}

# At boot this can run before the network is up, and a port cannot be opened on an address
# the machine does not have yet.
wait_for_address() {
  local lan i
  lan="$(setting HOUSE_LAN_IP)"
  for ((i = 0; i < 60; i++)); do
    [[ " $(ip -4 -o addr show | tr '/' ' ') " != *" inet $lan "* ]] || return 0
    sleep 2
  done
  die "this machine does not have the address $lan (HOUSE_LAN_IP in $ENV_FILE)"
}

cmd="${1:-help}"
shift || true
case "$cmd" in
  update | up | down | wipe | status) "$cmd" "$@" ;;
  logs) need_deployed; compose logs --tail 200 "$@" ;;
  # What the systemd unit calls.
  _start) need_deployed; wait_for_address; compose up -d --no-build --wait --wait-timeout 240 ;;
  _stop) need_deployed; compose stop ;;
  *) sed -n '2,12s/^# \{0,1\}//p' "${BASH_SOURCE[0]}" ;;
esac
