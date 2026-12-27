title: Drive
description: Files and photos on a disk you own. Drive stores them as ordinary files under their own names, so you can read them without Forktrix.

![A Drive folder showing photo thumbnails in a grid](drive-photos "Photos get thumbnails automatically. Switch between grid and list at the top right.")

## Choose where files are stored

The first time you open [[Build → Drive]], choose a folder. The suggested one, inside Forktrix's data folder, works immediately. You can also set a storage limit; Drive always leaves some free space for the system.

### Use another disk {#another-disk}

Forktrix is not allowed to write outside its own folder until you say so. Mount the disk in Linux, then prepare a folder on it. The folder must be new, empty, or one Drive has used before.

```On the PC
sudo forktrix-cloud-agent drive prepare /mnt/hdd/drive
```

Go back to Drive in the dashboard and pick that folder.

## Add and organise files

- Drag files or whole folders onto the page, or choose **Upload**.
- If the connection drops, the upload continues from where it stopped, even after the PC restarts.
- When a name is already taken, Drive keeps both files and adds a number to the new one.
- Download a folder and it arrives as a ZIP file.
- Deleted items go to **Trash**, where you can restore them to their original folder.

## Preview without downloading

Images, video, audio and PDF files open in the browser. Use the arrow keys to move through a folder. Other types, including web pages, are always downloaded, so a file can never run inside your dashboard.

![A photo open in Drive's full-screen viewer](drive-viewer "The viewer also zooms, shows file details and downloads the original.")

## If the disk is disconnected

Drive reports that its storage is unavailable and stops accepting changes. It does not quietly write to the system disk instead. Reconnect the disk and Drive notices by itself.

## What is in the folder

| Path | Contents |
| --- | --- |
| `files/` | Your files, exactly as you see them in Drive. You can also add or edit files here directly. |
| `.forktrix-cloud/` | Trash, thumbnails and unfinished uploads. Leave this alone. |
| `.forktrix-cloud-drive.json` | Proves this is the right disk. Leave this alone. |

:::warning
**Drive is not a backup.** It holds one copy, on one disk. Keep a second copy of anything you cannot lose.
:::
