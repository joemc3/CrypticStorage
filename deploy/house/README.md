# The house test deployment

A copy of the app for testers on the home network. Test data only: the app has had no external security review, every screen says it is a test copy, and the data may be wiped at any time. Nothing here puts it on the internet, and nothing should.

It is the repository's `docker-compose.yml` with `compose.yml` from this folder on top, run by the user's own Podman. No root and no Docker daemon. It listens on the machine's localhost only (port 3300); the name and certificate people use come from the house's own proxy. Browsers only allow the app's encryption over HTTPS or on `localhost`, so a plain `http://` address on the network does not work.

## What the machine needs

Podman, the Docker command line with Compose, `git`, `openssl` and `curl`. The user needs subordinate IDs (a line in `/etc/subuid` and `/etc/subgid`) and lingering (`loginctl show-user $USER -p Linger` says `yes`), so that its services start at boot without a login.

## Use it

Run these from a checkout of the repository.

| To | Run |
|---|---|
| Bring it up the first time, or update it to the newest `main` | `deploy/house/house.sh update` |
| See what runs, which commit, and whether it is healthy | `deploy/house/house.sh status` |
| Read the logs | `deploy/house/house.sh logs` (or `logs api`) |
| Wipe its data: every account and item | `deploy/house/house.sh wipe` |
| Take it down, also after a reboot; data kept | `deploy/house/house.sh down` |
| Start it again after that | `deploy/house/house.sh up` |

To remove it for good: `down`, then `wipe`.

An update builds first and only then stops the old version, so it is away for less than a minute. Accounts and items survive an update and a reboot.

## Where things are

| What | Where |
|---|---|
| The deployed code, exported from git | `~/.local/share/crypticstorage-house/app`, its commit in `commit` beside it |
| Secrets and settings, made on the first run | `~/.config/crypticstorage-house/env` (never in git) |
| What starts it at boot | `~/.config/systemd/user/crypticstorage-house.service` |
| The data | Podman volumes `crypticstorage-house_postgres_data` and `crypticstorage-house_storage_data`; not backed up |

Branches and edits in the checkout do not affect what is deployed; only `update` does.

After giving it a name, set `APP_URL` in the settings file to the full `https://` address and run `house.sh up`. Links in emails and share links are built from it, and the API refuses requests from any other address except `http://localhost:3300`.
