import { afterAll, afterEach, beforeAll, expect, test } from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { cleanup, render } from "@testing-library/react";
import { ChannelPagination } from "@/components/app-sidebar/channel-pagination";
import { RejectedFiles } from "@/components/channels/composer/rejected-files";
import { VoiceChatCard } from "@/components/channels/voice-chat-card";
import { AppLanguageValue } from "@/freeduet/i18n/provider";
import { settleReactWork } from "./settle-react-work";

/**
 * D274: three of the chat and channel surfaces read the app language, one per area: the sidebar's
 * older-conversations row, the composer's refusals and a voice chat's card. With no language set,
 * each still reads English.
 */

beforeAll(() => GlobalRegistrator.register({ url: "http://localhost/" }));
afterEach(cleanup);
afterAll(async () => {
  await settleReactWork();
  GlobalRegistrator.unregister();
});

test("the sidebar's older-conversations error reads Italian, and English with no language set", () => {
  const failed = {
    hasNextPage: true,
    isFetching: false,
    isFetchingNextPage: false,
    isFetchNextPageError: true,
    fetchNextPage: async () => {},
  } as never;
  const scrollRoot = { current: null } as never;
  const italian = render(
    <AppLanguageValue language="it">
      <ChannelPagination
        query={failed}
        scrollRoot={scrollRoot}
        searching={false}
      />
    </AppLanguageValue>,
  );
  expect(italian.getByRole("alert").textContent).toBe(
    "Non riesco a caricare le conversazioni più vecchie.",
  );
  expect(italian.getByRole("button", { name: "Riprova" })).toBeTruthy();
  cleanup();

  const english = render(
    <ChannelPagination
      query={failed}
      scrollRoot={scrollRoot}
      searching={false}
    />,
  );
  expect(english.getByRole("alert").textContent).toBe(
    "Couldn't load older conversations.",
  );
  expect(english.getByRole("button", { name: "Try again" })).toBeTruthy();
});

test("a refused file's dismiss button reads Italian, one refusal or several, and English with no language set", () => {
  const one = [
    { id: "1", name: "logo.svg", reason: "SVG files are not accepted." },
  ];
  const two = [
    ...one,
    { id: "2", name: "setup.exe", reason: "Programs are not accepted." },
  ];
  const italian = render(
    <AppLanguageValue language="it">
      <RejectedFiles onDismiss={() => {}} rejected={one} />
    </AppLanguageValue>,
  );
  expect(
    italian.getByRole("button", { name: "Chiudi questo rifiuto" }),
  ).toBeTruthy();
  cleanup();

  const several = render(
    <AppLanguageValue language="it">
      <RejectedFiles onDismiss={() => {}} rejected={two} />
    </AppLanguageValue>,
  );
  expect(
    several.getByRole("button", { name: "Chiudi questi 2 rifiuti" }),
  ).toBeTruthy();
  cleanup();

  const english = render(<RejectedFiles onDismiss={() => {}} rejected={one} />);
  expect(
    english.getByRole("button", { name: "Dismiss this refusal" }),
  ).toBeTruthy();
});

test("a voice chat card reads Italian in its title, its speaker and its summary, and English with no language set", () => {
  const call = {
    id: "call-1",
    saveState: "saved",
    durationSeconds: 65,
    transcript: [{ id: "line-1", role: "user", text: "Ciao" }],
    summary: undefined,
    summaryStatus: "failed",
  } as never;
  const italian = render(
    <AppLanguageValue language="it">
      <VoiceChatCard call={call} />
    </AppLanguageValue>,
  );
  expect(italian.getByText("Chat vocale")).toBeTruthy();
  expect(italian.getByText("Tu")).toBeTruthy();
  expect(
    italian.getByText(
      "Trascrizione salvata. Non è stato possibile generare il riepilogo.",
    ),
  ).toBeTruthy();
  expect(
    italian.getByText("Puoi comunque aprire la trascrizione."),
  ).toBeTruthy();
  expect(
    italian.getByRole("button", { name: "Riprova il riepilogo" }),
  ).toBeTruthy();
  cleanup();

  const english = render(<VoiceChatCard call={call} />);
  expect(english.getByText("Voice chat")).toBeTruthy();
  expect(english.getByText("You")).toBeTruthy();
  expect(
    english.getByText("Transcript saved. A summary couldn’t be generated."),
  ).toBeTruthy();
  expect(
    english.getByText("You can still expand the transcript."),
  ).toBeTruthy();
  expect(english.getByRole("button", { name: "Retry summary" })).toBeTruthy();
});
