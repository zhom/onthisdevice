import type { Tool } from './types'

export const tools: Tool[] = [
  {
    slug: 'password-generator',
    title: 'Password Generator',
    h1: 'Strong random password generator',
    description:
      'Password generator for strong random passwords. Set the length and character types, make many at once, and see the entropy in bits for each setting.',
    keywords: [
      'strong password generator',
      'random password generator',
      'secure password generator',
      'password creator',
      'generate password online',
      'bulk password generator',
      'password entropy calculator',
      '16 character password',
    ],
    category: 'security',
    icon: 'KeyRound',
    popular: true,
    faqs: [
      {
        q: 'Is it safe to use an online password generator?',
        a: 'Here the passwords come from the secure random generator of your browser, and they are not sent or saved. To check, open the network panel of your browser and generate some passwords.',
      },
      {
        q: 'How long should a password be?',
        a: 'At least 16 characters from a mixed alphabet. Use 20 or more for email, banking and the master password of your password manager. Four more characters add more strength than adding symbols.',
      },
      {
        q: 'How are the passwords generated?',
        a: 'With crypto.getRandomValues. The output of Math.random can be predicted from a few values. The tool also discards random values that would make some characters more likely than others.',
      },
      {
        q: 'What does the entropy figure mean?',
        a: 'Each extra bit doubles the work of an attacker. Under 28 bits is easy to break, 60 is fair, and 80 or more resists offline cracking with current hardware.',
      },
      {
        q: 'Does the password stay on the clipboard?',
        a: 'The copy button overwrites the clipboard after 45 seconds.',
      },
    ],
    related: [
      'passphrase-generator',
      'password-strength-checker',
      'pin-generator',
      'random-string-generator',
      'uuid-generator',
      'encrypt-decrypt-text',
    ],
    updated: '2026-11-01',
  },
  {
    slug: 'passphrase-generator',
    title: 'Passphrase Generator',
    h1: 'Diceware passphrase generator',
    description:
      'Passphrase generator that picks random words from a 1,024-word diceware list. Choose the word count, separator and capitals, and see the entropy in bits.',
    keywords: [
      'diceware generator',
      'random word password',
      'memorable password generator',
      'xkcd password generator',
      'passphrase creator',
      'four word password',
      'word based password',
    ],
    category: 'security',
    icon: 'Dices',
    faqs: [
      {
        q: 'How many words do I need?',
        a: 'Four words (40 bits) are enough for a login that limits attempts. Use five or six (50 or 60 bits) for a password manager, a disk or a backup that an attacker could copy.',
      },
      {
        q: 'Does it help to keep the word list secret?',
        a: 'No. The strength comes from the random selection, so the list can be public. You can download it here.',
      },
      {
        q: 'Why is a passphrase better than a word with symbols?',
        a: '"P@ssw0rd!" is a dictionary word with substitutions that cracking software tries first: about 15 bits. Five random words are 50 bits and easier to remember.',
      },
      {
        q: 'Do capital letters make it stronger?',
        a: 'No. An attacker applies the same rule, so the bits on the page do not count it. The option is for login forms that require a capital letter.',
      },
      {
        q: 'Which separator should I use?',
        a: 'Hyphens are easy to read, and some forms reject spaces. You can also use dots, underscores, nothing or your own text. The separator adds no strength.',
      },
    ],
    related: [
      'password-generator',
      'password-strength-checker',
      'random-string-generator',
      'encrypt-decrypt-text',
      'pin-generator',
    ],
    updated: '2026-11-01',
  },
  {
    slug: 'password-strength-checker',
    title: 'Password Strength Checker',
    h1: 'Password strength checker and crack-time estimator',
    description:
      'Password strength checker that finds dictionary words, keyboard runs, dates and leetspeak in a password, then estimates crack times at four attack speeds.',
    keywords: [
      'password strength test',
      'how strong is my password',
      'password entropy checker',
      'crack time calculator',
      'password checker',
      'test password security',
      'password meter',
    ],
    category: 'security',
    icon: 'Gauge',
    popular: true,
    faqs: [
      {
        q: 'Is it safe to type my real password in here?',
        a: 'The page does not send or save it. If you prefer, type a password with the same length and the same mix of words, digits and symbols.',
      },
      {
        q: 'Why is my score lower here than on other sites?',
        a: 'Most meters count character types and length, so "P@ssw0rd1" gets a good score. This checker looks for the patterns that a cracker uses: breached passwords, words, leetspeak, keyboard runs, repeats and dates.',
      },
      {
        q: 'What is the difference between naive and adjusted entropy?',
        a: 'Naive entropy assumes that each character was chosen at random. Adjusted entropy takes known patterns into account. For a password that a person made up, the adjusted figure is usually far lower, and it is the one to use.',
      },
      {
        q: 'Where do the crack times come from?',
        a: 'The number of guesses is divided by an attack rate, then halved, because on average an attacker finds a password halfway through. The four rates are a login form with a limit, an API without one, a slow hash such as bcrypt, and eight GPUs against unsalted SHA-1.',
      },
      {
        q: 'How big is the dictionary it checks against?',
        a: 'About 1,500 entries: common breached passwords, English words, first names, months, cities and teams. An attacker uses tens of millions, so your password can be weaker than the number shown.',
      },
    ],
    related: [
      'password-generator',
      'passphrase-generator',
      'encrypt-decrypt-text',
      'pin-generator',
      'hash-generator',
    ],
    updated: '2026-11-01',
  },
  {
    slug: 'random-string-generator',
    title: 'Random String Generator',
    h1: 'Random string generator',
    description:
      'Generate random strings from hex, base64url, alphanumeric or custom character sets, in bulk, with prefixes, suffixes and an exact entropy readout.',
    keywords: [
      'random string generator',
      'random hex generator',
      'api key generator',
      'random token generator',
      'random alphanumeric',
      'base64url generator',
      'random character generator',
      'nonce generator',
    ],
    category: 'security',
    icon: 'Shuffle',
    faqs: [
      {
        q: 'Can I use these as API keys or session tokens?',
        a: 'Yes, if they are long enough. A 32-character base64url string has 192 bits, and 22 characters have 132 bits. They come from the secure random generator of your browser.',
      },
      {
        q: 'Why does the tool remove duplicate characters from a custom set?',
        a: 'A character listed twice would come up twice as often, which lowers the entropy.',
      },
      {
        q: 'What does "exclude ambiguous characters" remove?',
        a: 'i, I, l, L, 1, |, o, O and 0, which people confuse when they read a code. The alphabet gets smaller, so add a couple of characters to the length.',
      },
      {
        q: 'Do the prefix and suffix add strength?',
        a: 'No. Only the random part adds entropy. A prefix such as sk_live_ makes keys easy to recognize in logs.',
      },
    ],
    related: [
      'password-generator',
      'uuid-generator',
      'passphrase-generator',
      'pin-generator',
      'hash-generator',
      'base64-encoder-decoder',
    ],
    updated: '2026-11-01',
  },
  {
    slug: 'pin-generator',
    title: 'PIN Generator',
    h1: 'Random PIN generator',
    description:
      'PIN generator for random 4 to 12 digit codes, in bulk. An optional filter rejects birthdays, years, repeats, runs and the codes that thieves try first.',
    keywords: [
      'random pin generator',
      '4 digit pin generator',
      '6 digit pin generator',
      'secure pin code',
      'random number code',
      'atm pin generator',
      'phone passcode generator',
    ],
    category: 'security',
    icon: 'LockKeyhole',
    faqs: [
      {
        q: 'Which PINs does the weak-pattern filter reject?',
        a: 'One repeated digit, runs like 1234 or 9876, repeated blocks like 1212, palindromes, thirty very common codes, and years and dates. The page lists the rules for the length you picked and how many codes they remove.',
      },
      {
        q: 'Does filtering weak PINs make the result less random?',
        a: 'No. The tool draws again when a code is rejected, so each allowed PIN is equally likely. The entropy figure counts only the allowed codes.',
      },
      {
        q: 'Is a four-digit PIN enough?',
        a: 'Only where something limits the attempts, such as three tries at a cash machine. If someone can try codes without a limit, use a password.',
      },
      {
        q: 'Why should I avoid dates?',
        a: 'Thieves try them first, because a stolen wallet usually contains a date of birth. Dates cover only about 700 of the 10,000 four-digit codes.',
      },
    ],
    related: [
      'password-generator',
      'random-string-generator',
      'passphrase-generator',
      'password-strength-checker',
    ],
    updated: '2026-11-01',
  },
  {
    slug: 'encrypt-decrypt-text',
    title: 'Encrypt & Decrypt Text',
    h1: 'Encrypt and decrypt text with AES-256',
    description:
      'Encrypt and decrypt text with a password in your browser. AES-256-GCM with PBKDF2 makes one base64 block that you can paste into an email or a chat.',
    keywords: [
      'aes encryption online',
      'encrypt text with password',
      'decrypt text online',
      'aes 256 gcm',
      'text encryption tool',
      'password based encryption',
      'encrypt message',
      'pbkdf2',
    ],
    category: 'security',
    icon: 'Lock',
    popular: true,
    faqs: [
      {
        q: 'How does the encryption work?',
        a: 'PBKDF2-HMAC-SHA256 turns your password into a 256-bit key with 200,000 iterations and a new 16-byte salt. AES-256-GCM encrypts the text with a new 12-byte nonce. The page shows the byte layout of the result, so you can decrypt it with other software.',
      },
      {
        q: 'What happens if I lose the password?',
        a: 'The text cannot be recovered. There is no reset link or recovery key. Save the password in a password manager before you close the page.',
      },
      {
        q: 'Why does decryption not tell me whether the password was wrong or the text was damaged?',
        a: 'AES-GCM cannot tell the two apart. It only checks that the key and the bytes match. This also means that nobody can change your text without detection.',
      },
      {
        q: 'Can it replace a full encryption program?',
        a: 'No. It is for a short secret that you send through a channel you do not trust. It has no public keys, signatures or key management.',
      },
      {
        q: 'Can I send the output over email or chat?',
        a: 'Yes. The result is plain text, and decryption ignores added line breaks. Send the password through a different channel.',
      },
    ],
    related: [
      'password-generator',
      'passphrase-generator',
      'file-hash-checker',
      'base64-encoder-decoder',
      'hash-generator',
      'password-strength-checker',
    ],
    updated: '2026-11-01',
  },
  {
    slug: 'file-hash-checker',
    title: 'File Hash Checker',
    h1: 'File hash checker: verify a download’s checksum',
    description:
      'File hash checker for SHA-256, SHA-512, SHA-1 and MD5. Compare a download with its published checksum. Large files are read in 4 MB slices.',
    keywords: [
      'checksum verifier',
      'sha256 file hash',
      'verify download checksum',
      'md5 checksum',
      'file hash calculator',
      'sha256sum online',
      'iso checksum check',
      'file integrity check',
    ],
    category: 'security',
    icon: 'FileCheck2',
    accepts: ['any'],
    faqs: [
      {
        q: 'Is there a file size limit?',
        a: 'No. The tool reads the file in slices, so memory use stays low even for a 40 GB file. You can cancel at any time.',
      },
      {
        q: 'Why check the file here and not on a site with an upload?',
        a: 'The file stays on your device, so you do not give it to another server or wait for an upload.',
      },
      {
        q: 'How do I paste the expected checksum?',
        a: 'A bare hex string, a full sha256sum line such as "9fdc…  ubuntu.iso", a BSD-style "SHA256 (file) = 9fdc…" line, or a colon-separated fingerprint. The tool finds the algorithm from the digest length.',
      },
      {
        q: 'The checksums do not match. What should I do?',
        a: 'Do not open the file. The download may be incomplete, from an older build or, in the worst case, changed by someone. Download it again from the original source and check it again.',
      },
      {
        q: 'Should I trust an MD5 or SHA-1 checksum?',
        a: 'For an accidentally corrupted download, yes. Not against tampering, because an attacker can make a different file with the same MD5 or SHA-1 digest. Use SHA-256 when the publisher offers it.',
      },
    ],
    related: [
      'file-integrity-comparison',
      'hash-generator',
      'encrypt-decrypt-text',
      'password-generator',
      'base64-encoder-decoder',
    ],
    updated: '2026-11-01',
  },
  {
    slug: 'file-integrity-comparison',
    title: 'File Comparison',
    h1: 'Compare two files byte for byte',
    description:
      'Compare two files byte for byte to see if they are identical. The tool shows both SHA-256 digests and the offset of the first byte that differs.',
    keywords: [
      'compare two files',
      'are these files identical',
      'file diff binary',
      'duplicate file checker',
      'byte comparison tool',
      'compare file hashes',
      'binary file compare',
    ],
    category: 'security',
    icon: 'GitCompare',
    accepts: ['any'],
    faqs: [
      {
        q: 'What does "byte-identical" mean?',
        a: 'The contents are the same. File names, folders, timestamps and permissions are ignored.',
      },
      {
        q: 'Why does it show the first different byte?',
        a: 'It hints at the cause. Offset zero usually means a different file or format. A difference deep in the file usually means an incomplete download, an added signature or a corrupted block.',
      },
      {
        q: 'Can it compare files that are too big to fit in memory?',
        a: 'Yes. Both files are read in slices, so memory use stays at a few megabytes. The speed depends on your disk.',
      },
      {
        q: 'The files look the same but the hashes differ. What changed?',
        a: 'Something you cannot see, such as a final newline, CRLF and LF line endings, metadata from the program that saved the file, or a different compression level. The position of the first difference helps you find it.',
      },
    ],
    related: [
      'file-hash-checker',
      'hash-generator',
      'diff-checker-code',
      'encrypt-decrypt-text',
      'password-generator',
    ],
    updated: '2026-11-01',
  },
]
