# Diagrams as one file (D439)

`diagram.cjs` turns a short list of facts into one HTML page that opens on its own: no script, no network,
readable on a computer and on a phone. It never changes a member's own rules.

    node /opt/diagrams/diagram.cjs make out/name.json out/name.html
    node /opt/diagrams/diagram.cjs check out/name.html

`make` writes the page and checks it at 1440 and 390 pixels wide. Offer the HTML file, and call it done, only
when both lines say PASS. FAIL names the text: shorten it or split the diagram, then make it again. NOT CHECKED
is never a pass. `check` also reads a page you wrote by hand.

## Which kind

| `type` | Shows | It needs |
|---|---|---|
| `architecture` | the parts of a system and who talks to whom | `layers` (each `items` with `id`, `name`), `links` (`from`, `to`, `label`) |
| `flow` | steps in order, with choices | `steps` (`name`, then `then` for the arrow, `branches` with `when` and `name`) |
| `dataflow` | where data goes | `steps`, with `then` naming what moves |
| `sequence` | messages between up to 6 actors, in order | `actors` (names), `messages` (`from`, `to`, `text`, `reply`: true for an answer) |
| `timeline` | what happened when | `events` (`when`, `name`) |

Every kind takes `title`, and may take `summary`, `notes` (a list of texts) and `lang` (`it`, `en`, ...).
An item, step, message or event may take `detail`. To show a change, add `change` (`added`, `changed` or
`removed`) and, in the person's language, `mark` for the words on its label. A full file of each kind is in
`/opt/diagrams/examples/`. An unknown key is refused, so a fact is never dropped in silence.

## Making it clear

- One question for each diagram, with 4 to 12 boxes. Split a larger one into two.
- Names of one to four words; the rest goes in `detail`.
- Only what you read or were told. A part you guessed says so in its `detail`, and `notes` says what is left out.
- After `branches` the flow goes on for every branch: when one stops there, say so in its `detail`.
- No password, key or personal data in a diagram.
