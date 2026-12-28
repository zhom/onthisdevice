import type { Tool } from './types'

/**
 * Round-2 batch `dev-encode` — encoders, hashes and sysadmin calculators.
 *
 * Every entry here is a real page under `src/pages/`. Sibling slugs share a
 * React island but never share body copy: each has its own H1, description,
 * explainer and FAQ set.
 */

const UPDATED = '2026-11-01'

export const tools: Tool[] = [
  /* ------------------------------------------------------------------ */
  /* 61 · Image / file → Base64 family                                   */
  /* ------------------------------------------------------------------ */
  {
    slug: 'image-to-base64',
    title: 'Image to Base64',
    h1: 'Convert an image to Base64',
    description:
      'Convert an image to Base64: PNG, JPG, GIF, WebP or SVG becomes raw Base64, a data URI, and HTML, CSS and Markdown snippets to copy.',
    keywords: ['png to base64', 'jpg to base64', 'image data uri', 'base64 image encoder'],
    category: 'dev',
    icon: 'ImageUp',
    popular: true,
    accepts: ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'avif', 'bmp', 'ico'],
    faqs: [
      {
        q: 'How much bigger does Base64 make my image?',
        a: 'It writes 4 characters for every 3 bytes, so the text is about 33% larger, plus the data: prefix. A 90 KB photo becomes about 120 KB of text.',
      },
      {
        q: 'When should I inline an image?',
        a: 'Below about 2 KB. Inlining removes one request, but the browser cannot cache the image apart from the page or stylesheet that contains it.',
      },
      {
        q: 'Does the image lose quality?',
        a: 'No. Base64 is lossless. If you decode it, you get the same file.',
      },
      {
        q: 'Why is the CSS snippet of an SVG smaller than that of a PNG?',
        a: 'For SVG, the tool offers URL-encoding in place of Base64. SVG is text, so this form stays readable and is usually 20-30% smaller than Base64.',
      },
    ],
    related: ['base64-to-image', 'svg-to-base64', 'file-to-base64', 'base64-encoder-decoder'],
    updated: UPDATED,
  },
  {
    slug: 'base64-to-image',
    title: 'Base64 to Image',
    h1: 'Decode Base64 back to an image',
    description:
      'Convert Base64 to an image: paste a Base64 string or data URI to preview it and download a PNG, JPG, GIF, WebP or SVG. The type comes from the bytes.',
    keywords: ['base64 to png', 'base64 to jpg', 'decode base64 image', 'data uri to image'],
    category: 'dev',
    icon: 'ImageDown',
    accepts: [],
    faqs: [
      {
        q: 'My string starts with data:image/png;base64. Do I remove that?',
        a: 'No. Paste the whole string. The tool reads the prefix, then detects the file type from the decoded bytes.',
      },
      {
        q: 'It says the type is not what the data URI claims. Which is right?',
        a: 'The bytes. The header of a data URI is only a label and can be wrong. The tool checks the file signature (89 50 4E 47 for PNG, FF D8 FF for JPEG, RIFF…WEBP for WebP) and names the file from it.',
      },
      {
        q: 'Why do I get no preview and a .bin file?',
        a: 'The decoded bytes are not a known image. The usual causes are an incomplete copy, a string that was also URL-encoded, or a value that was never an image.',
      },
      {
        q: 'Does it handle URL-safe Base64?',
        a: 'Yes. It also adds missing padding and ignores whitespace and line breaks.',
      },
    ],
    related: ['image-to-base64', 'base64-to-file', 'base64-encoder-decoder', 'svg-to-base64'],
    updated: UPDATED,
  },
  {
    slug: 'svg-to-base64',
    title: 'SVG to Base64',
    h1: 'Encode an SVG for CSS and HTML',
    description:
      'Convert SVG to Base64 or to the smaller URL-encoded form, with background-image, img and Markdown snippets to copy for inline icons.',
    keywords: ['svg data uri', 'svg base64 css', 'inline svg background', 'encode svg url'],
    category: 'dev',
    icon: 'Shapes',
    accepts: ['svg'],
    faqs: [
      {
        q: 'Should I use Base64 or URL-encoding for an SVG in CSS?',
        a: 'URL-encoding in most cases. Base64 adds 33%, and percent-encoding adds much less and stays readable. This page makes both so you can compare.',
      },
      {
        q: 'Why does my URL-encoded SVG break the stylesheet?',
        a: 'Usually a # or a quote is not escaped. The output here changes double quotes in the markup to single quotes and escapes # and %, which works in every CSS parser.',
      },
      {
        q: 'Can I still recolour the icon with CSS?',
        a: 'Not in background-image, because CSS rules such as currentColor do not reach it. Put the SVG element inline in your HTML, or use mask-image.',
      },
      {
        q: 'Does the SVG get minified first?',
        a: 'The tool only collapses whitespace. It does not rewrite paths or remove attributes, because that can change how the icon looks.',
      },
    ],
    related: ['image-to-base64', 'file-to-base64', 'base64-to-image', 'favicon-generator'],
    updated: UPDATED,
  },
  {
    slug: 'file-to-base64',
    title: 'File to Base64',
    h1: 'Convert any file to Base64',
    description:
      'Convert any file to Base64 or a data URI: PDF, ZIP, font, certificate or audio. The file is encoded in 3 MB slices with a progress bar.',
    keywords: ['pdf to base64', 'encode file base64', 'binary to base64', 'base64 converter file'],
    category: 'dev',
    icon: 'FileUp',
    accepts: [],
    faqs: [
      {
        q: 'Is there a file size limit?',
        a: 'Only the memory of your device. Most editors and APIs refuse a text of a few hundred megabytes.',
      },
      {
        q: 'Is it safe to encode a private key or a certificate here?',
        a: 'The file stays in the tab, and the Content-Security-Policy of the page allows no request to another site. Base64 does not protect the key, so treat the result as a secret too.',
      },
      {
        q: 'Which MIME type is used in the data URI?',
        a: 'The type that the browser reports for the file, then one from a table of common extensions, then application/octet-stream. You can edit the prefix afterwards.',
      },
      {
        q: 'Why is the output about a third larger than the file?',
        a: 'Base64 writes 3 bytes as 4 characters, because it can use only characters that are safe in text such as JSON, email or a URL.',
      },
    ],
    related: ['base64-to-file', 'image-to-base64', 'base64-encoder-decoder', 'file-hash-checker'],
    updated: UPDATED,
  },
  {
    slug: 'base64-to-file',
    title: 'Base64 to File',
    h1: 'Decode Base64 into a file',
    description:
      'Convert Base64 to a file: paste Base64 or a data URI and download the original file. The file type comes from the file signature in the bytes.',
    keywords: ['base64 to pdf', 'decode base64 file', 'data uri to file', 'base64 decoder download'],
    category: 'dev',
    icon: 'FileDown',
    accepts: [],
    faqs: [
      {
        q: 'How does it know the file type?',
        a: 'It reads the first bytes: %PDF for PDF, PK for ZIP and Office files, 89 50 4E 47 for PNG, ftyp for MP4. The header of a data URI is often wrong or missing.',
      },
      {
        q: 'Why does the downloaded file not open?',
        a: 'Usually the string is incomplete. With padding, the Base64 length must be a multiple of four. Copy the complete value again.',
      },
      {
        q: 'Can I decode Base64 that came out of a JSON payload?',
        a: 'Yes. Remove the quotes around the value and paste it. Escaped newlines, whitespace and URL-safe characters are handled.',
      },
    ],
    related: ['file-to-base64', 'base64-to-image', 'base64-encoder-decoder', 'image-to-base64'],
    updated: UPDATED,
  },

  /* ------------------------------------------------------------------ */
  /* 62 · Hex / octal / decimal / base32 family                          */
  /* ------------------------------------------------------------------ */
  {
    slug: 'hex-to-text',
    title: 'Hex to Text',
    h1: 'Convert hex to text',
    description:
      'Convert hex to text with full UTF-8 support. Any separator and 0x prefixes are accepted, and you can drop in a file that contains a hex dump.',
    keywords: ['hex decoder', 'hexadecimal to string', 'hex to utf8', 'convert hex to text'],
    category: 'dev',
    icon: 'Binary',
    faqs: [
      {
        q: 'Does the input need spaces between the bytes?',
        a: 'No. Hex can be continuous, separated by spaces, commas or colons, or have 0x prefixes.',
      },
      {
        q: 'Why do accented characters come out wrong?',
        a: 'The character set is ASCII/Latin-1. In UTF-8, é is the two bytes C3 A9, and a single-byte decoder shows them as two symbols. Switch to UTF-8.',
      },
      {
        q: 'Why must the number of digits be even?',
        a: 'Each byte is two hex digits. An odd count usually means a leading zero was lost, for example 0A written as A.',
      },
      {
        q: 'Can I decode a hex dump from Wireshark or xxd?',
        a: 'Yes. Paste it, or drop the .txt file. Remove the offset and ASCII columns first, because the parser reads them as data.',
      },
    ],
    related: ['text-to-hex', 'hex-to-ascii', 'binary-to-text', 'number-base-converter'],
    updated: UPDATED,
  },
  {
    slug: 'text-to-hex',
    title: 'Text to Hex',
    h1: 'Convert text to hex',
    description:
      'Convert text to hex with your choice of separator, uppercase digits and 0x prefixes. Drop in any file to get a hex byte dump of it.',
    keywords: ['string to hex', 'hex encoder', 'utf8 to hex', 'ascii to hexadecimal'],
    category: 'dev',
    icon: 'Hash',
    faqs: [
      {
        q: 'How many bytes will my text be?',
        a: 'In UTF-8, plain Latin letters are one byte each, most accented, Greek and Cyrillic letters are two, CJK is three, and most emoji are four or more. The byte counter shows the number.',
      },
      {
        q: 'Which output format should I use?',
        a: 'Space-separated pairs are easiest to read. Most APIs and config files expect continuous hex. The 0x prefix is for C, Python and shell literals.',
      },
      {
        q: 'Why does an emoji produce four bytes and not two?',
        a: 'Most emoji are above U+FFFF, and UTF-8 needs four bytes for those. Flags, skin tones and family groups join several code points and use more.',
      },
      {
        q: 'Can I dump a binary file as hex?',
        a: 'Yes. Drop it into the file panel to see the first 512 KB. For larger files, use xxd or a hex editor.',
      },
    ],
    related: ['hex-to-text', 'ascii-to-hex', 'text-to-binary', 'base64-encoder-decoder'],
    updated: UPDATED,
  },
  {
    slug: 'hex-to-ascii',
    title: 'Hex to ASCII',
    h1: 'Convert hex to ASCII',
    description:
      'Convert hex to ASCII characters, one byte per character. Values outside the printable ASCII range (20 to 7E) get a clear error message.',
    keywords: ['hex to ascii converter', 'hexadecimal ascii', 'hex character codes'],
    category: 'dev',
    icon: 'Type',
    faqs: [
      {
        q: 'What is the difference between this and the hex-to-text page?',
        a: 'This page reads one byte per character. The text page uses UTF-8, where one character can be up to four bytes.',
      },
      {
        q: 'Which hex values are printable ASCII?',
        a: '20 to 7E, from space to tilde. Below 20 are control codes such as 09 tab, 0A line feed and 0D carriage return. 7F is delete. Values above 7F are not ASCII.',
      },
      {
        q: 'My data has bytes above 7F. What are they?',
        a: 'They are not ASCII. In Latin-1 they are accented characters and symbols. In UTF-8 they are part of a multi-byte sequence, so switch the character set to UTF-8 if the text is modern.',
      },
      {
        q: 'Why do I get 48 65 6C 6C 6F for "Hello"?',
        a: 'Those are the ASCII codes 72, 101, 108, 108 and 111 in base 16.',
      },
    ],
    related: ['ascii-to-hex', 'hex-to-text', 'decimal-to-text', 'binary-to-text'],
    updated: UPDATED,
  },
  {
    slug: 'ascii-to-hex',
    title: 'ASCII to Hex',
    h1: 'Convert ASCII to hex',
    description:
      'Convert ASCII to hex byte values, with your choice of spacing, letter case and 0x prefix. Any character outside ASCII gets a warning.',
    keywords: ['ascii to hexadecimal', 'char to hex', 'ascii hex table', 'text hex encoder'],
    category: 'dev',
    icon: 'CaseSensitive',
    faqs: [
      {
        q: 'What happens to characters that are not ASCII?',
        a: 'In ASCII/Latin-1 mode, the tool rejects any character above U+00FF and names it. Switch to UTF-8 to encode it as several bytes.',
      },
      {
        q: 'Does it encode spaces and line breaks?',
        a: 'Yes. Space is 20, line feed is 0A and carriage return is 0D. Windows line endings show as 0D 0A.',
      },
      {
        q: 'Uppercase or lowercase hex: does it matter?',
        a: 'No parser cares. Protocol and hardware documents usually use uppercase, and most programming languages and web tools use lowercase.',
      },
      {
        q: 'Why do two identical-looking texts give different hex?',
        a: 'One has a character you cannot tell apart by eye: a non-breaking space (C2 A0 in UTF-8), a curly quote or a trailing newline.',
      },
    ],
    related: ['hex-to-ascii', 'text-to-hex', 'text-to-binary', 'character-counter'],
    updated: UPDATED,
  },
  {
    slug: 'octal-to-text',
    title: 'Octal to Text',
    h1: 'Convert octal to text',
    description:
      'Convert octal to text and text to octal. Base-8 byte values can be padded or unpadded, and the output can be UTF-8 or ASCII.',
    keywords: ['octal decoder', 'base 8 to text', 'octal to string', 'text to octal'],
    category: 'dev',
    icon: 'Grid2x2',
    faqs: [
      {
        q: 'Why is octal still used?',
        a: 'Unix file permissions use it, and so do some escape sequences in C and Python (\\101 is A) and older hardware documentation.',
      },
      {
        q: 'How many digits per byte?',
        a: 'Three, because the largest byte is 377. Input without spaces must have a multiple of three digits, with small values padded.',
      },
      {
        q: 'What does the 0o prefix mean?',
        a: 'It marks an octal number in Python, JavaScript and Rust. C uses a leading zero, which caused so many bugs that most languages dropped it.',
      },
      {
        q: 'Is this the same as a chmod value?',
        a: 'No. A chmod value encodes permission bits, and this page converts octal byte values. Use the chmod calculator for permissions.',
      },
    ],
    related: ['decimal-to-text', 'hex-to-text', 'chmod-calculator', 'number-base-converter'],
    updated: UPDATED,
  },
  {
    slug: 'decimal-to-text',
    title: 'Decimal to Text',
    h1: 'Convert decimal codes to text',
    description:
      'Convert decimal to text: turn a list of decimal character codes into text and back, with UTF-8 or ASCII bytes and any separator.',
    keywords: ['decimal to ascii', 'char codes to text', 'text to decimal', 'ascii code converter'],
    category: 'dev',
    icon: 'ListOrdered',
    faqs: [
      {
        q: 'Are these character codes or byte values?',
        a: 'Byte values. In ASCII mode they are the same as character codes. In UTF-8 mode one character can be two, three or four byte values, and the list shows all of them.',
      },
      {
        q: 'Do I need separators?',
        a: 'Yes, because 72101108 can be read in many ways. Space, comma, semicolon and newline work. Values padded to three digits also work without separators.',
      },
      {
        q: 'What is the highest valid number?',
        a: '255, because each value is one byte. Larger numbers are Unicode code points, and this page rejects them.',
      },
      {
        q: 'Why is capital A 65 and lowercase a 97?',
        a: 'ASCII stores the case in one bit: 65 is 1000001 and 97 is 1100001.',
      },
    ],
    related: ['octal-to-text', 'hex-to-text', 'binary-to-decimal', 'ascii-to-hex'],
    updated: UPDATED,
  },
  {
    slug: 'base32-encoder-decoder',
    title: 'Base32 Encoder / Decoder',
    h1: 'Base32 encode and decode',
    description:
      'Base32 encoder and decoder for RFC 4648 Base32 and base32hex, the alphabets used by TOTP secrets, DNSSEC records and Tor addresses.',
    keywords: ['base32 decode', 'rfc 4648', 'base32hex', 'totp secret decoder'],
    category: 'dev',
    icon: 'Braces',
    faqs: [
      {
        q: 'Why does Base32 avoid 0, 1 and 8?',
        a: 'These digits look like O, I or L, and B. Without them, people make fewer mistakes when they copy a value by hand, so 2FA secrets use Base32.',
      },
      {
        q: 'What is base32hex and when do I need it?',
        a: 'The alphabet from RFC 4648 §7: 0-9, then A-V. It sorts in the same order as the bytes, so NSEC3 records in DNSSEC use it.',
      },
      {
        q: 'Is the padding with = signs required?',
        a: 'The RFC requires it, but most implementations accept input without it, and TOTP secrets almost never have it. This decoder ignores padding. The encoder adds it, and you can remove it.',
      },
      {
        q: 'How much larger is Base32 than Base64?',
        a: 'Base32 makes data 60% larger and Base64 33% larger, because a Base32 character holds 5 bits and a Base64 character 6.',
      },
    ],
    related: ['totp-generator', 'base64-encoder-decoder', 'hex-to-text', 'hotp-generator'],
    updated: UPDATED,
  },

  /* ------------------------------------------------------------------ */
  /* 63 · Binary family                                                  */
  /* ------------------------------------------------------------------ */
  {
    slug: 'text-to-binary',
    title: 'Text to Binary',
    h1: 'Convert text to binary',
    description:
      'Convert text to binary with UTF-8 or ASCII, 7-bit or 8-bit groups and any separator. You can also drop in a file and translate its bytes.',
    keywords: ['text to binary translator', 'string to binary', 'binary encoder', 'ascii binary'],
    category: 'text',
    icon: 'Binary',
    faqs: [
      {
        q: 'Should I choose 7-bit or 8-bit groups?',
        a: '8-bit for bytes as a computer stores them. 7-bit for exercises with the original ASCII table.',
      },
      {
        q: 'Why does one emoji produce 32 bits?',
        a: 'In UTF-8 most emoji are four bytes, which is 32 bits. Flags, families and skin tones join several code points and can use 100 bits or more.',
      },
      {
        q: 'Is binary a form of encryption?',
        a: 'No. Anyone can convert it back, also on this page.',
      },
      {
        q: 'Can I translate a whole file?',
        a: 'The tool converts the first 64 KB. Binary uses eight characters per byte, so a 1 MB file would give eight million characters.',
      },
    ],
    related: ['binary-to-text', 'binary-translator', 'text-to-hex', 'decimal-to-binary'],
    updated: UPDATED,
  },
  {
    slug: 'binary-to-text',
    title: 'Binary to Text',
    h1: 'Convert binary to text',
    description:
      'Convert binary to text. Any spacing works, UTF-8 and ASCII are supported, and each error message says what is wrong with the input.',
    keywords: ['binary decoder', 'binary to ascii', 'binary to string', 'decode binary'],
    category: 'text',
    icon: 'FileDigit',
    faqs: [
      {
        q: 'Does the spacing in my binary matter?',
        a: 'No. The tool ignores every character that is not 0 or 1.',
      },
      {
        q: 'Why is my bit count not a whole number of groups?',
        a: 'The number of digits must divide by 8 (or by 7 in ASCII mode). Extra bits mean that a digit was lost in the copy, or that the source used a different group size.',
      },
      {
        q: 'Why is the output question marks and boxes?',
        a: 'The bytes are not valid UTF-8, usually because the original was Latin-1. Switch the character set.',
      },
      {
        q: 'Can it decode binary that is not text?',
        a: 'You get control characters. For bits from a file, the hex pages show the content in a more useful form.',
      },
    ],
    related: ['text-to-binary', 'binary-translator', 'binary-to-decimal', 'hex-to-text'],
    updated: UPDATED,
  },
  {
    slug: 'binary-translator',
    title: 'Binary Translator',
    h1: 'Binary translator',
    description:
      'Binary translator that works in both directions in one box: paste text to get binary, or paste binary to get text. It detects the direction.',
    keywords: ['binary translator', 'binary code translator', 'binary converter', '01 translator'],
    category: 'text',
    icon: 'ArrowLeftRight',
    faqs: [
      {
        q: 'How does it know which way to translate?',
        a: 'If the input is only 0, 1 and whitespace, it decodes. Any other input is encoded. The swap button overrides the guess.',
      },
      {
        q: 'Why did my text of only zeros and ones get decoded?',
        a: 'It looks the same as binary. Use swap to encode it.',
      },
      {
        q: 'What does 01001000 mean?',
        a: 'It is 72 in decimal, the capital letter H. The place values from right to left are 1, 2, 4, 8, 16, 32, 64 and 128, and only the 64 and 8 columns are set.',
      },
      {
        q: 'Can I use this for homework where the answer must be 7-bit?',
        a: 'Yes. Switch the character set to ASCII and pick 7 bits per character.',
      },
    ],
    related: ['text-to-binary', 'binary-to-text', 'decimal-to-binary', 'morse-code-translator'],
    updated: UPDATED,
  },
  {
    slug: 'decimal-to-binary',
    title: 'Decimal to Binary',
    h1: 'Convert decimal to binary',
    description:
      'Convert decimal to binary, hex and octal with each step of the repeated division shown, and two’s complement for negative numbers.',
    keywords: ['decimal to binary converter', 'base 10 to base 2', 'number to binary', 'binary math'],
    category: 'text',
    icon: 'Calculator',
    faqs: [
      {
        q: 'How does the repeated-division method work?',
        a: 'Divide the number by two and write down the remainder. Repeat with the quotient until you reach zero. The remainders from bottom to top are the binary digits.',
      },
      {
        q: 'How are negative numbers represented?',
        a: 'As two’s complement: take the positive value, invert each bit and add one. The tool shows the result at 8, 16, 32 or 64 bits, and warns when the value does not fit.',
      },
      {
        q: 'Can it handle very large numbers?',
        a: 'Yes. It uses BigInt, so a 200-digit number converts without rounding.',
      },
      {
        q: 'What about decimals like 12.5?',
        a: 'This page handles integers. Use the number base converter for fractions.',
      },
    ],
    related: ['binary-to-decimal', 'text-to-binary', 'number-base-converter', 'ipv4-to-binary'],
    updated: UPDATED,
  },
  {
    slug: 'binary-to-decimal',
    title: 'Binary to Decimal',
    h1: 'Convert binary to decimal',
    description:
      'Convert binary to decimal, hex and octal, with the place-value sum written out for your number, for example 1011 = 8 + 2 + 1 = 11.',
    keywords: ['binary to decimal converter', 'base 2 to base 10', 'binary place value'],
    category: 'text',
    icon: 'Sigma',
    faqs: [
      {
        q: 'How do I convert binary to decimal by hand?',
        a: 'Give each digit a place value that doubles from the right (1, 2, 4, 8, 16), then add the values where there is a 1. The tool prints that sum with your digits.',
      },
      {
        q: 'Why is 1111 equal to 15 and not 16?',
        a: 'A number with n ones equals 2ⁿ − 1. Four ones are 8 + 4 + 2 + 1 = 15. For the same reason the largest byte is 255.',
      },
      {
        q: 'Does the spacing in my input matter?',
        a: 'No. Spaces, commas and underscores are ignored.',
      },
      {
        q: 'What if my binary is a negative two’s complement value?',
        a: 'It is read as a large positive number. Put a minus sign in front of a value to see its two’s complement pattern.',
      },
    ],
    related: ['decimal-to-binary', 'binary-to-text', 'number-base-converter', 'hex-to-text'],
    updated: UPDATED,
  },

  /* ------------------------------------------------------------------ */
  /* 64 · Morse and NATO                                                 */
  /* ------------------------------------------------------------------ */
  {
    slug: 'morse-code-translator',
    title: 'Morse Code Translator',
    h1: 'Morse code translator',
    description:
      'Morse code translator for text to Morse and back. Play it as audio at any WPM with Farnsworth spacing, flash it as light or download a WAV.',
    keywords: ['morse code converter', 'morse audio', 'sos morse', 'learn morse code'],
    category: 'text',
    icon: 'AudioLines',
    popular: true,
    faqs: [
      {
        q: 'What is Farnsworth timing?',
        a: 'Characters are sent fast, with longer gaps between them, so learners hear the rhythm of each letter and do not count dits. Set the character speed above the overall speed to use it.',
      },
      {
        q: 'What do the spaces and slashes mean?',
        a: 'One space separates letters, and a slash separates words. The timing is: dot 1, dash 3, gap in a letter 1, gap between letters 3, gap between words 7.',
      },
      {
        q: 'Which characters have no Morse equivalent?',
        a: 'Most symbols and all emoji. International Morse covers A-Z, 0-9, some punctuation and a few accented letters. The tool lists the characters it skips.',
      },
      {
        q: 'Why is SOS written as one continuous string?',
        a: 'It is a prosign: ...---... is sent as one character with no letter gaps.',
      },
    ],
    related: ['nato-phonetic-alphabet-translator', 'binary-translator', 'text-to-binary', 'fancy-text-generator'],
    updated: UPDATED,
  },
  {
    slug: 'nato-phonetic-alphabet-translator',
    title: 'NATO Phonetic Alphabet Translator',
    h1: 'NATO phonetic alphabet translator',
    description:
      'NATO phonetic alphabet translator: spell any text as Alfa Bravo Charlie and decode it back, with aviation numbers and the full ICAO table.',
    keywords: ['nato alphabet', 'phonetic alphabet converter', 'alfa bravo charlie', 'icao spelling'],
    category: 'text',
    icon: 'Megaphone',
    faqs: [
      {
        q: 'Is it Alfa or Alpha, Juliett or Juliet?',
        a: 'Alfa and Juliett are the official ICAO spellings. Speakers of many languages mispronounce "ph" and a single final "t". The input accepts both spellings.',
      },
      {
        q: 'Why do pilots say "niner" and "tree"?',
        a: 'To keep numbers clear on a noisy radio: nine can sound like the German "nein", and the "th" in three is easy to lose.',
      },
      {
        q: 'Is the NATO alphabet the same as the police one?',
        a: 'No. UK police use the NATO words, and many US police forces use their own list, such as Adam, Boy, Charles.',
      },
      {
        q: 'Can I decode phonetic words back into letters?',
        a: 'Yes. Use the swap button. A word that is not in the ICAO alphabet becomes a question mark.',
      },
    ],
    related: ['morse-code-translator', 'fancy-text-generator', 'case-converter', 'text-to-binary'],
    updated: UPDATED,
  },

  /* ------------------------------------------------------------------ */
  /* 65 · Fancy text family                                              */
  /* ------------------------------------------------------------------ */
  {
    slug: 'fancy-text-generator',
    title: 'Fancy Text Generator',
    h1: 'Fancy text generator',
    description:
      'Fancy text generator with over 40 Unicode text styles, such as bold, italic, script, bubble, fullwidth and cursed. Each style has a copy button.',
    keywords: ['fancy fonts copy paste', 'unicode text styles', 'aesthetic text', 'instagram fonts'],
    category: 'text',
    icon: 'Sparkles',
    popular: true,
    faqs: [
      {
        q: 'Are these fonts?',
        a: 'No. They are separate Unicode characters that look like styled letters, so they stay styled when you paste them into apps without formatting.',
      },
      {
        q: 'Why does a style show as boxes on someone else’s phone?',
        a: 'Their device has no glyph for those characters. Bold, italic, script, monospace and fullwidth work on most devices. The boxed and cursed sets fail most often.',
      },
      {
        q: 'Will Instagram or TikTok remove the styling?',
        a: 'Usually not in bios, captions and comments, because it is ordinary text to them. Search can miss styled words, so keep your real name in plain text.',
      },
      {
        q: 'Can screen readers read it?',
        a: 'Badly. They often read these letters one at a time or skip them. Do not use styled text for information someone needs.',
      },
      {
        q: 'Why does the same text look different in each app?',
        a: 'Each device uses its own font for these characters, so the same text can look different.',
      },
    ],
    related: ['bold-text-generator', 'small-text-generator', 'strikethrough-text-generator', 'upside-down-text', 'cursed-text-generator'],
    updated: UPDATED,
  },
  {
    slug: 'bold-text-generator',
    title: 'Bold Text Generator',
    h1: 'Bold text generator',
    description:
      'Bold text generator for text you can paste into Instagram, LinkedIn, Discord or a Google Doc, in serif, sans, italic and script bold styles.',
    keywords: ['bold text copy paste', 'bold unicode', 'linkedin bold text', 'instagram bold font'],
    category: 'text',
    icon: 'Bold',
    faqs: [
      {
        q: 'Why does LinkedIn have no bold button but this still works?',
        a: 'LinkedIn stores your post as plain text, and these are plain-text characters that look heavy.',
      },
      {
        q: 'Which bold style should I choose?',
        a: 'Sans-serif bold matches the interface font of most social apps. Serif bold looks more formal. Use bold italic for a single phrase.',
      },
      {
        q: 'Does bold text hurt my reach?',
        a: 'It can. Search and hashtags often ignore these characters, and screen readers handle them badly. Bold a heading and keep the rest plain.',
      },
      {
        q: 'Do numbers get bolded too?',
        a: 'Yes in the sans and serif bold sets. The italic and script sets have no digits in Unicode, so numbers stay plain.',
      },
    ],
    related: ['fancy-text-generator', 'small-text-generator', 'strikethrough-text-generator', 'case-converter'],
    updated: UPDATED,
  },
  {
    slug: 'small-text-generator',
    title: 'Small Text Generator',
    h1: 'Small text generator',
    description:
      'Small text generator for small caps, superscript and subscript text for bios, footnotes and usernames, with a copy button for each style.',
    keywords: ['small text copy paste', 'tiny text generator', 'small caps unicode', 'superscript text'],
    category: 'text',
    icon: 'Subscript',
    faqs: [
      {
        q: 'What is the difference between small caps and superscript?',
        a: 'Small caps are small capital letters on the line, so a phrase is easy to read. Superscript is raised and much smaller, for footnote markers and exponents.',
      },
      {
        q: 'Why are some letters not shrunk?',
        a: 'Unicode has no small-caps X and no superscript Q, so those letters stay full size.',
      },
      {
        q: 'Can I use small text for a legal disclaimer?',
        a: 'No. Some devices and screen readers cannot show or read it, and in some places terms that are hard to read cannot be enforced.',
      },
      {
        q: 'Does small text work in usernames?',
        a: 'Sometimes. Discord and X accept it in display names, but many platforms allow only ASCII in handles.',
      },
    ],
    related: ['fancy-text-generator', 'bold-text-generator', 'upside-down-text', 'cursed-text-generator'],
    updated: UPDATED,
  },
  {
    slug: 'strikethrough-text-generator',
    title: 'Strikethrough Text Generator',
    h1: 'Strikethrough text generator',
    description:
      'Strikethrough text generator: cross out text in apps that have no formatting menu, with combining strike, slash, underline and overline marks.',
    keywords: ['strikethrough text copy paste', 'crossed out text', 'strike text unicode'],
    category: 'text',
    icon: 'Strikethrough',
    faqs: [
      {
        q: 'How does strikethrough work without any formatting?',
        a: 'Each character is followed by U+0336, a combining long stroke overlay, which the font draws through the character before it.',
      },
      {
        q: 'Why does the line look broken between letters?',
        a: 'There is one short stroke per character, and in some fonts they do not join. Try the short-stroke variant.',
      },
      {
        q: 'Does this work in Discord and Slack?',
        a: 'Both have their own markup: double tildes in Discord, single tildes in Slack. Use that there. This page is for places with no formatting, such as bios and form fields.',
      },
      {
        q: 'Will search still find the crossed-out words?',
        a: 'Usually not, because each letter has an extra character after it.',
      },
    ],
    related: ['fancy-text-generator', 'bold-text-generator', 'cursed-text-generator', 'small-text-generator'],
    updated: UPDATED,
  },
  {
    slug: 'upside-down-text',
    title: 'Upside Down Text',
    h1: 'Upside down text generator',
    description:
      'Upside down text generator: flip text with rotated Unicode look-alikes and reverse the order, so it reads correctly when the screen is turned over.',
    keywords: ['flip text', 'upside down letters', 'reverse text generator', 'rotated text'],
    category: 'text',
    icon: 'FlipVertical',
    faqs: [
      {
        q: 'How is the flip done?',
        a: 'Each character is replaced by one that looks rotated (a becomes ɐ, E becomes Ǝ). Then the text is reversed so the reading order is correct.',
      },
      {
        q: 'Why do a few characters stay the same?',
        a: 'Some letters look the same upside down (o, x, z), and some, such as Q and G, have no rotated form in Unicode.',
      },
      {
        q: 'Is this the same as reversed text?',
        a: 'No. Reversing changes only the order of the characters. Flipped text reads correctly when you turn the screen over.',
      },
      {
        q: 'Does punctuation flip too?',
        a: 'Yes. Periods move to the top, question and exclamation marks become ¿ and ¡, and brackets change direction.',
      },
    ],
    related: ['fancy-text-generator', 'reverse-text', 'cursed-text-generator', 'small-text-generator'],
    updated: UPDATED,
  },
  {
    slug: 'cursed-text-generator',
    title: 'Cursed Text Generator',
    h1: 'Cursed text generator',
    description:
      'Cursed text generator for glitchy zalgo text at three intensities, made from stacked combining marks. Heavy zalgo can get you muted in chat servers.',
    keywords: ['zalgo text', 'glitch text generator', 'cursed font', 'creepy text copy paste'],
    category: 'text',
    icon: 'Ghost',
    faqs: [
      {
        q: 'What makes text look cursed?',
        a: 'Unicode lets any number of accents attach to one letter. The tool stacks many of them above and below each one.',
      },
      {
        q: 'Why does it bleed into the lines above and below?',
        a: 'The marks are drawn outside the space of the letter, and most apps do not make the line taller for them.',
      },
      {
        q: 'Will I get muted for posting this?',
        a: 'Possibly. Many Discord servers and forums treat heavy zalgo as disruptive. Light intensity is usually tolerated.',
      },
      {
        q: 'Do I get the same text twice?',
        a: 'Yes. The marks depend on the position of each character, so the same input always gives the same output.',
      },
    ],
    related: ['fancy-text-generator', 'strikethrough-text-generator', 'upside-down-text', 'bold-text-generator'],
    updated: UPDATED,
  },

  /* ------------------------------------------------------------------ */
  /* 66 · Hash family                                                    */
  /* ------------------------------------------------------------------ */
  {
    slug: 'md5-hash-generator',
    title: 'MD5 Hash Generator',
    h1: 'MD5 hash generator',
    description:
      'MD5 hash generator for text or a file of any size. Compare the MD5 checksum with a published value, and read where MD5 is still safe to use.',
    keywords: ['md5 checksum', 'md5 online', 'md5 file hash', 'verify md5'],
    category: 'security',
    icon: 'Fingerprint',
    accepts: [],
    faqs: [
      {
        q: 'Can you reverse an MD5 hash?',
        a: 'Not by calculation, because hashing discards information. Short or common inputs can be found in lookup tables, so do not store passwords as MD5.',
      },
      {
        q: 'Is MD5 broken?',
        a: 'For security, yes: collisions have been practical since 2004 and take seconds to make. It still detects accidental corruption, such as an incomplete download.',
      },
      {
        q: 'Is there a file size limit?',
        a: 'No. The tool reads the file in slices, so an 8 GB ISO uses little memory.',
      },
      {
        q: 'Why does the same file give a different hash on another site?',
        a: 'Check line endings and trailing newlines. A form can change CRLF to LF in pasted text. Hash the file itself, not its pasted contents.',
      },
    ],
    related: ['sha256-hash-generator', 'sha1-hash-generator', 'crc32-calculator', 'file-hash-checker'],
    updated: UPDATED,
  },
  {
    slug: 'sha1-hash-generator',
    title: 'SHA-1 Hash Generator',
    h1: 'SHA-1 hash generator',
    description:
      'SHA-1 hash generator for text or files with the native WebCrypto API. Compare the digest with an expected value, and see why Git still uses SHA-1.',
    keywords: ['sha1 online', 'sha-1 checksum', 'sha1 file hash', 'git object hash'],
    category: 'security',
    icon: 'ShieldAlert',
    accepts: [],
    faqs: [
      {
        q: 'Is SHA-1 still safe to use?',
        a: 'Not against an attacker. Google and CWI made two colliding PDFs in 2017, and a chosen-prefix collision followed in 2020. It still works where nobody attacks, such as Git object names.',
      },
      {
        q: 'How long is a SHA-1 digest?',
        a: '160 bits, written as 40 hexadecimal characters. MD5 has 32 and SHA-256 has 64.',
      },
      {
        q: 'Why does my Git commit hash not match this?',
        a: 'Git adds a header before the content. For a file, it is the text "blob <length>\\0".',
      },
      {
        q: 'Which algorithm should I use instead?',
        a: 'SHA-256. Every platform has it, and it has no known weaknesses. The comparison table shows it for the same input.',
      },
    ],
    related: ['sha256-hash-generator', 'md5-hash-generator', 'sha512-hash-generator', 'hmac-generator'],
    updated: UPDATED,
  },
  {
    slug: 'sha256-hash-generator',
    title: 'SHA-256 Hash Generator',
    h1: 'SHA-256 hash generator',
    description:
      'SHA-256 hash generator for text or files with WebCrypto. Verify a download by pasting the SHA-256 checksum that its publisher lists.',
    keywords: ['sha256 online', 'sha-256 checksum', 'verify sha256', 'file integrity check'],
    category: 'security',
    icon: 'ShieldCheck',
    popular: true,
    accepts: [],
    faqs: [
      {
        q: 'How do I verify a download with SHA-256?',
        a: 'Drop the file on the File tab, paste the checksum from the publisher into the compare box, and look for the match banner. Case and spaces are ignored.',
      },
      {
        q: 'Does a matching checksum prove the file is safe?',
        a: 'No. It shows that the bytes are the ones that were hashed. An attacker who controls the download page can change both the file and the checksum, so check a signature if there is one.',
      },
      {
        q: 'Is SHA-256 good for storing passwords?',
        a: 'No. It is too fast: a GPU tries billions of guesses per second. Use bcrypt, scrypt or Argon2 with a salt for each user.',
      },
      {
        q: 'Why is a big file slower here than on the command line?',
        a: 'Command-line tools use the SHA instructions of your processor, and WebAssembly cannot.',
      },
      {
        q: 'Is SHA-256 the same as SHA-2?',
        a: 'SHA-2 is the family. SHA-256, SHA-384 and SHA-512 are its members. SHA-3 is a separate, newer design.',
      },
    ],
    related: ['sha512-hash-generator', 'md5-hash-generator', 'hmac-generator', 'file-hash-checker'],
    updated: UPDATED,
  },
  {
    slug: 'sha512-hash-generator',
    title: 'SHA-512 Hash Generator',
    h1: 'SHA-512 hash generator',
    description:
      'SHA-512 hash generator for 512-bit SHA-2 digests of text or files, with an expected-value check and the other hash algorithms next to it.',
    keywords: ['sha512 online', 'sha-512 checksum', 'sha2 512', 'long hash generator'],
    category: 'security',
    icon: 'Lock',
    accepts: [],
    faqs: [
      {
        q: 'Is SHA-512 slower than SHA-256?',
        a: 'On 64-bit hardware it is often faster. Where the CPU has SHA-256 instructions, and on 32-bit devices, SHA-256 is faster.',
      },
      {
        q: 'Do I need 512 bits of digest?',
        a: 'Rarely. SHA-256 is strong enough for file checks. People choose SHA-512 for long-term archives and compliance rules.',
      },
      {
        q: 'How long is the output?',
        a: '128 hexadecimal characters. If a field rejects it, it probably expects SHA-256, which has 64.',
      },
      {
        q: 'Can I hash a file?',
        a: 'Yes, on the File tab. The result is the same as from sha512sum.',
      },
    ],
    related: ['sha256-hash-generator', 'sha1-hash-generator', 'md5-hash-generator', 'hmac-generator'],
    updated: UPDATED,
  },
  {
    slug: 'crc32-calculator',
    title: 'CRC32 Calculator',
    h1: 'CRC-32 checksum calculator',
    description:
      'CRC32 calculator for the CRC-32 checksum of text or a file, in hex and decimal. ZIP archives and PNG chunks use this checksum to detect corruption.',
    keywords: ['crc32 online', 'crc checksum', 'zip crc', 'crc-32 hex'],
    category: 'security',
    icon: 'CircleDot',
    accepts: [],
    faqs: [
      {
        q: 'Which CRC-32 variant is this?',
        a: 'The IEEE 802.3 polynomial 0xEDB88320, reflected, with an initial and final value of 0xFFFFFFFF. ZIP, gzip, PNG and Ethernet use it. CRC-32C (Castagnoli) has a different polynomial and gives different results.',
      },
      {
        q: 'Is a CRC a hash?',
        a: 'No. It is an error-detecting code. It finds accidental errors, but it is easy to make a different file with the same CRC.',
      },
      {
        q: 'Why does my ZIP tool show a different value?',
        a: 'The CRC of a ZIP entry covers the uncompressed contents of one file in the archive. Extract that file first, then calculate its CRC.',
      },
      {
        q: 'Hex or decimal: which do I need?',
        a: 'Most tools print hex, as eight lowercase characters. Some libraries give a decimal integer. The tool shows both.',
      },
    ],
    related: ['md5-hash-generator', 'sha256-hash-generator', 'file-hash-checker', 'hmac-generator'],
    updated: UPDATED,
  },
  {
    slug: 'hmac-generator',
    title: 'HMAC Generator',
    h1: 'HMAC generator',
    description:
      'HMAC generator for HMAC-SHA1, SHA-256, SHA-384 and SHA-512 codes from a secret key and a message, in hex or Base64, to debug webhook signatures.',
    keywords: ['hmac sha256', 'webhook signature', 'hmac online', 'stripe signature verify'],
    category: 'security',
    icon: 'KeySquare',
    accepts: [],
    faqs: [
      {
        q: 'What does HMAC add to a plain hash?',
        a: 'A key. Anyone can compute the SHA-256 of a message, but only someone with the shared secret can make a valid HMAC.',
      },
      {
        q: 'Why does my webhook signature not match?',
        a: 'Usually the message bytes are different. Sign the raw body before any JSON parsing, with any trailing newline. Many providers also put a timestamp and a dot before the payload.',
      },
      {
        q: 'Which key format should I pick?',
        a: 'The format the provider gave you. Stripe and GitHub secrets are UTF-8 text. A binary key, such as one from AWS, goes in as hex or Base64.',
      },
      {
        q: 'Is it safe to paste a production signing secret here?',
        a: 'The secret stays in the tab. Still, use a test key if you can, because a person or a screenshot can capture what is on your screen.',
      },
      {
        q: 'Should I compare signatures with a simple equality check?',
        a: 'Not in production code. Use a constant-time comparison, so that the response time does not reveal the signature.',
      },
    ],
    related: ['sha256-hash-generator', 'totp-generator', 'jwt-decoder', 'md5-hash-generator'],
    updated: UPDATED,
  },

  /* ------------------------------------------------------------------ */
  /* 67 · TOTP / HOTP                                                    */
  /* ------------------------------------------------------------------ */
  {
    slug: 'totp-generator',
    title: 'TOTP Generator',
    h1: 'TOTP / 2FA code generator',
    description:
      'TOTP generator for a 2FA secret, its enrollment QR code and the live 30-second code. It also verifies codes, works offline and stores nothing.',
    keywords: ['2fa code generator', 'totp online', 'authenticator code', 'otpauth qr'],
    category: 'security',
    icon: 'ShieldCheck',
    popular: true,
    faqs: [
      {
        q: 'Is it safe to put a 2FA secret into a web page?',
        a: 'The secret does not leave this tab, and the page also works offline. You can check the Network panel of your browser. Do not paste a live secret into a page that you cannot check.',
      },
      {
        q: 'Why does my code differ from my phone?',
        a: 'The clocks or the settings differ. A code depends on the current 30-second window. Also check the digits and the algorithm: Google Authenticator supports only SHA1 with 6 digits.',
      },
      {
        q: 'What is inside the otpauth:// URI?',
        a: 'The Base32 secret, the issuer and account labels, the algorithm, the digit count and the period.',
      },
      {
        q: 'How is the code calculated?',
        a: 'Divide the Unix time by 30, compute the HMAC of that counter with the secret, truncate it to a 31-bit number and take it modulo 10⁶ (RFC 6238).',
      },
      {
        q: 'Does this replace my authenticator app?',
        a: 'No. The page does not save the secret. Use it to test an integration or check a code.',
      },
    ],
    related: ['hotp-generator', 'base32-encoder-decoder', 'hmac-generator', 'qr-code-generator'],
    updated: UPDATED,
  },
  {
    slug: 'hotp-generator',
    title: 'HOTP Generator',
    h1: 'HOTP counter-based code generator',
    description:
      'HOTP generator for RFC 4226 counter-based one-time passwords. Step the counter by hand and resynchronize a token that drifted with a look-ahead check.',
    keywords: ['hotp online', 'rfc 4226', 'counter otp', 'yubikey oath hotp'],
    category: 'security',
    icon: 'KeyRound',
    faqs: [
      {
        q: 'How is HOTP different from TOTP?',
        a: 'The HOTP counter goes up only when a code is generated. The TOTP counter comes from the clock. So an HOTP token needs no clock, and its codes stay valid until they are used.',
      },
      {
        q: 'What is counter drift and how do I fix it?',
        a: 'If a token generates codes that nobody submits, its counter gets ahead of the server. Servers therefore accept some of the next counters. This page checks ten steps ahead and shows the value to set.',
      },
      {
        q: 'Which is more secure?',
        a: 'A TOTP code expires in under a minute, but an intercepted HOTP code works until it is used. HOTP has no clock problems. Most services use TOTP.',
      },
      {
        q: 'Can I use an existing YubiKey OATH secret?',
        a: 'Yes, if you have the Base32 secret. You cannot read the secret out of the YubiKey.',
      },
    ],
    related: ['totp-generator', 'base32-encoder-decoder', 'hmac-generator', 'password-generator'],
    updated: UPDATED,
  },

  /* ------------------------------------------------------------------ */
  /* 68 · Subnetting family                                              */
  /* ------------------------------------------------------------------ */
  {
    slug: 'subnet-calculator',
    title: 'Subnet Calculator',
    h1: 'IP subnet and CIDR calculator',
    description:
      'Subnet calculator for IPv4 and IPv6: mask, wildcard, network, broadcast, host range and count, a binary view, VLSM splits and cloud reserved hosts.',
    keywords: ['cidr calculator', 'subnet mask calculator', 'vlsm', 'ipv6 subnet'],
    category: 'dev',
    icon: 'Network',
    popular: true,
    faqs: [
      {
        q: 'Why does a /24 give 254 usable hosts, not 256?',
        a: 'The first address identifies the network and the last is the broadcast address. 256 minus 2 is 254.',
      },
      {
        q: 'Why does AWS say my /24 has 251 hosts?',
        a: 'AWS reserves five addresses in each subnet: the network address, the router, a DNS resolver, one for future use, and the broadcast address. Azure also reserves five, and Google Cloud four. Cloud mode counts five.',
      },
      {
        q: 'Is a /31 really usable?',
        a: 'Yes, on point-to-point links. RFC 3021 makes both addresses usable, because a link between two nodes needs no broadcast address.',
      },
      {
        q: 'Does this look up who owns an address?',
        a: 'No. Use the IP address lookup to find the network and country of an address.',
      },
      {
        q: 'How do I plan a VLSM split?',
        a: 'Take the largest subnet from the start of the block, then the next size from what is left. The split table lists each subnet at a chosen prefix.',
      },
    ],
    related: ['cidr-to-ip-range', 'ip-range-to-cidr', 'ipv4-to-binary', 'number-base-converter'],
    updated: UPDATED,
  },
  {
    slug: 'cidr-to-ip-range',
    title: 'CIDR to IP Range',
    h1: 'CIDR to IP range',
    description:
      'CIDR to IP range: expand a CIDR block into its first and last address, host range, mask and total count for firewall rules and allowlists.',
    keywords: ['cidr to range', 'cidr expander', 'ip block range', 'firewall allowlist'],
    category: 'dev',
    icon: 'Route',
    faqs: [
      {
        q: 'What range does 10.0.0.0/8 cover?',
        a: '10.0.0.0 through 10.255.255.255, which is 16,777,216 addresses.',
      },
      {
        q: 'Does the range include the network and broadcast addresses?',
        a: 'The address range does, and the host range does not. A firewall rule usually needs the address range and a DHCP pool the host range.',
      },
      {
        q: 'Can I paste a dotted mask instead of a prefix?',
        a: 'Yes, 192.168.1.0/255.255.255.0 works. The tool rejects masks such as 255.0.255.0, which are not valid CIDR.',
      },
      {
        q: 'What does /32 mean in a rule?',
        a: 'One address. The IPv6 equivalent is /128.',
      },
    ],
    related: ['subnet-calculator', 'ip-range-to-cidr', 'ipv4-to-binary', 'chmod-calculator'],
    updated: UPDATED,
  },
  {
    slug: 'ip-range-to-cidr',
    title: 'IP Range to CIDR',
    h1: 'IP range to CIDR',
    description:
      'IP range to CIDR: convert a start and end address into the smallest exact set of CIDR blocks for security groups, firewalls and route tables.',
    keywords: ['range to cidr', 'ip range converter', 'cidr aggregation', 'summarise ip range'],
    category: 'dev',
    icon: 'Waypoints',
    faqs: [
      {
        q: 'Why does one range need several CIDR blocks?',
        a: 'A CIDR block must start at a multiple of its own size, and few ranges do. The tool finds the smallest set of blocks that covers the range.',
      },
      {
        q: 'Is the result exact?',
        a: 'Yes. The blocks cover the whole range and no address outside it.',
      },
      {
        q: 'Why do I need this for AWS?',
        a: 'Security groups, NACLs and route tables accept only CIDR.',
      },
      {
        q: 'What if the end address is before the start?',
        a: 'You get an error. Swap the two values, or check each octet for a typo.',
      },
    ],
    related: ['cidr-to-ip-range', 'subnet-calculator', 'ipv4-to-binary', 'crontab-generator'],
    updated: UPDATED,
  },
  {
    slug: 'ipv4-to-binary',
    title: 'IPv4 to Binary',
    h1: 'IPv4 address to binary',
    description:
      'IPv4 to binary converter: see an IPv4 address in binary, hex, octal and as a 32-bit integer, octet by octet, with the place-value arithmetic.',
    keywords: ['ip to binary', 'ipv4 binary converter', 'ip decimal integer', 'dotted binary'],
    category: 'dev',
    icon: 'Binary',
    faqs: [
      {
        q: 'Why convert an IP address to binary?',
        a: 'It shows how a subnet mask works: the network address keeps the bits where the mask has a 1.',
      },
      {
        q: 'What is the 32-bit integer form for?',
        a: 'Databases and logs often store an address as one unsigned integer, because it sorts and searches faster than text. 192.168.1.1 is 3232235777.',
      },
      {
        q: 'Why are there always eight bits per octet?',
        a: 'Each octet is one byte. Its maximum is 255, because eight ones are 2⁸ − 1.',
      },
      {
        q: 'Does it work for addresses with a prefix?',
        a: 'Yes. Add /24 or a dotted mask to see which bits the mask fixes.',
      },
    ],
    related: ['subnet-calculator', 'decimal-to-binary', 'cidr-to-ip-range', 'binary-to-decimal'],
    updated: UPDATED,
  },

  /* ------------------------------------------------------------------ */
  /* 69-70 · Sysadmin calculators                                        */
  /* ------------------------------------------------------------------ */
  {
    slug: 'chmod-calculator',
    title: 'Chmod Calculator',
    h1: 'Chmod permissions calculator',
    description:
      'Chmod calculator: tick a permission grid to get the octal and symbolic mode, the setuid, setgid and sticky bits, and chmod commands to copy.',
    keywords: ['chmod 755', 'file permissions calculator', 'octal permissions', 'chmod symbolic'],
    category: 'dev',
    icon: 'FolderCog',
    faqs: [
      {
        q: 'What do 644 and 755 mean?',
        a: '644 is read and write for the owner and read for everyone else, the normal mode for a file. 755 adds execute for all, which scripts and directories need.',
      },
      {
        q: 'Why is 777 a bad idea?',
        a: 'Every account on the machine can then change the file, including a compromised web process. Change the owner with chown, or give write access to the group.',
      },
      {
        q: 'What does execute mean on a directory?',
        a: 'Permission to open the files in it. With read but not execute, you see only the names. With execute but not read, you can open a file only if you know its name.',
      },
      {
        q: 'When would I use the sticky bit?',
        a: 'On a shared writable directory such as /tmp. Users can create files there, but only the owner of a file can delete it.',
      },
      {
        q: 'What is the difference between chmod u+x and chmod u=rwx?',
        a: 'The plus form adds a permission and keeps the others. The equals form sets the class and clears anything not listed. This page generates the equals form.',
      },
    ],
    related: ['octal-to-text', 'crontab-generator', 'subnet-calculator', 'number-base-converter'],
    updated: UPDATED,
  },
  {
    slug: 'crontab-generator',
    title: 'Crontab Generator',
    h1: 'Crontab expression generator',
    description:
      'Crontab generator: build a cron expression from dropdowns, read it back in plain English, and see the next ten run times in any timezone.',
    keywords: ['cron generator', 'crontab builder', 'cron expression', 'cron schedule'],
    category: 'dev',
    icon: 'CalendarClock',
    faqs: [
      {
        q: 'What are the five fields, in order?',
        a: 'Minute, hour, day of month, month, day of week. In the last field, 0 and 7 both mean Sunday.',
      },
      {
        q: 'What happens when I set both day-of-month and day-of-week?',
        a: 'The job runs when either one matches, so 0 0 13 * 5 runs on every 13th and on every Friday. For "Friday the 13th", the command itself must check the day of week.',
      },
      {
        q: 'Which timezone does cron use?',
        a: 'The timezone of the server, unless a CRON_TZ line sets another. Pick the server timezone in the selector to preview the run times.',
      },
      {
        q: 'Why does my job not run even though the schedule is right?',
        a: 'Usually the environment: cron runs with a minimal PATH and no shell profile. Use absolute paths, and send the output to a log so that you can see errors.',
      },
      {
        q: 'Is Quartz cron the same thing?',
        a: 'No. Quartz adds a seconds field, uses ? in one of the day fields, and numbers weekdays 1-7 from Sunday. Quartz mode here adds the seconds field, but run times use Unix rules.',
      },
    ],
    related: ['cron-expression-parser', 'chmod-calculator', 'subnet-calculator', 'ip-range-to-cidr'],
    updated: UPDATED,
  },
]
