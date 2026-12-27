title: Overview and terminal
description: The dashboard runs on the PC itself, at port 4780. Overview tells you whether the machine is well. Terminal lets you do something about it.

## Open the dashboard

On the laptop you installed from, run `open`. You are signed in automatically.

```On your laptop
./dist/forktrix-cloud open
```

From the PC itself, print a sign-in link and open it in any browser. A link works once and expires after five minutes.

```On the PC
sudo forktrix-cloud-agent login-link
```

### Add your phone

Choose **Add a device** at the top of the dashboard and scan the QR code. The phone must be able to reach the PC, either on the same Wi-Fi or through [Tailscale](remote-access.html).

## Overview

The strip at the top shows load, memory, free storage and uptime. Below it are details of the machine and every disk Linux can see. The column on the right answers the two questions that matter when something is wrong: is Forktrix healthy, and how can it be reached?

![The Overview page with resource figures, machine details, storage and service health](overview "A disk marked **Not mounted** has to be mounted in Linux before Drive can use it.")

## Terminal {#terminal}

Terminal is a real shell on the PC, signed in as you. Use it for the `sudo` commands in this documentation, or anything else you would do over SSH.

![A terminal session in the browser showing commands run on the PC](terminal "The session stays open while you visit other pages of the dashboard.")

`sudo` still asks for your Linux password. If you would rather not have a shell in the browser, untick the web terminal when you run setup again.
