title: How Forktrix works
nav: How it works
description: One service on the PC does the work, and your browser talks to it directly. There is no Forktrix server on the internet in between.

{{diagram system | Your laptop is needed only to install and update. After that, any signed-in browser can manage the PC.}}

## The two programs

**forktrix-cloud** runs on your laptop. It opens the setup wizard, connects to the PC over SSH, copies the second program across and starts it. The two Linux versions, for x86-64 and ARM64, are inside it.

**forktrix-cloud-agent** runs on the PC as a systemd service. It serves the dashboard, stores Drive files, builds your apps and reports on the machine. It starts with the PC and does not need your laptop.

## What runs on the PC

| Part | Runs as | Purpose |
| --- | --- | --- |
| Forktrix service | `forktrix-cloud` | Dashboard, Drive, and control of everything below |
| n8n | You | Automations, so workflows can reach your files |
| Your apps | `forktrix-cloud-apps` | Deployments, kept away from your files |
| cloudflared | A temporary account with no access to your files | The connection to Cloudflare, for Domains |

Each is an ordinary systemd service, so the usual Linux tools can inspect it. Nothing runs in Docker.

## Ports {#ports}

| Port | Used for | Reachable from |
| --- | --- | --- |
| `4780` | Dashboard | Your network and Tailscale |
| `4781` | n8n, through Forktrix's sign-in check | Your network and Tailscale |
| `4800`–`4899` | Your deployed apps, one port each | Your network and Tailscale |
| `443`, `8443` | Dashboard and n8n over HTTPS, if remote access is on | Tailscale only |
| `5678` | n8n itself | The PC only |
| `20000` and up | The two slots of each web service | Meant for the PC only; the firewall should keep these closed |

## What happens when you deploy

{{diagram deploy | The new version has to prove it works before any visitor sees it.}}

1. Forktrix downloads the commit and runs your build command, with a 30 minute limit.
2. It makes a fresh working copy and starts it in the slot that is not in use.
3. It waits up to 90 seconds for the health check to pass.
4. It sends visitors to the new version and stops the old one.

If any step fails, the new version is stopped and the old one carries on. Static sites have no slots: the published files are switched once the build succeeds.
