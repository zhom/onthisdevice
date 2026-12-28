import type { Tool } from './types'

export const tools: Tool[] = [
  {
    slug: 'word-counter',
    title: 'Word Counter',
    h1: 'Word counter with reading time and keyword density',
    description:
      'Count words, characters, sentences, paragraphs and reading time as you type, with keyword density and live social character limits.',
    keywords: [
      'word count',
      'character count',
      'words to minutes',
      'reading time calculator',
      'keyword density checker',
      'essay word counter',
      'sentence counter',
      'paragraph counter',
    ],
    category: 'text',
    icon: 'Type',
    popular: true,
    accepts: ['txt', 'md', 'csv'],
    faqs: [
      {
        q: 'How are words counted?',
        a: 'A word is a run of characters without spaces that has at least one letter or digit. "Rock-solid" and "isn\'t" each count as one word. A dash on its own does not count.',
      },
      {
        q: 'How is reading time calculated?',
        a: "The word count is divided by a reading speed. The default of 238 words per minute comes from Brysbaert's 2019 meta-analysis of adult silent reading. You can choose 150 for technical text or 350 for skimming. Speaking time uses 140.",
      },
      {
        q: 'What counts as a sentence?',
        a: 'A sentence ends at a period, question mark, exclamation mark or ellipsis, and also at a blank line. Abbreviations such as "Dr." and initials such as "J. R. R." do not end a sentence.',
      },
      {
        q: 'What is a good keyword density?',
        a: 'For SEO copy, 0.5–2.5% for your main phrase reads naturally, and above about 4% it looks like keyword stuffing. Set the phrase length to two or three words to see phrases.',
      },
    ],
    related: [
      'character-counter',
      'case-converter',
      'text-diff-checker',
      'remove-line-breaks',
      'sort-lines',
      'markdown-to-html',
    ],
    updated: '2026-11-01',
  },
  {
    slug: 'character-counter',
    title: 'Character Counter',
    h1: 'Character counter with limits and byte size',
    description:
      'Count characters with and without spaces against any limit, with a live progress ring, UTF-8 byte size and SMS segment counts.',
    keywords: [
      'character count',
      'letter counter',
      'twitter character counter',
      'sms character counter',
      'meta description length',
      'utf-8 byte count',
      'text length checker',
    ],
    category: 'text',
    icon: 'Hash',
    accepts: ['txt', 'md'],
    faqs: [
      {
        q: 'Do spaces count as characters?',
        a: 'Usually, yes. X, SMS and HTML meta tags all count spaces. The tool shows both counts, and you choose if spaces count toward your limit.',
      },
      {
        q: 'Why is the byte count higher than the character count?',
        a: 'UTF-8 uses one byte for plain ASCII, two for most accented Latin and Greek letters, three for most CJK characters and four for most emoji. HTTP headers and some database columns count bytes.',
      },
      {
        q: 'How are SMS segments worked out?',
        a: 'A single message holds 160 characters of the GSM-7 alphabet, and each part of a longer message holds 153. One character outside that alphabet, such as a curly quote or an emoji, lowers the limits to 70 and 67.',
      },
      {
        q: 'How long should a meta description be?',
        a: 'Google cuts it at about 155–160 characters on desktop and closer to 120 on mobile. Aim for 150 with the important words first.',
      },
    ],
    related: [
      'word-counter',
      'case-converter',
      'remove-line-breaks',
      'text-repeater',
      'slug-generator',
      'lorem-ipsum-generator',
    ],
    updated: '2026-11-01',
  },
  {
    slug: 'case-converter',
    title: 'Case Converter',
    h1: 'Case converter: UPPER, lower, Title Case and code cases',
    description:
      'Convert text case to UPPER, lower, Title Case, Sentence case, camelCase, snake_case or kebab-case. Acronyms such as NASA stay uppercase.',
    keywords: [
      'uppercase converter',
      'lowercase converter',
      'title case converter',
      'sentence case',
      'camelcase converter',
      'snake case',
      'kebab case',
      'capitalize each word',
    ],
    category: 'text',
    icon: 'CaseSensitive',
    popular: true,
    accepts: ['txt', 'md'],
    faqs: [
      {
        q: 'What is the difference between Title Case and Capitalize Each Word?',
        a: 'Title Case keeps articles, conjunctions and short prepositions such as "a", "of" and "the" lowercase unless they open or close the line. Capitalize Each Word capitalizes every word.',
      },
      {
        q: 'Do acronyms stay uppercase?',
        a: 'Yes, in Title Case and Capitalize Each Word. NASA does not become "Nasa".',
      },
      {
        q: 'How does it handle multi-line input?',
        a: 'Each line is converted separately, so a list stays a list.',
      },
      {
        q: 'What is iNVERSE case for?',
        a: 'It swaps the case of every letter. This repairs text typed with Caps Lock on, such as "hELLO wORLD".',
      },
    ],
    related: [
      'word-counter',
      'slug-generator',
      'find-and-replace',
      'reverse-text',
      'text-diff-checker',
    ],
    updated: '2026-11-01',
  },
  {
    slug: 'text-diff-checker',
    title: 'Text Diff Checker',
    h1: 'Text diff checker: compare two texts',
    description:
      'Text diff checker that compares two texts line by line and word by word. See the changes side by side or download a unified .diff patch.',
    keywords: [
      'text compare',
      'diff checker',
      'compare two files',
      'difference between two texts',
      'unified diff',
      'side by side comparison',
      'contract comparison',
    ],
    category: 'text',
    icon: 'GitCompare',
    popular: true,
    accepts: ['txt', 'md', 'csv', 'json'],
    faqs: [
      {
        q: 'Which diff algorithm is used?',
        a: "Myers' O(ND) algorithm, the same family that git uses. For large files, the tool first matches lines that appear once in both texts.",
      },
      {
        q: 'Can I compare files instead of pasting?',
        a: 'Yes. Drop a .txt, .md, .csv or code file onto either box, or use the Open file button.',
      },
      {
        q: 'What does "ignore whitespace" ignore?',
        a: 'Runs of spaces and tabs count as one space, and spaces at the ends of a line are ignored. The output still shows the original text.',
      },
      {
        q: 'Can I use the result in git?',
        a: 'Yes. "Download .diff" gives a standard unified patch with three lines of context for git apply.',
      },
      {
        q: 'How large a file can it handle?',
        a: 'A few megabytes. Above about 6,000 changed lines, the tool does not highlight single words and shows only part of the table. The downloaded diff always contains every change.',
      },
    ],
    related: [
      'remove-duplicate-lines',
      'sort-lines',
      'find-and-replace',
      'word-counter',
      'json-formatter',
    ],
    updated: '2026-11-01',
  },
  {
    slug: 'remove-duplicate-lines',
    title: 'Remove Duplicate Lines',
    h1: 'Remove duplicate lines from a list',
    description:
      'Remove duplicate lines from a list and keep the first or last copy, or show only the repeats. Has options for case, trimming and blank lines.',
    keywords: [
      'delete duplicate lines',
      'dedupe list',
      'unique lines',
      'remove repeated lines',
      'find duplicates in list',
      'email list dedupe',
    ],
    category: 'text',
    icon: 'CopyMinus',
    accepts: ['txt', 'csv'],
    faqs: [
      {
        q: 'Does it keep the original order?',
        a: 'Yes. Choose "keep first" to keep the earliest copy of a line or "keep last" to keep the latest.',
      },
      {
        q: 'How do I see which lines were duplicated?',
        a: 'Switch to "Show only duplicates". The count option adds the number of occurrences before each line, separated by a tab for a spreadsheet.',
      },
      {
        q: 'Are trailing spaces treated as a difference?',
        a: 'Only if you turn "Trim each line" off. With it on (the default), "apple" and "apple " are the same line.',
      },
      {
        q: 'How many lines can it handle?',
        a: 'Hundreds of thousands.',
      },
    ],
    related: ['sort-lines', 'text-diff-checker', 'remove-line-breaks', 'find-and-replace', 'word-counter'],
    updated: '2026-11-01',
  },
  {
    slug: 'sort-lines',
    title: 'Sort Lines',
    h1: 'Sort lines alphabetically, numerically or naturally',
    description:
      'Sort lines alphabetically, numerically, naturally, by length or at random, with case sensitivity, deduplication and blank-line removal.',
    keywords: [
      'alphabetize list',
      'sort text lines',
      'natural sort',
      'sort numbers',
      'sort by length',
      'randomize list',
      'a-z sorter',
    ],
    category: 'text',
    icon: 'ArrowDownAZ',
    accepts: ['txt', 'csv'],
    faqs: [
      {
        q: 'What is natural sort?',
        a: 'It reads digits as numbers, so "file2" comes before "file10". Alphabetical sorting puts "file10" first, because "1" comes before "2".',
      },
      {
        q: 'What happens to lines without a number in numeric mode?',
        a: 'They go to the end in their original order. Numeric mode reads the first number on the line, including negatives and decimals.',
      },
      {
        q: 'Do equal lines keep their order?',
        a: 'Yes. This matters when you sort by length or by a leading number.',
      },
      {
        q: 'Does case sensitivity change the result?',
        a: 'With it on, uppercase letters come before lowercase ones, as in the Unix sort command in the C locale. With it off, "apple" and "Apple" sort together by the rules of your browser language.',
      },
    ],
    related: ['remove-duplicate-lines', 'remove-line-breaks', 'find-and-replace', 'word-counter', 'csv-to-json'],
    updated: '2026-08-16',
  },
  {
    slug: 'find-and-replace',
    title: 'Find and Replace',
    h1: 'Find and replace text online',
    description:
      'Find and replace text with plain or regex matching, capture groups, whole-word and case options, plus a live highlighted preview.',
    keywords: [
      'search and replace',
      'regex replace',
      'bulk find replace',
      'replace text online',
      'regular expression replace',
      'capture group replace',
    ],
    category: 'text',
    icon: 'Replace',
    accepts: ['txt', 'md', 'csv'],
    faqs: [
      {
        q: 'How do capture groups work?',
        a: 'Put part of the pattern in parentheses and use it in the replacement as $1, $2 and so on. For example, "Invoice (\\d+)" and "INV-$1" turn "Invoice 1042" into "INV-1042". Named groups use $<name>.',
      },
      {
        q: 'Which regex flavor is supported?',
        a: 'JavaScript regular expressions, with lookahead, lookbehind, named groups and Unicode property escapes such as \\p{L}. Switches set case, multiline and dot-matches-newline.',
      },
      {
        q: 'Can I replace a tab or a line break?',
        a: 'Yes. Both fields accept \\n, \\r, \\t and \\uXXXX, also in plain-text mode.',
      },
      {
        q: 'What does whole words only do?',
        a: '"cat" then matches the word cat but not "category" or "concatenate". It also works with accented words.',
      },
      {
        q: 'Is there an undo?',
        a: 'The original text stays in the input box until you press "Apply to input". Clear the Find field to see it again in the result box.',
      },
    ],
    related: ['text-diff-checker', 'case-converter', 'remove-line-breaks', 'sort-lines', 'regex-tester'],
    updated: '2026-11-01',
  },
  {
    slug: 'lorem-ipsum-generator',
    title: 'Lorem Ipsum Generator',
    h1: 'Lorem ipsum generator',
    description:
      'Generate lorem ipsum paragraphs, sentences, words or list items in classic Latin or modern styles, with optional HTML markup.',
    keywords: [
      'lorem ipsum',
      'placeholder text',
      'dummy text generator',
      'filler text',
      'lipsum',
      'sample paragraphs',
    ],
    category: 'text',
    icon: 'Pilcrow',
    faqs: [
      {
        q: 'Where does lorem ipsum come from?',
        a: "It is altered Latin from Cicero's De Finibus Bonorum et Malorum, written in 45 BC.",
      },
      {
        q: 'Why use placeholder text?',
        a: 'With real text, reviewers read the words. With placeholder text, they look at the layout and type.',
      },
      {
        q: 'Can I get HTML-ready output?',
        a: 'Yes. Turn on "Wrap in HTML tags" to get <p> tags, or a <ul> with <li> items when you generate list items.',
      },
      {
        q: 'Is each generation different?',
        a: 'Yes. Press "Generate new text" for new text.',
      },
    ],
    related: ['word-counter', 'character-counter', 'case-converter', 'text-repeater', 'password-generator'],
    updated: '2026-11-01',
  },
  {
    slug: 'remove-line-breaks',
    title: 'Remove Line Breaks',
    h1: 'Remove line breaks and unwrap paragraphs',
    description:
      'Remove line breaks or unwrap hard-wrapped paragraphs copied from a PDF or email. Also collapses extra spaces and converts between LF and CRLF.',
    keywords: [
      'remove line breaks',
      'delete line breaks',
      'unwrap text',
      'join lines',
      'remove carriage returns',
      'fix pdf copy paste',
      'crlf to lf',
    ],
    category: 'text',
    icon: 'WrapText',
    accepts: ['txt', 'md'],
    faqs: [
      {
        q: 'How do I keep my paragraphs when removing line breaks?',
        a: 'Use "Unwrap paragraphs". It joins the lines inside a paragraph and keeps the blank line between paragraphs.',
      },
      {
        q: 'What is the difference between LF and CRLF?',
        a: 'Unix, macOS and the web end a line with one character (LF, \\n). Windows uses two (CRLF, \\r\\n). A file with both can show stray ^M characters.',
      },
      {
        q: 'Will it remove double spaces too?',
        a: 'Yes, if "Collapse repeated spaces" is on. Spaces at the end of each line are also removed.',
      },
      {
        q: 'Can I join lines with something other than a space?',
        a: 'Yes. Pick a comma, a pipe or nothing, or type your own separator.',
      },
    ],
    related: ['word-counter', 'remove-duplicate-lines', 'sort-lines', 'find-and-replace', 'case-converter'],
    updated: '2026-11-01',
  },
  {
    slug: 'text-repeater',
    title: 'Text Repeater',
    h1: 'Text repeater: repeat text any number of times',
    description:
      'Text repeater that repeats any text up to 100,000 times, with a separator you choose and numbering from a template such as "{n}. {text}".',
    keywords: [
      'repeat text',
      'duplicate text',
      'copy text multiple times',
      'text multiplier',
      'numbered list generator',
      'bulk text generator',
    ],
    category: 'text',
    icon: 'Repeat',
    faqs: [
      {
        q: 'How many copies can I make?',
        a: 'Up to 100,000, with a limit of about eight million characters of output.',
      },
      {
        q: 'Can I number each copy?',
        a: 'Yes. Turn on numbering and edit the template: {n} is the counter and {text} is your text, so "{n}. {text}" gives a numbered list.',
      },
      {
        q: 'Can I use it to build test data?',
        a: 'Yes. Use numbering and a custom separator to make SQL value lists, CSV rows or text of a known length.',
      },
      {
        q: 'Does multi-line text work?',
        a: 'Yes. The whole block is one unit, so a three-line text repeated five times gives fifteen lines.',
      },
    ],
    related: ['lorem-ipsum-generator', 'character-counter', 'reverse-text', 'case-converter', 'word-counter'],
    updated: '2026-11-01',
  },
  {
    slug: 'reverse-text',
    title: 'Reverse Text',
    h1: 'Reverse text, words or line order',
    description:
      'Reverse text by character, word or line order, check for palindromes, and create mirrored or upside-down Unicode output.',
    keywords: [
      'backwards text',
      'reverse string',
      'flip text',
      'mirror text',
      'upside down text',
      'reverse word order',
      'palindrome checker',
    ],
    category: 'text',
    icon: 'FlipHorizontal',
    faqs: [
      {
        q: 'Does reversing break emoji and accented letters?',
        a: 'No. The tool reverses whole visible characters, so emoji with skin tones, flags and accented letters stay intact.',
      },
      {
        q: 'What is the difference between mirror and upside-down text?',
        a: 'Mirror text reads correctly in a mirror. Upside-down text looks turned by 180°, for chat and social bios.',
      },
      {
        q: 'Will upside-down text work everywhere?',
        a: 'In most chat apps, social profiles and documents, because it is ordinary Unicode. Some fonts do not have all the characters and show a box.',
      },
      {
        q: 'How does the palindrome check work?',
        a: 'It compares the letters and digits with their reverse and ignores case, spaces and punctuation, so "A man, a plan, a canal: Panama" is a palindrome.',
      },
    ],
    related: ['case-converter', 'text-repeater', 'word-counter', 'find-and-replace', 'character-counter'],
    updated: '2026-11-01',
  },
  {
    slug: 'slug-generator',
    title: 'Slug Generator',
    h1: 'URL slug generator',
    description:
      'Turn titles into clean URL slugs with accent transliteration, stop-word removal, length limits and batch mode for long lists.',
    keywords: [
      'url slug',
      'permalink generator',
      'seo url',
      'title to slug',
      'slugify',
      'clean url generator',
      'batch slug',
    ],
    category: 'text',
    icon: 'Link',
    accepts: ['txt', 'csv'],
    faqs: [
      {
        q: 'What makes a good URL slug?',
        a: 'Lowercase letters, hyphens between words, ASCII only, and three to six words. Keep the words people search for.',
      },
      {
        q: 'How are accents and non-Latin scripts handled?',
        a: 'They become ASCII: café becomes cafe, Zürich becomes zuerich, ß becomes ss, and Cyrillic and Greek letters are romanized. Turn this off if you want Unicode URLs.',
      },
      {
        q: 'Should I remove stop words?',
        a: 'Only in long titles. "how-to-fix-404-error" is easier to read than "fix-404-error".',
      },
      {
        q: 'Can I convert a whole list of titles?',
        a: 'Yes. Paste one title per line, or drop a text file. Duplicate slugs get -2, -3 suffixes, and you can export the result as CSV.',
      },
      {
        q: 'Does the separator matter for SEO?',
        a: 'Use hyphens. Google reads them as spaces between words, and underscores as part of a word.',
      },
    ],
    related: ['case-converter', 'word-counter', 'find-and-replace', 'remove-duplicate-lines', 'qr-code-generator'],
    updated: '2026-11-01',
  },
]
