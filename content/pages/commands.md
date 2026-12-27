title: Command reference
nav: Commands
description: Two programs make up Forktrix. forktrix-cloud runs on your laptop, and forktrix-cloud-agent runs on the Linux PC.

## On your laptop {#laptop}

Run these from the `forktrix-cloud` folder, after `make build`, as `./dist/forktrix-cloud`.

:::commands
| Command | What it does |
| --- | --- |
| `forktrix-cloud` | Opens the setup wizard, to connect, update or manage a PC. |
| `forktrix-cloud --no-open` | Prints the wizard's link instead of opening a browser. |
| `forktrix-cloud --port 4899` | Runs the wizard on a port you choose. Otherwise it uses any free port. |
| `forktrix-cloud list` | Lists the PCs this laptop is paired with, and whether each one is online. |
| `forktrix-cloud open [name]` | Opens a PC's dashboard, already signed in. |
| `forktrix-cloud version` | Prints the version. `--version` and `-v` do the same. |
| `forktrix-cloud help` | Prints a short summary of these commands. |
:::

Set `FORKTRIX_CONFIG_DIR` to keep the list of paired PCs somewhere other than `~/.config/forktrix-cloud`. This is useful when testing.

## On the PC {#agent}

Add `-h` to any command to see its options.

### Features {#agent-features}

:::commands
| Command | What it does |
| --- | --- |
| `forktrix-cloud-agent drive prepare <folder>`<span class="root">Needs sudo</span> | Lets Drive store files in a folder on another disk. The folder must be new, empty, or already used by Drive. It then belongs to the Forktrix service. |
| `forktrix-cloud-agent drive status` | Shows where Drive keeps files and whether that disk is available. |
| `forktrix-cloud-agent deployments enable`<span class="root">Needs sudo</span> | Installs Git and Node.js, creates the account apps run as, and opens ports 4800 to 4899. |
| `forktrix-cloud-agent deployments disable [--purge]`<span class="root">Needs sudo</span> | Stops every app. With `--purge`, also deletes the apps, their builds and settings. |
| `forktrix-cloud-agent automations enable [--allow-commands]`<span class="root">Needs sudo</span> | Installs Node.js 24 and n8n 2.48.7. With `--allow-commands`, workflows may run commands as you. |
| `forktrix-cloud-agent automations disable [--purge]`<span class="root">Needs sudo</span> | Stops n8n. With `--purge`, also deletes your workflows and n8n's encryption key. |
| `forktrix-cloud-agent automations status` | Shows whether n8n is running, which user it runs as, and whether commands are allowed. |
| `forktrix-cloud-agent domains enable`<span class="root">Needs sudo</span> | Installs cloudflared, Cloudflare's connector. Deployments must be on. |
| `forktrix-cloud-agent domains disable`<span class="root">Needs sudo</span> | Removes cloudflared. Your list of domains is kept. |
| `forktrix-cloud-agent domains status` | Shows whether cloudflared is installed and running. |
| `forktrix-cloud-agent remote enable`<span class="root">Needs sudo</span> | Serves the dashboard over HTTPS through Tailscale. |
| `forktrix-cloud-agent remote enable --url <address>`<span class="root">Needs sudo</span> | Records the `https://` address of your own proxy instead. |
| `forktrix-cloud-agent remote disable`<span class="root">Needs sudo</span> | Turns remote access off. |
| `forktrix-cloud-agent remote status` | Shows the remote address, if there is one. |
:::

### Service and sign-in {#agent-core}

:::commands
| Command | What it does |
| --- | --- |
| `forktrix-cloud-agent login-link`<span class="root">Needs sudo</span> | Prints a link that signs one browser in. It works once and expires after five minutes. |
| `forktrix-cloud-agent health [--port N]` | Succeeds if the service on this PC answers. |
| `forktrix-cloud-agent version` | Prints the version. |
| `forktrix-cloud-agent uninstall [--purge]`<span class="root">Needs sudo</span> | Removes Forktrix and keeps your data. Read [Uninstall Forktrix](update.html#uninstall-forktrix) before using `--purge`. |
| `forktrix-cloud-agent install`<span class="root">Needs sudo</span> | Installs or updates the service. The wizard runs this for you; its options are below. |
| `forktrix-cloud-agent pair --name <name>`<span class="root">Needs sudo</span> | Pairs a computer and prints its device token. The wizard does this for you. Treat the token like a password. |
| `forktrix-cloud-agent inspect [--ssh-port N]` | Describes the PC as JSON, for the wizard's Review step. |
| `forktrix-cloud-agent check-port [--port N]` | Checks whether the service can use a port, and suggests another if not. |
| `forktrix-cloud-agent serve [--config PATH]` | Runs the service. systemd does this; you should not need to. |
:::

### Options for install {#install-options}

| Option | Default | Meaning |
| --- | --- | --- |
| `--port` | `4780` | Port for the dashboard |
| `--data-dir` | `/var/lib/forktrix-cloud` | Where Forktrix keeps its data |
| `--owner` |  | Linux user the terminal and n8n run as |
| `--ssh-port` | `22` | SSH port the terminal connects to |
| `--terminal` | `true` | Whether to include the web terminal |
| `--pair-name` |  | Name of the computer to pair during installation |
| `--progress` |  | Print progress as `text` or `json` |

## Check services and logs {#services}

These are standard Linux commands that help when something is wrong.

```On the PC
systemctl status forktrix-cloud-agent           # is Forktrix running?
journalctl -u forktrix-cloud-agent -n 50        # its last 50 log lines
journalctl -u forktrix-cloud-agent -f           # follow the log
journalctl -u forktrix-cloud-app-n8n -n 50      # n8n
journalctl -u forktrix-cloud-app-tunnel -n 50   # Cloudflare tunnel
systemctl list-units 'forktrix-cloud-app-*'     # everything Forktrix runs
sudo systemctl restart forktrix-cloud-agent     # restart Forktrix
```

## Check the network {#network}

```On the PC
curl -s http://localhost:4780/api/health        # does the dashboard answer?
ss -tlnp | grep -E ':4780|:4781|:48|:5678'      # which ports are in use?
sudo firewall-cmd --list-ports                  # which ports are open? (Fedora)
tailscale ip -4                                 # this PC's Tailscale address
tailscale status                                # devices on your Tailscale network
```

## Where things are kept {#files}

| Path on the PC | Contents |
| --- | --- |
| `/usr/local/bin/forktrix-cloud-agent` | The program |
| `/etc/forktrix-cloud/agent.json` | Settings: port, data folder and which features are on. No secrets. |
| `/etc/systemd/system/forktrix-cloud-agent.service` | The service definition |
| `/var/lib/forktrix-cloud/` | Sign-ins, keys, the list of apps and domains, and Drive if you kept its default folder |
| `/var/lib/forktrix-cloud-apps/n8n` | Your workflows and n8n's encryption key |
| `/var/lib/forktrix-cloud-apps/deploy` | App builds, working copies and logs |
| `/opt/forktrix-cloud-apps/` | Node.js, n8n and cloudflared |

On your laptop, `~/.config/forktrix-cloud/` holds the paired PCs and the fingerprints you trusted.

## Build commands {#make}

For working on Forktrix itself. Run them in the `forktrix-cloud` folder.

:::commands
| Command | What it does |
| --- | --- |
| `make build` | Builds everything into `dist/forktrix-cloud`. |
| `make check` | Checks formatting and types, and runs all tests. Run it before sharing a change. |
| `make test` | Runs the Go tests. |
| `make web`, `make agents`, `make cli` | Builds one part: the dashboard, the Linux program, or the laptop program. |
| `make dev-web` | Runs the dashboard with live reload against a running PC. |
| `make fmt` | Formats the Go code. |
| `make clean` | Deletes build output. |
| `make help` | Lists these commands. |
:::

## Old names {#renamed}

Early versions were called `fortrix`. Updating moves an old installation to the new names and keeps its settings and sign-ins. Folders you created yourself keep their names.

| Before | Now |
| --- | --- |
| `fortrix cloud` | `forktrix-cloud` |
| `fortrix cloud list`, `fortrix cloud open` | `forktrix-cloud list`, `forktrix-cloud open` |
| `fortrix-agent` | `forktrix-cloud-agent` |
| The `fortrix` Linux account | `forktrix-cloud` |
| `/etc/fortrix`, `/var/lib/fortrix` | `/etc/forktrix-cloud`, `/var/lib/forktrix-cloud` |
| `~/.config/fortrix` | `~/.config/forktrix-cloud` |
