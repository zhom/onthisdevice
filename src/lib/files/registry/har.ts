import type { Tool } from '@/lib/tools/types'

export const tools: Tool[] = [
  {
    slug: 'har-sanitizer',
    title: 'HAR Sanitizer',
    h1: 'Remove secrets from a HAR file',
    description: 'Clean a HAR file before you send it to support. Cookies, tokens, passwords and page content are removed, and you see a list of every change.',
    keywords: ['har file cleaner', 'sanitize har file', 'remove cookies from har', 'har redactor', 'clean har file before sending', 'har file security', 'remove tokens from har file', 'har scrubber', 'safe har file for support', 'har file viewer secrets'],
    category: 'redact',
    icon: 'Cookie',
    accepts: ['har', 'json'],
    faqs: [
      { q: 'Can support still work with the clean file?', a: 'Yes. It is a valid HAR file with all requests, times, status codes and sizes. Only the secret values are replaced by [removed].' },
      { q: 'Does it find every secret?', a: 'It finds cookies, sign-in headers, secret parameters and known token formats. A secret with a harmless name can stay, so check the list and sign out on the site after you send the file.' },
      { q: 'Why are the page contents removed?', a: 'Answers from a server often hold names, addresses, orders and messages. Support rarely needs them. Turn the rule off if they do.' },
      { q: 'What does it do with email addresses?', a: 'They are removed everywhere, also inside addresses and headers. You can add your own words, such as a company name or a customer number.' },
    ],
    related: ['secrets-scrubber', 'anonymize-csv', 'redact-text', 'jwt-decoder', 'json-viewer'],
    updated: '2026-12-28',
  },
]
