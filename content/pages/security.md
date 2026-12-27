title: Security
description: What Forktrix protects, how it does so, and what it leaves to you.

## The short version

- Use Forktrix on a network you trust, or through [Tailscale](remote-access.html).
- Never forward port 4780 or 4781 from your router to the internet. To publish an app, use [Domains](domains.html).
- Anyone signed in to the dashboard can open a terminal as you. Sign out on computers you share.
- Deploy only code you trust.

## Passwords and sign-ins

| Secret | Where it is kept | How long it lasts |
| --- | --- | --- |
| Your Linux password | In the wizard's memory. Never written to disk. | While the wizard is running |
| Laptop pairing | A file on your laptop that only you can read | Until you pair again |
| Sign-in link | Only in the link itself | Five minutes, one use |
| Browser session | A cookie that scripts cannot read | 30 days |

The PC keeps only hashes of the pairing, links and sessions, so its files cannot be used to sign in.

## How each part is contained

**The Forktrix service** has its own account with no login and no administrator rights. It can write only to its data folder and the Drive folder you prepared. This is why some features need a `sudo` command: the service cannot give itself more access.

**Your apps** run as a different account that cannot see home folders or Forktrix's data. Forktrix removes your sign-in cookies from every request before an app receives it. Apps share that one account, so your files are protected from them, but they are not protected from each other.

**n8n** runs as you, on purpose, so that workflows can use your files. Treat the right to edit workflows as equal to a login on the PC.

**The terminal** uses a key that works only from the PC itself. A copy of the key is useless on another computer.

## First connection

Before sending your password, the wizard checks the PC's fingerprint. A new PC needs your approval. If a known PC shows a different fingerprint, the wizard stops and offers no way to continue.

## What is not covered yet

- On your local network, the dashboard uses plain HTTP. Someone able to watch that network could read the traffic. Tailscale encrypts it.
- There is one owner. You cannot give another person limited access.
- There is no history of sign-ins in the dashboard.
- There are no automatic backups.

## If a secret leaks

For your Linux password, run `passwd` on the PC and choose a new one. For a Cloudflare or GitHub token, delete it on that website and create another.
