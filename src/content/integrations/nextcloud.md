---
title: "Nextcloud app: compress, convert or redact files"
heading: "Open Nextcloud files in onthisdevice"
description: "A free app for Nextcloud Files. Open a PDF, image or video from the file menu in a tool that runs in your browser. No file goes to our servers."
lead: "The app adds \"Open in onthisdevice\" to the menu of each file in Nextcloud Files. Your browser downloads the file from your own Nextcloud and gives it to a tool in a new tab. The file does not go to a server of ours."
updated: "2026-12-31"
tools: [merge-pdf, compress-pdf, redact-pdf, image-converter, compress-image, compress-video]
faqs:
  - q: "Is the app in the Nextcloud app store?"
    a: "No. An administrator installs it from the release on GitHub."
  - q: "Does the result go back to Nextcloud?"
    a: "No. Save the result from the tool, then upload it to the folder."
  - q: "Why did no tab open?"
    a: "The browser blocked it. Allow pop-ups for the address of your Nextcloud."
---

## Install

You need Nextcloud 33, 34 or 35 and access to the server. The [README](https://github.com/zhom/onthisdevice-nextcloud#readme) also has the commands for the Docker image.

```sh
cd /var/www/nextcloud/apps
curl -L https://github.com/zhom/onthisdevice-nextcloud/releases/latest/download/onthisdevice.tar.gz | sudo -u www-data tar -xz
sudo -u www-data php ../occ app:enable onthisdevice
```

## Use

1. In Files, open the menu of a file and choose "Open in onthisdevice". For several files, select them and use the menu above the list.
2. The new tab shows the home page until the download ends. Then it lists the tools that take the files.
3. Choose a tool. It opens with the files in it.

## Limits

- Up to 2 GB at a time. Each tool also shows its own limit.
- Folders, files in the trash, shares without the download permission and public share pages do not have the action.

The app has no settings and changes nothing in your Nextcloud. It is in the 11 languages of this site. The [source code](https://github.com/zhom/onthisdevice-nextcloud) is under the AGPL-3.0-or-later license.
