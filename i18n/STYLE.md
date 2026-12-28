# How to translate the site

Write what a good native product would say. A second reading in the language, without the English, finds most mistakes.

## Voice

- Spanish: "tú" where an address is needed. Buttons and headings use the infinitive ("Elegir archivo", "Unir PDF"). Words that Spain and Latin America both understand.
- Portuguese: Brazilian, "você". Buttons as Brazilian software has them ("Escolher arquivo", "Juntar PDF").
- French: "vous". Buttons and tool names use the infinitive ("Choisir un fichier"). Normal spaces before : ; ? !
- German: "Sie". Buttons have the infinitive at the end ("Datei auswählen"). Compound nouns are one word or have a hyphen.
- Russian: "вы" in lowercase. Buttons use the infinitive ("Выбрать файл").
- Arabic: Modern Standard Arabic. Buttons use a verbal noun or a short imperative ("اختيار ملف"). Digits 0 to 9.
- Hindi: everyday Hindi with common English loanwords (फ़ाइल, डाउनलोड, पेज), "आप". Digits 0 to 9.
- Indonesian: "Anda". Buttons use the base verb ("Pilih file"). "File" stays "file".
- Japanese: です/ます in sentences, short noun or verb forms on buttons (「ファイルを選択」). Half-width digits and Latin letters.
- Chinese: simplified, short and direct, 你 only where needed. A space between Chinese and Latin words or digits.

## Rules

- Tool names and headings use the phrase that people search for. A name in "terms" has its fixed translation.
- Keep each placeholder once: {0} is a value or an icon, and <2>…</2> wraps a link or an emphasized part. Move them to where the sentence needs them.
- Do not translate brands, file formats, codecs, code, commands, units in formulas, URLs, keys such as Ctrl+V, or samples that show what a tool does.
- Numbers in sentences follow the language ("1,227.5" is "1.227,5" in German). Versions, sizes such as 100KB, times and numbers in formulas stay.
- Keep every fact, limit and warning. Add nothing. Labels and buttons must fit the same space.
- "# page | # pages" is a plural. Its translation is a JSON string with the forms in "plural", each with "#", for example `{"one":"# Seite","other":"# Seiten"}`.
- Search phrases: 4 to 8 for each tool, 1 to 4 words, lowercase, as native speakers type them, the most common first.
