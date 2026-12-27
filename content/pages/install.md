title: Install Forktrix
description: You install from your laptop. A setup wizard connects to the Linux PC, shows what it will change, and does the rest. Allow about ten minutes.

## Before you begin

You need two machines on the same network, or both signed in to [Tailscale](remote-access.html).

| Machine | What it needs |
| --- | --- |
| **The Linux PC** | Fedora 40, Ubuntu 22.04, Debian 12, or RHEL, Rocky, AlmaLinux or CentOS Stream 9, or anything newer. x86-64 or ARM64. A user account that can use `sudo`. |
| **Your laptop** | macOS or Linux, with Go 1.26, Node.js and `make`. |

Forktrix runs next to the Linux you already use. It does not change your disks, desktop or login.

## Prepare the PC

Setup connects over SSH, so turn it on and note the PC's address.

```On the PC
sudo systemctl enable --now sshd
hostname -I
```

On Ubuntu and Debian the service is called `ssh`. The first address printed is the one to use, for example `192.168.1.42`.

## Build the setup program

If a tool is missing on a Mac, install it with `brew install go node` and `xcode-select --install`.

```On your laptop
cd forktrix-cloud
make build
./dist/forktrix-cloud
```

The build produces one file that also contains the program for the PC, so there is nothing to copy over yourself. Running it opens the wizard in your browser.

## Follow the wizard

:::steps
### Connect

Enter the PC's address and your Linux user name and password. The password is used once, to open the SSH connection. It is never saved.

![The Connect step with an address, user name and password filled in](wizard-connect "If SSH uses another port, or you sign in with a key, open **Advanced**.")

### Verify the machine

The first time, the wizard shows the PC's fingerprint. Run the command on the PC and check that both match, then choose **Trust and continue**. If a PC you have used before ever shows a different fingerprint, stop and find out why.

![The Verify step showing an SSH fingerprint and the command to check it](wizard-verify "You only do this once for each machine.")

### Review the changes

Nothing has been installed yet. This page lists what was found on the PC and everything setup will change: a service account, a data folder, the dashboard's port and the firewall rule for it.

![The Review step listing the PC's hardware, storage and the planned changes](wizard-review "The port and data folder can be changed here.")

### Install

Each step is shown as it runs. If one fails, the wizard says what to do, and you can safely run the installation again.

![The Install step with completed steps ticked](wizard-install "Installation usually takes less than a minute.")

### Open the dashboard

Your laptop is now paired with the PC and can open the dashboard without a password. You can close the wizard; the PC keeps running on its own.

![The Done step with a button that opens the dashboard](wizard-done "Forktrix starts by itself whenever the PC starts.")
:::

## Turn on the features you want

Drive works straight away. The others need one administrator command each, because they install software or open ports. Run them in the dashboard's [Terminal](dashboard.html#terminal) or over SSH.

:::commands
| Run on the PC | What you get |
| --- | --- |
| `sudo forktrix-cloud-agent deployments enable` | [Deployments](deployments.html). Installs Git and Node.js, and opens ports 4800 to 4899 for your apps. |
| `sudo forktrix-cloud-agent automations enable --allow-commands` | [Automations](automations.html). Installs n8n. Leave out `--allow-commands` if workflows should not run commands. |
| `sudo forktrix-cloud-agent domains enable` | [Domains](domains.html). Installs Cloudflare's connector. Turn on Deployments first. |
| `sudo forktrix-cloud-agent remote enable` | [Remote access](remote-access.html) over HTTPS. Needs Tailscale. |
:::
