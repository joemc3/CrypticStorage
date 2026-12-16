# The house test deployment

A copy of the app for testers on the home network. Test data only: the app has had no external security review, every screen says it is a test copy, and the data may be wiped at any time. Nothing here puts it on the internet, and nothing should.

It is the repository's `docker-compose.yml` with `compose.yml` from this folder on top, run by the user's own Podman. No root and no Docker daemon.

- **The app** is on port 3300, its API included. Browsers only allow the app's encryption over HTTPS or on `localhost`, so people open it through the house's own proxy, which has the name and the certificate.
- **The inbox** is on port 3301. Signing up needs a verified address and keyholders are invited by email, so a mail catcher ([Mailpit](https://mailpit.axllent.org)) takes every mail the app sends and shows it on one page. No mail leaves the machine, so any address works, also a made-up one. Everyone in the house shares that inbox and can open the links in it.

Both ports are open on the machine's localhost and on its address on the home network. **The firewall rule below comes before any tester:** it has to let in the proxy and nobody else. The inbox has no password, and whoever reaches the app's port directly can get around its limit on sign-in attempts.

## What a tester does

1. Open the app and create an account with any address.
2. Open **Mail inbox** in the strip at the top, open the newest message and follow its link.
3. Sign in.

## What the machine needs

Podman, the Docker command line with Compose 2.24.4 or newer, `git`, `openssl` and `curl`. A fixed address on the home network (reserved in the router): the proxy, the firewall rule and `HOUSE_LAN_IP` in the settings file all name it. The user needs subordinate IDs (a line in `/etc/subuid` and `/etc/subgid`) and lingering (`loginctl show-user $USER -p Linger` says `yes`), so that its services start at boot without a login.

The firewall rule, with `ufw` blocking incoming traffic by default and the proxy's address filled in (needs root, once):

```bash
sudo ufw allow from <PROXY_IP> to any port 3300,3301 proto tcp
```

In the proxy, one name for each port, both with HTTPS only and without asset caching, passed on as plain HTTP to this machine.

## Use it

Run these from a checkout of the repository.

| To | Run |
|---|---|
| Bring it up the first time, or update it to the newest `main` | `deploy/house/house.sh update` |
| Run another commit or branch | `deploy/house/house.sh update <ref>` |
| See what runs, which commit, and whether it is healthy | `deploy/house/house.sh status` |
| Read the logs | `deploy/house/house.sh logs` (or `logs api`) |
| Wipe its data: every account, item and mail | `deploy/house/house.sh wipe` |
| Take it down, also after a reboot; data kept | `deploy/house/house.sh down` |
| Start it again after that | `deploy/house/house.sh up` |

To remove it for good: `down`, then `wipe`.

An update builds first and only then stops the old version, so it is away for less than a minute. If the new version does not start, the one before it comes back, with the database as the new one left it. Accounts and items survive an update and a reboot. An update also starts a deployment that was taken down.

## Where things are

| What | Where |
|---|---|
| The deployed code, exported from git | `~/.local/share/crypticstorage-house/`: a folder per commit in `versions`; `app` links to the one that runs, `good` to the last one that started |
| Secrets and settings, made on the first run | `~/.config/crypticstorage-house/env` (never in git) |
| What starts it at boot | `~/.config/systemd/user/crypticstorage-house.service` |
| The data | Podman volumes `crypticstorage-house_postgres_data`, `_storage_data` and `_mail_data`; not backed up |

Branches and edits in the checkout do not affect what is deployed; only `update` does.

Once the proxy has the two names, set `APP_URL` (the app) and `HOUSE_MAIL_URL` (the inbox) in the settings file to their full `https://` addresses and run `house.sh update` (for `APP_URL` alone, `up` is enough). Links in emails and share links are built from `APP_URL`, and the API refuses requests from pages at any other address except this machine's own `http://localhost:3300`.
