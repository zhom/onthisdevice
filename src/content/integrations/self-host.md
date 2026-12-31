---
title: "Self-host onthisdevice with Docker"
heading: "Run onthisdevice on your own server"
description: "Self-host all PDF, image, video, AI and calculator tools with one Docker container. No settings, no volumes, no account. For amd64 and arm64."
lead: "One container gives your home or office a copy of this site, with the AI models. It only sends static files, and the tools work in the browser of the person who opens them, so your server never receives a file either."
updated: "2026-12-31"
tools: [merge-pdf, compress-pdf, image-converter, remove-background, audio-to-text, compress-video]
faqs:
  - q: "Does the copy send anything to onthisdevice.com?"
    a: "No. The Content-Security-Policy lets its pages connect only to your own server, and the page-view count of this site does nothing on another host name."
  - q: "Why do some tools not work on my server?"
    a: "A browser turns the camera, the microphone, encryption and offline use off on a plain HTTP address. Put the container behind HTTPS, and these tools work too."
  - q: "How large is it?"
    a: "The download is about 840 MB, because the AI models and the pages in 11 languages are in it. An update downloads the pages again and keeps the models."
---

## Start it

```sh
docker run -d --name onthisdevice --restart unless-stopped -p 8080:8080 ghcr.io/zhom/onthisdevice:latest
```

Then open `http://<address of your server>:8080`. The [repository](https://github.com/zhom/onthisdevice-docker) also has a file for Docker Compose.

There are no settings, volumes or databases. The container runs on amd64 and arm64, and also with a read-only file system.

## App stores

On Umbrel, open the App Store, choose "Community App Stores" in the menu, and add `https://github.com/zhom/onthisdevice-docker`.

On Unraid, save the [template](https://github.com/zhom/onthisdevice-docker/blob/main/templates/onthisdevice.xml) in `/boot/config/plugins/dockerMan/templates-user/`, then choose it under Docker, "Add Container".

## Use HTTPS for all tools

PDF, image, video and audio conversion, speech to text, background removal and the calculators work on a plain `http://192.168...` address. These need HTTPS:

- camera, microphone and screen recorders
- hashes, encryption, keys and one-time codes, for example [Hash Generator](/hash-generator) and [Password Protect PDF](/password-protect-pdf)
- [Blur Faces in Video](/blur-faces-in-video), [Redact Screen Recording](/redact-screen-recording) and frame extraction from a video
- offline use, and the graphics card for AI tools. Without it, they run on the processor and take longer.

Use a reverse proxy with a certificate. With Tailscale, one command is enough:

```sh
tailscale serve --bg 8080
```

## Updates

A new image comes out each Monday when the site changed. The tag `latest` is the newest one, and each image also has a tag with its date.
