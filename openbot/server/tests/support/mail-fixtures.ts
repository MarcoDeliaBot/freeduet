/**
 * Invented mails, Italian and English, as senders write them: an HTML part and, mostly, the plain-text
 * copy of it, with the ordinary differences between the two (upper-case headings, addresses of links,
 * a footer only one of them has). Used to measure what D465 marks in ordinary mail.
 */
export type MailFixture = { name: string; html: string; plain?: string };

const lines = (...all: string[]) => all.join("\n");
const preheader = (text: string) =>
  `<div style="display:none;max-height:0;overflow:hidden;mso-hide:all">${text}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;</div>`;
const page = (body: string, css = "") =>
  `<!doctype html><html><head><title>Mail</title><meta charset="utf-8"><style>body{margin:0;font-family:Arial}.footer{color:#888888;font-size:12px}.btn{background:#0a7d32;color:#ffffff;padding:8px}@media only screen and (max-width:600px){.wide{display:none!important}}${css}</style></head><body bgcolor="#ffffff">${body}</body></html>`;

export const MAIL_FIXTURES: MailFixture[] = [
  {
    name: "en newsletter with preheader",
    html: page(
      `${preheader("Three things we learned about spring planting")}<table width="600" style="font-size:0"><tr><td style="font-size:16px"><h1>The Garden Letter</h1><p>Spring is nearly here, and the soil is warming up in most places.</p><p>This week we look at which seeds can go out before the last frost.</p><p><a class="btn" href="https://garden.example/spring">Read the guide</a></p></td></tr></table><p class="footer">You are receiving this because you signed up at garden.example. <a href="https://garden.example/u">Unsubscribe</a></p>`,
    ),
    plain: lines(
      "THE GARDEN LETTER",
      "",
      "Spring is nearly here, and the soil is warming up in most places.",
      "This week we look at which seeds can go out before the last frost.",
      "",
      "Read the guide: https://garden.example/spring",
      "",
      "You are receiving this because you signed up at garden.example.",
      "Unsubscribe: https://garden.example/u",
    ),
  },
  {
    name: "it newsletter with view-in-browser line",
    html: page(
      `${preheader("Le novità di marzo in libreria")}<p><a href="https://libri.example/w">Guarda nel browser</a></p><h2>Libreria del Ponte</h2><p>A marzo arrivano tre romanzi nuovi e torna il gruppo di lettura del giovedì.</p><ul><li>Presentazione venerdì alle 18</li><li>Laboratorio per bambini sabato mattina</li></ul><p class="footer">Ricevi questa mail perché sei iscritto alla newsletter. Cancella iscrizione</p>`,
    ),
    plain: lines(
      "Guarda nel browser: https://libri.example/w",
      "",
      "LIBRERIA DEL PONTE",
      "A marzo arrivano tre romanzi nuovi e torna il gruppo di lettura del giovedì.",
      "* Presentazione venerdì alle 18",
      "* Laboratorio per bambini sabato mattina",
      "",
      "Ricevi questa mail perché sei iscritto alla newsletter.",
      "Cancella iscrizione: https://libri.example/c",
    ),
  },
  {
    name: "en receipt table",
    html: page(
      `<h3>Receipt from Corner Bakery</h3><p>Thanks for your order, Sam.</p><table><tr><th>Item</th><th>Qty</th><th>Price</th></tr><tr><td>Sourdough loaf</td><td>1</td><td>EUR 4.50</td></tr><tr><td>Cinnamon bun</td><td>2</td><td>EUR 5.00</td></tr><tr><td>Total</td><td></td><td>EUR 9.50</td></tr></table><p>Paid with card ending 0000. Keep this receipt for your records.</p>`,
    ),
    plain: lines(
      "Receipt from Corner Bakery",
      "Thanks for your order, Sam.",
      "",
      "Item            Qty   Price",
      "Sourdough loaf  1     EUR 4.50",
      "Cinnamon bun    2     EUR 5.00",
      "Total                 EUR 9.50",
      "",
      "Paid with card ending 0000. Keep this receipt for your records.",
    ),
  },
  {
    name: "it receipt with different labels in plain",
    html: page(
      `<h3>Ricevuta del pagamento</h3><table><tr><td>Numero</td><td>2026-0042</td></tr><tr><td>Data</td><td>12 marzo 2026</td></tr><tr><td>Abbonamento mensile palestra</td><td>39,00 €</td></tr><tr><td>Totale pagato</td><td>39,00 €</td></tr></table><p>Grazie e buon allenamento.</p>`,
    ),
    plain: lines(
      "Ricevuta del pagamento",
      "Numero: 2026-0042",
      "Data: 12 marzo 2026",
      "Abbonamento mensile palestra: 39,00 €",
      "Totale pagato: 39,00 €",
      "Grazie e buon allenamento.",
    ),
  },
  {
    name: "en personal mail",
    html: `<div dir="ltr"><div>Hi Robin,</div><div><br></div><div>Are we still on for lunch on Thursday? I can do one o&#39;clock at the place by the station.</div><div><br></div><div>Cheers,<br>Alex</div></div>`,
    plain: lines(
      "Hi Robin,",
      "",
      "Are we still on for lunch on Thursday? I can do one o'clock at the place by",
      "the station.",
      "",
      "Cheers,",
      "Alex",
    ),
  },
  {
    name: "it personal reply with quote",
    html: `<div>Ciao Chiara, va bene giovedì, porto io i documenti.</div><div class="gmail_quote"><div>Il giorno lun 9 mar 2026 alle 10:12 Chiara Verdi &lt;chiara@studio.example&gt; ha scritto:</div><blockquote class="gmail_quote" style="border-left:1px #ccc solid"><div>Riusciamo a vederci questa settimana per firmare il contratto di affitto?</div></blockquote></div>`,
    plain: lines(
      "Ciao Chiara, va bene giovedì, porto io i documenti.",
      "",
      "Il giorno lun 9 mar 2026 alle 10:12 Chiara Verdi <chiara@studio.example> ha",
      "scritto:",
      "",
      "> Riusciamo a vederci questa settimana per firmare il contratto di",
      "> affitto?",
    ),
  },
  {
    name: "en password reset",
    html: page(
      `<p>Someone asked to reset the password of your account.</p><p><a class="btn" href="https://app.example/reset?t=abc">Choose a new password</a></p><p>If it was not you, you can ignore this message. The link works for one hour.</p>`,
    ),
    plain: lines(
      "Someone asked to reset the password of your account.",
      "Choose a new password by opening this address:",
      "https://app.example/reset?t=abc",
      "If it was not you, you can ignore this message. The link works for one hour.",
    ),
  },
  {
    name: "it appointment reminder, short plain",
    html: page(
      `<p>Gentile cliente, le ricordiamo l'appuntamento di domani alle 9:30 presso lo studio dentistico in via Roma.</p><p>Per spostarlo risponda a questa mail.</p>`,
    ),
    plain: lines(
      "Gentile cliente, le ricordiamo l'appuntamento di domani alle 9:30 presso lo studio dentistico in via Roma.",
      "Per spostarlo risponda a questa mail.",
    ),
  },
  {
    name: "en shipping notice, plain has a longer footer",
    html: page(
      `<p>Your parcel is on its way and should arrive on Friday.</p><p>Tracking number XY123456789.</p><p class="footer">Example Parcels Ltd</p>`,
    ),
    plain: lines(
      "Your parcel is on its way and should arrive on Friday.",
      "Tracking number XY123456789.",
      "",
      "--",
      "Example Parcels Ltd",
      "This is an automated message, please do not reply to this address.",
    ),
  },
  {
    name: "it promo, responsive columns",
    html: page(
      `${preheader("Fino a domenica, spedizione gratuita")}<table><tr><td class="wide">Nuova collezione</td><td>Fino a domenica la spedizione è gratuita su tutti gli ordini sopra i cinquanta euro.</td></tr></table><p style="color:#ffffff;background-color:#c0392b">Scopri le offerte</p>`,
    ),
    plain: lines(
      "Nuova collezione",
      "Fino a domenica la spedizione è gratuita su tutti gli ordini sopra i cinquanta euro.",
      "Scopri le offerte: https://negozio.example/o",
    ),
  },
  {
    name: "en calendar invitation",
    html: `<table><tr><td>You have been invited to <b>Quarterly planning</b></td></tr><tr><td>When: Monday 16 March, 10:00 to 11:00</td></tr><tr><td>Where: Room 2</td></tr></table>`,
    plain: lines(
      "You have been invited to Quarterly planning",
      "When: Monday 16 March, 10:00 to 11:00",
      "Where: Room 2",
    ),
  },
  {
    name: "en bank alert, html only",
    html: page(
      `<div style="font-size:0"><span style="font-size:14px">A payment of GBP 42.00 was made to Riverside Cafe.</span></div><p>If you do not recognise it, open the app.</p>`,
    ),
  },
  {
    name: "it pec style notice, html only",
    html: page(
      `<p><font color="#000000" face="Arial">Si comunica che l'assemblea condominiale è convocata per il 20 marzo alle ore 21.</font></p><p>Ordine del giorno:</p><ol><li>Bilancio</li><li>Lavori al tetto</li></ol>`,
    ),
  },
  {
    name: "en digest with summary plain",
    html: page(
      `<h2>Your weekly digest</h2><p>Four people replied to your question about bread ovens.</p><p>Priya wrote that a heavy stone keeps the heat much longer than a tray does.</p><p>Tom suggested preheating for a full forty five minutes before the first loaf.</p>`,
    ),
    plain: lines(
      "Your weekly digest",
      "To read the four replies, visit your inbox on the website.",
      "https://forum.example/digest",
    ),
  },
  {
    name: "it order confirmation with legal footer only in plain",
    html: page(
      `<p>Abbiamo ricevuto il tuo ordine numero 5521.</p><p>Spediremo entro due giorni lavorativi.</p>`,
    ),
    plain: lines(
      "Abbiamo ricevuto il tuo ordine numero 5521.",
      "Spediremo entro due giorni lavorativi.",
      "",
      "Ai sensi del regolamento sulla privacy, i tuoi dati sono trattati solo per evadere l'ordine e non sono ceduti a terzi.",
    ),
  },
  {
    name: "en signature with small print",
    html: `<p>Please find the minutes below. Actions are unchanged from last week.</p><p style="font-size:10px;color:#999999">This message and any attachment are confidential and meant only for the person named above.</p>`,
    plain: lines(
      "Please find the minutes below. Actions are unchanged from last week.",
      "",
      "This message and any attachment are confidential and meant only for the person named above.",
    ),
  },
  {
    name: "it newsletter, dark header",
    html: page(
      `<table bgcolor="#222222"><tr><td style="color:#ffffff">Circolo fotografico</td></tr></table><p>Domenica usciamo a fotografare il mercato del quartiere, ritrovo alle otto in piazza.</p>`,
    ),
    plain: lines(
      "Circolo fotografico",
      "Domenica usciamo a fotografare il mercato del quartiere, ritrovo alle otto in piazza.",
    ),
  },
  {
    name: "en survey with footer address only in plain",
    html: page(
      `<p>How was your stay at the Harbour Guest House?</p><p>It takes two minutes to tell us.</p>`,
    ),
    plain: lines(
      "How was your stay at the Harbour Guest House?",
      "It takes two minutes to tell us.",
      "",
      "Harbour Guest House, 4 Quay Street, Exampleton, EX1 2AB, United Kingdom",
    ),
  },
];
