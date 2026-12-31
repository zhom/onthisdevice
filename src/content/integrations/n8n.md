---
title: "n8n node: redact personal data before an LLM"
heading: "Redact text in n8n before it goes to an LLM"
description: "A free n8n node that hides emails, phone numbers, card numbers and keys in a text before it goes to an LLM, and restores them in the answer."
lead: "The node replaces personal data and secrets in a text by labels such as [EMAIL_1]. Send that text to the LLM, then put the original values back into the answer. The node works inside your n8n and makes no network request."
updated: "2026-12-31"
tools: [redact-text, secrets-scrubber, anonymize-csv, anonymize-chat-text]
faqs:
  - q: "Does the node find all names?"
    a: "No. It finds a name after a title or a label, such as \"Dr Anna Berg\" or \"Name: Anna Berg\". Add other names, places and companies in \"Extra Terms\", under \"Additional Options\"."
  - q: "Do I need an account or a key?"
    a: "No. The node has no credentials and calls no service."
  - q: "Can an AI agent use it as a tool?"
    a: "No. The output of a tool goes to the model, and this output holds the original values."
---

## Install

1. In a self-hosted n8n, open Settings, then "Community nodes", and click "Install".
2. Enter `n8n-nodes-onthisdevice` and confirm.

n8n 3 installs it only with the environment variable `N8N_UNVERIFIED_PACKAGES_ENABLED=true`, until n8n has verified the package. The node is tested with n8n 1.123.0, 2.50.20 and 3.8.4.

## Use

1. Add "OnThisDevice Redact" before your LLM node and choose Redact. Its output has `text`, the counts for each kind of data, and `map`.
2. Send only `{{ $json.text }}` to the LLM, never the full item.
3. After the LLM node, add the node again and choose Restore. Give it the answer and the map of the first step, `{{ $('OnThisDevice Redact').item.json.map }}`. It returns the answer with the original values.

A third operation, Find, lists what the text contains and changes nothing. The [example workflow](https://github.com/zhom/n8n-nodes-onthisdevice/blob/main/examples/redact-llm-restore.json) has all three steps: redact, LLM and restore.

## What it finds

There are 15 kinds of data, and 13 are on at first. They include email addresses, phone numbers, card numbers, bank account numbers, ID numbers and the keys of many services. Links and dates other than a date of birth are off. The same value gets the same label in one run.

## Limits

- `map` holds the original values. Do not send it to the LLM or to a log.
- n8n saves the data of each execution by default, with `map`. You can turn that off in the settings of the workflow.
- Read the result before you trust it with a new kind of text. A rule can miss a value.

The [source code](https://github.com/zhom/n8n-nodes-onthisdevice) is under the MIT license. The rules are the same as in the [Text Redactor](/redact-text) on this site.
