import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  expect,
  test,
} from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { replyToReadAloud } from "@/freeduet/voice-out/auto-read";
import { resetVoiceStatus } from "@/freeduet/voice-out/use-voice-out";
import { LocalVoiceControl } from "@/freeduet/voice-out/local-voice-control";
import {
  type AudioLike,
  createVoicePlayer,
  voicePlayer,
} from "@/freeduet/voice-out/player";

/** D321: the local voice in the chat: the player's order and stops, the control, and the automatic reading. */

function fakePlayer() {
  const log: string[] = [];
  const audios: (AudioLike & { url: string })[] = [];
  const player = createVoicePlayer({
    fetchAudio: async (chunk) => {
      log.push(`fetch:${chunk.text}`);
      return `blob:${chunk.text}`;
    },
    createAudio: (url) => {
      const audio = {
        url,
        onended: null as (() => void) | null,
        onerror: null as (() => void) | null,
        play: async () => {
          log.push(`play:${url.slice(5)}`);
        },
        pause: () => log.push(`pause:${url.slice(5)}`),
      };
      audios.push(audio);
      return audio;
    },
    release: () => {},
  });
  return { player, log, audios };
}
const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

test("chunks play in order, and the next one is fetched while the first plays", async () => {
  const { player, log, audios } = fakePlayer();
  const done = player.play("m1", [
    { text: "a", lang: "en" },
    { text: "b", lang: "en" },
  ]);
  await tick();
  expect(log).toEqual(["fetch:a", "fetch:b", "play:a"]);
  expect(player.getState()).toEqual({ key: "m1", status: "playing" });
  audios[0].onended?.();
  await tick();
  expect(log.at(-1)).toBe("play:b");
  audios[1].onended?.();
  await done;
  expect(player.getState().status).toBe("idle");
});

test("stop ends the reading and nothing after it plays", async () => {
  const { player, log, audios } = fakePlayer();
  void player.play("m1", [
    { text: "a", lang: "en" },
    { text: "b", lang: "en" },
  ]);
  await tick();
  player.stop();
  expect(log).toContain("pause:a");
  audios[0].onended?.();
  await tick();
  expect(log).not.toContain("play:b");
  expect(player.getState().status).toBe("idle");
});

test("the microphone opening stops the reading, and nothing starts while it is open", async () => {
  const { player, log } = fakePlayer();
  void player.play("m1", [{ text: "a", lang: "en" }]);
  await tick();
  expect(player.getState().status).toBe("playing");
  player.setMicOpen(true);
  expect(player.getState().status).toBe("idle");
  await player.play("m2", [{ text: "z", lang: "en" }]);
  expect(log).not.toContain("fetch:z");
  player.setMicOpen(false);
  void player.play("m2", [{ text: "z", lang: "en" }]);
  await tick();
  expect(log).toContain("play:z");
});

test("a voice that fails stops quietly", async () => {
  const player = createVoicePlayer({
    fetchAudio: async () => {
      throw new Error("no");
    },
    createAudio: () => {
      throw new Error("unused");
    },
    release: () => {},
  });
  await player.play("m1", [{ text: "a", lang: "en" }]);
  expect(player.getState().status).toBe("idle");
});

test("a dictated message's reply is read, once; a typed one's is not", () => {
  const dictated = [
    { kind: "text", id: "voice-1", role: "user", text: "ciao" },
    { kind: "text", id: "a1", role: "assistant", text: "Hello." },
    { kind: "tool", id: "t1" },
    { kind: "text", id: "a2", role: "assistant", text: "More." },
  ];
  expect(replyToReadAloud(dictated, new Set())).toEqual({
    id: "a2",
    text: "Hello.\n\nMore.",
  });
  expect(replyToReadAloud(dictated, new Set(["a2"]))).toBeNull();
  const typed = [
    { kind: "text", id: "u1", role: "user", text: "ciao" },
    { kind: "text", id: "a1", role: "assistant", text: "Hello." },
  ];
  expect(replyToReadAloud(typed, new Set())).toBeNull();
  expect(
    replyToReadAloud(
      [{ kind: "text", id: "voice-1", role: "user", text: "x" }],
      new Set(),
    ),
  ).toBeNull();
});

// The control, in a DOM, with the voice routes faked.
const realFetch = global.fetch;
const realAudio = (globalThis as { Audio?: unknown }).Audio;
let voiceOn = true;
let spoken: string[] = [];

beforeAll(() => GlobalRegistrator.register());
afterAll(() => GlobalRegistrator.unregister());
beforeEach(() => {
  spoken = [];
  global.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (url.endsWith("/api/freeduet/voice/speak")) {
      spoken.push((JSON.parse(String(init?.body)) as { text: string }).text);
      return new Response(new Uint8Array([1, 2]), {
        headers: { "content-type": "audio/mpeg" },
      });
    }
    return Response.json(
      voiceOn
        ? { on: true, languages: ["en", "it"] }
        : { on: false, languages: [] },
    );
  }) as unknown as typeof fetch;
  (globalThis as { Audio: unknown }).Audio = class {
    onended: (() => void) | null = null;
    onerror: (() => void) | null = null;
    play = async () => {};
    pause = () => {};
  };
  URL.createObjectURL = () => "blob:x";
  URL.revokeObjectURL = () => {};
});
afterEach(() => {
  voicePlayer.stop();
  voicePlayer.setMicOpen(false);
  cleanup();
  global.fetch = realFetch;
  (globalThis as { Audio?: unknown }).Audio = realAudio;
});

const view = () => {
  resetVoiceStatus();
  return render(
    <LocalVoiceControl
      playKey="m1"
      reply="Hello there. Ciao a tutti, come stai oggi?"
    />,
  );
};

test("the listen control is hidden while the voice is off", async () => {
  voiceOn = false;
  const { queryByTestId } = view();
  await tick();
  await tick();
  expect(queryByTestId("listen-control")).toBeNull();
});

test("the listen control plays the chunks in order, a second press stops, the microphone stops it", async () => {
  voiceOn = true;
  const { findByRole, getByRole } = view();
  const button = await findByRole("button", { name: "Listen" });
  fireEvent.click(button);
  await waitFor(() =>
    expect(getByRole("button", { name: "Stop listening" })).toBeTruthy(),
  );
  expect(spoken[0]).toBe("Hello there.");
  fireEvent.click(getByRole("button", { name: "Stop listening" }));
  await waitFor(() =>
    expect(getByRole("button", { name: "Listen" })).toBeTruthy(),
  );
  fireEvent.click(getByRole("button", { name: "Listen" }));
  await waitFor(() =>
    expect(getByRole("button", { name: "Stop listening" })).toBeTruthy(),
  );
  voicePlayer.setMicOpen(true);
  await waitFor(() =>
    expect(getByRole("button", { name: "Listen" })).toBeTruthy(),
  );
});

test("in a remote session (the phone outside home) the listen control is drawn and speaks, as at home (D326)", async () => {
  // The control asks only the voice routes and never reads the remote flag: the server's list (remote-limits.ts)
  // is what lets the two calls through. Here every other answer says "remote", and the voice is on.
  voiceOn = true;
  const inner = global.fetch;
  global.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    if (String(input).endsWith("/api/me"))
      return Response.json({ user: { id: "u1" }, remote: true });
    return inner(input, init);
  }) as unknown as typeof fetch;
  const { findByRole, getByRole } = view();
  fireEvent.click(await findByRole("button", { name: "Listen" }));
  await waitFor(() =>
    expect(getByRole("button", { name: "Stop listening" })).toBeTruthy(),
  );
  expect(spoken[0]).toBe("Hello there.");
});
