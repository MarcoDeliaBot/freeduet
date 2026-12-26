import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  expect,
  test,
} from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import {
  act,
  cleanup,
  fireEvent,
  render,
  waitFor,
} from "@testing-library/react";
import { ReadAloudControl } from "@/components/channels/chat-transcript";
import {
  LocalVoiceSetting,
  ReadAloudSetting,
} from "@/components/settings/read-aloud-setting";
import {
  resetTtsStatus,
  serverVoiceFor,
  sofiaPlayer,
  ttsStatusOf,
} from "@/freeduet/voice-out/local-tts";
import { READ_ALOUD_KEY } from "@/lib/voice/speech";

/**
 * D410: Sofia's reply uses the server voice when the server says it is on and ready, the browser voice otherwise, and
 * nothing is spoken with read aloud off. The server and the browser's speech and audio are stubs.
 */

type Call = {
  url: string;
  method: string;
  headers: Record<string, string>;
  body: unknown;
};
let calls: Call[] = [];
let ttsAnswer: Record<string, unknown> = { on: false };
const spoken: string[] = [];
const played: string[] = [];
const realFetch = globalThis.fetch;

class StubAudio {
  onended: (() => void) | null = null;
  onerror: (() => void) | null = null;
  constructor(public url: string) {}
  async play() {
    played.push(this.url);
    queueMicrotask(() => this.onended?.());
  }
  pause() {}
}
class StubUtterance {
  lang = "";
  voice: unknown = null;
  onend: (() => void) | null = null;
  onerror: (() => void) | null = null;
  constructor(public text: string) {}
}

beforeAll(() => {
  GlobalRegistrator.register();
  Object.defineProperty(window, "speechSynthesis", {
    value: {
      getVoices: () => [
        { name: "Riccardo", lang: "it-IT", localService: true },
      ],
      speak: (u: StubUtterance) => spoken.push(u.text),
      cancel: () => undefined,
    },
    configurable: true,
  });
  Object.assign(globalThis, {
    SpeechSynthesisUtterance: StubUtterance,
    Audio: StubAudio,
  });
  URL.createObjectURL = () => `blob:${played.length}`;
  URL.revokeObjectURL = () => undefined;
});
afterAll(() => {
  globalThis.fetch = realFetch;
  GlobalRegistrator.unregister();
});
beforeEach(() => {
  calls = [];
  spoken.length = 0;
  played.length = 0;
  ttsAnswer = { on: false };
  resetTtsStatus();
  window.localStorage.removeItem(READ_ALOUD_KEY);
  globalThis.fetch = (async (input: unknown, init: RequestInit = {}) => {
    const url = String(input);
    const headers = (init.headers ?? {}) as Record<string, string>;
    calls.push({
      url,
      method: init.method ?? "GET",
      headers,
      body: init.body ? JSON.parse(String(init.body)) : undefined,
    });
    if (url === "/api/freeduet/local-tts") return Response.json(ttsAnswer);
    if (url.endsWith("/speak"))
      return new Response(new Uint8Array([1, 2]), {
        headers: { "content-type": "audio/wav" },
      });
    return Response.json({});
  }) as never;
});
afterEach(() => {
  sofiaPlayer.stop();
  cleanup();
});

const speakCalls = () => calls.filter((call) => call.url.endsWith("/speak"));
const READY = {
  on: true,
  state: "ready",
  sizeLabel: "3.3 GB",
  voices: ["sofia-it"],
};

test("status parsing: off unless on with a known state; a licence only while it waits", () => {
  expect(ttsStatusOf(null).state).toBe("off");
  expect(ttsStatusOf({ on: false }).state).toBe("off");
  expect(ttsStatusOf({ on: true, state: "weird" }).state).toBe("error");
  expect(ttsStatusOf(READY).state).toBe("ready");
  const waiting = ttsStatusOf({
    on: true,
    state: "licence",
    licence: { en: "E", it: "I", links: ["https://a.example", "http://no"] },
  });
  expect(waiting.licence).toEqual({
    en: "E",
    it: "I",
    links: ["https://a.example"],
  });
  expect(ttsStatusOf({ ...READY, licence: { en: "x" } }).licence).toBeNull();
});

test("only Sofia, and only when ready, takes the server voice", () => {
  expect(serverVoiceFor({ state: "ready" }, "teacher")).toBe(true);
  expect(serverVoiceFor({ state: "ready" }, "mail")).toBe(false);
  expect(serverVoiceFor({ state: "ready" }, undefined)).toBe(false);
  for (const state of [
    "off",
    "licence",
    "downloading",
    "loading",
    "preparing",
    "error",
    "unreachable",
  ] as const)
    expect(serverVoiceFor({ state }, "teacher")).toBe(false);
});

test("Sofia, switch on, voice ready: the server voice reads each sentence, the browser voice stays silent", async () => {
  window.localStorage.setItem(READ_ALOUD_KEY, "on");
  ttsAnswer = READY;
  const view = render(
    <ReadAloudControl
      member="teacher"
      reply="Ciao! Oggi studiamo il passato prossimo. Pronto?"
    />,
  );
  await waitFor(() =>
    expect(calls.some((c) => c.url === "/api/freeduet/local-tts")).toBe(true),
  );
  // The status arrives, then the press.
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
  });
  fireEvent.click(view.getByRole("button", { name: "Read aloud" }));
  await waitFor(() => expect(played.length).toBeGreaterThan(0));
  expect(spoken).toEqual([]);
  const bodies = speakCalls().map(
    (c) => c.body as { member: string; text: string },
  );
  expect(bodies.length).toBeGreaterThan(0);
  expect(bodies.every((b) => b.member === "teacher")).toBe(true);
  // The first request is ONE sentence, so it starts soon.
  expect(bodies[0].text).toBe("Ciao!");
  expect(bodies.map((b) => b.text).join(" ")).toBe(
    "Ciao! Oggi studiamo il passato prossimo. Pronto?",
  );
});

test("Sofia with the voice not ready: the browser voice, and no call to the server voice", async () => {
  window.localStorage.setItem(READ_ALOUD_KEY, "on");
  for (const answer of [
    { on: false },
    { on: true, state: "licence" },
    { on: true, state: "downloading" },
  ]) {
    ttsAnswer = answer;
    resetTtsStatus();
    spoken.length = 0;
    const view = render(
      <ReadAloudControl member="teacher" reply="Ciao a tutti." />,
    );
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
    fireEvent.click(view.getByRole("button", { name: "Read aloud" }));
    expect(spoken).toEqual(["Ciao a tutti."]);
    cleanup();
  }
  expect(speakCalls()).toEqual([]);
});

test("another member keeps the browser voice even when the server voice is ready", async () => {
  window.localStorage.setItem(READ_ALOUD_KEY, "on");
  ttsAnswer = READY;
  const view = render(<ReadAloudControl member="mail" reply="Ciao a tutti." />);
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
  });
  fireEvent.click(view.getByRole("button", { name: "Read aloud" }));
  expect(spoken).toEqual(["Ciao a tutti."]);
  expect(speakCalls()).toEqual([]);
});

test("read aloud off: no control, nothing spoken, no request for audio", async () => {
  ttsAnswer = READY;
  const view = render(<ReadAloudControl member="teacher" reply="Ciao." />);
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
  });
  expect(view.queryByRole("button", { name: "Read aloud" })).toBeNull();
  expect(spoken).toEqual([]);
  expect(speakCalls()).toEqual([]);
});

test("Settings: the licence notice, the size and the confirmation; nothing is sent before the press", async () => {
  ttsAnswer = {
    on: true,
    state: "licence",
    sizeLabel: "3.3 GB",
    licenceVersion: "2026-12-21",
    licence: {
      en: "Weights are CC-BY-NC. Tokenizer: Boson Higgs Audio 2 Community License.",
      it: "I pesi sono CC-BY-NC.",
      links: ["https://huggingface.co/k2-fsa/OmniVoice"],
    },
  };
  const view = render(<ReadAloudSetting />);
  await waitFor(() => view.getByTestId("local-voice-licence"));
  expect(view.getByTestId("local-voice-licence").textContent).toContain(
    "CC-BY-NC",
  );
  expect(view.getByText(/3\.3 GB/)).toBeTruthy();
  expect(
    view.getByText("https://huggingface.co/k2-fsa/OmniVoice"),
  ).toBeTruthy();
  const button = view.getByRole("button", {
    name: "Confirm and download",
  }) as HTMLButtonElement;
  expect(button.disabled).toBe(true);
  fireEvent.click(button);
  expect(calls.filter((c) => c.method === "POST")).toEqual([]);
  fireEvent.click(view.getByRole("checkbox"));
  expect(button.disabled).toBe(false);
  fireEvent.click(button);
  await waitFor(() =>
    expect(calls.some((c) => c.url.endsWith("/licence"))).toBe(true),
  );
  const post = calls.find((c) => c.url.endsWith("/licence"));
  expect(post?.body).toEqual({ version: "2026-12-21" });
  expect(post?.headers["x-freeduet-tts"]).toBe("1");
});

test("Settings: the licence box comes with a hint until it is ticked, then the hint goes and the button turns on", async () => {
  ttsAnswer = {
    on: true,
    state: "licence",
    sizeLabel: "3.3 GB",
    licenceVersion: "2026-12-21",
    licence: {
      en: "Weights are CC-BY-NC.",
      it: "I pesi sono CC-BY-NC.",
      links: [],
    },
  };
  const view = render(<LocalVoiceSetting />);
  await waitFor(() => view.getByTestId("local-voice-check-first"));
  expect(view.getByTestId("local-voice-check-first").textContent).toBe(
    "Tick the box first: then the button turns on.",
  );
  const button = view.getByRole("button", {
    name: "Confirm and download",
  }) as HTMLButtonElement;
  expect(button.disabled).toBe(true);
  fireEvent.click(view.getByRole("checkbox"));
  expect(view.queryByTestId("local-voice-check-first")).toBeNull();
  expect(button.disabled).toBe(false);
});

test("Settings: nothing about the local voice when the server says it is off", async () => {
  const view = render(<ReadAloudSetting />);
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
  });
  expect(view.queryByText("Sofia's local voice")).toBeNull();
});

test("Settings: the switch may turn on with a ready server voice and no browser voice", async () => {
  ttsAnswer = READY;
  Object.defineProperty(window, "speechSynthesis", {
    value: {
      getVoices: () => [],
      speak: () => undefined,
      cancel: () => undefined,
    },
    configurable: true,
  });
  const view = render(<ReadAloudSetting />);
  await waitFor(() => view.getByText(/Ready\. Sofia reads/));
  fireEvent.click(view.getByRole("switch", { name: "Read replies aloud" }));
  expect(window.localStorage.getItem(READ_ALOUD_KEY)).toBe("on");
});
