# Translators wanted

FreeDuet's website is written in English and translated into twelve languages: English (en), Italian (it), Spanish (es), French (fr), German (de), Portuguese (pt), Polish (pl), Turkish (tr), Russian (ru), Chinese (zh), Japanese (ja) and Korean (ko).

**The Spanish site has been read by a native speaker; the other languages have not yet.** Credit: Santiago Agudelo ([@SantiagoAgudelo369](https://github.com/SantiagoAgudelo369)), Spanish (Colombia), read the Spanish site on 29 November 2026 (issue #667). With thanks to [@5himq](https://github.com/5himq), a native Japanese speaker based in Japan, who answered our two open questions about the Japanese site on 26 December 2026 (issue #675): keep `右腕` as Iris's badge, and keep "Full access" in English with its explanation. This was not a read of the whole Japanese site, which is still wanted. On 28 November 2026 every translation had two AI reviews (a first that listed problems, and a second that checked each one and applied the right ones; PRs #655, #658 and #659), and one GitHub issue per language now asks for a native speaker: [Italian](https://github.com/MarcoDeliaBot/freeduet/issues/666), [Spanish](https://github.com/MarcoDeliaBot/freeduet/issues/667), [French](https://github.com/MarcoDeliaBot/freeduet/issues/668), [German](https://github.com/MarcoDeliaBot/freeduet/issues/669), [Portuguese](https://github.com/MarcoDeliaBot/freeduet/issues/670), [Polish](https://github.com/MarcoDeliaBot/freeduet/issues/671), [Turkish](https://github.com/MarcoDeliaBot/freeduet/issues/672), [Russian](https://github.com/MarcoDeliaBot/freeduet/issues/673), [Chinese](https://github.com/MarcoDeliaBot/freeduet/issues/674), [Japanese](https://github.com/MarcoDeliaBot/freeduet/issues/675) and [Korean](https://github.com/MarcoDeliaBot/freeduet/issues/676). We would like volunteers who are native speakers to read them and suggest better wording. Every reviewer is credited by name or GitHub handle, if you agree.

## Where the text is

Each language has one file: `site/app/src/i18n/<code>.json`, for example `site/app/src/i18n/fr.json`. The keys are the same in every file. The rules for placeholders, bold and emphasis marks, and the words that are never translated (member names, `FreeDuet`, `Claude`, command lines) are in [site/app/src/i18n/README.md](../site/app/src/i18n/README.md). Please read that first, including its "Rules for every language", which also govern the app's texts.

## Two ways to help

1. **Open a review issue.** Choose "Translation review" on the [new issue page](https://github.com/MarcoDeliaBot/freeduet/issues/new/choose). The form asks for the language, the key, the current text and your proposed text.
2. **Send a pull request.** Edit only the language file you are reviewing, then open a pull request. The maintainers rebuild the pages after it is merged.

Small fixes are welcome. If you are not sure about a word, say so in the issue and the maintainers will decide with you.

## How credit works

If you agree, your name or GitHub handle is listed in the "Translators" section of the [README](../README.md). It is also listed on the site's [thank-you page](https://freeduet.com/thanks/), linked from the footer of every language. You can ask to stay unnamed, and we will not list you.
