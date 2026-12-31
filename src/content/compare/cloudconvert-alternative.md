---
title: "CloudConvert alternative without a daily limit"
heading: "A local CloudConvert alternative that runs in your browser"
description: "CloudConvert gives 10 free conversions a day on its servers. Convert video, audio, images and documents in your browser: no daily limit, no upload."
lead: "CloudConvert is free for 10 conversions a day and works on its own servers. The converters here run in your browser with FFmpeg and other engines, so there are no credits to count. They know fewer formats than CloudConvert."
updated: "2026-12-31"
services: [onthisdevice, cloudconvert]
tools: [mov-to-mp4, video-converter, audio-converter, mp4-to-mp3, image-converter, heic-to-jpg, pdf-to-jpg, word-to-pdf]
faqs:
  - q: "Is CloudConvert safe to use?"
    a: "CloudConvert is certified to ISO/IEC 27001. It says that each conversion runs in its own container, that files are encrypted at rest and that they are deleted right after processing. The file does leave your device."
  - q: "How many free conversions does CloudConvert give?"
    a: "10 a day, with files up to 1 GB and 5 minutes of processing for each."
  - q: "Can I convert video in the browser?"
    a: "Yes. FFmpeg, compiled to WebAssembly, does the work. The first use downloads a 10 MB engine from this site."
  - q: "Which formats need a server?"
    a: "Old .doc files, CAD drawings, many e-book formats and files with fonts or layouts that only an office program can draw. Use CloudConvert for these."
---

## Copy the video or encode it again

A MOV file from a phone often holds H.264 video, which MP4 can also hold. [MOV to MP4](/mov-to-mp4) checks for this and copies the video into the new file. A clip of 2 GB then takes seconds and loses no quality. The page tells you before it starts if it must encode the video again.

At a server, the same clip must first be uploaded and then downloaded. On a line with 20 Mbit/s of upload, 2 GB takes about 13 minutes.

## Common conversions

| From and to | Tool |
| --- | --- |
| MP4, WebM, MKV, MOV or AVI to MP4 or WebM | [Video Converter](/video-converter) |
| The sound of a video to MP3 | [MP4 to MP3](/mp4-to-mp3) |
| MP3, WAV, OGG, M4A and FLAC | [Audio Converter](/audio-converter) |
| iPhone photos to JPG | [HEIC to JPG](/heic-to-jpg) |
| JPG, PNG, WebP, AVIF, GIF, BMP and SVG | [Image Converter](/image-converter) |
| PDF pages to images | [PDF to JPG](/pdf-to-jpg) |

All converters are in the lists for [video and audio](/category/video-audio), [images](/category/image-converters) and [PDF](/category/pdf-converters).

## When CloudConvert is the better tool

It has an API, so a program can convert files without a person. It connects to storage such as Amazon S3. Here, only [an app for Nextcloud](/integrations/nextcloud) opens files from a storage. It converts formats that need an office program, and it does long encodes without using your battery. For a long video on a weak laptop, its servers finish sooner, if the upload is fast.
