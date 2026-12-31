---
title: "Browser extension: compress, convert or redact by right-click"
heading: "onthisdevice for Firefox, Chrome and Edge"
description: "Right-click an image, PDF or text on any page to compress, convert or redact it in your browser. The extension uploads nothing and needs no account."
lead: "Right-click an image, a file link or a text on any page, and open it in a tool. The extension gives the file to the tool inside your browser, so you do not save it first and nothing is uploaded."
updated: "2026-12-31"
tools: [compress-image, remove-background, image-converter, image-to-text, redact-screenshot, redact-text]
faqs:
  - q: "Can the extension read all pages that I visit?"
    a: "No. It reads a page only after you click its menu or its icon, and only that tab. Access to other sites is off until you allow one."
  - q: "Why does it ask for access to a site?"
    a: "Some sites do not let a page read their images. The extension then asks for access to that one site, and reads the file after you allow it. You can remove the access in the extension settings of your browser."
  - q: "Is the code public?"
    a: "Yes, on GitHub under the MIT license. The package holds the same files, with no bundler and no minifier."
  - q: "How large can a file be?"
    a: "40 MB. Save a larger file and drop it on the tool page."
---

## Install

In Chrome or Edge 125 or later:

1. Download `onthisdevice-chromium-1.0.0.zip` from the [release on GitHub](https://github.com/zhom/onthisdevice-extension/releases/latest) and unzip it.
2. Open `chrome://extensions` and turn on "Developer mode".
3. Click "Load unpacked" and choose the folder.

In Firefox 142 or later, the extension waits for the review of Firefox Add-ons. Until then, you can load it for one session: open `about:debugging`, choose "This Firefox", click "Load Temporary Add-on" and choose `onthisdevice-firefox-1.0.0.zip` from the same release.

## The menu

- Right-click an image to compress it, remove its background, convert it, hide parts of it, read its text, or choose from all tools that take it.
- Right-click a link to a PDF, image, video, audio, CSV, JSON, DOCX or XLSX file to open that file in a tool.
- Select a text and right-click it to hide email addresses, phone numbers, card numbers and keys in it.
- Right-click the page to take a screenshot of the visible part and redact it.

The menu is in the 11 languages of this site.

## The icon

Click the icon to search the tools by name. The popup also has the screenshot button. When the tab shows a PDF, an image or a video, a second button opens that file in a tool.

## What it sends

The extension asks the site of the file for the file, as your browser does when it shows the page. It loads the list of tools from onthisdevice.com when you open the popup. It has no analytics and stores nothing.

[Source code](https://github.com/zhom/onthisdevice-extension)
