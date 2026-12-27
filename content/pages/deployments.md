title: Deployments
description: Connect a Git repository and Forktrix builds it, runs it on the PC and gives it an address. New commits can go live by themselves.

![The Deployments page listing five apps with their status, type and address](deployments "Every app on the PC, with its status, address and last deploy.")

## Turn on Deployments

```On the PC
sudo forktrix-cloud-agent deployments enable
```

This installs Git and Node.js, creates a separate account for your apps to run as, and opens ports 4800 to 4899.

## Choose the right type

| Type | Choose it when | Example |
| --- | --- | --- |
| **Static Site** | The build produces files and no server has to keep running. | React, Vue, Astro, plain HTML |
| **Web Service** | A server has to answer requests. | Express, Flask, Django, Socket.IO |
| **Background Worker** | It runs all the time but nobody visits it. | Queue consumer, chat bot |
| **Cron Job** | It runs at set times and then ends. | Nightly report, clean-up |

If `package.json` has a `start` script that launches a server, you want a Web Service. The type cannot be changed later.

## Create an app

Choose [[New]], pick the type, and fill in the form. The panel on the right shows what will happen when you deploy.

![The form for a new Web Service with the repository, runtime and commands](deploy-new "Commands are filled in for the runtime you choose. Change them to suit your project.")

| Project | Build command | Start command or publish directory |
| --- | --- | --- |
| Vite, Astro | `npm install && npm run build` | Publish `dist` |
| Create React App | `npm install && npm run build` | Publish `build` |
| Next.js static export | `npm install && npm run build` | Publish `out` |
| Node.js server | `npm install` | `npm start` |
| Python with gunicorn | `python3 -m venv .venv && .venv/bin/pip install -r requirements.txt` | `.venv/bin/gunicorn app:app --bind 127.0.0.1:$PORT` |

### Private repositories

Use the repository's `https` address and add an access token. On GitHub, create a fine-grained token for that one repository with **Contents: Read**. The token is stored on the PC and never shown again.

### Listen on the port you are given {#port}

Forktrix chooses a port for each copy of a web service and passes it in the `PORT` environment variable. An app that always uses the same port cannot be deployed.

```JavaScript
app.listen(process.env.PORT, "127.0.0.1")
```

```Python
app.run(host="127.0.0.1", port=int(os.environ["PORT"]))
```

Listening on `127.0.0.1` means visitors can reach the app only through the address Forktrix gives it.

## Follow a deploy

**Events** lists every deploy with its commit, what started it and how long it took. The build log appears live. When something fails, the reason is shown next to the deploy.

![An app's Events tab: deploy 4 is live, deploy 3 failed with a reason, and earlier deploys can be rolled back](deploy-events "Deploy 3 failed, so version 2 stayed live until deploy 4 succeeded.")

### Why visitors do not notice

The new version of a web service starts beside the old one. Visitors move over only once it answers its health check.

{{diagram deploy | Every web service has two slots. A deploy uses whichever one is not live.}}

Set a **health check path**, such as `/health`, if your app has one. Without it, Forktrix waits until the port answers. A new version has 90 seconds.

### Go back to an earlier version

Choose **Rollback** next to a deploy. The last five builds are kept, so this takes seconds and does not build again.

## Read logs

**Logs** shows what the running app prints. For a cron job, it shows the output of its runs.

![The Logs tab of a background worker](deploy-logs "Output from a background worker, updated live.")

## Set environment variables

Add them one at a time or paste a whole `.env` file. They are available during the build and while the app runs. Saving starts a new deploy.

![The Environment tab with two variables whose values are hidden](deploy-env "Values are hidden until you choose to show them.")

## Limits to know about

- **Files an app writes are temporary.** Each deploy starts from a clean copy. Keep lasting data in a database.
- **Apps share one Linux account.** They cannot see your files, but one app could read another's files and variables. Deploy only code you trust.
- **Memory is capped** at 1 GB for each app and 3 GB for a build.
- **New commits are checked every two minutes**, when auto-deploy is on.
