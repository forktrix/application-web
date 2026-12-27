title: Publish a frontend
description: Take a frontend from a GitHub repository to a live address, then change it and watch the change go live. About five minutes.

This tutorial uses a small [example site](https://github.com/CODERNSINGH/forktrix-frontend-test) built with Vite. You can use your own repository; only the build command and publish directory may differ.

## Before you begin

Turn on Deployments if you have not already.

```On the PC
sudo forktrix-cloud-agent deployments enable
```

## Deploy the site

:::steps
### Start a Static Site

Go to [[Build → Deployments]], choose **New**, then **Static Site**.

### Fill in the form

| Field | Value |
| --- | --- |
| Git repository | `https://github.com/CODERNSINGH/forktrix-frontend-test` |
| Branch | `main` |
| Build command | `npm install && npm run build` |
| Publish directory | `dist` |
| Single-page app | On |
| Auto-deploy | On |

With **Single-page app** on, an address like `/about` still works when someone opens it directly or reloads.

### Create and deploy

The build log appears straight away. When the status turns to **Live**, open the address shown under **App**.

### Check it

On the example site, open the **Checks** page. Every line should have a green tick.
:::

## Change it

Edit a file in your own repository, commit and push. Within two minutes Forktrix notices the commit and deploys it. The old version stays up until the new one is ready.

If you do not like the result, open **Events** and choose **Rollback** next to the previous deploy.

## Next

- [Put your own domain on the site](domains.html)
- [Deploy an API for it to talk to](node-postgres.html)
