import { describe, expect, spyOn, test } from "bun:test";
import type { MiddlewareHandler } from "hono";
import type { AppVariables } from "../src/auth/guards";
import { loadConfig } from "../src/config";
import { createLearningSettingRoutes } from "../src/freeduet/mistake-lessons";

/** D444: what the reviews of D435, D440 and D442 left open on the server's side. */

const KEY = crypto.randomUUID();
const administrator: MiddlewareHandler<{ Variables: AppVariables }> = async (
  context,
  next,
) => {
  context.set("actor", { id: "d444", role: "admin" } as never);
  await next();
};

/** GET the learning setting with a Bot that holds the token and was given no server key. */
async function read(endpoint: string, environment: Record<string, string>) {
  const said: string[] = [];
  const warn = spyOn(console, "warn").mockImplementation((line) => {
    said.push(String(line));
  });
  try {
    const routes = createLearningSettingRoutes({
      requireUser: administrator,
      reach: {
        managedAgent: { endpoint: new URL(endpoint), token: "t" },
        environment,
      },
    });
    const response = await routes.request("/");
    return {
      status: response.status,
      body: (await response.json()) as Record<string, unknown>,
      said: said.join("\n"),
    };
  } finally {
    warn.mockRestore();
  }
}

describe("D444: the learning setting", () => {
  test("with the router off there is no such setting, and nothing asks to start again", async () => {
    const answer = await read("http://localhost:4201/ag-ui", {
      FREEDUET_ROUTER: " Off ",
    });
    expect(answer.status).toBe(200);
    expect(answer.body).toEqual({ reason: "off" });
    expect(answer.said).toBe("");
  });

  test("a key that is set and not sent to this address is not reported as missing", async () => {
    const answer = await read("http://host.docker.internal:4230/", {
      FREEDUET_LEARNING_KEY: KEY,
    });
    expect(answer.status).toBe(502);
    expect(answer.said).toContain(
      "FREEDUET_LEARNING_KEY is set, but it is not sent to host.docker.internal:4230",
    );
    expect(answer.said).not.toContain("is not set");
    expect(answer.said).not.toContain(KEY);
  });

  test("a key that is missing is still reported as missing", async () => {
    const answer = await read("http://localhost:4230/", {
      FREEDUET_LEARNING_KEY: " ",
    });
    expect(answer.status).toBe(502);
    expect(answer.said).toContain("FREEDUET_LEARNING_KEY is not set");
  });
});

describe("D444: the warning about a refused host", () => {
  test("names every address of this computer that is accepted", () => {
    const warn = spyOn(console, "warn").mockImplementation(() => {});
    try {
      loadConfig({
        DATABASE_URL: "postgresql://openbot:openbot@localhost:5432/openbot",
        KEY_ENCRYPTION_KEY: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=",
        FREEDUET_INTELLIGENCE: "off",
        OPENBOT_SINGLE_USER: "true",
        MANAGED_AGENT_AG_UI_URL: "http://example.test:4230/",
        MANAGED_AGENT_TOKEN: "managed-agent-token",
        FREEDUET_LEARNING_KEY: KEY,
      });
      const refused = warn.mock.calls
        .map((call) => String(call[0]))
        .find((line) => line.includes("FREEDUET_LEARNING_KEY is not sent"));
      expect(refused).toContain("(localhost, 127.0.0.1, ::1)");
    } finally {
      warn.mockRestore();
    }
  });
});
