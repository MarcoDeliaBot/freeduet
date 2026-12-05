import { afterEach, expect, test } from "bun:test";
import { QueryClient } from "@tanstack/react-query";
import { CATALOGS, SOURCE } from "@/freeduet/i18n/catalogs";
import { createTranslator } from "@/freeduet/i18n/translate";
import {
  agentErrorText,
  createAgentMutationOptions,
  ShareRefusedError,
  updateAgentMutationOptions,
} from "@/lib/agents/mutations";

/**
 * D305: a person who is not an administrator who tries to open a Bot on their own server to everybody
 * is told so in their language. The server sends a code; the app words it.
 */

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

const INPUT = {
  name: "Partner",
  title: "Partner assistant",
  roleDescription: "Answers partner questions.",
  visibility: "public" as const,
  endpoint: "https://partner.example/ag-ui",
};

const refused = () =>
  new Response(
    JSON.stringify({
      error: "Only an administrator can ...",
      code: "bot_share_admin_only",
    }),
    { status: 403, headers: { "content-type": "application/json" } },
  );

test("the message exists in English and in every other language, and is its own sentence", () => {
  const english = SOURCE["bot.setup.shareRefused"];
  expect(english.length).toBeGreaterThan(20);
  for (const [code, catalog] of Object.entries(CATALOGS)) {
    const own = (catalog as unknown as Record<string, string>)[
      "bot.setup.shareRefused"
    ];
    expect({
      code,
      present: typeof own === "string" && own.length > 20,
    }).toEqual({
      code,
      present: true,
    });
    expect({ code, same: own === english }).toEqual({ code, same: false });
  }
});

test("a create and an edit that the server refuses with the code throw the refusal, shown in the person's language", async () => {
  globalThis.fetch = (async () => refused()) as unknown as typeof fetch;
  const queryClient = new QueryClient();
  const create = createAgentMutationOptions(queryClient).mutationFn;
  const update = updateAgentMutationOptions(queryClient).mutationFn;

  const failures: unknown[] = [];
  await create?.(INPUT, undefined as never).catch((e) => failures.push(e));
  await update?.({ agentId: "bot-1", input: INPUT }, undefined as never).catch(
    (e) => failures.push(e),
  );
  expect(failures).toHaveLength(2);
  for (const failure of failures) {
    expect(failure).toBeInstanceOf(ShareRefusedError);
    const italian = createTranslator(SOURCE, CATALOGS, "it");
    expect(agentErrorText(failure, italian, "x")).toBe(
      (CATALOGS.it as unknown as Record<string, string>)[
        "bot.setup.shareRefused"
      ],
    );
  }
});

test("any other refusal still shows the server's own words", async () => {
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({ error: "You can't manage this Bot." }), {
      status: 403,
    })) as unknown as typeof fetch;
  const create = createAgentMutationOptions(new QueryClient()).mutationFn;
  const failure = await create?.(INPUT, undefined as never).catch((e) => e);
  expect(failure).not.toBeInstanceOf(ShareRefusedError);
  expect(agentErrorText(failure, (() => "x") as never, "fallback")).toBe(
    "You can't manage this Bot.",
  );
});
