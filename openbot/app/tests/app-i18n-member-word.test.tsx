import { afterAll, afterEach, beforeAll, expect, test } from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render } from "@testing-library/react";
import { TeamBotConsentCard } from "@/components/channels/team-bot-consent";
import { VoiceChatCard } from "@/components/channels/voice-chat-card";
import { CATALOGS, SOURCE } from "@/freeduet/i18n/catalogs";
import { AppLanguageValue } from "@/freeduet/i18n/provider";
import { createTranslator } from "@/freeduet/i18n/translate";
import { settleReactWork } from "./settle-react-work";

/**
 * D211: strings that were hard-coded in the app and said "Bot" now come from the catalogue, so
 * they say member in English and membro in Italian, and a language with no translation yet (the
 * nine others, empty on purpose) reads English.
 */

const itT = createTranslator(SOURCE, CATALOGS, "it");
const enT = createTranslator(SOURCE, {}, "en");

beforeAll(() => {
  GlobalRegistrator.register({ url: "http://localhost/" });
});
afterEach(() => {
  cleanup();
});
afterAll(async () => {
  await settleReactWork();
  GlobalRegistrator.unregister();
});

const call = {
  id: "call_1",
  durationSeconds: 5,
  summary: null,
  summaryStatus: "failed",
  transcript: [
    { id: "a", role: "user", text: "Hello" },
    { id: "b", role: "assistant", text: "Hi" },
  ],
} as never;

function consent(language: "it" | "en") {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <AppLanguageValue language={language}>
        <TeamBotConsentCard botId="b" message="m" serverId="s" />
      </AppLanguageValue>
    </QueryClientProvider>,
  );
}

test("the consent card's button says member in English and membro in Italian", () => {
  expect(consent("en").getByText("Always allow for this member")).toBeTruthy();
  cleanup();
  const italian = consent("it");
  expect(italian.getByText("Consenti sempre per questo membro")).toBeTruthy();
  expect(italian.queryByText(/\bBot\b/)).toBeNull();
  expect(itT("member.consent.alwaysThis")).toBe(
    "Consenti sempre per questo membro",
  );
});

test("D252: the consent card's all-members button and sentence say member, membro and membre, never Team Bot", () => {
  expect(consent("en").getByText("Always allow for all members")).toBeTruthy();
  cleanup();
  const italian = consent("it");
  expect(italian.getByText("Consenti sempre per tutti i membri")).toBeTruthy();
  expect(italian.getByText(/Questo membro vuole usare/)).toBeTruthy();
  expect(italian.container.textContent).not.toMatch(/Team Bot/);
  cleanup();
  const french = render(
    <QueryClientProvider client={new QueryClient()}>
      <AppLanguageValue language="fr">
        <TeamBotConsentCard botId="b" serverId="s" />
      </AppLanguageValue>
    </QueryClientProvider>,
  );
  expect(
    french.getByText("Toujours autoriser pour tous les membres"),
  ).toBeTruthy();
});

test("the voice transcript names the speaker member, membro or, untranslated, English", () => {
  const english = render(
    <AppLanguageValue language="en">
      <VoiceChatCard call={call} />
    </AppLanguageValue>,
  );
  expect(english.getByText("Member")).toBeTruthy();
  cleanup();
  const italian = render(
    <AppLanguageValue language="it">
      <VoiceChatCard call={call} />
    </AppLanguageValue>,
  );
  expect(italian.getByText("Membro")).toBeTruthy();
  cleanup();
  // A language whose value is empty (a translation round fills it) reads English.
  const german = render(
    <AppLanguageValue language="de">
      <VoiceChatCard call={call} />
    </AppLanguageValue>,
  );
  expect(german.getByText("Member")).toBeTruthy();
  expect(enT("member.voice.speaker")).toBe("Member");
});
