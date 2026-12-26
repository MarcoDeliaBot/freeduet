# Game

Edit the `CONTENT` block at the top of `index.html`. Everything below it is layout and code.

The texts are English placeholders: translate every one to the person's language, `lang` included. Invent no price, address, phone number or opening hour: leave an obvious placeholder and list it for the person. The theme is light; change `colors` only as the person asks.

Keep: one file, no address outside it, no web font, no `<form>` or submit button, no storage, and the `data-part` names.

| Change | Key |
|---|---|
| Name (also the tab title) | `title` |
| How to play | `help` |
| Words on screen and buttons | `labels` |
| Colours of the page, the board, the stars (`good`) and the rocks (`bad`) | `colors` |
| Lives, speed, how often a rock falls | `rules` |

For another game, keep the loop (`frame`), the input handlers, the sound (`tone`) and the buttons, and replace `step` and `draw`.

The best score lasts until the page is closed: nothing is stored.
