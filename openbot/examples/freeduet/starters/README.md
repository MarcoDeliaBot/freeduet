# Starters

Small projects that already work (docs/design/sites-from-a-sentence.md, section 3.3). In a member's computer they are read only, at `/opt/starters`.

| Folder | For |
|---|---|
| `shop-window` | A page about a shop or a business: offer, hours, contacts, links |
| `game` | A one-screen game with keyboard, touch, score, restart and sound |
| `shop` | A product list with a basket that writes an order message. It takes no money |
| `bookings` | Services, days and times that write a request message. It books nothing |

Copy a starter into the workspace and edit the copy, never the original. The originals are read only, so copy without their mode, or the copy is read only too. The command makes `out/` if it is missing and stops if the target already exists, so a second copy never lands inside the first:

```sh
mkdir -p out && test ! -e out/my-page && cp -r --no-preserve=mode /opt/starters/shop-window out/my-page
```

Each starter is one `index.html` with no install, no build and nothing from the network. Its `README.md` says what to change. Keep the `data-part` names: they let a later fix name the place.
