# Translating the new page

One file per language, `<code>.json` (`it`, `es`, `fr`, `de`, `pt`, `pl`, `tr`, `ru`, `zh`, `ja`, `ko`), with exactly the keys of `en.json`
(flat keys, `section.name`). The page is built from them; nothing else on the page has text.

## How to work

1. Open `<code>.json`. It starts as a copy of English with `"_untranslated": true` on the first line.
2. Translate every value. Keep every key. Do not add, rename or remove keys (change `en.json` first, then every language).
3. Delete the `"_untranslated": true` line when the whole file is translated. Until then the language keeps its old page at its URL:
   English text is never published under another language's address.
4. `node site/tools/checklang.js` checks key parity, placeholders, inline marks, and that a file without the marker is really translated.
5. `cd site/app && npm ci && npm run build` writes the page of every translated language; `python3 site/tools/build.py` writes the old pages of the others.
   Commit both outputs (`site/index.html`, `site/<code>/index.html`, `site/assets/`).

## Placeholders and marks (must match English exactly)

| In a value | Means | Rule |
|---|---|---|
| `{name}`, `{role}`, `{label}`, `{action}`, `{sample}`, `{num}`, `{n}`, `{count}`, `{text}` | filled by the page | keep the word inside the braces, move it where your grammar needs it |
| `**text**` | bold | keep the pair around the translated word |
| `*text*` | emphasis | same |
| `==text==` | accent colour (in `hero.h1`, the underlined words) | same |

No HTML in values. Straight or typographic quotes are yours to choose (`“ ”` are part of some values, e.g. `reel.bubble`, `team.quote`).
Plurals: `bento.routines.one` and `bento.routines.other` are the singular and plural of "{count} morning(s) a week"; word it so both work.
`meta.title` starts with `FreeDuet`; `meta.desc` and `meta.ogdesc` are the search and share texts, `meta.ogalt` describes the share image
(which shows the English headline).

## Glossary rules

- Member names are never translated: Iris, Otto, Portia, Penny, Jules, Wren, Mark, Cam, Rex, Ada, Kai, Lumi, Gus, Basil, Vera, Leo. Translate their roles (`member.<id>.role`).
- `FreeDuet` is never translated. Neither are `Claude`, `Claude Code`, `GitHub`, `Docker`, `Bash`, `Bun`, `WSL2`, `MIT`, `API`, command lines and file names.
- Keep the honest status wording: "not run live", "built", "not released", "planned" and every date, version number, count and caveat
  must say the same as English (`status.*`, `bento.*`, `faq.*`, `team.lead`). Do not soften, shorten or strengthen a claim.
- The five actions (Send, Pay, Sign, Book, Delete: `act.*`) are one word each and are reused on buttons; use the same word everywhere.
- Weekday letters in the demo come from `site/src/site.json`, not from here.

### Rules for every language (D258)

These six rules hold for every language, on the site and in the app. They are written only here.

1. Neutral words, valid in every country where the language is spoken (Spanish: "computadora", not a word of one region).
2. No word-for-word translation from English ("your yes", "politely"): write as a native speaker would speak.
3. No needless subject pronouns in languages that drop them.
4. Short punchy phrases are fine in headlines; running text uses the normal forms.
5. English feature names ("Full access") stay, but the first time one is explained, put its meaning in brackets in the language.
6. Simple, spoken words, not bookish ones.

These rules also govern the app's texts (`openbot/app/src/freeduet/i18n/catalogs/*.ts`).

**Language notes (29 November 2026).**

- French texts address the reader with "tu", on the site and in the app.
- Portuguese texts use Brazilian Portuguese as the base, with neutral words where they exist; a European Portuguese file comes only when a native volunteer from Portugal appears.

## Translators

Santiago Agudelo ([@SantiagoAgudelo369](https://github.com/SantiagoAgudelo369)), Spanish (Colombia), read the Spanish site on 29 November 2026 (issue #667). With thanks to [@5himq](https://github.com/5himq), a native Japanese speaker based in Japan, who answered our two open questions about the Japanese site on 26 December 2026 (issue #675): keep `右腕` as Iris's badge, and keep "Full access" in English with its explanation. This was not a read of the whole Japanese site, which is still wanted. To be listed here, open a [translation review](https://github.com/MarcoDeliaBot/freeduet/issues/new?template=translation-review.yml) issue and say yes to the credit question; see [docs/TRANSLATORS.md](../../../../docs/TRANSLATORS.md). The other languages have not been read by a native speaker yet.
