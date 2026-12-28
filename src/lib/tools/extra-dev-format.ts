import type { Tool } from './types'

/**
 * Round-2 batch `dev-format` — the "your paste never leaves this tab" cluster.
 *
 * 10 tools across 43 URLs. Every sibling slug is a first-class entry with its
 * own description and its own FAQs; the pages share a component but never share
 * body copy.
 */

const UPDATED = '2026-11-01'

export const tools: Tool[] = [
  /* ================================================================ */
  /* 51 · SQL formatter (+ sql-minify)                                */
  /* ================================================================ */
  {
    slug: 'sql-formatter',
    title: 'SQL Formatter',
    h1: 'SQL formatter and beautifier',
    description:
      'SQL formatter for Postgres, MySQL, T-SQL, Oracle, SQLite, Snowflake and BigQuery. It changes the whitespace and keyword case, and nothing else in the query.',
    keywords: [
      'sql beautifier',
      'format sql online',
      'sql pretty print',
      'postgres formatter',
      't-sql formatter',
      'sql indent',
    ],
    category: 'dev',
    icon: 'Database',
    popular: true,
    accepts: ['sql', 'txt'],
    faqs: [
      {
        q: 'Does the formatter change my query?',
        a: 'It changes only whitespace and, if you choose, the case of keywords. Strings, comments, quoted identifiers and parameters stay the same. If the tool cannot lay out a query, it tells you and leaves your input as it is.',
      },
      {
        q: 'Which dialect should I pick?',
        a: 'Pick the one you run. The dialect sets the keywords (such as QUALIFY, RETURNING and CONNECT BY), the comment syntax and the identifier quoting: backticks in MySQL and BigQuery, square brackets in T-SQL, double quotes elsewhere.',
      },
      {
        q: 'Can it handle a file with many statements?',
        a: 'Yes. The tool splits statements at each semicolon and can put a blank line between them. For a large file, load the .sql file with the button.',
      },
      {
        q: 'Why are my parentheses reported as unbalanced?',
        a: 'The number of opening and closing parentheses is different. Usually one is missing in a subquery or a CASE expression. The tool still gives output, but the indentation after that point can be wrong.',
      },
    ],
    related: ['sql-minify', 'json-validator', 'json-formatter', 'xml-formatter', 'diff-checker-code'],
    updated: UPDATED,
  },
  {
    slug: 'sql-minify',
    title: 'SQL Minifier',
    h1: 'Minify SQL to a single line',
    description:
      'SQL minifier that puts a query on one line for a config file, an env var or a log entry. You can remove comments, and the tokens do not change.',
    keywords: [
      'sql minifier',
      'sql one line',
      'compress sql',
      'remove sql comments',
      'sql to single line',
    ],
    category: 'dev',
    icon: 'Minimize2',
    accepts: ['sql', 'txt'],
    faqs: [
      {
        q: 'Why would I want SQL on one line?',
        a: 'To put a query in a YAML or JSON config field, in an environment variable, or in a single log line. It also makes two queries easy to compare.',
      },
      {
        q: 'Is minified SQL faster?',
        a: 'No. The database discards whitespace when it parses the query.',
      },
      {
        q: 'What happens to my comments?',
        a: 'By default they are removed, because a line comment would hide the rest of a one-line query. If you keep them, each line comment is followed by a newline, so the output is not strictly one line.',
      },
      {
        q: 'Do string literals change?',
        a: 'No. A quoted string stays the same, also with doubled quotes or Postgres dollar quoting. Only whitespace between tokens is removed.',
      },
    ],
    related: ['sql-formatter', 'json-minify', 'xml-minify', 'json-to-one-line'],
    updated: UPDATED,
  },

  /* ================================================================ */
  /* 52 · JSON validator family                                       */
  /* ================================================================ */
  {
    slug: 'json-validator',
    title: 'JSON Validator',
    h1: 'JSON validator with exact error positions',
    description:
      'JSON validator that shows the line, column and cause of each error. A repair button fixes trailing commas, single quotes and comments.',
    keywords: [
      'validate json',
      'json syntax checker',
      'json error line number',
      'fix json',
      'json parse error',
    ],
    category: 'dev',
    icon: 'CheckCheck',
    popular: true,
    accepts: ['json', 'txt'],
    faqs: [
      {
        q: 'How is this different from JSON.parse in a browser console?',
        a: 'The message of `JSON.parse` differs between browsers. This page says what it expected, what it found, and the line and column, and marks the character in the bad line.',
      },
      {
        q: 'What does the repair button change?',
        a: 'It removes a byte-order mark, comments and trailing commas, changes single quotes and typographic quotes to double quotes, puts quotes around bare keys, and replaces NaN, Infinity and undefined with null. It counts each change before you apply it and never changes text inside strings.',
      },
      {
        q: 'Why does it warn about duplicate keys when the JSON is valid?',
        a: 'Duplicate keys are legal JSON but usually a mistake. Parsers keep the last value and discard the earlier one without a warning.',
      },
      {
        q: 'What is the warning about large integers?',
        a: 'JavaScript rounds integers above 2^53, so a 19-digit database ID can change when it is parsed. Send large IDs as strings.',
      },
      {
        q: 'Does it validate against a JSON Schema?',
        a: 'No. This page checks syntax only. The JSON to JSON Schema generator makes a schema from a sample, which you can use with a validator such as Ajv.',
      },
    ],
    related: ['json-lint', 'json-formatter', 'json-minify', 'json-to-typescript', 'json-viewer'],
    updated: UPDATED,
  },
  {
    slug: 'json-lint',
    title: 'JSON Lint',
    h1: 'JSON lint: syntax and quality warnings',
    description:
      'JSON lint that reports syntax errors with the line and column, plus warnings for duplicate keys and integers too large for JavaScript.',
    keywords: ['jsonlint', 'json linter', 'lint json online', 'json quality check'],
    category: 'dev',
    icon: 'ScanText',
    accepts: ['json', 'txt'],
    faqs: [
      {
        q: 'What does linting add to validating?',
        a: 'Validation tells you if a parser accepts the document. Linting also flags content that parses but is probably a mistake: the same key twice in one object, and integers that JavaScript would round.',
      },
      {
        q: 'Does it enforce a style guide?',
        a: 'No. For consistent files in a repository, format them with a fixed indent and sorted keys.',
      },
      {
        q: 'Can I lint newline-delimited JSON (NDJSON)?',
        a: 'Not as one document, because JSON allows only one top-level value. Lint one line at a time, or put the lines in an array first.',
      },
      {
        q: 'What about JSON5 or JSONC?',
        a: 'They allow comments, trailing commas and other syntax that JSON does not, so errors here are expected. Use the repair button to make a strict JSON copy.',
      },
    ],
    related: ['json-validator', 'json-formatter', 'json-to-json-schema', 'yaml-to-json'],
    updated: UPDATED,
  },
  {
    slug: 'json-minify',
    title: 'JSON Minifier',
    h1: 'Minify JSON',
    description:
      'JSON minifier that removes all optional whitespace and shows the bytes saved. It parses the input first, so an error shows where the JSON is not valid.',
    keywords: ['json minifier', 'compress json', 'json compact', 'remove whitespace json'],
    category: 'dev',
    icon: 'Minimize2',
    accepts: ['json', 'txt'],
    faqs: [
      {
        q: 'How much smaller does JSON get?',
        a: 'Usually 15–30% for a formatted document, and more for deeply nested data with four-space indents. The figure for your file is above the output.',
      },
      {
        q: 'Will minifying make my API faster?',
        a: 'Not much. Gzip and Brotli already compress indentation very well. Minify for hard byte limits, such as a database column, a message-queue payload or a URL parameter.',
      },
      {
        q: 'Is minified JSON still valid?',
        a: 'Yes. Whitespace between tokens has no meaning in JSON, so both forms parse to the same value.',
      },
      {
        q: 'Does key order change?',
        a: 'No, unless you turn on the sort switch.',
      },
    ],
    related: ['json-formatter', 'json-validator', 'json-to-one-line', 'sql-minify', 'xml-minify'],
    updated: UPDATED,
  },
  {
    slug: 'json-to-one-line',
    title: 'JSON to One Line',
    h1: 'Convert JSON to one line',
    description:
      'Convert JSON to one line, with or without a space after each colon and comma, for log lines, environment variables and shell arguments.',
    keywords: [
      'json single line',
      'json one line converter',
      'flatten json formatting',
      'json for env variable',
    ],
    category: 'dev',
    icon: 'WrapText',
    accepts: ['json', 'txt'],
    faqs: [
      {
        q: 'How is this different from minifying?',
        a: 'Minifying removes every optional byte. One-line mode can keep a space after each colon and comma, which is easier to read. With that switch off, the output is the same.',
      },
      {
        q: 'Why do I need JSON on one line?',
        a: 'Log tools split a multi-line entry into separate records, environment variables need newlines escaped, and a shell argument is easier to quote without line breaks.',
      },
      {
        q: 'How do I get this into a shell command safely?',
        a: 'Put it in single quotes for bash and zsh: `curl -d \'{"a": 1}\'`. If the JSON contains a single quote, write it to a file and use `-d @file.json`.',
      },
      {
        q: 'Does it change any values?',
        a: 'No. A newline inside a string stays as the two characters \\n.',
      },
    ],
    related: ['json-minify', 'json-escape', 'json-formatter', 'json-validator'],
    updated: UPDATED,
  },
  {
    slug: 'json-escape',
    title: 'JSON Escape',
    h1: 'Escape a string for JSON',
    description:
      'Escape text for JSON. Turn any text, including a whole JSON document, into one escaped JSON string literal to put inside another payload.',
    keywords: [
      'escape json string',
      'json string escaper',
      'escape quotes for json',
      'stringify text',
    ],
    category: 'dev',
    icon: 'Quote',
    faqs: [
      {
        q: 'When do I need to escape JSON?',
        a: 'When a JSON string must contain quotes, backslashes or newlines, for example a JSON document inside a webhook payload, or a multi-line template in one field.',
      },
      {
        q: 'Which characters get escaped?',
        a: 'Double quotes, backslashes, and control characters such as newline, carriage return and tab. Other Unicode characters stay as they are.',
      },
      {
        q: 'Should I keep the surrounding quotes?',
        a: 'Keep them if you paste the result as a complete JSON value. Turn them off if the destination already has quotes.',
      },
      {
        q: 'Is this the same as URL encoding or HTML escaping?',
        a: 'No. JSON escaping uses backslashes, URL encoding uses %XX, and HTML escaping uses &entity;. Each works only in its own context.',
      },
    ],
    related: ['json-unescape', 'json-validator', 'url-encoder-decoder', 'html-entity-encoder'],
    updated: UPDATED,
  },
  {
    slug: 'json-unescape',
    title: 'JSON Unescape',
    h1: 'Unescape a JSON string',
    description:
      'Unescape a JSON string back into readable text: \\" becomes ", \\n becomes a real line break, and \\uXXXX becomes the character it names.',
    keywords: [
      'unescape json',
      'json string decoder',
      'remove backslashes json',
      'decode escaped json',
    ],
    category: 'dev',
    icon: 'TextQuote',
    faqs: [
      {
        q: 'What can I paste here?',
        a: 'A JSON string with or without its double quotes. If the result is a JSON document, open it in the validator to format it.',
      },
      {
        q: 'Why does it say my string is not valid?',
        a: 'Usually because of a single backslash. In JSON a backslash must be doubled, so a Windows path such as C:\\Users\\me is invalid. A missing end quote or a \\u escape without four hex digits also gives this error.',
      },
      {
        q: 'It says "that parsed to a JSON value, not a string". What does that mean?',
        a: 'You pasted a JSON object or array, which has nothing to unescape. Use the JSON validator or formatter.',
      },
      {
        q: 'Does it decode escaped emoji?',
        a: 'Yes. JSON escapes such characters as two \\u codes, and the tool joins them.',
      },
    ],
    related: ['json-escape', 'json-validator', 'json-formatter', 'url-encoder-decoder'],
    updated: UPDATED,
  },

  /* ================================================================ */
  /* 53 · XML formatter family                                        */
  /* ================================================================ */
  {
    slug: 'xml-formatter',
    title: 'XML Formatter',
    h1: 'XML formatter and pretty printer',
    description:
      'XML formatter that pretty-prints XML, SOAP, WSDL and config files with indentation and attribute wrapping. Mixed content stays as written.',
    keywords: [
      'xml beautifier',
      'format xml online',
      'pretty print xml',
      'soap formatter',
      'wsdl formatter',
    ],
    category: 'dev',
    icon: 'FileCode2',
    accepts: ['xml', 'svg', 'wsdl', 'xsd', 'rss'],
    faqs: [
      {
        q: 'Which parser does it use?',
        a: 'The XML parser of your browser.',
      },
      {
        q: 'Why is one of my elements left on a single line?',
        a: 'It has text and child elements together, as in `<p>An <em>important</em> note</p>`. New whitespace there would change the text, so the formatter leaves it as written and tells you.',
      },
      {
        q: 'Does it validate against a DTD or XSD?',
        a: 'No. It checks that the document is well-formed: tags matched and nested, attributes quoted, entities defined. For a schema, use a validator in your build.',
      },
      {
        q: 'What happens to comments, CDATA and processing instructions?',
        a: 'Comments stay by default, and a switch removes them. CDATA sections, processing instructions and the XML declaration stay the same.',
      },
    ],
    related: ['xml-validator', 'xml-minify', 'xml-viewer', 'xml-to-json', 'json-formatter'],
    updated: UPDATED,
  },
  {
    slug: 'xml-validator',
    title: 'XML Validator',
    h1: 'XML validator: check well-formedness',
    description:
      'XML validator that checks if a document is well-formed. It gives the line, column and a plain-English explanation of the first error.',
    keywords: [
      'validate xml',
      'xml syntax checker',
      'xml well formed',
      'xml error line',
      'check xml online',
    ],
    category: 'dev',
    icon: 'ShieldCheck',
    accepts: ['xml', 'xsd', 'wsdl'],
    faqs: [
      {
        q: 'What counts as an error?',
        a: 'Anything that makes the document not well-formed: a closing tag that does not match (XML is case-sensitive), an unquoted attribute value, a bare & or <, an undefined entity such as &nbsp;, or more than one root element.',
      },
      {
        q: 'Why does &nbsp; fail?',
        a: 'XML has only five named entities: &amp; &lt; &gt; &quot; and &apos;. HTML entities such as &nbsp; are not defined. Use the numeric reference, for example &#160; for a non-breaking space.',
      },
      {
        q: 'The error mentions a namespace prefix that is not bound. What does that mean?',
        a: 'You used something like `<soap:Envelope>` without a matching `xmlns:soap="…"` declaration. Add the declaration on that element or a parent. This is common in a fragment copied from a larger document.',
      },
      {
        q: 'Does a pass mean my API will accept it?',
        a: 'No. The document parses, but the service can still require other elements or values.',
      },
    ],
    related: ['xml-formatter', 'xml-viewer', 'json-validator', 'xml-to-json'],
    updated: UPDATED,
  },
  {
    slug: 'xml-minify',
    title: 'XML Minifier',
    h1: 'Minify XML',
    description:
      'XML minifier that removes whitespace between elements and, if you choose, comments. It shows the size before and after, and the output is always valid.',
    keywords: ['xml minifier', 'compress xml', 'strip xml whitespace', 'remove xml comments'],
    category: 'dev',
    icon: 'Minimize2',
    accepts: ['xml'],
    faqs: [
      {
        q: 'Which whitespace is safe to remove?',
        a: 'Whitespace between elements, which is normally indentation. Whitespace in an element with text stays, and you can collapse it to one space. Check documents that use `xml:space="preserve"`.',
      },
      {
        q: 'How much does XML shrink?',
        a: 'Usually 20–50% for an indented document. The figure for your file is above the output.',
      },
      {
        q: 'Should I minify a sitemap or an RSS feed?',
        a: 'It is better to serve it with gzip or Brotli, which saves much more. Minify when there is a hard byte limit.',
      },
      {
        q: 'Are empty elements collapsed?',
        a: 'Yes, by default. `<a></a>` and `<a/>` are the same to a parser. Turn it off if the program that reads the file is not a real XML parser.',
      },
    ],
    related: ['xml-formatter', 'xml-validator', 'json-minify', 'sql-minify'],
    updated: UPDATED,
  },
  {
    slug: 'xml-viewer',
    title: 'XML Viewer',
    h1: 'XML tree viewer',
    description:
      'XML viewer that shows a large document as a collapsible tree of element names, attributes and text. Each branch opens from the keyboard.',
    keywords: ['xml tree viewer', 'browse xml online', 'xml explorer', 'open xml file'],
    category: 'dev',
    icon: 'ListTree',
    accepts: ['xml', 'svg', 'rss', 'atom'],
    faqs: [
      {
        q: 'How big a file can I open?',
        a: 'The limit is the memory of your device. A few tens of megabytes work in a desktop browser, and less on a phone. For a large file, use the file button.',
      },
      {
        q: 'Can I navigate it with the keyboard?',
        a: 'Yes. Tab moves between branches, and Enter or Space opens and closes them. Browser find (Ctrl+F / Cmd+F) searches the open branches.',
      },
      {
        q: 'Can I open all levels at once?',
        a: 'No, because that can freeze the page on a large document. The first two levels open automatically, and you open the others one at a time.',
      },
      {
        q: 'Where did the whitespace between my elements go?',
        a: 'The tree does not show text that is only whitespace, because it is normally indentation.',
      },
    ],
    related: ['xml-formatter', 'xml-validator', 'json-viewer', 'xml-to-json'],
    updated: UPDATED,
  },
  {
    slug: 'xml-escape',
    title: 'XML Escape',
    h1: 'Escape text for XML',
    description:
      'Escape text for XML: &, <, > and quotes become entity references, so a fragment is safe in element text or in an attribute value.',
    keywords: ['escape xml', 'xml entity encoder', 'escape ampersand xml', 'xml special characters'],
    category: 'dev',
    icon: 'Quote',
    faqs: [
      {
        q: 'Which characters have to be escaped in XML?',
        a: 'In element text, & and <. In an attribute value, also the quote character around it. > is usually not required, but the tool escapes it by default because `]]>` is not allowed in text.',
      },
      {
        q: 'Why are there only five entities?',
        a: 'XML defines only &amp; &lt; &gt; &quot; and &apos;. HTML entities such as &nbsp; break an XML parser, so use a numeric reference such as &#160;.',
      },
      {
        q: 'Should I escape non-ASCII characters?',
        a: 'No. XML is Unicode, normally UTF-8, so you can write accented letters, CJK text and emoji directly.',
      },
      {
        q: 'Is this the same as HTML escaping?',
        a: 'Almost. Text escaped for XML is also safe in HTML, but text escaped for HTML can contain entities that an XML parser rejects.',
      },
    ],
    related: ['xml-unescape', 'html-entity-reference', 'html-entity-encoder', 'xml-formatter'],
    updated: UPDATED,
  },
  {
    slug: 'xml-unescape',
    title: 'XML Unescape',
    h1: 'Unescape XML entities',
    description:
      'Unescape XML entities back into characters, including numeric forms such as &#160; and &#x00A0;, so that escaped markup is readable again.',
    keywords: [
      'unescape xml',
      'decode xml entities',
      'xml entity decoder',
      'convert &amp; back',
    ],
    category: 'dev',
    icon: 'TextQuote',
    faqs: [
      {
        q: 'Which entities are decoded?',
        a: 'The five XML entities, all decimal (&#160;) and hexadecimal (&#x00A0;) references, and common HTML entities such as nbsp, copy, mdash, curly quotes and currency signs. Unknown entities stay as written.',
      },
      {
        q: 'Why does my text contain &amp;amp;?',
        a: 'It was escaped twice. Unescape it twice, then fix the program that escapes it again.',
      },
      {
        q: 'Does unescaping make my markup unsafe?',
        a: 'Escape the result again before you put it into an XML document. Without that, a < or & in the text breaks the document.',
      },
      {
        q: 'Can I get the original XML back?',
        a: 'Yes, `&lt;a/&gt;` becomes `<a/>`. Paste the result into the XML validator to check it.',
      },
    ],
    related: ['xml-escape', 'xml-validator', 'html-entity-reference', 'ascii-table'],
    updated: UPDATED,
  },

  /* ================================================================ */
  /* 54 · XML ↔ JSON                                                  */
  /* ================================================================ */
  {
    slug: 'xml-to-json',
    title: 'XML to JSON Converter',
    h1: 'Convert XML to JSON',
    description:
      'Convert XML to JSON with a configurable attribute prefix, text key and forced-array rules. A note marks each place where the mapping loses data.',
    keywords: [
      'xml to json converter',
      'convert xml to json online',
      'soap to json',
      'xml json attributes',
    ],
    category: 'dev',
    icon: 'ArrowLeftRight',
    accepts: ['xml'],
    faqs: [
      {
        q: 'Why does the output have keys starting with @?',
        a: 'They were XML attributes: `<item id="1"/>` becomes `{"item": {"@id": "1"}}`. The prefix prevents a clash with a child element of the same name. You can change it to $, _ or other text.',
      },
      {
        q: 'A list with one item comes out as an object instead of an array. How do I fix it?',
        a: 'Enter the element names in the "always arrays" field, such as `item, book, entry`. They then become arrays even when there is only one.',
      },
      {
        q: 'What is lost in the conversion?',
        a: 'The position of text between elements, the order of siblings with different names, and comments and processing instructions unless you keep them. The tool tells you when this applies.',
      },
      {
        q: 'Should I convert numbers and booleans?',
        a: 'Only if you know your data. It turns "42" into 42 and "true" into true, which is wrong for zip codes, phone numbers and version strings. Values with leading zeros stay strings.',
      },
    ],
    related: ['json-to-xml', 'xml-formatter', 'json-formatter', 'json-to-typescript', 'csv-to-json'],
    updated: UPDATED,
  },
  {
    slug: 'json-to-xml',
    title: 'JSON to XML Converter',
    h1: 'Convert JSON to XML',
    description:
      'Convert JSON to XML. Prefixed keys become attributes, arrays repeat their element, and the tool renames illegal key names and lists each change.',
    keywords: [
      'json to xml converter',
      'convert json to xml online',
      'json xml attributes',
      'generate xml from json',
    ],
    category: 'dev',
    icon: 'ArrowLeftRight',
    accepts: ['json'],
    faqs: [
      {
        q: 'How do I make a JSON key become an attribute?',
        a: 'Put the attribute marker in front of it: `"@id": "1"` gives the attribute `id="1"`. You can change the marker in the options.',
      },
      {
        q: 'What happens to an array?',
        a: 'The element repeats: `{"items": {"item": [1, 2]}}` becomes two `<item>` elements inside `<items>`. A top-level array is wrapped in the root element.',
      },
      {
        q: 'Why was one of my keys renamed?',
        a: 'An XML element name cannot start with a digit or the letters "xml", or contain spaces and most punctuation. The tool replaces illegal characters with underscores and lists each rename.',
      },
      {
        q: 'Does the output have an XML declaration?',
        a: 'Yes, `<?xml version="1.0" encoding="UTF-8"?>` by default. Switch it off to make a fragment.',
      },
    ],
    related: ['xml-to-json', 'xml-formatter', 'json-validator', 'json-to-yaml'],
    updated: UPDATED,
  },

  /* ================================================================ */
  /* 55 · JSON to code                                                */
  /* ================================================================ */
  {
    slug: 'json-to-typescript',
    title: 'JSON to TypeScript',
    h1: 'Generate TypeScript interfaces from JSON',
    description:
      'Convert JSON to TypeScript interfaces. Paste an API response and get named interfaces with optional keys, union types and nested types from the data.',
    keywords: [
      'json to typescript interface',
      'generate typescript types from json',
      'json to ts',
      'typescript interface generator',
    ],
    category: 'dev',
    icon: 'FileCode',
    accepts: ['json'],
    faqs: [
      {
        q: 'How does it decide what is optional?',
        a: 'It compares the elements of an array. A key that only some of them have is marked with `?`, so paste several records if you can.',
      },
      {
        q: 'Where do the interface names come from?',
        a: 'From the key that holds the object, in PascalCase and singular for array elements: `line_items` gives `LineItem`. Objects with the same structure share one interface.',
      },
      {
        q: 'Why is a field typed `unknown[]`?',
        a: 'The array was empty in your sample. Paste a response with at least one element, or write the type yourself.',
      },
      {
        q: 'Can I trust the generated types?',
        a: 'Check them against the API documentation. They describe your sample, and a field that has a value there can be null in production.',
      },
    ],
    related: [
      'json-to-zod-schema',
      'json-to-go',
      'json-to-json-schema',
      'json-validator',
      'json-formatter',
    ],
    updated: UPDATED,
  },
  {
    slug: 'json-to-go',
    title: 'JSON to Go Struct',
    h1: 'Generate Go structs from JSON',
    description:
      'Convert JSON to Go structs with correct json tags, Go initialisms (ID, URL, API), int64 and float64 inference, and omitempty on optional keys.',
    keywords: [
      'json to go struct',
      'go struct generator',
      'json tags golang',
      'generate golang types from json',
    ],
    category: 'dev',
    icon: 'FileCode',
    accepts: ['json'],
    faqs: [
      {
        q: 'Does it follow Go naming conventions?',
        a: 'Yes. Field names are PascalCase with initialisms in capitals: `user_id` becomes `UserID` and `api_url` becomes `APIURL`. The json tag keeps the original key.',
      },
      {
        q: 'Why int64 and not int?',
        a: '`int` is 32-bit on some platforms, and a Unix timestamp in milliseconds does not fit. Change it if you know the range is small.',
      },
      {
        q: 'When do I get a pointer type?',
        a: 'When a value was sometimes null and nullable modeling is on. A `*string` can tell a missing value from an empty string. Slices and maps can already be nil.',
      },
      {
        q: 'What does omitempty do here?',
        a: 'It is added to keys that some records did not have, so they are left out when you marshal the struct. It also drops zeros, empty strings and false, so remove it where those values have a meaning.',
      },
    ],
    related: ['json-to-typescript', 'json-to-csharp', 'json-to-python-dataclass', 'json-validator'],
    updated: UPDATED,
  },
  {
    slug: 'json-to-zod-schema',
    title: 'JSON to Zod Schema',
    h1: 'Generate a Zod schema from JSON',
    description:
      'Convert JSON to a Zod schema with nested z.object() definitions, .optional() and .nullable() modifiers, and an inferred TypeScript type.',
    keywords: [
      'json to zod',
      'zod schema generator',
      'generate zod from json',
      'zod validation schema',
    ],
    category: 'dev',
    icon: 'ShieldCheck',
    accepts: ['json'],
    faqs: [
      {
        q: 'Why use a Zod schema and not a TypeScript interface?',
        a: 'An interface does not exist at runtime. A Zod schema checks the data when it arrives, so a change in the API gives a clear error. `z.infer` gives you the static type.',
      },
      {
        q: 'What does the generated code import?',
        a: "Only `import { z } from 'zod'`. Install Zod in your project.",
      },
      {
        q: 'Are integers distinguished from floats?',
        a: 'Yes. Whole numbers become `z.number().int()`. If the field is fractional in any record, `.int()` is left out.',
      },
      {
        q: 'How do I make the schema stricter?',
        a: 'Add the rules that a sample cannot show: `.email()`, `.uuid()`, `.min()`, `.max()`, `.datetime()`, and `z.enum([...])` for fixed values.',
      },
    ],
    related: ['json-to-typescript', 'json-to-json-schema', 'json-validator', 'json-formatter'],
    updated: UPDATED,
  },
  {
    slug: 'json-to-json-schema',
    title: 'JSON to JSON Schema',
    h1: 'Generate a JSON Schema from a sample',
    description:
      'JSON Schema generator that infers a draft 2020-12 schema from sample JSON, with types, required keys, nested object schemas and array item types.',
    keywords: [
      'json schema generator',
      'generate json schema from json',
      'draft 2020-12 schema',
      'infer json schema',
    ],
    category: 'dev',
    icon: 'Braces',
    accepts: ['json'],
    faqs: [
      {
        q: 'Which draft does it use?',
        a: 'Draft 2020-12, declared in `$schema`. Ajv and python-jsonschema support it.',
      },
      {
        q: 'Why is additionalProperties false?',
        a: 'So that an unexpected key fails validation. Delete the line if your API can add fields without notice.',
      },
      {
        q: 'How is "required" decided?',
        a: 'A key that is in every sample of an object is required. Paste several records for a better result.',
      },
      {
        q: 'What is not inferred?',
        a: 'Formats (email, uri, date-time), enums, ranges, patterns, titles and descriptions. Add them by hand.',
      },
    ],
    related: ['json-to-zod-schema', 'json-to-typescript', 'json-validator', 'json-lint'],
    updated: UPDATED,
  },
  {
    slug: 'json-to-python-dataclass',
    title: 'JSON to Python Dataclass',
    h1: 'Generate Python dataclasses from JSON',
    description:
      'Convert JSON to Python dataclasses with modern type hints, snake_case attribute names, and optional fields that default to None.',
    keywords: [
      'json to python class',
      'python dataclass generator',
      'json to dataclass',
      'generate python types from json',
    ],
    category: 'dev',
    icon: 'FileCode',
    accepts: ['json'],
    faqs: [
      {
        q: 'Which Python version does the output target?',
        a: 'Python 3.10 and later, because it uses `list[str]` and `X | None`.',
      },
      {
        q: 'What happens to a key that is not a valid identifier?',
        a: 'It becomes snake_case, with a trailing underscore if it is a Python keyword (`class` becomes `class_`). A comment on the same line shows the original key.',
      },
      {
        q: 'Do these classes read JSON automatically?',
        a: '`SomeClass(**data)` works for a flat object. For nested objects, build them yourself or use a library such as dacite, pydantic or mashumaro.',
      },
      {
        q: 'Why do optional fields come last?',
        a: 'Python gives a TypeError if a field without a default comes after one with a default.',
      },
    ],
    related: ['json-to-typescript', 'json-to-go', 'json-to-csharp', 'json-validator'],
    updated: UPDATED,
  },
  {
    slug: 'json-to-csharp',
    title: 'JSON to C# Classes',
    h1: 'Generate C# classes from JSON',
    description:
      'Convert JSON to C# classes with System.Text.Json attributes, PascalCase properties, nullable reference types and List<T> collections.',
    keywords: [
      'json to c# class',
      'csharp class generator',
      'json to poco',
      'system.text.json attributes',
    ],
    category: 'dev',
    icon: 'FileCode',
    accepts: ['json'],
    faqs: [
      {
        q: 'Which serializer do the attributes target?',
        a: 'System.Text.Json. For Newtonsoft.Json, replace `[JsonPropertyName("…")]` with `[JsonProperty("…")]` and change the using directive to `Newtonsoft.Json`.',
      },
      {
        q: 'Why long and double, not int and decimal?',
        a: 'JSON integers often exceed 32 bits, and most parsers read JSON numbers as doubles. For money, change the type to decimal, and if possible have the API send it as a string.',
      },
      {
        q: 'Do the properties handle nullable reference types?',
        a: 'Values that were null, and keys that some records did not have, get `?`. For the other reference types, the compiler warns under `<Nullable>enable</Nullable>` until you add `required` or a constructor.',
      },
      {
        q: 'Can I get records and not classes?',
        a: 'Not automatically. Change `class X { … }` to `record X(…)` with positional parameters, or change `set` to `init`.',
      },
    ],
    related: ['json-to-typescript', 'json-to-go', 'json-to-python-dataclass', 'json-validator'],
    updated: UPDATED,
  },

  /* ================================================================ */
  /* 56 · Markdown editor                                             */
  /* ================================================================ */
  {
    slug: 'markdown-editor',
    title: 'Markdown Editor',
    h1: 'Markdown editor with live preview',
    description:
      'Markdown editor with a synced live preview, GFM tables and task lists, a word count, optional autosave in this browser, and export to .md or .html.',
    keywords: [
      'markdown editor online',
      'markdown live preview',
      'gfm editor',
      'markdown writer',
      'md editor',
    ],
    category: 'data',
    icon: 'NotebookPen',
    popular: true,
    accepts: ['md', 'markdown', 'txt'],
    faqs: [
      {
        q: 'Where is my draft stored?',
        a: 'Nowhere, unless you turn on autosave. Then it is only in the localStorage of this browser. The panel shows the time of the last save and a "delete saved draft" button.',
      },
      {
        q: 'Which Markdown flavor does the preview use?',
        a: 'GitHub Flavored Markdown: CommonMark plus pipe tables, task lists, strikethrough, fenced code blocks and autolinks. An option treats a single newline as a line break, as GitHub comments do.',
      },
      {
        q: 'Is raw HTML in my Markdown rendered?',
        a: 'Only the safe parts. The preview removes scripts, styles, iframes, forms, event handlers and unsafe links. Your source does not change.',
      },
      {
        q: 'How do the two panes stay in sync?',
        a: 'When you scroll one pane, the other scrolls in proportion. In a document with a very tall image or code block, they can drift apart slightly.',
      },
      {
        q: 'Can I export to Word or PDF?',
        a: 'Use the print button and choose "Save as PDF", or use the Markdown to Word tool for a .docx file.',
      },
    ],
    related: [
      'markdown-to-html',
      'markdown-table-generator',
      'html-to-markdown',
      'markdown-to-pdf',
      'word-counter',
    ],
    updated: UPDATED,
  },

  /* ================================================================ */
  /* 57 · Markdown table family                                       */
  /* ================================================================ */
  {
    slug: 'markdown-table-generator',
    title: 'Markdown Table Generator',
    h1: 'Markdown table generator',
    description:
      'Markdown table generator with a spreadsheet-style grid. Paste from Excel, Sheets, CSV or HTML, set alignment, and export Markdown, CSV, HTML or JSON.',
    keywords: [
      'markdown table generator',
      'gfm table maker',
      'excel to markdown table',
      'markdown table editor',
    ],
    category: 'data',
    icon: 'Table',
    popular: true,
    faqs: [
      {
        q: 'Can I paste straight from Excel or Google Sheets?',
        a: 'Yes. The paste box detects tab, comma, semicolon and pipe separated values, HTML tables and Markdown tables, and shows the format next to the box.',
      },
      {
        q: 'How do I set column alignment?',
        a: 'Click the alignment button above a column to switch between left, center and right. This writes `:---`, `:---:` or `---:` into the separator row.',
      },
      {
        q: 'What if a cell contains a pipe character?',
        a: 'It is escaped as `\\|`. A newline inside a cell becomes `<br>`, because a Markdown table row cannot have several lines.',
      },
      {
        q: 'Does the padding matter?',
        a: 'Only for people who read the source, because the table looks the same when it is rendered. Turn it off for the smallest output.',
      },
      {
        q: 'Is my data saved?',
        a: 'Only if you turn on "keep this table on this device", which saves it in the localStorage of this browser. When you turn it off, the saved table is deleted.',
      },
    ],
    related: [
      'csv-to-markdown-table',
      'html-table-to-markdown',
      'markdown-table-to-csv',
      'markdown-editor',
      'csv-to-json',
    ],
    updated: UPDATED,
  },
  {
    slug: 'csv-to-markdown-table',
    title: 'CSV to Markdown Table',
    h1: 'Convert CSV to a Markdown table',
    description:
      'Convert CSV to a Markdown table. Paste comma, tab, semicolon or pipe separated values and get an aligned GFM table, with quoted fields parsed correctly.',
    keywords: [
      'csv to markdown',
      'convert csv to markdown table',
      'tsv to markdown',
      'spreadsheet to markdown',
    ],
    category: 'data',
    icon: 'TableProperties',
    faqs: [
      {
        q: 'Does it handle quoted fields?',
        a: 'Yes. A field in double quotes can contain commas, newlines and doubled quotes (RFC 4180).',
      },
      {
        q: 'How is the delimiter detected?',
        a: 'The tool picks the separator that gives the same number of columns in the first rows: comma, tab, semicolon or pipe.',
      },
      {
        q: 'My first row is data, not a header. What do I do?',
        a: 'Turn off "first row is a header" in the output options. The table then gets the headers `Column 1`, `Column 2` and so on, because a Markdown table needs a header row.',
      },
      {
        q: 'Can I edit before exporting?',
        a: 'Yes. Edit cells, delete columns or set the alignment in the grid before you copy the Markdown.',
      },
    ],
    related: [
      'markdown-table-generator',
      'markdown-table-to-csv',
      'csv-to-json',
      'excel-to-csv',
      'markdown-editor',
    ],
    updated: UPDATED,
  },
  {
    slug: 'html-table-to-markdown',
    title: 'HTML Table to Markdown',
    h1: 'Convert an HTML table to Markdown',
    description:
      'Convert an HTML table to Markdown. Paste a <table> and get a GFM table, with align attributes kept in the separator row and nested markup reduced to text.',
    keywords: [
      'html table to markdown',
      'convert table to markdown',
      'html to gfm table',
      'scrape table to markdown',
    ],
    category: 'data',
    icon: 'Table2',
    faqs: [
      {
        q: 'What should I paste?',
        a: 'The HTML source from `<table>`. In a browser, right-click the table, choose Inspect, and copy the outer HTML of the `<table>` element. If you copy the table from the page itself, use the CSV to Markdown Table tool.',
      },
      {
        q: 'What happens to formatting inside cells?',
        a: 'It becomes plain text. Bold, links and spans keep only their text, and a list or table inside a cell is not kept.',
      },
      {
        q: 'Are colspan and rowspan supported?',
        a: 'No, because Markdown tables do not support them. A merged cell becomes a single cell and the rest of the row shifts, so check the grid.',
      },
      {
        q: 'Does it keep the alignment?',
        a: 'Yes, from an `align` attribute on the header cells. For alignment set in CSS, use the buttons in the grid.',
      },
    ],
    related: [
      'markdown-table-generator',
      'html-to-markdown',
      'csv-to-markdown-table',
      'markdown-editor',
    ],
    updated: UPDATED,
  },
  {
    slug: 'markdown-table-to-csv',
    title: 'Markdown Table to CSV',
    h1: 'Convert a Markdown table to CSV',
    description:
      'Convert a Markdown table to CSV for Excel, Numbers or a script. Escaped pipes are restored, alignment markers are removed, and you pick the delimiter.',
    keywords: [
      'markdown to csv',
      'markdown table to excel',
      'convert md table to csv',
      'pipe table to csv',
    ],
    category: 'data',
    icon: 'FileSpreadsheet',
    faqs: [
      {
        q: 'What counts as a valid Markdown table?',
        a: 'A header row with cells between pipes, then a separator row of dashes with optional colons, then the body. If the separator row is missing or has a different number of cells, the tool tells you.',
      },
      {
        q: 'How do I open the result in Excel?',
        a: 'Download the CSV and open it. If your locale uses a comma as the decimal separator, choose the semicolon delimiter, or Excel puts every row in one column.',
      },
      {
        q: 'What happens to escaped pipes and <br> tags?',
        a: '`\\|` becomes a pipe inside the CSV field. `<br>` stays as text.',
      },
      {
        q: 'Can I get JSON instead?',
        a: 'Yes. Switch the output format to JSON, and each row becomes an object with the header cells as keys.',
      },
    ],
    related: [
      'markdown-table-generator',
      'csv-to-markdown-table',
      'csv-to-excel',
      'csv-to-json',
      'markdown-editor',
    ],
    updated: UPDATED,
  },

  /* ================================================================ */
  /* 58 · Colour pairs                                                */
  /* ================================================================ */
  {
    slug: 'hex-to-rgb-converter',
    title: 'HEX to RGB Converter',
    h1: 'HEX to RGB converter',
    description:
      'Convert HEX to RGB with a live swatch, alpha support and WCAG contrast ratios. Each other CSS notation for the color is listed, ready to copy.',
    keywords: ['hex to rgb', 'hex color to rgb', 'hex2rgb', 'convert hex to rgb css'],
    category: 'dev',
    icon: 'Palette',
    faqs: [
      {
        q: 'How does hex map to RGB?',
        a: 'Each pair of hex digits is one channel in base 16. `#2563eb` splits into 25, 63 and eb, which are 37, 99 and 235 in decimal. Three-digit shorthand doubles each digit: `#2ce` is `#22ccee`.',
      },
      {
        q: 'What does an eight-digit hex code mean?',
        a: 'The last pair is alpha, from 00 (transparent) to ff (opaque). `#2563eb80` is about 50% opacity.',
      },
      {
        q: 'Why does the page show contrast ratios?',
        a: 'They show whether white or black text is legible on the color. WCAG asks for 4.5:1 for body text and 3:1 for large text.',
      },
      {
        q: 'Can I paste a color name?',
        a: 'Yes, any of the 148 CSS named colors, such as `rebeccapurple` or `tomato`. The table also shows the nearest named color for any input.',
      },
    ],
    related: ['rgb-to-hex', 'hex-to-hsl', 'rgba-to-hex', 'color-converter', 'color-palette-generator'],
    updated: UPDATED,
  },
  {
    slug: 'rgb-to-hex',
    title: 'RGB to HEX Converter',
    h1: 'RGB to HEX converter',
    description:
      'RGB to HEX converter for rgb() and rgba() values. Alpha becomes the last pair of an 8-digit hex code, and each other CSS notation is ready to copy.',
    keywords: ['rgb to hex', 'rgb2hex', 'convert rgb to hex code', 'rgba to hex color'],
    category: 'dev',
    icon: 'Palette',
    faqs: [
      {
        q: 'What input formats are accepted?',
        a: '`rgb(37, 99, 235)`, the space syntax `rgb(37 99 235 / 50%)`, percentages, `rgba()` with a 0–1 alpha, and a bare triple such as `37, 99, 235`. Values outside 0–255 are limited to that range.',
      },
      {
        q: 'Why do designers still use hex?',
        a: 'It is shorter than `rgb(37, 99, 235)` and every design tool accepts it. Browsers treat the two the same.',
      },
      {
        q: 'Does converting lose precision?',
        a: 'Not for whole-number channels. Percentages and alpha are rounded: an alpha of 0.5 becomes 80 in hex, which is 50.2%.',
      },
      {
        q: 'When can I use three-digit hex?',
        a: 'When both digits of each channel match: `#2244cc` can be `#24c`, but `#2563eb` has no short form.',
      },
    ],
    related: ['hex-to-rgb-converter', 'hsl-to-hex', 'rgba-to-hex', 'color-converter'],
    updated: UPDATED,
  },
  {
    slug: 'hex-to-hsl',
    title: 'HEX to HSL Converter',
    h1: 'HEX to HSL converter',
    description:
      'Convert HEX to HSL to work in hue, saturation and lightness. In HSL, a tint and shade scale is one hue and saturation at a range of lightness values.',
    keywords: ['hex to hsl', 'convert hex to hsl css', 'hsl color converter', 'hex hsl'],
    category: 'dev',
    icon: 'Droplet',
    faqs: [
      {
        q: 'Why use HSL?',
        a: 'It is easy to change by hand. For a darker color, lower the lightness. For a muted one, lower the saturation.',
      },
      {
        q: 'How do I build a tint and shade scale?',
        a: 'Keep the hue and saturation and change the lightness in even steps, from 95% down to 15%. Lower the saturation slightly at both ends, where colors can look chalky or muddy.',
      },
      {
        q: 'What does the hue number mean?',
        a: 'A position on the color wheel in degrees: 0 red, 60 yellow, 120 green, 180 cyan, 240 blue, 300 magenta. Add 180 for the complementary color, or ±30 for analogous colors.',
      },
      {
        q: 'Is HSL the same as HSB or HSV?',
        a: 'No. HSL gives the pure hue at 50% lightness and white at 100%. HSV/HSB gives the pure hue at 100% brightness. The table shows both.',
      },
    ],
    related: ['hsl-to-hex', 'hex-to-rgb-converter', 'color-palette-generator', 'css-gradient-generator'],
    updated: UPDATED,
  },
  {
    slug: 'hsl-to-hex',
    title: 'HSL to HEX Converter',
    h1: 'HSL to HEX converter',
    description:
      'HSL to HEX converter for hsl() and hsla() values, with a live swatch. Hue wraps at 360, and each other CSS notation is listed next to the result.',
    keywords: ['hsl to hex', 'convert hsl to hex', 'hsla to hex', 'hsl color to hex code'],
    category: 'dev',
    icon: 'Droplet',
    faqs: [
      {
        q: 'What input does it accept?',
        a: '`hsl(221, 83%, 53%)`, the space syntax `hsl(221 83% 53% / 50%)`, `hsla()` with a 0–1 alpha, and a bare triple such as `221 83% 53%`. Hue wraps, so 380 is 20.',
      },
      {
        q: 'Why is my hex slightly different from the HSL I typed?',
        a: 'Hex has only whole-number channels, so the result is the nearest hex color. A hex color converted to HSL and back stays the same.',
      },
      {
        q: 'Should I use HSL or hex in my CSS?',
        a: 'Either. Browsers treat them the same. HSL is easier to change by hand, and hex is easier to copy between tools.',
      },
      {
        q: 'Can I convert to OKLCH?',
        a: 'Use the color converter on this site, which shows OKLCH for any color.',
      },
    ],
    related: ['hex-to-hsl', 'rgb-to-hex', 'color-converter', 'css-gradient-generator'],
    updated: UPDATED,
  },
  {
    slug: 'rgba-to-hex',
    title: 'RGBA to HEX Converter',
    h1: 'RGBA to HEX converter',
    description:
      'RGBA to HEX converter that keeps the alpha channel in an 8-digit hex code. It also shows the flat hex of the color composited onto a background.',
    keywords: [
      'rgba to hex',
      'rgba to hex with alpha',
      '8 digit hex',
      'convert transparency to hex',
    ],
    category: 'dev',
    icon: 'Blend',
    faqs: [
      {
        q: 'How is alpha written in hex?',
        a: 'As a fourth pair of digits: `#RRGGBBAA`. An alpha of 1 is `ff`, 0.5 is `80` and 0 is `00`. The short form is `#RGBA`.',
      },
      {
        q: 'Is 8-digit hex safe to use?',
        a: 'Yes, in every current browser. For very old ones, use `rgba()`.',
      },
      {
        q: 'Why does my semi-transparent color look different over a dark background?',
        a: 'Alpha blends the color with its background. For one fixed color, use the flat hex that this page shows for your background.',
      },
      {
        q: 'How do I convert a percentage opacity?',
        a: 'Divide by 100, multiply by 255 and convert to hex. Or set the percentage with the slider on this page.',
      },
    ],
    related: ['hex-to-rgb-converter', 'rgb-to-hex', 'hex-to-hsl', 'color-converter'],
    updated: UPDATED,
  },
  {
    slug: 'hex-to-cmyk',
    title: 'HEX to CMYK Converter',
    h1: 'HEX to CMYK converter',
    description:
      'Convert HEX to CMYK ink percentages for print with the standard formula. The result is an approximation, because a real separation needs an ICC profile.',
    keywords: ['hex to cmyk', 'rgb to cmyk', 'convert hex for print', 'cmyk color converter'],
    category: 'dev',
    icon: 'SwatchBook',
    faqs: [
      {
        q: 'How accurate is this conversion?',
        a: 'It uses the standard formula with no color profile, so it is a starting point. A real conversion depends on the ICC profile of the paper, ink and press.',
      },
      {
        q: 'Why does my bright screen color look dull in print?',
        a: 'CMYK ink cannot print some colors that a screen shows, mostly bright cyans, greens and oranges. They come out duller.',
      },
      {
        q: 'What is the K channel for?',
        a: 'Black. Equal amounts of cyan, magenta and yellow give a muddy brown and use three times as much ink, so black has its own ink.',
      },
      {
        q: 'What should I give my printer?',
        a: 'Ask them. Most commercial printers want a PDF with a specific output intent, or convert your RGB file themselves. Use these numbers only for an approximate match.',
      },
    ],
    related: ['hex-to-rgb-converter', 'hex-to-hsl', 'color-converter', 'color-palette-generator'],
    updated: UPDATED,
  },

  /* ================================================================ */
  /* 59 · CSS unit pairs                                              */
  /* ================================================================ */
  {
    slug: 'px-to-rem-converter',
    title: 'PX to REM Converter',
    h1: 'PX to REM converter',
    description:
      'Convert PX to REM at any root font size. Paste a stylesheet to change each px value at once, or look up a size in the 1–96 px reference table.',
    keywords: [
      'px to rem',
      'pixel to rem converter',
      'px rem calculator',
      'convert css px to rem',
      'rem calculator 16px',
    ],
    category: 'dev',
    icon: 'Ruler',
    popular: true,
    faqs: [
      {
        q: 'What is the px to rem formula?',
        a: 'rem = px ÷ root font size. With the browser default of 16 px, 24 px is 1.5 rem and 14 px is 0.875 rem.',
      },
      {
        q: 'Why use rem and not px?',
        a: 'rem follows the font size that a person sets in the browser, and px does not.',
      },
      {
        q: 'What does the bulk rewrite skip?',
        a: 'By default: zero values, 1–2 px values (usually thin borders), and `@media` queries. Each has a switch. Strings, comments and `url()` never change.',
      },
      {
        q: 'Should I set html { font-size: 62.5% } to make 1 rem = 10 px?',
        a: 'It makes the arithmetic easier, but you must then set the body text back to 1.6rem. If your project uses it, set the root font size here to 10. If not, leave it at 16.',
      },
      {
        q: 'Should I use rem for everything?',
        a: 'Use rem for type and spacing, px for thin borders, ch for line length, and % or fr for layout that fills its container.',
      },
    ],
    related: ['rem-to-px', 'px-to-em', 'px-to-pt', 'px-to-percent', 'css-gradient-generator'],
    updated: UPDATED,
  },
  {
    slug: 'rem-to-px',
    title: 'REM to PX Converter',
    h1: 'REM to PX converter',
    description:
      'Convert REM to PX at any root font size, to check the size of a design token on screen. The formula is px = rem × root font size.',
    keywords: ['rem to px', 'rem to pixel converter', 'convert rem to px', 'rem px calculator'],
    category: 'dev',
    icon: 'Ruler',
    faqs: [
      {
        q: 'What is the rem to px formula?',
        a: 'px = rem × root font size. At the 16 px default, 1.5 rem is 24 px and 0.875 rem is 14 px. Change the root field if your project sets another size on `html`.',
      },
      {
        q: 'Why convert rem to px?',
        a: 'To compare your CSS with a mockup in Figma or a screenshot, which use pixels, or to check that a button is large enough to tap.',
      },
      {
        q: 'Does the result change on a high-DPI screen?',
        a: 'No. On a 2× display, 24 CSS px are 48 device pixels with the same physical size.',
      },
      {
        q: 'What if a parent element sets a font size?',
        a: 'It has no effect on rem, which always uses the root element. For em, use the em converter.',
      },
    ],
    related: ['px-to-rem-converter', 'em-to-px', 'px-to-pt', 'px-to-percent'],
    updated: UPDATED,
  },
  {
    slug: 'px-to-em',
    title: 'PX to EM Converter',
    h1: 'PX to EM converter',
    description:
      'Convert PX to EM against the parent font size, for one value or a whole stylesheet. A note explains how em values compound in nested elements.',
    keywords: ['px to em', 'pixel to em converter', 'em calculator css', 'convert px to em'],
    category: 'dev',
    faqs: [
      {
        q: 'What is em relative to?',
        a: 'The font size of the element itself. Only the `font-size` property uses the size of the parent. Set the parent field on this page to the computed font size of the containing element.',
      },
      {
        q: 'Why does text get smaller in nested lists?',
        a: 'em values multiply. If a list sets `font-size: 0.9em`, the second level is 0.81em and the third 0.729em. rem avoids this.',
      },
      {
        q: 'When should I use em?',
        a: 'For spacing that must scale with the text of a component, such as button padding or the gap between an icon and its label. Use rem for the type scale of a site.',
      },
      {
        q: 'Does the bulk rewrite know the parent size of each rule?',
        a: 'No. It uses the one parent size that you set at the top. Convert a stylesheet with several nested sizes one section at a time.',
      },
    ],
    icon: 'Scaling',
    related: ['em-to-px', 'px-to-rem-converter', 'rem-to-px', 'px-to-percent'],
    updated: UPDATED,
  },
  {
    slug: 'em-to-px',
    title: 'EM to PX Converter',
    h1: 'EM to PX converter',
    description:
      'Convert EM to PX against the parent font size that you set, to see the size of a nested component on screen. The formula is px = em × parent size.',
    keywords: ['em to px', 'em to pixel converter', 'convert em to px css', 'em px calculator'],
    category: 'dev',
    icon: 'Scaling',
    faqs: [
      {
        q: 'What is the em to px formula?',
        a: 'px = em × parent font size. At a 16 px parent, 1.25 em is 20 px. At a 14 px parent, it is 17.5 px.',
      },
      {
        q: 'How do I find the parent font size?',
        a: 'In your browser’s developer tools, select the parent element and read `font-size` in the Computed panel.',
      },
      {
        q: 'Why is my padding a different size than I expect?',
        a: 'The element probably sets its own `font-size`. Padding in em uses that size, but `font-size` in em uses the size of the parent.',
      },
      {
        q: 'Do media queries accept em?',
        a: 'Yes. In a media query, em uses the default font size of the browser or the user setting, never a size declared in your CSS.',
      },
    ],
    related: ['px-to-em', 'rem-to-px', 'px-to-rem-converter', 'px-to-pt'],
    updated: UPDATED,
  },
  {
    slug: 'px-to-pt',
    title: 'PX to PT Converter',
    h1: 'PX to points converter',
    description:
      'Convert PX to PT (CSS pixels to typographic points) and back with the 96 px per inch that CSS defines, for print stylesheets and PDF work.',
    keywords: [
      'px to pt',
      'pixel to point converter',
      'css points',
      'convert px to points print',
    ],
    category: 'dev',
    icon: 'Proportions',
    faqs: [
      {
        q: 'How many px is 1 pt?',
        a: '1.3333 px. CSS sets 1 inch to 96 px and to 72 pt, so 1 px is 0.75 pt and 12 pt is 16 px.',
      },
      {
        q: 'Is the pixel here a real screen pixel?',
        a: 'No. A CSS pixel is a reference unit, so 96 px per inch is true in CSS at any display density.',
      },
      {
        q: 'When do I need points?',
        a: 'For print stylesheets, PDF files, and to match a document made in Word or InDesign. Use rem and px for screens.',
      },
      {
        q: 'Why does my printed page have a different size?',
        a: 'Most browsers shrink the page to fit the paper. Set `@page` margins and turn off scaling in the print dialog.',
      },
    ],
    related: ['px-to-rem-converter', 'px-to-percent', 'rem-to-px', 'length-converter'],
    updated: UPDATED,
  },
  {
    slug: 'px-to-percent',
    title: 'PX to Percent Converter',
    h1: 'PX to percent converter',
    description:
      'Convert PX to percent: a pixel font size as a percentage of its parent font size. Use it for accessible base sizing and for fluid layout widths.',
    keywords: [
      'px to percent',
      'pixel to percentage css',
      'font size percentage',
      'convert px to %',
    ],
    category: 'dev',
    icon: 'Percent',
    faqs: [
      {
        q: 'What is a percentage relative to?',
        a: 'For `font-size`, the font size of the parent, which this converter calculates. For `width`, `padding` and `margin`, the width of the containing block, even for top and bottom. For `line-height`, the font size of the element.',
      },
      {
        q: 'Where is percentage font sizing still used?',
        a: 'Mostly on the root element. `html { font-size: 100% }` respects the size that the user chose, and `62.5%` makes 1 rem equal 10 px.',
      },
      {
        q: 'Do percentages compound like em?',
        a: 'Yes. Nested elements that each set 90% get smaller at each level. Use rem to avoid this.',
      },
      {
        q: 'How do I convert a pixel width to a percentage?',
        a: 'Set the parent size field to the width of the container in pixels. A 320 px column in a 1200 px container is 26.6667%.',
      },
    ],
    related: ['px-to-rem-converter', 'px-to-em', 'px-to-pt', 'percentage-calculator'],
    updated: UPDATED,
  },

  /* ================================================================ */
  /* 60 · Reference pages                                             */
  /* ================================================================ */
  {
    slug: 'http-status-codes',
    title: 'HTTP Status Codes',
    h1: 'HTTP status codes: the complete reference',
    description:
      'HTTP status codes with the meaning, usual causes and fix for each one. Search the list, open a page per code, and see the RFC that defines it.',
    keywords: [
      'http status codes',
      'http error codes list',
      'what does 404 mean',
      'http response codes',
      'rest api status codes',
    ],
    category: 'dev',
    icon: 'Server',
    faqs: [
      {
        q: 'What do the five classes mean?',
        a: '1xx is informational. 2xx means success. 3xx means the client must go to another address. 4xx means the request was wrong. 5xx means the server failed, so a retry can work.',
      },
      {
        q: 'Which codes are not part of HTTP?',
        a: '499 is a code of nginx, and 520 through 526 are Cloudflare codes. They are marked "non-standard" here.',
      },
      {
        q: 'When should an API return 400 or 422?',
        a: '400 when the request cannot be parsed, such as invalid JSON. 422 when the syntax is correct but the data fails validation.',
      },
      {
        q: 'When should an API return 401 or 403?',
        a: '401 when the client is not signed in, with a `WWW-Authenticate` header. 403 when the client is signed in but not allowed.',
      },
      {
        q: 'Where does this data come from?',
        a: 'From RFC 9110 and the extension RFCs cited on each code, and the IANA HTTP Status Code Registry. The causes and fixes are practical notes and not part of a specification.',
      },
    ],
    related: ['mime-types', 'json-validator', 'url-encoder-decoder', 'jwt-decoder'],
    updated: UPDATED,
  },
  {
    slug: 'mime-types',
    title: 'MIME Types List',
    h1: 'MIME types and file extensions',
    description:
      'MIME types list with the file extension for each content type. Search by type or extension, and see notes on the types that servers often get wrong.',
    keywords: [
      'mime types list',
      'content type header',
      'file extension mime type',
      'mime type for docx',
    ],
    category: 'dev',
    icon: 'FileType',
    faqs: [
      {
        q: 'Why does the Content-Type header matter?',
        a: 'It tells the browser what a response is. With `X-Content-Type-Options: nosniff`, a browser refuses to run JavaScript that is served as `text/plain`.',
      },
      {
        q: 'Which types are most often wrong?',
        a: '`image/jpg` (use `image/jpeg`), `audio/mp3` (use `audio/mpeg`) and WebAssembly without `application/wasm`. `text/javascript` has replaced `application/javascript`, but both work.',
      },
      {
        q: 'Should I add a charset?',
        a: 'For `text/*`, yes: `text/html; charset=utf-8`. For `application/json`, no, because JSON is always UTF-8.',
      },
      {
        q: 'How do I make a file download and not open?',
        a: 'Keep the correct MIME type and add `Content-Disposition: attachment; filename="report.csv"`.',
      },
    ],
    related: ['http-status-codes', 'ascii-table', 'image-metadata-viewer', 'file-hash-checker'],
    updated: UPDATED,
  },
  {
    slug: 'ascii-table',
    title: 'ASCII Table',
    h1: 'ASCII table: decimal, hex, octal and binary',
    description:
      'ASCII table for all ASCII and Latin-1 characters, with decimal, hex, octal and binary values, control-character names and their escape sequences.',
    keywords: [
      'ascii table',
      'ascii chart',
      'ascii to hex',
      'ascii codes list',
      'ascii control characters',
    ],
    category: 'dev',
    icon: 'Binary',
    faqs: [
      {
        q: 'What are the control characters for?',
        a: 'Most are obsolete. Still in use: 9 is tab, 10 is line feed, 13 is carriage return, 27 is escape (it starts terminal color codes), and 0 ends a C string.',
      },
      {
        q: 'Why do codes 128–159 show as unassigned?',
        a: 'In ISO-8859-1 they are control characters. Windows-1252 has curly quotes, the em dash and the euro sign there.',
      },
      {
        q: 'Is ASCII the same as UTF-8?',
        a: 'The first 128 characters are the same. Above 127, UTF-8 uses several bytes and Latin-1 uses one.',
      },
      {
        q: 'How do I get the ASCII code of a character in code?',
        a: 'JavaScript: `"A".charCodeAt(0)` gives 65 and `String.fromCharCode(65)` reverses it. Python: `ord("A")` and `chr(65)`. For emoji in JavaScript, use `codePointAt` and `fromCodePoint`.',
      },
    ],
    related: ['html-entity-reference', 'number-base-converter', 'mime-types', 'case-converter'],
    updated: UPDATED,
  },
  {
    slug: 'html-entity-reference',
    title: 'HTML Entity Reference',
    h1: 'HTML entities reference',
    description:
      'HTML entity reference: a searchable table of named, decimal and hexadecimal references for arrows, currency, math, Greek letters, accents and dashes.',
    keywords: [
      'html entities list',
      'html special characters',
      'nbsp code',
      'html entity codes',
      'html symbol reference',
    ],
    category: 'dev',
    icon: 'Hash',
    faqs: [
      {
        q: 'Which characters must I escape?',
        a: 'In HTML text, `&` and `<`. In an attribute value, also the quote around it. In a UTF-8 document you can type all other characters, such as é, directly.',
      },
      {
        q: 'Should I use named, decimal or hexadecimal entities?',
        a: 'Named entities are easy to read in HTML. XML has only five of them, so use numeric references there. The hexadecimal form matches Unicode notation (U+2014 → `&#x2014;`).',
      },
      {
        q: 'When should I use &nbsp;?',
        a: 'To prevent a line break, for example between a number and its unit ("10&nbsp;kg"). For indentation, use CSS padding or margin.',
      },
      {
        q: 'Why does my entity show as literal text?',
        a: 'Either the ampersand was escaped twice, so the browser gets `&amp;nbsp;`, or the text is in a place that does not read entities, such as a JSON string or a `<textarea>` value set from JavaScript.',
      },
    ],
    related: ['html-entity-encoder', 'ascii-table', 'xml-escape', 'url-encoder-decoder'],
    updated: UPDATED,
  },
]
