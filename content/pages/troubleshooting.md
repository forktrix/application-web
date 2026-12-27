title: Troubleshooting
description: Find the message or symptom you see, and open it for the cause and the fix.

## Connecting to the PC {#connect}

:::issue My Mac cannot reach the PC's 100.x.y.z address {#tailscale-mac}
Tailscale has to be running on both machines, signed in to the same account. Most often, the Mac app is not connected, or was never fully installed. Check the Mac:

```On your laptop
ls /Applications | grep -i tailscale     # should print Tailscale.app
brew reinstall --cask tailscale-app      # if it did not
open -a Tailscale                        # then sign in from the menu bar
ping 100.x.y.z                           # the PC's address
```

If macOS asks, allow the VPN under [[System Settings → Privacy &amp; Security]]. Then check the PC:

```On the PC
sudo tailscale up
tailscale status
```
:::

:::issue The address that worked yesterday does not work today {#lan-address}
Home routers and college or office networks can give the PC a new address at any time. Some also stop devices from reaching each other. Use the PC's Tailscale address, which stays the same: run `tailscale ip -4` on the PC, then connect to that address in the wizard.
:::

:::issue Connection refused on port 22 {#ssh-off}
SSH is not running on the PC. On Ubuntu and Debian, use `ssh` instead of `sshd`.

```On the PC
sudo systemctl enable --now sshd
```
:::

:::issue fortrix: command not found {#old-command}
The program is now called `forktrix-cloud`, with no second word. Build it again and start it:

```On your laptop
cd forktrix-cloud
make build
./dist/forktrix-cloud
```

Your paired PCs are kept. See [Old names](commands.html#renamed).
:::

:::issue The wizard says my PC is offline {#machine-offline}
The saved address cannot be reached right now. If it starts with `100.`, turn on Tailscale on your laptop. Otherwise, connect the PC again using an address that works. `./dist/forktrix-cloud list` shows what is saved.
:::

:::issue This sign-in link has expired {#signin-expired}
A link works once, for five minutes. Get a new one with `./dist/forktrix-cloud open` on your laptop, or `sudo forktrix-cloud-agent login-link` on the PC.

If you are signed out unexpectedly, check the address. Browsers treat `localhost` and `127.0.0.1` as different sites.
:::

## Dashboard {#dashboard}

:::issue A page still says Soon in the sidebar {#soon}
The PC is running an older version. [Update it](update.html) from your laptop, then reload the dashboard.
:::

:::issue A page says “Run this once on the PC” {#enable-needed}
The feature needs an administrator command before its first use. Copy it from the page, run it in Terminal, then choose **Check again**. All of them are listed under [Turn on the features you want](install.html#turn-on-the-features-you-want).
:::

:::issue Copy buttons do nothing {#copy-buttons}
Browsers limit copying on addresses without HTTPS. Newer versions of Forktrix work around this, so [update the PC](update.html). If a browser still refuses, the text is selected for you to copy with the keyboard. An [HTTPS address](remote-access.html#use-an-https-address) avoids the problem.
:::

## Drive {#drive-issues}

:::issue Drive is not allowed to write to its storage folder {#drive-old-folders}
This can appear after updating from a version called `fortrix`. Your old folders still belong to an account that no longer exists. Give them to the new one, using your own Drive folder in place of `/mnt/hdd/drive`:

```On the PC
sudo chown -R forktrix-cloud:forktrix-cloud /mnt/hdd/drive
forktrix-cloud-agent drive status
```

Then choose **Try again** in Drive. In current versions, `drive prepare` does this for you.
:::

:::issue Drive's storage is not available {#drive-unavailable}
The disk is disconnected or not mounted. Find it with `lsblk` and mount it. If it is listed in `/etc/fstab`, this is enough:

```On the PC
sudo mount -a
```

Drive notices by itself. Nothing was written anywhere else in the meantime.
:::

## Automations {#automation-issues}

:::issue A broken page icon appears instead of n8n {#n8n-frame}
The dashboard tab was open before Automations was turned on, and still has the old security rules. Reload the page. Current versions do this for you.
:::

:::issue Webhook addresses in n8n use my home network address {#n8n-webhook-url}
n8n uses the address it was given when it was installed. For one that works on all your Tailscale devices, turn on [remote access](remote-access.html#use-an-https-address). You can also replace the first part of the address by hand.
:::

## Deployments {#deploy-issues}

:::issue The app stopped while starting, or did not start listening on $PORT {#port}
Open **Logs** first. If there is an error, the app crashed. If there is none, it is probably listening on a fixed port. Read the port from the environment instead, as shown in [Listen on the port you are given](deployments.html#port).
:::

:::issue The build did not create the publish folder {#wrong-type}
Check the publish directory: Vite uses `dist` and Create React App uses `build`.

If the project is a backend, for example one that uses Express, Socket.IO or Prisma, it was created as the wrong type. Delete the app and create a **Web Service**.
:::

:::issue DATABASE_URL not found, or can't reach database server {#database-url}
The app needs a PostgreSQL database. Create one, add `DATABASE_URL` under **Environment**, and deploy again. [Deploy a Node.js API with PostgreSQL](node-postgres.html) covers each step.
:::

:::issue Ident authentication failed for user {#pg-ident}
Fedora's PostgreSQL refuses passwords until you change one of its files. Follow the **Allow password sign-in** step in [Set up PostgreSQL](node-postgres.html#set-up-postgresql).
:::

:::issue prisma: command not found, or another build tool is missing {#devdeps}
When `NODE_ENV` is `production`, npm skips development dependencies. Use `npm install --include=dev` in the build command.
:::

:::issue Authentication failed, or repository not found {#private-repo}
The repository is private, or its address is wrong. In the app's **Settings**, use the `https` address and add an access token that can read the repository. On GitHub, that is a fine-grained token with **Contents: Read**. Do not put a user name or password in the address.
:::

:::issue Could not prepare: chmod, operation not permitted {#deploy-chmod}
This was a bug in the first version of Deployments. [Update the PC](update.html), then choose **Deploy latest commit**.
:::

:::issue The app crashes when it writes a file {#readonly}
In the first version of Deployments, apps ran from a read-only folder. [Update the PC](update.html). Files an app writes last only until its next deploy, so keep anything permanent in a database.
:::

## Domains {#domain-issues}

:::issue Cloudflare does not accept this token {#cf-permission}
The token is missing a permission, or cannot see your domain. The message says which. Compare the token with the four permissions in [Connect Cloudflare](domains.html#connect-cloudflare).
:::

:::issue The domain is not in your Cloudflare account {#cf-zone}
Its DNS is still with another company, such as Route 53, or the token does not include it. Add the domain in Cloudflare and change the nameservers where you bought it. Then check **Zone Resources** on the token.
:::

:::issue There is already a DNS record that Forktrix did not create {#cf-record}
Forktrix never replaces your own records. Delete or rename the record on Cloudflare's DNS page, then add the domain again.
:::

:::issue HTTPS error on a name like v2.api.example.com {#cf-cert}
Cloudflare's free certificate covers only one level below your domain. Use a name such as `v2-api.example.com`, or buy Advanced Certificate Manager from Cloudflare.
:::

:::issue The tunnel is down or inactive {#tunnel-down}
Check that the PC is online, then read the tunnel's log.

```On the PC
forktrix-cloud-agent domains status
journalctl -u forktrix-cloud-app-tunnel -n 50
```

If the tunnel was deleted in Cloudflare, choose **Disconnect** on the Domains page and connect again.
:::

## Safety {#safety}

:::issue I pasted my password somewhere I should not have {#password-leak}
Change it on the PC now with `passwd`. Forktrix does not store the old one, so nothing else needs updating. If it was a token, delete it on the website it came from and create a new one.
:::

## Ask for help {#logs}

Include the exact message from the dashboard and the output of these commands. Read through it first, and remove any passwords or tokens.

```On the PC
forktrix-cloud-agent version
systemctl status forktrix-cloud-agent --no-pager
journalctl -u forktrix-cloud-agent -n 80 --no-pager
systemctl list-units 'forktrix-cloud-app-*' --no-pager
```
