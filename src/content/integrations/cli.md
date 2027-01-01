---
title: "Command line and MCP server for file tools"
heading: "Use the tools from a terminal or an AI assistant"
description: "Run the PDF, image, document, data, audio and video tools on your own computer with npx onthisdevice, or give them to an AI assistant as an MCP server."
lead: "The npm package onthisdevice has over 70 tools of this site as commands, and an MCP server for assistants such as Claude, Cursor and VS Code. It works on the files of your computer and makes no network requests."
updated: "2027-01-01"
tools: [merge-pdf, pdf-to-markdown, compress-pdf, image-converter, redact-text, docx-to-markdown, csv-to-json, compress-image, split-pdf, pdf-to-text]
faqs:
  - q: "Does the program send my files anywhere?"
    a: "No. It has no code that uploads, and its tests run with the network off. With an assistant, a text that a tool returns goes to the model of that assistant. Ask for an output file to avoid that."
  - q: "Can the assistant overwrite my files?"
    a: "A file that exists is replaced only when the assistant asks for it with the overwrite option. Start the server with --allow and a folder, and it cannot read or write outside that folder."
  - q: "Are all tools of the site in it?"
    a: "No. Text recognition, background removal, transcription and the other AI tools run in the browser only, and so do the calculators."
---

## Start

You need [Node](https://nodejs.org) 22.12 or later. There is nothing else to install:

```sh
npx onthisdevice merge-pdf a.pdf b.pdf -o all.pdf
npx onthisdevice png-to-webp *.png --quality 80 -o web/
npx onthisdevice pdf-to-markdown report.pdf
```

A command has the name of the page on this site, so [Compress PDF](/compress-pdf) is `compress-pdf`. `npx onthisdevice list` shows all commands, and `npx onthisdevice help compress-pdf` shows the options of one.

New files go next to the first input, or to the place that you name with `-o`. A file that exists stays as it is unless you add `--force`. Text, for example from `pdf-to-text`, goes to the terminal, so you can send it to another program.

## Add the MCP server

Most assistants take this entry in their MCP settings:

```json
{
  "mcpServers": {
    "onthisdevice": {
      "command": "npx",
      "args": ["-y", "onthisdevice", "mcp"]
    }
  }
}
```

In Claude Code, one command does the same:

```sh
claude mcp add onthisdevice -- npx -y onthisdevice mcp
```

Then ask for the result, for example "merge the two contracts in my Documents folder and add page numbers".

## Limit what the assistant can use

The server can open every file that you can open. Add `--allow` with a folder to keep it inside that folder, and `--only` to offer some groups of tools:

```sh
npx onthisdevice mcp --allow ~/Documents --only pdf,image
```

The groups are `pdf`, `image`, `document`, `data`, `privacy`, `archive`, `media` and `code`.

## What is different from the site

- The audio and video tools use the `ffmpeg` program of your computer, so you have to install it. It is faster than the one in the browser.
- [Redact Text](/redact-text) and [Redact PDF](/redact-pdf) find personal data by patterns only. The site also has a language model that finds names in running text. In the program, add names with `--hide`.

The [source code](https://github.com/zhom/onthisdevice/tree/main/cli) is under the MIT license.
