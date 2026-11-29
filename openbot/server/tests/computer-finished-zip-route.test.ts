import { describe, expect, test } from "bun:test";
import type { MiddlewareHandler } from "hono";
import { Hono } from "hono";
import { computerAccessCheck } from "../src/agents/computer-access";
import type { AppVariables } from "../src/auth/guards";
import { ActionRefusedError } from "../src/computer/gateway";
import { createComputerRoutes } from "../src/computer/routes";

/**
 * The zip route behind "Scarica tutto (zip)" (D244): `GET /:botId/files/finished/zip`.
 *
 * Whoever may use a Bot's computer may ask for the zip, through the same `canUseComputer` check as the
 * listing and the download; everyone else gets the answer a Bot that does not exist gets. The folder
 * is checked before the gateway is asked; the answer is an opaque attachment.
 */

function signedIn(
  id: string,
  role: "user" | "admin" = "user",
): MiddlewareHandler<{ Variables: AppVariables }> {
  return async (context, next) => {
    context.set("actor", { id, email: `${id}@openbot.test`, role });
    await next();
  };
}

const profiles = {
  get: async (_actor: unknown, botId: string) =>
    botId === "ada"
      ? { visibility: "private", ownerUserId: "owner" }
      : botId === "team"
        ? { visibility: "public", ownerUserId: "someone" }
        : null,
};

function appFor(
  actorId: string,
  role: "user" | "admin" = "user",
  answer: () => Promise<unknown> = async () => ({
    body: new Response("PK-bytes").body,
    bytes: 8,
    name: "out.zip",
  }),
) {
  const asked: Array<{ botId: string; actorId: string; folder?: string }> = [];
  const gateway = {
    zipFinishedFiles: async (
      botId: string,
      actor: { id: string },
      input: { folder?: string },
    ) => {
      asked.push({ botId, actorId: actor.id, folder: input.folder });
      return answer();
    },
  } as never;
  const routes = createComputerRoutes(
    gateway,
    {} as never,
    signedIn(actorId, role),
    computerAccessCheck(profiles as never),
  );
  return { asked, hono: new Hono().route("/api/computers", routes) };
}

describe("the finished-work zip route", () => {
  test("the owner gets the zip as an opaque attachment, for out by default", async () => {
    const { hono, asked } = appFor("owner");
    const response = await hono.request(
      "/api/computers/ada/files/finished/zip",
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe(
      "application/octet-stream",
    );
    expect(response.headers.get("content-disposition")).toContain(
      'attachment; filename="out.zip"',
    );
    expect(response.headers.get("content-length")).toBe("8");
    expect(await response.text()).toBe("PK-bytes");
    expect(asked).toEqual([{ botId: "ada", actorId: "owner", folder: "out" }]);
  });

  test("one subfolder can be asked for", async () => {
    const { hono, asked } = appFor("owner");
    const response = await hono.request(
      "/api/computers/ada/files/finished/zip?folder=out/game",
    );
    expect(response.status).toBe(200);
    expect(asked[0]?.folder).toBe("out/game");
  });

  test("an administrator, and anyone for a public member, may ask", async () => {
    expect(
      (
        await appFor("boss", "admin").hono.request(
          "/api/computers/ada/files/finished/zip",
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await appFor("anyone").hono.request(
          "/api/computers/team/files/finished/zip",
        )
      ).status,
    ).toBe(200);
  });

  test("another person is refused as if the member did not exist, and the gateway is not asked", async () => {
    const { hono, asked } = appFor("stranger");
    const response = await hono.request(
      "/api/computers/ada/files/finished/zip",
    );
    expect(response.status).toBe(404);
    expect(asked).toEqual([]);
    const unknown = await hono.request(
      "/api/computers/nobody/files/finished/zip",
    );
    expect(unknown.status).toBe(404);
  });

  test("a folder outside out/, with .., hidden, or odd never reaches the gateway", async () => {
    const { hono, asked } = appFor("owner");
    for (const folder of [
      "..",
      "out/..",
      "out/../..",
      "other",
      "/etc",
      "out/.git",
      "out//x",
      "out/a\\b",
      "outside",
      "out/1/2/3/4/5/6/7/8/9",
    ]) {
      const response = await hono.request(
        `/api/computers/ada/files/finished/zip?folder=${encodeURIComponent(folder)}`,
      );
      expect(response.status, folder).toBe(400);
    }
    expect(asked).toEqual([]);
  });

  test("a refusal by the deployment's policy is the gateway's answer, not a zip", async () => {
    const { hono } = appFor("owner", "user", async () => {
      throw new ActionRefusedError("Downloads are not allowed here.", null);
    });
    const response = await hono.request(
      "/api/computers/ada/files/finished/zip",
    );
    expect(response.status).toBeGreaterThanOrEqual(400);
    expect(response.status).toBeLessThan(500);
  });
});
