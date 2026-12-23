# Shop window

Edit the `CONTENT` block at the top of `index.html`. Everything below it is layout and code.

The texts are English placeholders: translate every one to the person's language, `lang` included. Invent no price, address, phone number or opening hour: leave an obvious placeholder and list it for the person. The theme is light; change `colors` only as the person asks.

Keep: one file, no address outside it, no web font, no `<form>` or submit button, no storage, and the `data-part` names.

| Change | Key |
|---|---|
| Name (also the tab title) | `title` |
| Menu words | `nav` |
| First screen: line, text, button, picture | `hero` |
| Cards: name, text, picture | `offer.items` |
| Opening hours | `hours.rows` |
| Address, phone, email (an empty value hides the button) | `contact` |
| Other pages: give a `url` to make the name a link; an empty list hides the section | `links.items` |
| Last line | `footer` |

A picture is `sun`, `leaf`, `cup` or `bag` (our own shapes), or a `data:image/...` picture. Keep the file under 10 MB.

It does not send mail: the buttons open the visitor's own mail or phone program. In the FreeDuet preview those links do not open, and the page says so.
