title: Automations
description: Build workflows in n8n, a visual editor with hundreds of integrations. It is installed on the PC and runs as your own user, so workflows can work with your files and scripts.

![A workflow in the n8n editor: run a backup every night, check the result, then write a log or send an alert](automations-editor "A workflow that backs up a folder each night and sends a Telegram message if it fails.")

## Turn on Automations

:::steps
### Install n8n

This downloads a few hundred megabytes and takes a few minutes.

```On the PC
sudo forktrix-cloud-agent automations enable --allow-commands
```

`--allow-commands` lets workflows run commands on the PC. Leave it out if you only need files and online services. You can run the command again later to change your mind.

### Create the n8n owner account

Open [[Build → Automations]]. The first time, n8n asks for an email and password. This account belongs to n8n, is stored on your PC, and is separate from your Forktrix sign-in.

### Build a workflow

Choose **New automation**. Workflows run only after you publish them in n8n.
:::

![The Automations page listing workflows inside the Forktrix dashboard](automations "Logs, Restart and Stop control n8n. **New tab** opens the editor full screen.")

## What a workflow can reach

| Task | Allowed? |
| --- | --- |
| Read and write files in your home folder | Yes, with n8n's **Read/Write Files from Disk** node. |
| Run commands and scripts | Only with `--allow-commands`, using the **Execute Command** node. |
| Use `sudo` or change system files | No. Use the Terminal for that. |

## Webhooks

Other services can start a workflow by calling its webhook address. Those addresses, and n8n forms, are the only parts of n8n that work without a Forktrix sign-in.

:::danger
**Never put text from a webhook into a command.** Whoever can call that address could then choose what runs on your PC, as you. Compare the text with a fixed list of allowed values instead.
:::

## Why n8n has its own port

The editor appears inside the dashboard but is served from port 4781. Browsers treat a different port as a different site, which keeps n8n's code away from the rest of Forktrix. You still sign in to Forktrix only once.

{{diagram gateway | The gateway checks your Forktrix sign-in, removes the sign-in cookie, and only then passes the request to n8n.}}
