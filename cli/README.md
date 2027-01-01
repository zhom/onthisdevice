# onthisdevice

File tools for PDFs, images, documents, tables, audio and video that run on your own computer, as a command and as an MCP server for AI assistants. No file is uploaded, and the program makes no network requests. The same tools are on [onthisdevice.com](https://onthisdevice.com), where they run in the browser.

```sh
npx onthisdevice merge-pdf a.pdf b.pdf -o all.pdf
npx onthisdevice heic-to-jpg *.heic -o photos/
npx onthisdevice pdf-to-markdown report.pdf
npx onthisdevice redact-text server.log --hide "Anna Berg"
```

It needs Node 22.12 or later. To install it for good: `npm install -g onthisdevice`.

## Use

```sh
onthisdevice <tool> <files...> [options]
onthisdevice list [words]     # find a tool
onthisdevice help <tool>      # its options
```

A command has the name of the tool's page on the site. `png-to-webp`, `mp4-to-mp3` and `compress-pdf-to-1mb` work too, for each pair of formats that the tools know.

- New files go next to the first input. `-o` names another file or folder.
- A file that exists is never replaced, unless you add `--force`.
- A text result, for example from `pdf-to-text`, goes to standard output. With `-o` it goes into a file.
- `-` as a file reads standard input, and `-o -` writes to standard output.
- `--json` prints the result as JSON. The exit code is 0 when it worked, 2 for a wrong command or a file that cannot be used, and 1 for other errors.

Set a password in `ONTHISDEVICE_PASSWORD` to keep it out of the shell history.

## Tools

| For | Commands |
| --- | --- |
| PDF pages | `merge-pdf` `split-pdf` `extract-pdf-pages` `delete-pages-from-pdf` `organize-pdf` `rotate-pdf` |
| Changing a PDF | `compress-pdf` `add-page-numbers-to-pdf` `watermark-pdf` `fill-pdf-form` `flatten-pdf` `password-protect-pdf` `unlock-pdf` |
| PDF to other files | `pdf-to-text` `pdf-to-markdown` `pdf-to-jpg` `pdf-to-png` `pdf-to-word` `pdf-to-excel` `pdf-to-csv` `pdf-to-powerpoint` `extract-images-from-pdf` `compare-pdf` |
| Other files to PDF | `images-to-pdf` `markdown-to-pdf` `text-to-pdf` `word-to-pdf` `excel-to-pdf` |
| Images | `image-converter` `compress-image` `resize-image` `crop-image` `rotate-image` `flip-image` `image-metadata-viewer` |
| Documents | `docx-to-markdown` `docx-to-text` `html-to-markdown` `markdown-to-html` `markdown-to-word` |
| Tables and data | `csv-to-json` `json-to-csv` `csv-to-excel` `excel-to-csv` `excel-to-json` `json-to-yaml` `yaml-to-json` `merge-csv-files` `split-csv` |
| Privacy | `redact-text` `redact-pdf` `pdf-redaction-checker` `secrets-scrubber` `anonymize-csv` `har-sanitizer` `remove-metadata` `pdf-metadata-editor` |
| Archives | `zip-files` `unzip-files` `encrypt-file` |
| Audio and video | `video-converter` `compress-video` `trim-video` `mute-video` `extract-frames-from-video` `audio-converter` `trim-audio` `normalize-audio` `volume-booster` `audio-speed-changer` `reverse-audio` |
| Subtitles | `srt-to-vtt` `vtt-to-srt` `shift-subtitles` `srt-to-text` |
| Codes | `qr-code-scanner` `qr-code-generator` |

The audio and video tools use the `ffmpeg` program of your computer. Install it with `brew install ffmpeg`, `winget install ffmpeg` or `apt install ffmpeg`.

Text recognition, background removal, transcription and the other AI tools run in the browser only. For one of these, the program prints the address of its page.

## MCP server

`onthisdevice mcp` gives each tool to an assistant such as Claude, Cursor or VS Code. Most clients take this entry in their MCP settings:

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

For Claude Code: `claude mcp add onthisdevice -- npx -y onthisdevice mcp`

The server can read and write every file that you can. Two options limit it:

- `--allow <folder>` keeps it inside a folder. You can give it more than once. Links that lead out of the folder do not work.
- `--only <groups>` offers some of the tools: `pdf`, `image`, `document`, `data`, `privacy`, `archive`, `media`, `code`. Fewer tools also take less of the assistant's context.

```json
"args": ["-y", "onthisdevice", "mcp", "--allow", "/Users/ada/Documents", "--only", "pdf,image"]
```

The tools work on your computer, but a text that comes back in an answer goes to the assistant's model. With `output`, the text goes into a file instead.

## Limits

- `compress-pdf` turns the pages into images, except with `--level lossless`.
- `word-to-pdf` and `pdf-to-word` keep the text, headings and lists, not the exact layout.
- PDFs made from text have the standard PDF fonts, which cover Western European letters only.
- `redact-text` and `redact-pdf` find personal data by patterns. They find a name only after a title or a label, such as "Dr Anna Berg". Add other names with `--hide`, and read the result before you share it.

## Source

The code is in the [repository of the site](https://github.com/zhom/onthisdevice/tree/main/cli). A bug or a missing tool belongs in [the issues](https://github.com/zhom/onthisdevice/issues).

MIT license. `dist/THIRD-PARTY-LICENSES.txt` has the licenses of the bundled libraries.
