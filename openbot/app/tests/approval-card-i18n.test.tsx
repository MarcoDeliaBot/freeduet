import { afterAll, afterEach, beforeAll, expect, test } from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { cleanup, render } from "@testing-library/react";
import { ApprovalCard } from "@/components/approvals/approval-card";
import { AppLanguageValue } from "@/freeduet/i18n/provider";
import { WideProvider } from "@/freeduet/wide/band";
import type { ApprovalRequest } from "@/lib/approvals";

/**
 * The words a person reads on an approval card are the app's own words (D181, D274): its labels,
 * buttons, aria-label, the receipt after a decision and the outcome pill come from the catalogue in
 * the app language. Drawn in Italian, none of the English words of the card is left.
 */

beforeAll(() => GlobalRegistrator.register({ url: "http://localhost/" }));
afterEach(() => cleanup());
afterAll(() => GlobalRegistrator.unregister());

const ASKED = "You asked to review changes before they happen.";

function request(
  toolRef: string,
  overrides: Partial<ApprovalRequest> & {
    behaviour?: string;
    args?: Record<string, unknown>;
  } = {},
): ApprovalRequest {
  const {
    behaviour = "ask",
    args = { messageIds: ["a"] },
    ...rest
  } = overrides;
  return {
    id: "approval-i18n",
    status: "pending",
    decision: null,
    result: null,
    createdAt: new Date().toISOString(),
    decidedAt: null,
    ...rest,
    action: {
      botId: "bot-1",
      toolRef,
      effect: "write",
      scope: "*",
      threadId: "t",
      args,
      target: {},
      policy: { behaviour, source: "default", reason: ASKED },
    },
  } as unknown as ApprovalRequest;
}

/** Drawn in Italian; `wide` draws the large card (D55), the one with the "Waiting for your OK" line. */
function drawIt(req: ApprovalRequest, wide = false): string {
  return render(
    <AppLanguageValue language="it">
      <WideProvider value={wide ? "full" : "off"}>
        <ApprovalCard onDecide={() => {}} request={req} />
      </WideProvider>
    </AppLanguageValue>,
  ).container.textContent as string;
}

/** Every English label a card can show, as the person sees it. */
const ENGLISH_LABELS = [
  "Waiting for your OK",
  "Waiting for your approval",
  "This needs you",
  "Handed to you",
  "Refuse",
  "Allow once",
  "Always allow",
  "Don't do it",
  "I did it myself",
  "Details",
  "Show all",
  "Show less",
  "Allowed once by you",
  "Always allowed",
  "Refused by you",
  "You did it yourself",
  "Didn't work",
];

test("a waiting card in Italian has its labels in Italian and none in English", () => {
  const text = drawIt(
    request("google-imap/gmail_archive_messages", {
      args: { messageIds: ["a", "b"] },
    }),
    true,
  );
  for (const label of [
    "In attesa del tuo ok",
    "Rifiuta",
    "Consenti una volta",
    "Consenti sempre",
    "Dettagli",
  ])
    expect(text).toContain(label);
  for (const english of ENGLISH_LABELS) expect(text).not.toContain(english);
});

test("a card the person hands back to them is in Italian", () => {
  const text = drawIt(
    request("google-imap/gmail_archive_messages", {
      behaviour: "hand_off",
      args: { messageIds: ["a"] },
    }),
  );
  expect(text).toContain("Serve una tua decisione");
  expect(text).toContain("Non farlo");
  expect(text).toContain("L'ho fatto io");
  for (const english of ENGLISH_LABELS) expect(text).not.toContain(english);
});

test("a decided card shows its receipt and its outcome pill in Italian", () => {
  const allowed = drawIt(
    request("google-imap/gmail_archive_messages", {
      status: "approved",
      decision: "allow_once",
      decidedAt: new Date().toISOString(),
    }),
  );
  expect(allowed).toContain("Consentito una volta da te");
  expect(allowed).toContain("Consentita");
  for (const english of ENGLISH_LABELS) expect(allowed).not.toContain(english);

  const sent = drawIt(
    request("google-imap/gmail_send_message", {
      status: "completed",
      decision: "allow_once",
      decidedAt: new Date().toISOString(),
    }),
  );
  expect(sent).toContain("Inviata");
  for (const english of ENGLISH_LABELS) expect(sent).not.toContain(english);
});

test("a long body is folded with an Italian 'Show all' that names the length", () => {
  const text = drawIt(
    request("google-imap/gmail_send_message", {
      args: { to: "ana@example.org", subject: "Ciao", body: "x".repeat(700) },
    }),
  );
  expect(text).toContain("Mostra tutti i 700 caratteri");
  expect(text).not.toContain("Show all");
});

test("a file write is titled in Italian, and a mail's field labels are Italian", () => {
  const write = drawIt(
    request("computer/computer_write_file", {
      args: { path: "notes.txt", content: "ciao" },
    }),
  );
  expect(write).toContain("Scrivi un file");
  expect(write).not.toContain("Write file");

  const mail = drawIt(
    request("openbot/share_private_information", {
      args: {
        audience: "google-imap: ana@example.org",
        to: "ana@example.org",
        subject: "Fattura",
        body: "Ciao",
      },
    }),
  );
  expect(mail).toContain("Oggetto");
  expect(mail).not.toContain("Subject");
});

test("the same card in English keeps its English title and field labels", () => {
  const english = render(
    <AppLanguageValue language="en">
      <WideProvider value="off">
        <ApprovalCard
          onDecide={() => {}}
          request={request("computer/computer_write_file", {
            args: { path: "notes.txt" },
          })}
        />
      </WideProvider>
    </AppLanguageValue>,
  ).container.textContent as string;
  expect(english).toContain("Write file");
  expect(english).not.toContain("Scrivi un file");
});
