---
title: "How to transcribe an interview offline for free"
heading: "How to transcribe an interview without uploading it"
description: "Turn an interview into text on your own computer: clean the sound, run Whisper in the browser, correct the names and hide what must stay private."
lead: "Drop the recording in Audio to Text. The Whisper speech model downloads once and then works without a connection. An hour of speech takes about 10 minutes with the fast model on a laptop, and nobody else hears the interview."
updated: "2026-12-31"
tools: [audio-to-text, remove-background-noise, trim-audio, transcribe-voice-memo, video-to-text, redact-text, bleep-audio, subtitle-generator]
faqs:
  - q: "How good is the transcript?"
    a: "Clear speech in English, Spanish, French, German, Italian, Portuguese or Dutch needs few corrections. Names, numbers, dialect and people who talk at the same time need the most."
  - q: "Fast or Accurate?"
    a: "Fast reads about 6 minutes of speech in a minute on a laptop. Accurate makes about a third fewer mistakes and takes about 3 times as long. Use Accurate for quotes."
  - q: "Does it tell the speakers apart?"
    a: "No. You get text with timestamps. Add the names yourself while you listen."
  - q: "Can I transcribe a phone recording?"
    a: "Yes. Voice memos in M4A format work. Send the file to your computer for a long interview, because a phone is slow at this."
---

## Before the interview

Put the phone or recorder on something soft, half a meter from the speaker, and switch off a fan or a coffee machine. Ask for permission to record, and tell the person that the transcript is made on your own computer. Some people speak more openly when they know this.

## From sound to text

1. Listen to a minute. If there is a hum or traffic, run [Remove Background Noise](/remove-background-noise) first.
2. Cut the small talk at the start with [Trim Audio](/trim-audio).
3. Open [Audio to Text](/audio-to-text), choose the language and start. For a video call, use [Video to Text](/video-to-text).
4. Save TXT for writing, or SRT if you need the times.

![Audio to Text with a voice note of 11 seconds: the text with a time for each line, and buttons to save TXT, SRT or VTT.](./transcript.webp)

Load the page and run a short test while you are online. The model is then in your browser, and the real recording can be done with the network off.

## Correct it

Listen once at a higher speed and follow the text. Look first at names, places, amounts and the word "not". Mark a quote that you want to print and listen to that sentence again.

## Protect the source

[Text Redactor](/redact-text) finds names, places and phone numbers in the transcript and replaces them with labels such as [NAME 1], so the same person keeps the same label. If an n8n workflow sends the text to an LLM, the [redaction node for n8n](/integrations/n8n) hides email addresses, phone numbers and keys first. If you must share the sound, [Bleep Audio](/bleep-audio) covers the spoken name.

Researchers and journalists often promise that a recording does not leave their hands. A service that transcribes on a server has a copy, even if it deletes it later.
