import { expect, test } from "bun:test";
import { CATALOGS, SOURCE } from "@/freeduet/i18n/catalogs";
import { createTranslator } from "@/freeduet/i18n/translate";
import {
  setupDetailText,
  setupLabelText,
  setupTitleText,
} from "@/lib/setup/setup-text";

/** D387: the setup checklist's row texts, written in English by the server, read in the person's language. */

const it = createTranslator(SOURCE, CATALOGS, "it" as never);
const en = createTranslator(SOURCE, CATALOGS, "en" as never);

test("every setup sentence has an Italian text, and English says what the server wrote", () => {
  const ids = Object.keys(SOURCE).filter((id) => id.startsWith("setup."));
  expect(ids.length).toBeGreaterThan(40);
  for (const id of ids) {
    const italian = (CATALOGS.it as unknown as Record<string, string>)[id];
    expect({ id, empty: italian === "" }).toEqual({ id, empty: false });
  }
});

test("the computer row that did not answer is said in Italian, with the causes and no blame on one", () => {
  const server =
    "Set up, but the computer service didn't answer. It may not be running, the network between the containers may be down, or its address or token may be wrong.";
  const said = setupDetailText(server, it);
  expect(said).toContain("il servizio del computer non ha risposto");
  expect(said).toContain("rete tra i container");
  expect(said).not.toMatch(/Set up|didn't/);
  expect(setupDetailText(server, en)).toBe(server);
});

test("sentences with a name in them, joined by the server, are said one by one", () => {
  const said = setupDetailText(
    "Key set, not checked yet. Check again to ask OpenAI.",
    it,
  );
  expect(said).toBe(
    "Chiave impostata, non ancora verificata. Controlla di nuovo per chiederlo a OpenAI.",
  );
  expect(
    setupDetailText("Without a model key, FreeDuet can't answer.", it),
  ).toContain("FreeDuet");
  expect(
    setupDetailText(
      "Members have browser-only computers, with no shell on this PC. Set up, not checked yet. Each Bot's computer starts the first time it's needed.",
      it,
    ),
  ).not.toMatch(/Members|Set up/);
});

test("a sentence the browser does not know stays as the server wrote it", () => {
  const text = "A new sentence. Set up, not checked yet.";
  expect(setupDetailText(text, it)).toBe(text);
});

test("titles and page labels follow the language; a browser-made row keeps its own title", () => {
  expect(setupTitleText({ id: "computer", title: "Bot computer" }, it)).toBe(
    "Computer dei bot",
  );
  expect(setupTitleText({ id: "notifications", title: "Notifiche" }, it)).toBe(
    "Notifiche",
  );
  expect(setupLabelText("Credentials", it)).toBe("Credenziali");
  expect(setupLabelText("FreeDuet's Gmail and Calendar tools", it)).toBe(
    "Gli strumenti Gmail e Calendar di FreeDuet",
  );
  expect(setupLabelText("Something else", it)).toBe("Something else");
});
