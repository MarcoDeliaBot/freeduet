# Shop

Edit the `CONTENT` block at the top of `index.html`. Everything below it is layout and code.

The texts are English placeholders: translate every one to the person's language, `lang` included. Invent no price, address, phone number or opening hour: leave an obvious placeholder and list it for the person. The theme is light; change `colors` only as the person asks.

Keep: one file, no address outside it, no web font, no `<form>` or submit button, no storage, and the `data-part` names.

| Change | Key |
|---|---|
| Name (also the tab title), heading, first text | `title`, `heading`, `intro` |
| Products: name, text, price (a number), picture | `products` |
| Currency word | `currency` |
| Where the order goes: email, and a message number with the country code, digits only | `send` |
| Words on screen and in the order message | `labels` |
| The sentence that says no payment is taken (keep its meaning) | `notice` |

A picture is `cup`, `leaf`, `bag` or `sun` (our own shapes), or a `data:image/...` picture.

It takes no money, holds no stock and sends nothing: it writes a message that the visitor sends with their own mail or message program. In the FreeDuet preview those links do not open, and the page says so.
