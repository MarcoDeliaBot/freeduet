import { describe, expect, test } from "bun:test";
import { createChannelTitler } from "../src/channels/titler";

function respondWith(body: unknown, status = 200) {
  const calls: { url: string; body: Record<string, unknown> }[] = [];
  const fetchImpl = (async (url: string | URL, init?: RequestInit) => {
    calls.push({
      url: String(url),
      body: JSON.parse(String(init?.body ?? "{}")),
    });
    return new Response(
      typeof body === "string" ? body : JSON.stringify(body),
      { status },
    );
  }) as unknown as typeof fetch;
  return { calls, fetchImpl };
}

describe("asking the model for a title", () => {
  test("sends the excerpt to the deployment's own model", async () => {
    const { calls, fetchImpl } = respondWith({
      choices: [{ message: { content: "Travel receipt rules" } }],
    });

    const answer = await createChannelTitler({
      model: "gpt-4.1-mini",
      resolveApiKey: async () => "key-123",
      environment: {},
      fetchImpl,
    })("Asked: which receipts count as travel?");

    expect(answer).toBe("Travel receipt rules");
    expect(calls[0]?.url).toBe("https://api.openai.com/v1/chat/completions");
    expect(calls[0]?.body.model).toBe("gpt-4.1-mini");
  });

  test("asks the endpoint OPENAI_BASE_URL names, not OpenAI", async () => {
    const { calls, fetchImpl } = respondWith({
      choices: [{ message: { content: "Travel receipt rules" } }],
    });

    await createChannelTitler({
      model: "openai/gpt-5.6-terra",
      resolveApiKey: async () => "gateway-key",
      environment: { OPENAI_BASE_URL: "https://gateway.internal/v1" },
      fetchImpl,
    })("Asked: which receipts count as travel?");

    expect(calls.map((call) => call.url)).toEqual([
      "https://gateway.internal/v1/chat/completions",
    ]);
  });

  test("reads OPENAI_BASE_URL from the process when no environment is passed", async () => {
    const { calls, fetchImpl } = respondWith({
      choices: [{ message: { content: "Travel receipt rules" } }],
    });
    const previous = process.env.OPENAI_BASE_URL;
    process.env.OPENAI_BASE_URL = "http://localhost:4010";
    try {
      await createChannelTitler({
        model: "gpt-4.1-mini",
        resolveApiKey: async () => "gateway-key",
        fetchImpl,
      })("Asked: anything?");
    } finally {
      if (previous === undefined) delete process.env.OPENAI_BASE_URL;
      else process.env.OPENAI_BASE_URL = previous;
    }

    expect(calls[0]?.url).toBe("http://localhost:4010/v1/chat/completions");
  });

  test("asks nothing at all when the deployment has no key", async () => {
    const { calls, fetchImpl } = respondWith({});

    const answer = await createChannelTitler({
      model: "gpt-4.1-mini",
      resolveApiKey: async () => null,
      fetchImpl,
    })("Asked: anything?");

    // Not a failure. A deployment with no model configured does not name conversations, and must
    // not spend a request finding that out on every pass.
    expect(answer).toBeNull();
    expect(calls).toHaveLength(0);
  });

  test("throws when the provider refuses, so the work is tried again", async () => {
    const { fetchImpl } = respondWith("rate limited", 429);

    await expect(
      createChannelTitler({
        model: "gpt-4.1-mini",
        resolveApiKey: async () => "key-123",
        fetchImpl,
      })("Asked: anything?"),
    ).rejects.toThrow("429");
  });

  test("carries only one line of the provider's complaint", async () => {
    const { fetchImpl } = respondWith(
      "<html>\n  <body>Too many requests</body>\n</html>",
      503,
    );

    // The message ends up on the work item as the reason it was released, so a provider that
    // answers with a page of HTML must not put that page in the database.
    const thrown = await createChannelTitler({
      model: "gpt-4.1-mini",
      resolveApiKey: async () => "key-123",
      fetchImpl,
    })("Asked: anything?").catch((error: Error) => error.message);

    expect(thrown).not.toContain("\n");
  });

  test("an empty completion is no answer rather than an empty title", async () => {
    const { fetchImpl } = respondWith({
      choices: [{ message: { content: "   " } }],
    });

    const answer = await createChannelTitler({
      model: "gpt-4.1-mini",
      resolveApiKey: async () => "key-123",
      fetchImpl,
    })("Asked: anything?");

    expect(answer).toBeNull();
  });
});

describe("an Anthropic key", () => {
  test("goes to Anthropic's own endpoint and never to OpenAI's", async () => {
    const calls: {
      url: string;
      headers: Record<string, string>;
      body: Record<string, unknown>;
    }[] = [];
    const fetchImpl = (async (url: string | URL, init?: RequestInit) => {
      calls.push({
        url: String(url),
        headers: init?.headers as Record<string, string>,
        body: JSON.parse(String(init?.body ?? "{}")),
      });
      return new Response(
        JSON.stringify({
          content: [{ type: "text", text: "Travel receipt rules" }],
        }),
      );
    }) as unknown as typeof fetch;

    const answer = await createChannelTitler({
      provider: "anthropic",
      model: "claude-sonnet-5-5",
      resolveApiKey: async () => "anthropic-key",
      environment: {},
      fetchImpl,
    })("Asked: which receipts count as travel?");

    expect(answer).toBe("Travel receipt rules");
    expect(calls.map((call) => call.url)).toEqual([
      "https://api.anthropic.com/v1/messages",
    ]);
    // Exactly these headers: the key travels as x-api-key and there is no bearer token at all.
    expect(calls[0]?.headers).toEqual({
      "content-type": "application/json",
      "x-api-key": "anthropic-key",
      "anthropic-version": "2023-06-01",
    });
    expect(calls[0]?.body.model).toBe("claude-sonnet-5-5");
    expect(calls[0]?.body.max_tokens).toBe(512);
  });

  test("a refusal throws, so the queue retries it", async () => {
    const fetchImpl = (async () =>
      new Response("overloaded", { status: 529 })) as unknown as typeof fetch;

    const thrown = await createChannelTitler({
      provider: "anthropic",
      model: "claude-sonnet-5-5",
      resolveApiKey: async () => "anthropic-key",
      environment: {},
      fetchImpl,
    })("Asked: anything?").catch((error: Error) => error);

    expect(String(thrown)).toContain("529");
  });

  test("both request bodies tell the model to write in the conversation's language", async () => {
    const rule =
      "Write the title in the language the conversation is written in.";
    const sent: Record<string, unknown>[] = [];
    const fetchImpl = (async (_url: string | URL, init?: RequestInit) => {
      sent.push(JSON.parse(String(init?.body ?? "{}")));
      return new Response(
        JSON.stringify({
          content: [{ type: "text", text: "Ordine da riprovare" }],
          choices: [{ message: { content: "Ordine da riprovare" } }],
        }),
      );
    }) as unknown as typeof fetch;
    for (const provider of ["anthropic", "openai"] as const)
      await createChannelTitler({
        provider,
        model: "m",
        resolveApiKey: async () => "k",
        environment: {},
        fetchImpl,
      })("Chiesto: riprova l'ordine");

    expect(String(sent[0]?.system)).toContain(rule);
    expect(JSON.stringify(sent[1]?.messages)).toContain(rule);
  });

  test("D324: told the person's language, both request bodies say so; the D323 rule is only the fallback", async () => {
    const sent: Record<string, unknown>[] = [];
    const fetchImpl = (async (_url: string | URL, init?: RequestInit) => {
      sent.push(JSON.parse(String(init?.body ?? "{}")));
      return new Response(
        JSON.stringify({
          content: [{ type: "text", text: "Revisione del registro" }],
          choices: [{ message: { content: "Revisione del registro" } }],
        }),
      );
    }) as unknown as typeof fetch;
    for (const provider of ["anthropic", "openai"] as const)
      await createChannelTitler({
        provider,
        model: "m",
        resolveApiKey: async () => "k",
        environment: {},
        fetchImpl,
      })("Asked: review the daily team log", "Italian");

    expect(String(sent[0]?.system)).toContain("Write the title in Italian.");
    expect(JSON.stringify(sent[1]?.messages)).toContain(
      "Write the title in Italian.",
    );
    expect(String(sent[0]?.system)).not.toContain(
      "in the language the conversation is written in",
    );
  });
});
