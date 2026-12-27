title: Domains
description: Give an app a name like api.example.com, with HTTPS. This works even when the PC has no public address, as on most home, office and college networks.

{{diagram tunnel | The PC opens the connection to Cloudflare, so no port has to be opened on your network. Only the names you add lead anywhere.}}

## Before you begin

- [Deployments](deployments.html) is on, and the app you want to publish is live.
- Your domain uses Cloudflare for DNS. Adding a domain to Cloudflare is free: add it there, then replace the nameservers at the company you bought it from.

:::note
**Coming from Route 53?** You can leave the registration with AWS. Only the nameservers change, under [[Registered domains]]. Copy your existing DNS records to Cloudflare first, especially those for email.
:::

## Connect Cloudflare

:::steps
### Install the connector

```On the PC
sudo forktrix-cloud-agent domains enable
```

### Create an API token

In Cloudflare, open [[My Profile → API Tokens]], choose **Create Token**, then **Create Custom Token**. Add these four permissions:

| Scope | Permission | Access |
| --- | --- | --- |
| Account | Cloudflare Tunnel | Edit |
| Account | Account Settings | Read |
| Zone | DNS | Edit |
| Zone | Zone | Read |

Under **Zone Resources**, include the domains you want to use.

### Paste it into Forktrix

Go to [[Deployments → Domains]], paste the token and choose **Connect**. Forktrix creates a tunnel for this PC and starts it.

![The Domains page connected to Cloudflare, with a healthy tunnel and three domains](domains-connected "One tunnel carries every domain on the PC.")
:::

## Add a domain to an app

Open the app, go to its **Domains** tab, enter the name and choose **Add domain**. Forktrix creates the DNS record and sends that name to this app.

![An app's Domains tab with one active hostname and a form to add another](domains-app "Web services and static sites can each have several names.")

## Good to know

- The dashboard, Drive and n8n cannot be reached through the tunnel. Only the names you add can.
- Forktrix never changes a DNS record it did not create. Removing a domain, or deleting its app, removes the record Forktrix made.
- Cloudflare's free certificate covers `example.com` and `api.example.com`, but not a deeper name such as `v2.api.example.com`.
