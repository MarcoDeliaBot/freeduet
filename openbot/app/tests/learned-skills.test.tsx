import { afterAll, afterEach, beforeAll, expect, test } from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LearnedSkills } from "@/components/skills/learned-skills";
import {
  ProposedLearnedSkill,
  proposedSkillId,
} from "@/components/skills/proposed-learned-skill";
import { SOURCE } from "@/freeduet/i18n/catalogs";
import { AppLanguageValue } from "@/freeduet/i18n/provider";
import type {
  LearnedSkill,
  LearnedSkillsPage,
  LearnedVersion,
} from "@/lib/plugins/learned-skills";
import { settleReactWork } from "./settle-react-work";

/** D451: "Learned skills" on the Skills page: what the person reads, and what is sent back when they decide. */

const realFetch = globalThis.fetch;
beforeAll(() => GlobalRegistrator.register({ url: "http://localhost:3010" }));
afterEach(() => {
  cleanup();
  globalThis.fetch = realFetch;
});
afterAll(async () => {
  await settleReactWork();
  GlobalRegistrator.unregister();
});

const FINGERPRINT = "a".repeat(64);
const STAMP = "c".repeat(64);
const HOSTILE =
  '<img src=x onerror="alert(1)"> [press here](javascript:alert(1))';
const URL_BASE = "/api/freeduet/learned-skills";

const version = (more: Partial<LearnedVersion> = {}): LearnedVersion => ({
  id: "v2",
  number: 2,
  state: "proposed",
  title: "Weekly price table",
  summary: "When the person asks for the table",
  ifFails: "Say which step failed.",
  steps: [
    {
      text: HOSTILE,
      member: { id: "bookkeeper", name: "Penny" },
      date: "2026-12-01T10:00:00.000Z",
      quote: "put the **changes** first",
      unavailable: false,
      label: "grounded",
    },
    {
      text: "Add one row for each product.",
      member: { id: "bookkeeper", name: "Penny" },
      date: "2026-12-02T10:00:00.000Z",
      quote: "",
      unavailable: true,
      label: "hallucinated",
    },
  ],
  fingerprint: FINGERPRINT,
  stamp: STAMP,
  reason: null,
  check: {
    engine: "claude-code",
    model: "sonnet",
    grounded: 1,
    total: 2,
    percent: 50,
    score: 0.9,
    previousScore: 0.8,
  },
  previous: {
    number: 1,
    title: "Price table",
    summary: "The old line",
    steps: ["The old step."],
    ifFails: "Ask.",
  },
  evidenceUnavailable: false,
  createdAt: "2026-12-03T10:00:00.000Z",
  activatedAt: null,
  canApprove: true,
  didNotPass: false,
  canRollback: false,
  ...more,
});
const skill = (more: Partial<LearnedSkill> = {}): LearnedSkill => ({
  id: "s1",
  scope: "member",
  member: { id: "bookkeeper", name: "Penny" },
  status: "waiting",
  mainId: "v2",
  activeId: "v1",
  waitingId: "v2",
  versions: [
    version(),
    version({
      id: "v1",
      number: 1,
      state: "active",
      title: "Price table",
      canApprove: false,
      previous: null,
      activatedAt: "2026-12-02T10:00:00.000Z",
    }),
  ],
  checking: false,
  ...more,
});

type Sent = { url: string; method: string; body?: unknown };
let reads = 0;
function serve(
  page: Partial<LearnedSkillsPage> = {},
  answer: () => Response = () => Response.json({}),
) {
  const sent: Sent[] = [];
  reads = 0;
  globalThis.fetch = (async (url: string, init?: RequestInit) => {
    const method = init?.method ?? "GET";
    if (method !== "GET") {
      sent.push({
        url: String(url),
        method,
        ...(init?.body ? { body: JSON.parse(String(init.body)) } : {}),
      });
      return answer();
    }
    reads += 1;
    return Response.json({
      skills: [skill()],
      approveFailed: false,
      canChange: true,
      canActivate: true,
      ...page,
    });
  }) as unknown as typeof fetch;
  return sent;
}

function draw(language: "en" | "it" = "en") {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <AppLanguageValue language={language}>
        <LearnedSkills />
      </AppLanguageValue>
    </QueryClientProvider>,
  );
}
const person = () => userEvent.setup({ document });

test("an empty list says plainly when one is proposed", async () => {
  serve({ skills: [] });
  const view = draw();
  await view.findByText(
    "No learned skills yet. Iris proposes one when five of your notes are about the same kind of work.",
  );
  expect(view.getByRole("switch").getAttribute("aria-checked")).toBe("false");
  expect(view.queryByRole("article")).toBeNull();
});

test("the card shows the whole text, its evidence, the verdict and the old text, as plain text", async () => {
  serve();
  const view = draw();
  const card = await view.findByRole("article", { name: "Weekly price table" });
  const text = card.textContent ?? "";
  for (const shown of [
    "For Penny",
    "On, and a new version waits for your answer",
    "When the person asks for the table",
    HOSTILE,
    "Add one row for each product.",
    "Say which step failed.",
    "“put the **changes** first”",
    "Penny · Dec 1, 2026 · The quote supports the step",
    "The evidence note is no longer available.",
    "The quote does not support the step",
    "Checked by: claude-code, sonnet",
    "Steps supported: 1 of 2 (50%)",
    "Score: 0.90. Before: 0.80",
    "Once approved, these members use this by themselves on matching tasks that Iris hands to them for you. You can also pick it with / in a chat with them. It gives them no new tool and no new permission.",
  ])
    expect(text).toContain(shown);
  // A model's words are never markup or a link.
  expect(card.querySelector("img, a, strong")).toBeNull();
  expect(
    within(card).getByRole("region", { name: "Approved text" }).textContent,
  ).toContain("The old step.");
  expect(
    within(card).getByRole("region", { name: "New text" }).textContent,
  ).toContain("Add one row for each product.");
});

test("Approve sends the version and the fingerprint of the text on screen; No, Switch off and Delete send theirs", async () => {
  const sent = serve();
  const view = draw();
  const user = person();
  await user.click(
    await view.findByRole("button", {
      name: "Approve: Weekly price table",
    }),
  );
  await waitFor(() => expect(sent.length).toBe(1));
  expect(sent[0]).toEqual({
    url: `${URL_BASE}/s1/approve`,
    method: "POST",
    body: { versionId: "v2", fingerprint: FINGERPRINT, stamp: STAMP },
  });
  await user.click(
    view.getByRole("button", {
      name: "No: Weekly price table",
    }),
  );
  await waitFor(() => expect(sent.length).toBe(2));
  expect(sent[1]).toEqual({
    url: `${URL_BASE}/s1/refuse`,
    method: "POST",
    body: { versionId: "v2" },
  });
  await user.click(
    view.getByRole("button", {
      name: "Switch off: Weekly price table",
    }),
  );
  await waitFor(() => expect(sent.length).toBe(3));
  expect(sent[2]).toEqual({ url: `${URL_BASE}/s1/switch-off`, method: "POST" });
  // Delete asks once more; it is reached and pressed with the keyboard.
  const remove = view.getByRole("button", {
    name: "Delete: Weekly price table",
  });
  remove.focus();
  await user.keyboard("{Enter}");
  const dialog = await view.findByRole("dialog");
  expect(sent.length).toBe(3);
  await user.click(within(dialog).getByRole("button", { name: "Delete" }));
  await waitFor(() => expect(sent.length).toBe(4));
  expect(sent[3]).toEqual({ url: `${URL_BASE}/s1`, method: "DELETE" });
});

test("going back sends the fingerprint of the earlier version; a refusal is said in the person's language", async () => {
  const sent = serve(
    {
      skills: [
        skill({
          versions: [
            version(),
            version({
              id: "v1",
              number: 1,
              state: "superseded",
              title: "Price table",
              fingerprint: "b".repeat(64),
              canApprove: false,
              canRollback: true,
              previous: null,
            }),
          ],
        }),
      ],
    },
    () => Response.json({ error: "stale", code: "stale" }, { status: 409 }),
  );
  const view = draw("it");
  const user = person();
  await user.click(await view.findByText("Altre versioni (1)"));
  await user.click(
    view.getByRole("button", {
      name: "Torna a questa versione: Price table (Versione 1)",
    }),
  );
  await waitFor(() => expect(sent.length).toBe(1));
  expect(sent[0]).toEqual({
    url: `${URL_BASE}/s1/rollback`,
    method: "POST",
    body: { versionId: "v1", fingerprint: "b".repeat(64) },
  });
  expect((await view.findByRole("alert")).textContent).toContain(
    "Il testo approvato è cambiato",
  );
  // What was on screen may be old: the list is read again after the refusal.
  await waitFor(() => expect(reads).toBe(2));
});

test("a skill that did not pass has no Approve until the setting is on, and the setting warns first", async () => {
  const failed = skill({
    activeId: null,
    versions: [
      version({
        state: "did_not_pass",
        reason: "not_grounded",
        canApprove: false,
        didNotPass: true,
        previous: null,
      }),
    ],
  });
  const sent = serve({ skills: [failed] });
  const view = draw();
  const user = person();
  await view.findByText(
    "Did not pass: fewer than 80% of the steps are supported.",
  );
  expect(view.queryByRole("button", { name: /^Approve/ })).toBeNull();
  await view.findByText(/To approve it, first switch on/);
  await user.click(view.getByRole("switch"));
  const dialog = await view.findByRole("dialog");
  const turnOn = within(dialog).getByRole("button", { name: "Turn on" });
  expect((turnOn as HTMLButtonElement).disabled).toBe(true);
  expect(sent).toEqual([]);
  await user.click(within(dialog).getByRole("checkbox"));
  await user.click(turnOn);
  await waitFor(() => expect(sent.length).toBe(1));
  expect(sent[0]).toEqual({
    url: `${URL_BASE}/setting`,
    method: "PUT",
    body: { enabled: true, confirm: true },
  });
});

test("a version with no verdict is asked about again", async () => {
  const sent = serve({
    skills: [
      skill({
        activeId: null,
        versions: [
          version({
            state: "not_checked",
            reason: "no_answer",
            check: null,
            canApprove: false,
            previous: null,
          }),
        ],
      }),
    ],
  });
  const view = draw();
  await view.findByText("Not checked: no model answered.");
  await person().click(
    view.getByRole("button", {
      name: "Check again: Weekly price table",
    }),
  );
  await waitFor(() => expect(sent.length).toBe(1));
  expect(sent[0]?.url).toBe(`${URL_BASE}/s1/recheck`);
});

test("where nothing may be changed there are no buttons and the switch is off", async () => {
  serve({
    canChange: false,
    canActivate: false,
    skills: [skill({ versions: [version({ canApprove: false })] })],
  });
  const view = draw();
  await view.findByText(
    "You can change this only at the computer FreeDuet runs on.",
  );
  expect(view.queryByRole("button")).toBeNull();
  expect(view.getByRole("switch").getAttribute("aria-disabled")).toBe("true");
});

test.each(["en", "it"] as const)(
  "every button's accessible name holds the words on it (%s)",
  async (language) => {
    const off = version({
      id: "v1",
      number: 1,
      state: "superseded",
      canApprove: false,
      canRollback: true,
      previous: null,
    });
    serve({
      approveFailed: true,
      skills: [
        skill({ versions: [version({ didNotPass: true }), off] }),
        skill({
          id: "s2",
          mainId: "v1",
          activeId: null,
          waitingId: null,
          status: "off",
          versions: [off],
        }),
        skill({
          id: "s3",
          versions: [
            version({ state: "not_checked", check: null, canApprove: false }),
          ],
        }),
      ],
    });
    const view = draw(language);
    await view.findAllByRole("article");
    const buttons = [...view.container.querySelectorAll("button")].filter(
      (button) => button.textContent,
    );
    expect(buttons.length).toBeGreaterThan(8);
    for (const button of buttons) {
      const visible = (button.textContent ?? "").toLowerCase();
      const name = (button.getAttribute("aria-label") ?? visible).toLowerCase();
      expect(name).toContain(visible);
    }
  },
);

test("no word says a skill is in use, and the warning does not promise who is asked", async () => {
  expect(SOURCE["learnedSkills.stateActive"]).not.toBe("In use");
  expect(SOURCE["learnedSkills.statusClosed"]).not.toBe("Not in use");
  expect(SOURCE["learnedSkills.warningAccess"]).toBe(
    "It gives no new tool and no new permission; what asks you now still asks you.",
  );
});

const RESULT = JSON.stringify({
  proposal: { skillId: "s1", versionId: "v2", state: "proposed" },
  say: "The draft is kept and is NOT active.",
});

test("in the conversation, a drafted skill draws the same card, and Approve sends what is on it", async () => {
  const sent = serve();
  const view = render(
    <QueryClientProvider client={new QueryClient()}>
      <AppLanguageValue language="en">
        <ProposedLearnedSkill name="propose_skill" result={RESULT} />
      </AppLanguageValue>
    </QueryClientProvider>,
  );
  await view.findByRole("article");
  await person().click(view.getByRole("button", { name: /^Approve:/ }));
  await waitFor(() => expect(sent).toHaveLength(1));
  expect(sent[0]?.url).toContain("/s1/approve");
  expect(sent[0]?.body).toEqual({
    versionId: "v2",
    fingerprint: FINGERPRINT,
    stamp: STAMP,
  });
});

test("only a propose_skill result that names a skill draws a card", () => {
  expect(proposedSkillId("propose_skill", RESULT)).toBe("s1");
  expect(proposedSkillId("propose_skill", JSON.stringify(RESULT))).toBe("s1");
  expect(proposedSkillId("sort_notes", RESULT)).toBeNull();
  expect(proposedSkillId("propose_skill", "Refused. One a day.")).toBeNull();
  expect(proposedSkillId("propose_skill")).toBeNull();
});
