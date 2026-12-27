title: Update or uninstall
description: New versions reach the PC only when you update it. Updating keeps your files, apps, sign-ins and settings.

## Update the PC

:::steps
### Build the new version

```On your laptop
cd forktrix-cloud
make build
./dist/forktrix-cloud
```

### Choose your PC, then Update

Enter your password in the wizard. The dashboard is unavailable for a few seconds while the service restarts. Apps and automations keep running.

### Reload the dashboard

Reload any dashboard tab that was already open, so it picks up the new pages.
:::

:::note
**Is my PC up to date?** If the sidebar still says *Soon* next to Deployments, the PC is running an older version.
:::

## Turn off one feature

Turning a feature off stops it but keeps its data. Add `--purge` to delete the data as well.

```On the PC
sudo forktrix-cloud-agent automations disable
sudo forktrix-cloud-agent deployments disable
sudo forktrix-cloud-agent domains disable
sudo forktrix-cloud-agent remote disable
```

`domains disable` and `remote disable` have no `--purge`. To remove the DNS records Forktrix made, choose **Disconnect** on the Domains page first.

## Uninstall Forktrix

```On the PC
sudo forktrix-cloud-agent uninstall
```

This removes the service and its settings, and keeps your data folder.

|  | `uninstall` | `uninstall --purge` |
| --- | --- | --- |
| Forktrix service and settings | Removed | Removed |
| Sign-ins and data in `/var/lib/forktrix-cloud` | Kept | **Deleted** |
| Drive files on another disk | Kept | Kept |
| Automations | Kept | Kept |

:::danger
**Drive inside the data folder is deleted by `--purge`.** If you chose Drive's default folder, your files are in `/var/lib/forktrix-cloud/drive`. Copy them elsewhere before you purge.
:::
