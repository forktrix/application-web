title: Remote access
description: Reach the dashboard from anywhere with Tailscale, a private network between your own devices. Nobody else can connect, and no ports are opened.

{{diagram tailnet | Each device signs in to the same Tailscale account. The PC keeps one address wherever it is.}}

Tailscale also helps at home when a router or college network keeps giving the PC a new address. To show an app to other people, use [Domains](domains.html) instead.

## Set it up

:::steps
### Install Tailscale on the PC

```On the PC
curl -fsSL https://tailscale.com/install.sh | sh
sudo tailscale up
```

Open the link it prints and sign in. Then print the PC's private address, which starts with `100.`

```On the PC
tailscale ip -4
```

### Install it on your laptop and phone

Get the app from [tailscale.com/download](https://tailscale.com/download), and sign in with the **same account**. On a Mac, allow the VPN configuration when asked, and check that the menu bar icon says Connected.

### Open the dashboard

Go to `http://100.x.y.z:4780`, using the PC's address. You can use the same address in the setup wizard.
:::

## Use an HTTPS address

Traffic over Tailscale is already encrypted. For a proper `https://` address without a browser warning, run:

```On the PC
sudo forktrix-cloud-agent remote enable
```

The dashboard is then at `https://your-pc.your-network.ts.net`, and n8n at the same address on port 8443. If Tailscale prints a link asking you to turn on HTTPS, open it and run the command again.

If you run your own HTTPS proxy, tell Forktrix its address with `remote enable --url https://pc.example.com`.
